import { TmdbStatusResponse } from '../types/drama';

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export type TmdbImageSize =
  | 'w185'
  | 'w342'
  | 'w500'
  | 'w780'
  | 'w1280'
  | 'original';

export interface TmdbTvListItem {
  id: number;
  name: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  origin_country?: string[];
  original_language?: string;
  genre_ids?: number[];
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
}

export interface TmdbPaginatedResponse<T> {
  page: number;
  total_pages: number;
  total_results: number;
  results: T[];
}

export interface TmdbTvSeasonRaw {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  air_date?: string | null;
  overview?: string;
  poster_path?: string | null;
}

export interface TmdbTvEpisodeRaw {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview?: string;
  air_date?: string | null;
  runtime?: number | null;
  vote_average?: number;
  still_path?: string | null;
}

export interface TmdbTvSeasonDetailRaw extends TmdbTvSeasonRaw {
  episodes?: TmdbTvEpisodeRaw[];
}

export interface TmdbTvDetailsRaw extends TmdbTvListItem {
  status?: string;
  number_of_episodes?: number;
  number_of_seasons?: number;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  networks?: { id: number; name: string }[];
  seasons?: TmdbTvSeasonRaw[];
  credits?: {
    cast?: {
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
      order?: number;
    }[];
    crew?: {
      id: number;
      name: string;
      job?: string;
      department?: string;
    }[];
  };
  images?: {
    backdrops?: { file_path: string }[];
    posters?: { file_path: string }[];
  };
  external_ids?: {
    imdb_id?: string | null;
    wikidata_id?: string | null;
    instagram_id?: string | null;
    twitter_id?: string | null;
  };
  recommendations?: TmdbPaginatedResponse<TmdbTvListItem>;
}

export interface TmdbDiscoverParams {
  country?: string;
  genres?: string;
  sortBy?: string;
  page?: number;
  airDateGte?: string;
  airDateLte?: string;
  originalLanguage?: string;
  minVoteCount?: number;
  maxVoteCount?: number;
  minVoteAverage?: number;
}

export class TmdbApiError extends Error {
  status: number;
  code: string;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, code: string, retryAfterSeconds?: number) {
    super(message);
    this.name = 'TmdbApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Safely builds a TMDB CDN image URL, rejecting invalid or non-path values.
 */
export function buildTmdbImageUrl(
  filePath: string | null | undefined,
  size: TmdbImageSize = 'w500'
): string | null {
  if (!filePath || typeof filePath !== 'string') return null;
  const trimmed = filePath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (trimmed.includes('..') || trimmed.includes('\\') || /[\s<>"]/.test(trimmed)) return null;
  return `${TMDB_IMAGE_BASE}/${size}${trimmed}`;
}

async function requestProxy<T>(
  endpoint: string,
  params?: Record<string, string | number | undefined>,
  signal?: AbortSignal
): Promise<T> {
  const query = new URLSearchParams();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        query.set(key, String(value));
      }
    }
  }
  const qs = query.toString();
  const url = qs ? `${endpoint}?${qs}` : endpoint;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    let payload: { error?: string; code?: string; retryAfterSeconds?: number } = {};
    try {
      payload = (await response.json()) as typeof payload;
    } catch {
      // Fall back to HTTP status text
    }
    throw new TmdbApiError(
      payload.error || `Request failed with status ${response.status}`,
      response.status,
      payload.code || 'TMDB_REQUEST_FAILED',
      payload.retryAfterSeconds
    );
  }

  return (await response.json()) as T;
}

export const tmdbClient = {
  getStatus(signal?: AbortSignal): Promise<TmdbStatusResponse> {
    return requestProxy<TmdbStatusResponse>('/api/tmdb/status', undefined, signal);
  },

  discoverTv(
    params: TmdbDiscoverParams,
    signal?: AbortSignal
  ): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
    return requestProxy<TmdbPaginatedResponse<TmdbTvListItem>>(
      '/api/tmdb/discover',
      {
        country: params.country,
        genres: params.genres,
        sortBy: params.sortBy,
        page: params.page,
        airDateGte: params.airDateGte,
        airDateLte: params.airDateLte,
        originalLanguage: params.originalLanguage,
        minVoteCount: params.minVoteCount,
        maxVoteCount: params.maxVoteCount,
        minVoteAverage: params.minVoteAverage,
      },
      signal
    );
  },

  getTrendingAsianTv(
    timeWindow: 'day' | 'week' = 'week',
    page = 1,
    signal?: AbortSignal
  ): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
    return requestProxy<TmdbPaginatedResponse<TmdbTvListItem>>(
      '/api/tmdb/trending',
      { timeWindow, page },
      signal
    );
  },

  searchTv(
    query: string,
    page = 1,
    country?: string,
    signal?: AbortSignal
  ): Promise<TmdbPaginatedResponse<TmdbTvListItem>> {
    return requestProxy<TmdbPaginatedResponse<TmdbTvListItem>>(
      '/api/tmdb/search',
      { q: query, page, country },
      signal
    );
  },

  getTvDetails(tmdbId: number, signal?: AbortSignal): Promise<TmdbTvDetailsRaw> {
    return requestProxy<TmdbTvDetailsRaw>(`/api/tmdb/tv/${tmdbId}`, undefined, signal);
  },

  getSeasonDetails(
    tmdbId: number,
    seasonNumber: number,
    signal?: AbortSignal
  ): Promise<TmdbTvSeasonDetailRaw> {
    return requestProxy<TmdbTvSeasonDetailRaw>(
      `/api/tmdb/tv/${tmdbId}/season/${seasonNumber}`,
      undefined,
      signal
    );
  },

  getEpisodeDetails(
    tmdbId: number,
    seasonNumber: number,
    episodeNumber: number,
    signal?: AbortSignal
  ): Promise<TmdbTvEpisodeRaw> {
    return requestProxy<TmdbTvEpisodeRaw>(
      `/api/tmdb/tv/${tmdbId}/season/${seasonNumber}/episode/${episodeNumber}`,
      undefined,
      signal
    );
  },
};
