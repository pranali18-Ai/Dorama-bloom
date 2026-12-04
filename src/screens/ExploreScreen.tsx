import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  ALL_GENRES,
  ALL_TROPES,
  MOOD_DEFINITIONS,
  SUPPORTED_COUNTRIES,
} from '../data/sampleDramas';
import {
  Drama,
  ExploreFilters,
  Genre,
  MoodId,
  SortOption,
  Trope,
  UserDramaEntry,
  YearRange,
} from '../types/drama';
import { useDramas } from '../hooks/useDramas';
import { useDramaSearch } from '../hooks/useDramaSearch';
import { filterDramas } from '../utils/dramaLogic';
import { FilterChip } from '../components/FilterChip';
import { MoodCard } from '../components/MoodCard';
import { PosterGrid } from '../components/PosterGrid';
import { SearchBar } from '../components/SearchBar';
import { TmdbSetupNotice } from '../components/TmdbAttribution';

interface ExploreScreenProps {
  tmdbConfigured: boolean;
  useSamplePreview: boolean;
  sampleDramas: Drama[];
  entries: Record<string, UserDramaEntry>;
  filters: ExploreFilters;
  initialMoodsOpen?: boolean;
  onRegisterDramas: (items: Drama[]) => void;
  onRetryTmdbStatus: () => void;
  onEnableSamplePreview: () => void;
  onUpdateFilters: (next: Partial<ExploreFilters>) => void;
  onResetFilters: () => void;
  onSelectDrama: (drama: Drama) => void;
  onToggleFavourite: (drama: Drama) => void;
}

const YEAR_OPTIONS: { value: YearRange; label: string }[] = [
  { value: 'all', label: 'All Years' },
  { value: '2024-2026', label: '2024 – 2026' },
  { value: '2020-2023', label: '2020 – 2023' },
  { value: '2016-2019', label: '2016 – 2019' },
  { value: 'classic', label: 'Classic (Pre-2016)' },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'first_air_date.desc', label: 'Newest Releases' },
];

