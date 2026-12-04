import { useCallback, useEffect, useRef, useState } from 'react';
import { Drama, DramaEpisode } from '../types/drama';
import { dramaService, extractTmdbIdFromDramaId } from '../services/dramaService';
import { TmdbApiError } from '../services/tmdb';

export interface UseDramaDetailsResult {
  drama: Drama | null;
  isLoading: boolean;
  error: string | null;
  errorCode: string | null;
  activeSeasonNumber: number | null;
  seasonEpisodes: DramaEpisode[];
  isLoadingSeason: boolean;
  seasonError: string | null;
  selectSeason: (seasonNumber: number) => void;
  retry: () => void;
}

export function useDramaDetails(
  dramaId: string | null,
  fallbackDrama?: Drama | null
): UseDramaDetailsResult {
  const tmdbId = dramaId ? extractTmdbIdFromDramaId(dramaId) : null;

  const [drama, setDrama] = useState<Drama | null>(fallbackDrama ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(tmdbId));
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [activeSeasonNumber, setActiveSeasonNumber] = useState<number | null>(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState<DramaEpisode[]>([]);
  const [isLoadingSeason, setIsLoadingSeason] = useState(false);
  const [seasonError, setSeasonError] = useState<string | null>(null);

  const detailAbortRef = useRef<AbortController | null>(null);
  const seasonAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setSeasonEpisodes([]);
    setActiveSeasonNumber(null);
    setSeasonError(null);

    if (!dramaId) {
      setDrama(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (tmdbId === null) {
      // Sample drama record (offline preview mode)
      setDrama(fallbackDrama ?? null);
      setIsLoading(false);
      setError(null);
      return;
    }

    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;

    if (fallbackDrama) {
      setDrama(fallbackDrama);
    }
    setIsLoading(true);
    setError(null);
    setErrorCode(null);

    dramaService
      .getDramaDetails(tmdbId, controller.signal)
      .then((fullDrama) => {
        if (controller.signal.aborted) return;
        setDrama(fullDrama);
        // Auto-select Season 1 (or first regular season) if available
        const regularSeason =
          fullDrama.seasonsList?.find((s) => s.seasonNumber >= 1) ??
          fullDrama.seasonsList?.[0];
        if (regularSeason) {
          setActiveSeasonNumber(regularSeason.seasonNumber);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof TmdbApiError) {
          setError(err.message);
          setErrorCode(err.code);
        } else {
          setError('Could not load drama details from TMDB.');
          setErrorCode('DETAILS_ERROR');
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
  }, [dramaId, tmdbId, fallbackDrama, reloadTick]);

  // Fetch season episode list on demand whenever activeSeasonNumber changes
  useEffect(() => {
    if (tmdbId === null || activeSeasonNumber === null) {
      return;
    }

    seasonAbortRef.current?.abort();
    const controller = new AbortController();
    seasonAbortRef.current = controller;

    setIsLoadingSeason(true);
    setSeasonError(null);

    dramaService
      .getSeasonEpisodes(tmdbId, activeSeasonNumber, controller.signal)
      .then((episodes) => {
        if (controller.signal.aborted) return;
        setSeasonEpisodes(episodes);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setSeasonError(
          err instanceof TmdbApiError
            ? err.message
            : 'Could not load episodes for this season.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingSeason(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [tmdbId, activeSeasonNumber]);

  const selectSeason = useCallback((seasonNumber: number) => {
    setActiveSeasonNumber(seasonNumber);
  }, []);

  const retry = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return {
    drama,
    isLoading,
    error,
    errorCode,
    activeSeasonNumber,
    seasonEpisodes,
    isLoadingSeason,
    seasonError,
    selectSeason,
    retry,
  };
}
