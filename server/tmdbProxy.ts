import express, { Request, Response, Router } from 'express';

const TMDB_API_BASE = 'https://api.themoviedb.org/3';

/**
 * Supported Asian ISO-3166-1 country codes for TMDB TV discovery.
 */
export const ASIAN_ORIGIN_COUNTRIES = [
  'KR',
  'CN',
  'JP',
  'TH',
  'TW',
  'PH',
  'HK',
  'IN',
  'SG',
  'MY',
  'ID',
  'VN',
] as const;

export const OTHER_ASIAN_CODES = ['SG', 'MY', 'ID', 'VN'] as const;

const ALLOWED_SORT_BY = new Set([
  'popularity.desc',
  'vote_average.desc',
  'first_air_date.desc',
  'first_air_date.asc',
]);

const ALLOWED_TIME_WINDOWS = new Set(['day', 'week']);

const CACHE_TTL_MS = {
  discover: 5 * 60 * 1000,
  trending: 5 * 60 * 1000,
  search: 3 * 60 * 1000,
  details: 15 * 60 * 1000,
  season: 15 * 60 * 1000,
  episode: 15 * 60 * 1000,
  genres: 24 * 60 * 60 * 1000,
};

const MAX_CACHE_ENTRIES = 400;

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

export interface TmdbProxyOptions {
  fetchImpl?: typeof fetch;
  getCredentials?: () => { readAccessToken?: string; apiKey?: string };
}

class TtlCache {
  private store = new Map<string, CacheEntry>();

  get(key: string): unknown | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh insertion order for lightweight LRU behavior
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.payload;
  }

  set(key: string, payload: unknown, ttlMs: number): void {
    if (this.store.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      expiresAt: Date.now() + ttlMs,
      payload,
    });
  }
}

export function defaultGetCredentials(): { readAccessToken?: string; apiKey?: string } {
  const token = process.env.TMDB_API_READ_ACCESS_TOKEN?.trim();
  const key = process.env.TMDB_API_KEY?.trim();
  return {
    readAccessToken: token && token !== 'YOUR_TMDB_READ_ACCESS_TOKEN' ? token : undefined,
    apiKey: key && key !== 'YOUR_TMDB_API_KEY' ? key : undefined,
  };
}

function parsePositiveInt(raw: unknown, min: number, max: number, fallback: number): number {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!/^\d+$/.test(str)) return fallback;
  const parsed = Number.parseInt(str, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseStrictId(raw: string | undefined, maxLen = 10): number | null {
  if (!raw || !new RegExp(`^\\d{1,${maxLen}}$`).test(raw)) {
    return null;
  }
  const num = Number.parseInt(raw, 10);
  return Number.isSafeInteger(num) ? num : null;
}

function parseCountryParam(raw: unknown): string {
  const str = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (!str || str === 'ALL') {
    return ASIAN_ORIGIN_COUNTRIES.join('|');
  }
  if (str === 'OTHER') {
    return OTHER_ASIAN_CODES.join('|');
  }
  // Support single code or pipe-separated allowlisted Asian codes
  const parts = str.split('|').filter((code) =>
    (ASIAN_ORIGIN_COUNTRIES as readonly string[]).includes(code)
  );
  if (parts.length === 0) {
    return ASIAN_ORIGIN_COUNTRIES.join('|');
  }
  return Array.from(new Set(parts)).join('|');
}

function parseGenreIds(raw: unknown): string | undefined {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!str) return undefined;
  // Allow numeric comma/pipe separated TMDB genre IDs only
  if (!/^\d+([,|]\d+)*$/.test(str)) return undefined;
  return str;
}

function parseIsoDate(raw: unknown): string | undefined {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return undefined;
  return str;
}

function parseLanguageCode(raw: unknown): string | undefined {
  const str = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (!/^[a-z]{2}$/.test(str)) return undefined;
  return str;
}

class UpstreamTmdbError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, code: string, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function createTmdbRouter(options: TmdbProxyOptions = {}): Router {
  const router = express.Router();
  const fetchImpl = options.fetchImpl ?? fetch;
  const getCredentials = options.getCredentials ?? defaultGetCredentials;
  const cache = new TtlCache();