export function ExploreScreen({
  tmdbConfigured,
  useSamplePreview,
  sampleDramas,
  entries,
  filters,
  initialMoodsOpen = false,
  onRegisterDramas,
  onRetryTmdbStatus,
  onEnableSamplePreview,
  onUpdateFilters,
  onResetFilters,
  onSelectDrama,
  onToggleFavourite,
}: ExploreScreenProps) {
  const [showMoodBoard, setShowMoodBoard] = useState(
    initialMoodsOpen || filters.mood !== 'All'
  );

  const isSearchMode = filters.query.trim().length > 0;
  const sortBy: SortOption = filters.sortBy ?? 'popularity.desc';

  // Live TMDB Discover hook (disabled when searching by title or TMDB is unconfigured)
  const discoverHook = useDramas({
    enabled: tmdbConfigured && !isSearchMode,
    country: filters.country,
    genre: filters.genre,
    yearRange: filters.yearRange,
    mood: filters.mood,
    sortBy,
  });

  // Live TMDB Search hook (active only when query is non-empty and TMDB is configured)
  const searchHook = useDramaSearch(
    filters.query,
    filters.country,
    tmdbConfigured && isSearchMode
  );

  // Register newly fetched TMDB dramas in App cache for instant Drama Details / My List rendering
  useEffect(() => {
    if (discoverHook.dramas.length > 0) {
      onRegisterDramas(discoverHook.dramas);
    }
  }, [discoverHook.dramas, onRegisterDramas]);

  useEffect(() => {
    if (searchHook.results.length > 0) {
      onRegisterDramas(searchHook.results);
    }
  }, [searchHook.results, onRegisterDramas]);

  // Offline sample preview filtering (only when TMDB is unconfigured and user opted in)
  const sampleFiltered = useMemo(() => {
    if (tmdbConfigured || !useSamplePreview) return [];
    const list = filterDramas(sampleDramas, filters);
    if (sortBy === 'vote_average.desc') {
      return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    if (sortBy === 'first_air_date.desc') {
      return [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    }
    return list;
  }, [tmdbConfigured, useSamplePreview, sampleDramas, filters, sortBy]);

  const activeDramas = tmdbConfigured
    ? isSearchMode
      ? searchHook.results
      : discoverHook.dramas
    : sampleFiltered;

  const isLoading = tmdbConfigured
    ? isSearchMode
      ? searchHook.isSearching
      : discoverHook.isLoading
    : false;

  const isLoadingMore = tmdbConfigured
    ? isSearchMode
      ? searchHook.isLoadingMore
      : discoverHook.isLoadingMore
    : false;

  const hasMore = tmdbConfigured
    ? isSearchMode
      ? searchHook.hasMore
      : discoverHook.hasMore
    : false;

  const errorMessage = tmdbConfigured
    ? isSearchMode
      ? searchHook.error
      : discoverHook.error
    : null;

  const totalResults = tmdbConfigured
    ? isSearchMode
      ? searchHook.results.length
      : discoverHook.totalResults
    : sampleFiltered.length;

  const currentPage = tmdbConfigured
    ? isSearchMode
      ? searchHook.page
      : discoverHook.page
    : 1;

  const totalPages = tmdbConfigured
    ? isSearchMode
      ? searchHook.totalPages
      : discoverHook.totalPages
    : 1;

  const handleLoadMore = () => {
    if (!tmdbConfigured) return;
    if (isSearchMode) {
      void searchHook.loadMore();
    } else {
      void discoverHook.loadMore();
    }
  };

  const handleRetry = () => {
    if (isSearchMode) {
      searchHook.retry();
    } else {
      discoverHook.retry();
    }
  };

  const activeMoodObj = useMemo(
    () => MOOD_DEFINITIONS.find((m) => m.id === filters.mood) ?? null,
    [filters.mood]
  );

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.country !== 'All' ||
    filters.genre !== 'All' ||
    filters.yearRange !== 'all' ||
    filters.mood !== 'All' ||
    filters.trope !== 'All';

  const handleToggleMood = (moodId: MoodId) => {
    onUpdateFilters({ mood: filters.mood === moodId ? 'All' : moodId });
  };

  const dramaMap = useMemo(
    () => new Map(activeDramas.map((d) => [d.id, d])),
    [activeDramas]
  );

  return (
    <div className="space-y-8 pb-6">
      {/* Header & Search */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">
              {tmdbConfigured ? 'Live TMDB Asian TV Catalog' : 'Discover across Asia'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#493C43] tracking-tight">
              Explore Dramas
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowMoodBoard((prev) => !prev)}
            aria-expanded={showMoodBoard}
            className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/50 text-sm font-medium text-[#493C43] hover:border-[#C66F95] inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#9E486E]" aria-hidden="true" />
            Mood Discovery (12)
            {showMoodBoard ? (
              <ChevronUp className="w-4 h-4 text-[#76656E]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#76656E]" aria-hidden="true" />
            )}
          </button>
        </div>

        <SearchBar
          id="explore-search-input"
          value={filters.query}
          onChange={(query) => onUpdateFilters({ query })}
          placeholder="Search Asian TV series by title..."
        />
      </section>

      {!tmdbConfigured && (
        <TmdbSetupNotice
          onRetryConnection={onRetryTmdbStatus}
          onEnableSamplePreview={onEnableSamplePreview}
          isUsingSamplePreview={useSamplePreview}
        />
      )}

      {/* Expandable 12-Mood Discovery Board */}
      {showMoodBoard && (
        <section
          aria-label="Mood discovery collection"
          className="rounded-3xl bg-[#F3EEFA]/65 border border-[#E9E1F5] p-5 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#493C43]">
                Mood Discovery
              </h2>
              <p className="text-xs text-[#76656E]">
                Choose a mood card to curate the poster board below.
              </p>
            </div>
            {filters.mood !== 'All' && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ mood: 'All' })}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white text-xs font-medium text-[#9E486E] border border-[#E8A6BF]/50 hover:border-[#C66F95] cursor-pointer whitespace-nowrap"
              >
                Clear mood
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {MOOD_DEFINITIONS.map((mood) => (
              <MoodCard
                key={mood.id}
                mood={mood}
                count={
                  !tmdbConfigured && useSamplePreview
                    ? sampleDramas.filter((d) =>
                        mood.id === 'happy-ending' ? d.happyEnding : d.moods.includes(mood.id)
                      ).length
                    : 0
                }
                active={filters.mood === mood.id}
                compact
                onSelect={handleToggleMood}
              />
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar: Country Chips + Genre, Year, Mood, Sort */}
      <section aria-label="Catalog filters" className="space-y-4">
        <div>
          <p className="text-xs font-medium text-[#76656E] mb-2">Country &amp; Region</p>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <FilterChip
              label="All Countries"
              active={filters.country === 'All'}
              onClick={() => onUpdateFilters({ country: 'All' })}
            />
            {SUPPORTED_COUNTRIES.map((country) => (
              <FilterChip
                key={country}
                label={country}
                active={filters.country === country}
                onClick={() =>
                  onUpdateFilters({
                    country: filters.country === country ? 'All' : country,
                  })
                }
              />
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#76656E] mb-2">Genre</p>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <FilterChip
              label="All Genres"
              active={filters.genre === 'All'}
              onClick={() => onUpdateFilters({ genre: 'All' })}
            />
            {ALL_GENRES.map((genre: Genre) => (
              <FilterChip
                key={genre}
                label={genre}
                active={filters.genre === genre}
                onClick={() =>
                  onUpdateFilters({
                    genre: filters.genre === genre ? 'All' : genre,
                  })
                }
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="filter-year" className="block text-xs font-medium text-[#76656E] mb-1.5">
              Release Year
            </label>
            <select
              id="filter-year"
              value={filters.yearRange}
              onChange={(e) => onUpdateFilters({ yearRange: e.target.value as YearRange })}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none cursor-pointer"
            >
              {YEAR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-medium text-[#76656E] mb-1.5">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              disabled={isSearchMode}
              onChange={(e) => onUpdateFilters({ sortBy: e.target.value as SortOption })}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none cursor-pointer disabled:opacity-50"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-mood" className="block text-xs font-medium text-[#76656E] mb-1.5">
              Mood
            </label>
            <select
              id="filter-mood"
              value={filters.mood}
              onChange={(e) => onUpdateFilters({ mood: e.target.value as MoodId | 'All' })}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none cursor-pointer"
            >
              <option value="All">All Moods</option>
              {MOOD_DEFINITIONS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {!tmdbConfigured && useSamplePreview ? (
            <div>
              <label htmlFor="filter-trope" className="block text-xs font-medium text-[#76656E] mb-1.5">
                Trope
              </label>
              <select
                id="filter-trope"
                value={filters.trope}
                onChange={(e) => onUpdateFilters({ trope: e.target.value as Trope | 'All' })}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] focus:border-[#C66F95] focus:outline-none cursor-pointer"
              >
                <option value="All">All Tropes</option>
                {ALL_TROPES.map((trope) => (
                  <option key={trope} value={trope}>
                    {trope}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="w-full h-11 px-4 rounded-xl bg-[#F7E1EA] hover:bg-[#E8A6BF]/50 text-[#9E486E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        {!tmdbConfigured && useSamplePreview && hasActiveFilters && (
          <div>
            <button
              type="button"
              onClick={onResetFilters}
              className="h-10 px-4 rounded-xl bg-[#F7E1EA] hover:bg-[#E8A6BF]/50 text-[#9E486E] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        )}
      </section>

      {/* Active Mood Banner */}
      {activeMoodObj && (
        <div className="rounded-2xl bg-white border border-[#E8A6BF]/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bloom-shadow">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">Mood Collection</p>
            <h2 className="font-display text-xl font-semibold text-[#493C43]">
              {activeMoodObj.label}
            </h2>
            <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">{activeMoodObj.subtitle}</p>
          </div>
          <p className="text-xs font-medium text-[#76656E] tabular-nums shrink-0">
            Showing {activeDramas.length} loaded
          </p>
        </div>
      )}

      {/* Pinterest-Style Masonry Poster Board */}
      {(tmdbConfigured || useSamplePreview) && (
        <section aria-label="Drama poster gallery" className="space-y-6">
          <div className="flex items-baseline justify-between gap-3 border-t border-[#E8A6BF]/25 pt-6">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#493C43]">
              {isSearchMode
                ? `Search Results for "${filters.query.trim()}"`
                : filters.country !== 'All'
                ? `${filters.country} TV Dramas`
                : 'Asian TV Dramas'}
            </h2>
            <p
              className="text-xs sm:text-sm text-[#76656E] tabular-nums"
              data-testid="explore-result-count"
            >
              {tmdbConfigured && totalResults > activeDramas.length
                ? `${activeDramas.length} of ${totalResults.toLocaleString()} series`
                : `${activeDramas.length} ${activeDramas.length === 1 ? 'drama' : 'dramas'}`}
            </p>
          </div>

          <PosterGrid
            dramas={activeDramas}
            entries={entries}
            onSelectDrama={(id) => {
              const found = dramaMap.get(id);
              if (found) onSelectDrama(found);
            }}
            onToggleFavourite={(id) => {
              const found = dramaMap.get(id);
              if (found) onToggleFavourite(found);
            }}
            layout="masonry"
            isLoading={isLoading}
            error={errorMessage}
            onRetry={handleRetry}
            emptyTitle={
              isSearchMode
                ? `No Asian TV dramas found for "${filters.query.trim()}"`
                : 'No dramas match those filters'
            }
            emptyDescription={
              isSearchMode
                ? 'Try checking the spelling, searching in English, or clearing the country filter.'
                : 'Try broadening your country, genre, or year range to discover more Asian TV series.'
            }
            emptyActionLabel={hasActiveFilters ? 'Clear filters' : undefined}
            onEmptyAction={hasActiveFilters ? onResetFilters : undefined}
          />

          {/* Real TMDB Pagination Control */}
          {tmdbConfigured && hasMore && !isLoading && activeDramas.length > 0 && (
            <div className="pt-2 flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={handleLoadMore}
                className="min-h-[46px] px-7 py-2.5 rounded-full bg-white border border-[#C66F95]/60 text-sm font-medium text-[#9E486E] hover:bg-[#F7E1EA]/60 hover:border-[#9E486E] inline-flex items-center gap-2 bloom-shadow transition-all cursor-pointer disabled:opacity-60"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Loading page {currentPage + 1}...
                  </>
                ) : (
                  <>Load More Dramas</>
                )}
              </button>
              <p className="text-xs text-[#76656E] tabular-nums">
                Page {currentPage} of {totalPages}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
