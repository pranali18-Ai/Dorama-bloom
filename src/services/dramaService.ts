import {
  CastMember,
  Country,
  CrewMember,
  Drama,
  DramaEpisode,
  DramaSeasonSummary,
  Genre,
  MoodId,
  PaginatedDramas,
  PosterMotif,
  PosterTheme,
  SortOption,
  TmdbStatusResponse,
  YearRange,
} from '../types/drama';
import {
  buildTmdbImageUrl,
  tmdbClient,
  TmdbDiscoverParams,
  TmdbTvDetailsRaw,
  TmdbTvListItem,
  TmdbTvSeasonDetailRaw,
} from './tmdb';

const COUNTRY_TO_ISO: Record<Country, string> = {
  'South Korea': 'KR',
  China: 'CN',
  Japan: 'JP',
  Thailand: 'TH',
  Taiwan: 'TW',
  Philippines: 'PH',
  'Hong Kong': 'HK',
  India: 'IN',
  'Other Asia': 'OTHER',
};

const ISO_TO_COUNTRY: Record<string, Country> = {
  KR: 'South Korea',
  CN: 'China',
  JP: 'Japan',
  TH: 'Thailand',
  TW: 'Taiwan',
  PH: 'Philippines',
  HK: 'Hong Kong',
  IN: 'India',
  SG: 'Other Asia',
  MY: 'Other Asia',
  ID: 'Other Asia',
  VN: 'Other Asia',
};

const ISO_TO_DISPLAY_NAME: Record<string, string> = {
  KR: 'South Korea',
  CN: 'China',
  JP: 'Japan',
  TH: 'Thailand',
  TW: 'Taiwan',
  PH: 'Philippines',
  HK: 'Hong Kong',
  IN: 'India',
  SG: 'Singapore',
  MY: 'Malaysia',
  ID: 'Indonesia',
  VN: 'Vietnam',
};

/**
 * Official TMDB TV genre IDs mapped to Dorama Bloom genres.
 * Note: TMDB TV does not have a dedicated "Romance" genre ID; romantic Asian dramas
 * live primarily under Drama (18) and Comedy (35).
 */
const TMDB_GENRE_ID_TO_GENRE: Record<number, Genre> = {
  18: 'Melodrama',
  35: 'Comedy',
  10765: 'Fantasy',
  9648: 'Mystery',
  80: 'Thriller',
  10759: 'Thriller',
  10751: 'Slice of Life',
  10768: 'Historical',
  10762: 'Youth',
  16: 'Fantasy',
};

const GENRE_TO_TMDB_IDS: Record<Genre, string> = {
  Romance: '18',
  Fantasy: '10765',
  Historical: '10768,18',
  'Slice of Life': '10751,18',
  Melodrama: '18',
  Comedy: '35',
  Thriller: '80,10759',
  Youth: '18,35',
  Mystery: '9648',
};

const MOOD_TO_TMDB_GENRES: Record<MoodId, string> = {
  'cute-fluffy': '35',
  'enemies-to-lovers': '35,18',
  'cold-ml': '18',
  'green-flag-ml': '18',
  'school-romance': '35,18',
  'office-romance': '35,18',
  'rich-ml': '18',
  fantasy: '10765',
  'healing-comfort': '10751,18',
  emotional: '18',
  historical: '10768,18',
  'happy-ending': '35',
};

const FALLBACK_THEMES: PosterTheme[] = [
  {
    gradientFrom: '#F7E1EA',
    gradientVia: '#E8A6BF',
    gradientTo: '#C66F95',
    accent: '#FFF9F6',
    motif: 'blossom',
    aspectVariant: 'tall',
  },
  {
    gradientFrom: '#6B578C',
    gradientVia: '#A796C2',
    gradientTo: '#E9E1F5',
    accent: '#FFF9F6',
    motif: 'lanterns',
    aspectVariant: 'portrait',
  },
  {
    gradientFrom: '#D49A89',
    gradientVia: '#E8C5B8',
    gradientTo: '#FFF1E8',
    accent: '#493C43',
    motif: 'waves',
    aspectVariant: 'editorial',
  },
  {
    gradientFrom: '#9E486E',
    gradientVia: '#CE81A3',
    gradientTo: '#F7E1EA',
    accent: '#FFF9F6',
    motif: 'lotus',
    aspectVariant: 'tall',
  },
  {
    gradientFrom: '#493C43',
    gradientVia: '#7D5C70',
    gradientTo: '#C66F95',
    accent: '#FFF9F6',
    motif: 'moon',
    aspectVariant: 'portrait',
  },
];