  async function fetchFromTmdb(
    pathSegment: string,
    query: Record<string, string | undefined>,
    ttlMs: number
  ): Promise<unknown> {
    const creds = getCredentials();
    if (!creds.readAccessToken && !creds.apiKey) {
      throw new UpstreamTmdbError(
        'TMDB API credentials are not configured on the server. Set TMDB_API_READ_ACCESS_TOKEN (or TMDB_API_KEY) in Secrets.',
        503,
        'TMDB_NOT_CONFIGURED'
      );
    }

    // Construct URL strictly against the fixed TMDB v3 host (no user-controlled host/scheme)
    const cleanPath = pathSegment.startsWith('/') ? pathSegment : `/${pathSegment}`;
    const url = new URL(`${TMDB_API_BASE}${cleanPath}`);

    const cacheParams: string[] = [];
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') {
        url.searchParams.set(k, v);
        cacheParams.push(`${k}=${v}`);
      }
    }
    cacheParams.sort();
    const cacheKey = `${cleanPath}?${cacheParams.join('&')}`;

    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (creds.readAccessToken) {
      headers.Authorization = `Bearer ${creds.readAccessToken}`;
    } else if (creds.apiKey) {
      url.searchParams.set('api_key', creds.apiKey);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);

    try {
      const response = await fetchImpl(url.toString(), {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (response.status === 429) {
        const retryHeader = response.headers.get('retry-after');
        const retryAfter = retryHeader ? Number.parseInt(retryHeader, 10) : 10;
        throw new UpstreamTmdbError(
          'TMDB rate limit reached. Please pause a moment and try again.',
          429,
          'TMDB_RATE_LIMITED',
          Number.isFinite(retryAfter) ? retryAfter : 10
        );
      }

      if (response.status === 401) {
        throw new UpstreamTmdbError(
          'TMDB authentication failed. Verify your TMDB_API_READ_ACCESS_TOKEN or TMDB_API_KEY secret.',
          401,
          'TMDB_AUTH_FAILED'
        );
      }

      if (response.status === 404) {
        throw new UpstreamTmdbError(
          'The requested Asian drama record was not found on TMDB.',
          404,
          'TMDB_NOT_FOUND'
        );
      }

      if (!response.ok) {
        throw new UpstreamTmdbError(
          `TMDB returned an unexpected status (${response.status}).`,
          502,
          'TMDB_UPSTREAM_ERROR'
        );
      }

      const data = await response.json();
      cache.set(cacheKey, data, ttlMs);
      return data;
    } catch (error) {
      if (error instanceof UpstreamTmdbError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new UpstreamTmdbError(
          'TMDB request timed out. Please try again.',
          504,
          'TMDB_TIMEOUT'
        );
      }
      throw new UpstreamTmdbError(
        'Could not reach TMDB right now. Please check your connection and try again.',
        502,
        'TMDB_NETWORK_ERROR'
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  function handleRouteError(res: Response, error: unknown): void {
    if (error instanceof UpstreamTmdbError) {
      if (error.retryAfterSeconds) {
        res.setHeader('Retry-After', String(error.retryAfterSeconds));
      }
      res.status(error.status).json({
        error: error.message,
        code: error.code,
        retryAfterSeconds: error.retryAfterSeconds,
      });
      return;
    }
    res.status(500).json({
      error: 'An unexpected server error occurred while contacting TMDB.',
      code: 'INTERNAL_ERROR',
    });
  }

  // Configuration status check (never exposes credentials)
  router.get('/status', (_req: Request, res: Response) => {
    const creds = getCredentials();
    const configured = Boolean(creds.readAccessToken || creds.apiKey);
    res.json({
      configured,
      authMethod: creds.readAccessToken
        ? 'bearer_token'
        : creds.apiKey
        ? 'api_key'
        : 'none',
    });
  });

  // Discover Asian TV dramas with pagination, country, genre, year, language, and sort filters
  router.get('/discover', async (req: Request, res: Response) => {
    try {
      const page = parsePositiveInt(req.query.page, 1, 500, 1);
      const originCountry = parseCountryParam(req.query.country);
      const withGenres = parseGenreIds(req.query.genres);
      const withoutGenres = parseGenreIds(req.query.withoutGenres) ?? '10763,10764,10767'; // Exclude News, Reality, Talk shows by default
      const rawSort = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : '';
      const sortBy = ALLOWED_SORT_BY.has(rawSort) ? rawSort : 'popularity.desc';
      const airDateGte = parseIsoDate(req.query.airDateGte);
      const airDateLte = parseIsoDate(req.query.airDateLte);
      const originalLanguage = parseLanguageCode(req.query.originalLanguage);
      const minVoteCount = parsePositiveInt(req.query.minVoteCount, 0, 10000, 0);
      const maxVoteCount = parsePositiveInt(req.query.maxVoteCount, 0, 100000, 0);
      const minVoteAverage =
        typeof req.query.minVoteAverage === 'string' && /^\d(\.\d)?$/.test(req.query.minVoteAverage)
          ? req.query.minVoteAverage
          : undefined;

      const data = await fetchFromTmdb(
        '/discover/tv',
        {
          include_adult: 'false',
          include_null_first_air_dates: 'false',
          language: 'en-US',
          page: String(page),
          sort_by: sortBy,
          with_origin_country: originCountry,
          with_original_language: originalLanguage,
          with_genres: withGenres,
          without_genres: withoutGenres,
          'first_air_date.gte': airDateGte,
          'first_air_date.lte': airDateLte,
          'vote_count.gte': minVoteCount > 0 ? String(minVoteCount) : undefined,
          'vote_count.lte': maxVoteCount > 0 ? String(maxVoteCount) : undefined,
          'vote_average.gte': minVoteAverage,
        },
        CACHE_TTL_MS.discover
      );

      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // Trending TV filtered server-side to Asian origin countries
  router.get('/trending', async (req: Request, res: Response) => {
    try {
      const page = parsePositiveInt(req.query.page, 1, 50, 1);
      const rawWindow =
        typeof req.query.timeWindow === 'string' ? req.query.timeWindow.trim().toLowerCase() : 'week';
      const timeWindow = ALLOWED_TIME_WINDOWS.has(rawWindow) ? rawWindow : 'week';

      const data = (await fetchFromTmdb(
        `/trending/tv/${timeWindow}`,
        {
          language: 'en-US',
          page: String(page),
        },
        CACHE_TTL_MS.trending
      )) as {
        page: number;
        total_pages: number;
        total_results: number;
        results?: Array<{ origin_country?: string[] }>;
      };

      const asianSet = new Set<string>(ASIAN_ORIGIN_COUNTRIES);
      const filteredResults = (data.results ?? []).filter((item) =>
        (item.origin_country ?? []).some((code) => asianSet.has(code))
      );

      res.json({
        ...data,
        results: filteredResults,
      });
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // Search TV dramas by title (filters out non-Asian series cleanly unless broadened)
  router.get('/search', async (req: Request, res: Response) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (!rawQuery) {
        res.json({ page: 1, total_pages: 0, total_results: 0, results: [] });
        return;
      }
      const safeQuery = rawQuery.slice(0, 120);
      const page = parsePositiveInt(req.query.page, 1, 500, 1);
      const countryFilter =
        typeof req.query.country === 'string' && req.query.country.trim().toUpperCase() !== 'ALL'
          ? parseCountryParam(req.query.country).split('|')
          : null;

      const data = (await fetchFromTmdb(
        '/search/tv',
        {
          query: safeQuery,
          include_adult: 'false',
          language: 'en-US',
          page: String(page),
        },
        CACHE_TTL_MS.search
      )) as {
        page: number;
        total_pages: number;
        total_results: number;
        results?: Array<{ origin_country?: string[] }>;
      };

      const asianSet = new Set<string>(ASIAN_ORIGIN_COUNTRIES);
      const results = (data.results ?? []).filter((item) => {
        const origins = item.origin_country ?? [];
        const isAsian = origins.some((c) => asianSet.has(c));
        if (!isAsian) return false;
        if (countryFilter) {
          return origins.some((c) => countryFilter.includes(c));
        }
        return true;
      });

      res.json({
        ...data,
        results,
      });
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // Official TMDB TV genre list
  router.get('/genres', async (_req: Request, res: Response) => {
    try {
      const data = await fetchFromTmdb(
        '/genre/tv/list',
        { language: 'en-US' },
        CACHE_TTL_MS.genres
      );
      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // Full TV details + credits + images + external IDs + recommendations
  router.get('/tv/:id', async (req: Request, res: Response) => {
    try {
      const id = parseStrictId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'Invalid TMDB TV ID.', code: 'INVALID_ID' });
        return;
      }

      const data = await fetchFromTmdb(
        `/tv/${id}`,
        {
          language: 'en-US',
          append_to_response: 'credits,images,external_ids,recommendations',
          include_image_language: 'en,ko,zh,ja,th,null',
        },
        CACHE_TTL_MS.details
      );

      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // TV Season details (full episode list)
  router.get('/tv/:id/season/:seasonNumber', async (req: Request, res: Response) => {
    try {
      const id = parseStrictId(req.params.id);
      const seasonNumber = parseStrictId(req.params.seasonNumber, 4);
      if (id === null || seasonNumber === null) {
        res.status(400).json({ error: 'Invalid TV ID or season number.', code: 'INVALID_ID' });
        return;
      }

      const data = await fetchFromTmdb(
        `/tv/${id}/season/${seasonNumber}`,
        { language: 'en-US' },
        CACHE_TTL_MS.season
      );

      res.json(data);
    } catch (error) {
      handleRouteError(res, error);
    }
  });

  // TV Episode details
  router.get(
    '/tv/:id/season/:seasonNumber/episode/:episodeNumber',
    async (req: Request, res: Response) => {
      try {
        const id = parseStrictId(req.params.id);
        const seasonNumber = parseStrictId(req.params.seasonNumber, 4);
        const episodeNumber = parseStrictId(req.params.episodeNumber, 5);
        if (id === null || seasonNumber === null || episodeNumber === null) {
          res.status(400).json({
            error: 'Invalid TV ID, season number, or episode number.',
            code: 'INVALID_ID',
          });
          return;
        }

        const data = await fetchFromTmdb(
          `/tv/${id}/season/${seasonNumber}/episode/${episodeNumber}`,
          { language: 'en-US' },
          CACHE_TTL_MS.episode
        );

        res.json(data);
      } catch (error) {
        handleRouteError(res, error);
      }
    }
  );

  return router;
}
