import { useCallback, useEffect, useRef, useState } from 'react';
import { Country, Drama } from '../types/drama';
import { dedupeDramasByTmdbId, dramaService } from '../services/dramaService';
import { TmdbApiError } from '../services/tmdb';

export interface UseDramaSearchResult {
  results: Drama[];
  page: number;
  totalPages: number;
  totalResults: number;
  hasMore: boolean;
  isSearching: boolean;
  isLoadingMore: boolean;
  error: string | null;
  errorCode: string | null;
  loadMore: () => Promise<void>;
  retry: () => void;
}

export function useDramaSearch(
  query: string,
  country: Country | 'All' = 'All',
  enabled = true
): UseDramaSearchResult {
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const [results, setResults] = useState<Drama[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!enabled || !debouncedQuery) {
      abortRef.current?.abort();
      setResults([]);
      setPage(1);
      setTotalPages(0);
      setTotalResults(0);
      setIsSearching(false);
      setError(null);
      setErrorCode(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsSearching(true);
    setError(null);
    setErrorCode(null);

    dramaService
      .searchDramas(debouncedQuery, 1, country, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setResults(res.dramas);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalResults(res.totalResults);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof TmdbApiError) {
          setError(err.message);
          setErrorCode(err.code);
        } else {
          setError('Search failed. Please try again.');
          setErrorCode('SEARCH_ERROR');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [enabled, debouncedQuery, country, reloadTick]);

  const loadMore = useCallback(async () => {
    if (!enabled || !debouncedQuery || isSearching || isLoadingMore || page >= totalPages) {
      return;
    }

    const nextPage = page + 1;
    setIsLoadingMore(true);
    setError(null);

    try {
      const res = await dramaService.searchDramas(debouncedQuery, nextPage, country);
      setResults((prev) => dedupeDramasByTmdbId([...prev, ...res.dramas]));
      setPage(res.page);
      setTotalPages(res.totalPages);
      setTotalResults(res.totalResults);
    } catch (err: unknown) {
      if (err instanceof TmdbApiError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError('Could not load more search results.');
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [enabled, debouncedQuery, country, isSearching, isLoadingMore, page, totalPages]);

  const retry = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return {
    results,
    page,
    totalPages,
    totalResults,
    hasMore: page < totalPages,
    isSearching,
    isLoadingMore,
    error,
    errorCode,
    loadMore,
    retry,
  };
}