const ASPECT_CYCLE: PosterTheme['aspectVariant'][] = ['tall', 'portrait', 'editorial'];
const MOTIF_BY_COUNTRY: Record<Country, PosterMotif> = {
  'South Korea': 'blossom',
  China: 'lanterns',
  Japan: 'waves',
  Thailand: 'archway',
  Taiwan: 'cassette',
  Philippines: 'waves',
  India: 'archway',
  'Hong Kong': 'skyline',
  'Other Asia': 'lotus',
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'TV';
}

export function resolveCountryFromIso(
  originCountries?: string[],
  originalLanguage?: string
): { country: Country; label: string; codes: string[] } {
  const codes = (originCountries ?? []).map((c) => c.toUpperCase());
  for (const code of codes) {
    if (ISO_TO_COUNTRY[code]) {
      return {
        country: ISO_TO_COUNTRY[code],
        label: ISO_TO_DISPLAY_NAME[code] ?? ISO_TO_COUNTRY[code],
        codes,
      };
    }
  }

  // Fallback by original language only when origin_country is absent on TMDB
  const lang = originalLanguage?.toLowerCase();
  if (lang === 'ko') return { country: 'South Korea', label: 'South Korea', codes };
  if (lang === 'zh' || lang === 'cn') return { country: 'China', label: 'China', codes };
  if (lang === 'ja') return { country: 'Japan', label: 'Japan', codes };
  if (lang === 'th') return { country: 'Thailand', label: 'Thailand', codes };
  if (lang === 'tl') return { country: 'Philippines', label: 'Philippines', codes };
  if (lang === 'hi' || lang === 'ta' || lang === 'te') {
    return { country: 'India', label: 'India', codes };
  }

  return {
    country: 'Other Asia',
    label: codes[0] ? ISO_TO_DISPLAY_NAME[codes[0]] ?? codes[0] : 'Asia',
    codes,
  };
}

export function parseYearFromDate(dateStr?: string | null): number | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  return Number.isFinite(year) ? year : null;
}

function buildThemeForTmdbId(tmdbId: number, country: Country): PosterTheme {
  const base = FALLBACK_THEMES[Math.abs(tmdbId) % FALLBACK_THEMES.length];
  return {
    ...base,
    motif: MOTIF_BY_COUNTRY[country],
    aspectVariant: ASPECT_CYCLE[Math.abs(tmdbId) % ASPECT_CYCLE.length],
  };
}

function mapGenreIdsToAppGenres(genreIds?: number[], rawGenreObjects?: { id: number; name: string }[]): {
  genres: Genre[];
  rawGenres: string[];
} {
  const mapped = new Set<Genre>();
  const rawNames: string[] = [];

  if (rawGenreObjects && rawGenreObjects.length > 0) {
    for (const g of rawGenreObjects) {
      rawNames.push(g.name);
      const appGenre = TMDB_GENRE_ID_TO_GENRE[g.id];
      if (appGenre) mapped.add(appGenre);
    }
  } else if (genreIds && genreIds.length > 0) {
    for (const id of genreIds) {
      const appGenre = TMDB_GENRE_ID_TO_GENRE[id];
      if (appGenre) mapped.add(appGenre);
    }
  }

  return {
    genres: Array.from(mapped),
    rawGenres: rawNames,
  };
}

function inferMoodsFromGenres(genres: Genre[]): MoodId[] {
  const moods: MoodId[] = [];
  if (genres.includes('Fantasy')) moods.push('fantasy');
  if (genres.includes('Historical')) moods.push('historical');
  if (genres.includes('Comedy')) moods.push('cute-fluffy');
  if (genres.includes('Slice of Life')) moods.push('healing-comfort');
  if (genres.includes('Melodrama')) moods.push('emotional');
  return moods;
}

/**
 * Normalizes a TMDB TV list item into our provider-agnostic Drama model.
 * Never fabricates missing ratings, years, episode counts, or synopses.
 */
