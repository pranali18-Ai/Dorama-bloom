import { useCallback, useEffect, useRef, useState } from 'react';
import { Country, Drama, Genre, MoodId, SortOption, YearRange } from '../types/drama';
import { dedupeDramasByTmdbId, dramaService } from '../services/dramaService';
import { TmdbApiError } from '../services/tmdb';

export interface UseDramasOptions {
  enabled?: boolean;
  country?: Country | 'All';
  genre?: Genre | 'All';
  yearRange?: YearRange;
  mood?: MoodId | 'All';
  sortBy?: SortOption;
}

export interface UseDramasResult {
  dramas: Drama[];
  page: number;
  totalPages: number;
  totalResults: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  errorCode: string | null;
  loadMore: () => Promise<void>;
  retry: () => void;
}

export function useDramas(options: UseDramasOptions = {}): UseDramasResult {
  const {
    enabled = true,
    country = 'All',
    genre = 'All',
    yearRange = 'all',
    mood = 'All',
    sortBy = 'popularity.desc',
  } = options;

  const [dramas, setDramas] = useState<Drama[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);
    setErrorCode(null);

    dramaService
      .discoverDramas(
        { country, genre, yearRange, mood, sortBy, page: 1 },
        controller.signal
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setDramas(res.dramas);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof TmdbApiError) {
          setError(err.message);
          setErrorCode(err.code);
        } else if (err instanceof Error) {
          setError(err.message);
          setErrorCode('NETWORK_ERROR');
        } else {
          setError('Unable to fetch dramas from TMDB.');
          setErrorCode('UNKNOWN_ERROR');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [enabled, country, genre, yearRange, mood, sortBy, reloadTick]);

  const loadMore = useCallback(async () => {
    if (!enabled || isLoading || isLoadingMore || page >= totalPages) {
      return;
    }

    const nextPage = page + 1;
    setIsLoadingMore(true);
    setError(null);
    setErrorCode(null);

    try {
      const res = await dramaService.discoverDramas({
        country,
        genre,
        yearRange,
        mood,
        sortBy,
        page: nextPage,
      });
      setDramas((prev) => dedupeDramasByTmdbId([...prev, ...res.dramas]));
      setPage(res.page);
      setTotalPages(res.totalPages);
      setTotalResults(res.totalResults);
    } catch (err: unknown) {
      if (err instanceof TmdbApiError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError('Could not load the next page of dramas.');
        setErrorCode('NETWORK_ERROR');
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [enabled, isLoading, isLoadingMore, page, totalPages, country, genre, yearRange, mood, sortBy]);

  const retry = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return {
    dramas,
    page,
    totalPages,
    totalResults,
    hasMore: page < totalPages,
    isLoading,
    isLoadingMore,
    error,
    errorCode,
    loadMore,
    retry,
  };
}