export function normalizeTmdbTvSummary(raw: TmdbTvListItem): Drama {
  const { country, label, codes } = resolveCountryFromIso(
    raw.origin_country,
    raw.original_language
  );
  const { genres, rawGenres } = mapGenreIdsToAppGenres(raw.genre_ids);
  const rating =
    typeof raw.vote_average === 'number' &&
    raw.vote_average > 0 &&
    (raw.vote_count ?? 0) > 0
      ? Number(raw.vote_average.toFixed(1))
      : null;

  return {
    id: `tmdb-tv-${raw.id}`,
    tmdbId: raw.id,
    mediaType: 'tv',
    dataSource: 'tmdb',
    title: raw.name?.trim() || raw.original_name?.trim() || 'Untitled TV Series',
    nativeTitle: raw.original_name?.trim() || raw.name?.trim() || '',
    country,
    originCountryLabel: label,
    originCountryCodes: codes,
    originalLanguage: raw.original_language,
    year: parseYearFromDate(raw.first_air_date),
    firstAirDate: raw.first_air_date || null,
    rating,
    voteCount: raw.vote_count ?? 0,
    popularity: raw.popularity ?? 0,
    episodes: null,
    seasons: null,
    runtimeMinutes: null,
    network: null,
    genres,
    rawGenres,
    moods: inferMoodsFromGenres(genres),
    tropes: [],
    synopsis: raw.overview?.trim() ? raw.overview.trim() : null,
    cast: [],
    posterImage: buildTmdbImageUrl(raw.poster_path, 'w500'),
    backdropImage: buildTmdbImageUrl(raw.backdrop_path, 'w1280'),
    posterTheme: buildThemeForTmdbId(raw.id, country),
    happyEnding: false,
  };
}

/**
 * Normalizes full TMDB TV details (including credits, images, external IDs, seasons, recommendations).
 */
export function normalizeTmdbTvDetails(raw: TmdbTvDetailsRaw): Drama {
  const base = normalizeTmdbTvSummary(raw);
  const { genres, rawGenres } = mapGenreIdsToAppGenres(undefined, raw.genres);

  const cast: CastMember[] = (raw.credits?.cast ?? []).slice(0, 12).map((member) => ({
    id: member.id,
    actor: member.name,
    role: member.character?.trim() || 'Cast',
    initials: getInitials(member.name),
    profileImage: buildTmdbImageUrl(member.profile_path, 'w185'),
  }));

  const keyJobs = new Set(['Director', 'Writer', 'Screenplay', 'Creator', 'Executive Producer']);
  const crew: CrewMember[] = (raw.credits?.crew ?? [])
    .filter((c) => c.job && keyJobs.has(c.job))
    .slice(0, 6)
    .map((member) => ({
      id: member.id,
      name: member.name,
      job: member.job || 'Crew',
      department: member.department,
    }));

  const seasonsList: DramaSeasonSummary[] = (raw.seasons ?? [])
    .filter((s) => s.season_number >= 0)
    .map((s) => ({
      id: s.id,
      seasonNumber: s.season_number,
      name: s.name || `Season ${s.season_number}`,
      episodeCount: s.episode_count ?? 0,
      airDate: s.air_date || null,
      overview: s.overview?.trim() || null,
      posterImage: buildTmdbImageUrl(s.poster_path, 'w342'),
    }));

  const runtimeMinutes =
    raw.episode_run_time && raw.episode_run_time.length > 0 && raw.episode_run_time[0] > 0
      ? raw.episode_run_time[0]
      : null;

  const galleryBackdrops = (raw.images?.backdrops ?? [])
    .slice(0, 6)
    .map((b) => buildTmdbImageUrl(b.file_path, 'w780'))
    .filter((url): url is string => Boolean(url));

  const recommendations = dedupeDramasByTmdbId(
    (raw.recommendations?.results ?? []).slice(0, 8).map(normalizeTmdbTvSummary)
  );

  return {
    ...base,
    genres,
    rawGenres,
    moods: inferMoodsFromGenres(genres),
    seriesStatus: raw.status || null,
    episodes:
      typeof raw.number_of_episodes === 'number' && raw.number_of_episodes > 0
        ? raw.number_of_episodes
        : null,
    seasons:
      typeof raw.number_of_seasons === 'number' && raw.number_of_seasons > 0
        ? raw.number_of_seasons
        : null,
    runtimeMinutes,
    network: raw.networks && raw.networks.length > 0 ? raw.networks[0].name : null,
    cast,
    crew,
    seasonsList,
    externalIds: raw.external_ids
      ? {
          imdbId: raw.external_ids.imdb_id ?? null,
          wikidataId: raw.external_ids.wikidata_id ?? null,
          instagramId: raw.external_ids.instagram_id ?? null,
          twitterId: raw.external_ids.twitter_id ?? null,
        }
      : undefined,
    galleryBackdrops,
    recommendations,
  };
}

export function normalizeTmdbSeasonEpisodes(raw: TmdbTvSeasonDetailRaw): DramaEpisode[] {
  return (raw.episodes ?? []).map((ep) => ({
    id: ep.id,
    episodeNumber: ep.episode_number,
    seasonNumber: ep.season_number,
    name: ep.name?.trim() || `Episode ${ep.episode_number}`,
    overview: ep.overview?.trim() || null,
    airDate: ep.air_date || null,
    runtimeMinutes: typeof ep.runtime === 'number' && ep.runtime > 0 ? ep.runtime : null,
    rating:
      typeof ep.vote_average === 'number' && ep.vote_average > 0
        ? Number(ep.vote_average.toFixed(1))
        : null,
    stillImage: buildTmdbImageUrl(ep.still_path, 'w500'),
  }));
}

/**
 * Strictly removes duplicate dramas using TMDB IDs (or internal IDs for non-TMDB records).
 */
export function dedupeDramasByTmdbId(dramas: Drama[]): Drama[] {
  const seen = new Set<string>();
  const unique: Drama[] = [];
  for (const drama of dramas) {
    const key = drama.tmdbId !== undefined ? `tmdb:${drama.tmdbId}` : `id:${drama.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(drama);
    }
  }
  return unique;
}

export function extractTmdbIdFromDramaId(dramaId: string): number | null {
  const match = /^tmdb-tv-(\d+)$/.exec(dramaId);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function mapYearRangeToDates(yearRange: YearRange): {
  airDateGte?: string;
  airDateLte?: string;
} {
  switch (yearRange) {
    case '2024-2026':
      return { airDateGte: '2024-01-01', airDateLte: '2026-12-31' };
    case '2020-2023':
      return { airDateGte: '2020-01-01', airDateLte: '2023-12-31' };
    case '2016-2019':
      return { airDateGte: '2016-01-01', airDateLte: '2019-12-31' };
    case 'classic':
      return { airDateLte: '2015-12-31' };
    case 'all':
    default:
      return {};
  }
}

export function mapCountryToIsoCode(country: Country | 'All'): string {
  if (country === 'All') return 'ALL';
  return COUNTRY_TO_ISO[country] ?? 'ALL';
}

// Lightweight client-side response cache (prevents redundant fetches on tab switching)
interface ClientCacheItem<T> {
  expiresAt: number;
  data: T;
}

const clientCache = new Map<string, ClientCacheItem<unknown>>();
const CLIENT_TTL_MS = 3 * 60 * 1000;

function readCache<T>(key: string): T | undefined {
  const item = clientCache.get(key);
  if (!item) return undefined;
  if (Date.now() > item.expiresAt) {
    clientCache.delete(key);
    return undefined;
  }
  return item.data as T;
}

function writeCache<T>(key: string, data: T, ttlMs = CLIENT_TTL_MS): void {
  if (clientCache.size > 150) {
    const first = clientCache.keys().next().value;
    if (first) clientCache.delete(first);
  }
  clientCache.set(key, { expiresAt: Date.now() + ttlMs, data });
}

export function clearDramaServiceCache(): void {
  clientCache.clear();
}

export interface DiscoverQueryOptions {
  country?: Country | 'All';
  genre?: Genre | 'All';
  yearRange?: YearRange;
  mood?: MoodId | 'All';
  sortBy?: SortOption;
  page?: number;
  minVoteCount?: number;
  maxVoteCount?: number;
  minVoteAverage?: number;
  originalLanguage?: string;
}

export const dramaService = {
  async checkStatus(signal?: AbortSignal): Promise<TmdbStatusResponse> {
    return tmdbClient.getStatus(signal);
  },

  async discoverDramas(
    options: DiscoverQueryOptions = {},
    signal?: AbortSignal
  ): Promise<PaginatedDramas> {
    const countryIso = mapCountryToIsoCode(options.country ?? 'All');
    const dateRange = mapYearRangeToDates(options.yearRange ?? 'all');

    let genresParam: string | undefined;
    if (options.genre && options.genre !== 'All') {
      genresParam = GENRE_TO_TMDB_IDS[options.genre];
    } else if (options.mood && options.mood !== 'All') {
      genresParam = MOOD_TO_TMDB_GENRES[options.mood];
    }

    const params: TmdbDiscoverParams = {
      country: countryIso,
      genres: genresParam,
      sortBy: options.sortBy ?? 'popularity.desc',
      page: options.page ?? 1,
      airDateGte: dateRange.airDateGte,
      airDateLte: dateRange.airDateLte,
      originalLanguage: options.originalLanguage,
      minVoteCount:
        options.minVoteCount ??
        (options.sortBy === 'vote_average.desc' ? 40 : undefined),
      maxVoteCount: options.maxVoteCount,
      minVoteAverage: options.minVoteAverage,
    };

    const cacheKey = `discover:${JSON.stringify(params)}`;
    const cached = readCache<PaginatedDramas>(cacheKey);
    if (cached) return cached;

    const raw = await tmdbClient.discoverTv(params, signal);
    const result: PaginatedDramas = {
      dramas: dedupeDramasByTmdbId((raw.results ?? []).map(normalizeTmdbTvSummary)),
      page: raw.page ?? 1,
      totalPages: Math.min(raw.total_pages ?? 1, 500),
      totalResults: raw.total_results ?? 0,
    };

    writeCache(cacheKey, result);
    return result;
  },

  async getPopularKoreanDramas(page = 1, signal?: AbortSignal): Promise<PaginatedDramas> {
    return this.discoverDramas(
      {
        country: 'South Korea',
        sortBy: 'popularity.desc',
        originalLanguage: 'ko',
        page,
      },
      signal
    );
  },

  async getTrendingAsianDramas(page = 1, signal?: AbortSignal): Promise<PaginatedDramas> {
    const cacheKey = `trending:week:${page}`;
    const cached = readCache<PaginatedDramas>(cacheKey);
    if (cached) return cached;

    const raw = await tmdbClient.getTrendingAsianTv('week', page, signal);
    let dramas = dedupeDramasByTmdbId((raw.results ?? []).map(normalizeTmdbTvSummary));

    // If global weekly trending has few Asian titles on page 1, supplement with multi-country Asian discover
    if (dramas.length < 4 && page === 1) {
      const fallbackAsian = await this.discoverDramas(
        { country: 'All', sortBy: 'popularity.desc', page: 1 },
        signal
      );
      dramas = dedupeDramasByTmdbId([...dramas, ...fallbackAsian.dramas]);
    }

    const result: PaginatedDramas = {
      dramas,
      page: raw.page ?? page,
      totalPages: raw.total_pages ?? 1,
      totalResults: dramas.length,
    };
    writeCache(cacheKey, result);
    return result;
  },

  async getHiddenGems(page = 1, signal?: AbortSignal): Promise<PaginatedDramas> {
    return this.discoverDramas(
      {
        country: 'All',
        sortBy: 'vote_average.desc',
        minVoteCount: 25,
        maxVoteCount: 350,
        minVoteAverage: 7.8,
        page,
      },
      signal
    );
  },

  async searchDramas(
    query: string,
    page = 1,
    country: Country | 'All' = 'All',
    signal?: AbortSignal
  ): Promise<PaginatedDramas> {
    const trimmed = query.trim();
    if (!trimmed) {
      return { dramas: [], page: 1, totalPages: 0, totalResults: 0 };
    }
    const countryIso = mapCountryToIsoCode(country);
    const cacheKey = `search:${trimmed.toLowerCase()}:${countryIso}:${page}`;
    const cached = readCache<PaginatedDramas>(cacheKey);
    if (cached) return cached;

    const raw = await tmdbClient.searchTv(trimmed, page, countryIso, signal);
    const dramas = dedupeDramasByTmdbId((raw.results ?? []).map(normalizeTmdbTvSummary));
    const result: PaginatedDramas = {
      dramas,
      page: raw.page ?? page,
      totalPages: raw.total_pages ?? 1,
      totalResults: raw.total_results ?? dramas.length,
    };

    writeCache(cacheKey, result, 2 * 60 * 1000);
    return result;
  },

  async getDramaDetails(tmdbId: number, signal?: AbortSignal): Promise<Drama> {
    const cacheKey = `details:${tmdbId}`;
    const cached = readCache<Drama>(cacheKey);
    if (cached) return cached;

    const raw = await tmdbClient.getTvDetails(tmdbId, signal);
    const normalized = normalizeTmdbTvDetails(raw);
    writeCache(cacheKey, normalized, 10 * 60 * 1000);
    return normalized;
  },

  async getSeasonEpisodes(
    tmdbId: number,
    seasonNumber: number,
    signal?: AbortSignal
  ): Promise<DramaEpisode[]> {
    const cacheKey = `season:${tmdbId}:${seasonNumber}`;
    const cached = readCache<DramaEpisode[]>(cacheKey);
    if (cached) return cached;

    const raw = await tmdbClient.getSeasonDetails(tmdbId, seasonNumber, signal);
    const episodes = normalizeTmdbSeasonEpisodes(raw);
    writeCache(cacheKey, episodes, 10 * 60 * 1000);
    return episodes;
  },
};
