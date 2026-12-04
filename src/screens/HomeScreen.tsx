import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Check, ChevronRight, Heart, Star } from 'lucide-react';
import { MOOD_DEFINITIONS } from '../data/sampleDramas';
import {
  Country,
  Drama,
  MoodId,
  UserDramaEntry,
  UserProfile,
  WatchStatus,
} from '../types/drama';
import { dramaService, dedupeDramasByTmdbId } from '../services/dramaService';
import { TmdbApiError } from '../services/tmdb';
import { getRecommendedDramas, getSimilarDramas } from '../utils/dramaLogic';
import { BlossomEmblem, DramaPosterArt, RibbonFlourish } from '../components/BloomMotifs';
import { DramaCard } from '../components/DramaCard';
import { MoodCard } from '../components/MoodCard';
import { SearchBar } from '../components/SearchBar';
import { ErrorState, LoadingGridSkeleton } from '../components/StateViews';
import { TmdbSetupNotice } from '../components/TmdbAttribution';

interface HomeScreenProps {
  tmdbConfigured: boolean;
  isCheckingTmdb: boolean;
  useSamplePreview: boolean;
  sampleDramas: Drama[];
  savedDramas: Record<string, Drama>;
  entries: Record<string, UserDramaEntry>;
  profile: UserProfile;
  onRegisterDramas: (items: Drama[]) => void;
  onRetryTmdbStatus: () => void;
  onEnableSamplePreview: () => void;
  onSelectDrama: (drama: Drama) => void;
  onToggleFavourite: (drama: Drama) => void;
  onSetStatus: (drama: Drama, status: WatchStatus) => void;
  onIncrementEpisode: (drama: Drama) => void;
  onSearchSubmit: (query: string) => void;
  onSelectMood: (moodId: MoodId) => void;
  onOpenExplore: (options?: { country?: Country; focusMoods?: boolean }) => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HomeScreen({
  tmdbConfigured,
  isCheckingTmdb,
  useSamplePreview,
  sampleDramas,
  savedDramas,
  entries,
  profile,
  onRegisterDramas,
  onRetryTmdbStatus,
  onEnableSamplePreview,
  onSelectDrama,
  onToggleFavourite,
  onSetStatus,
  onIncrementEpisode,
  onSearchSubmit,
  onSelectMood,
  onOpenExplore,
}: HomeScreenProps) {
  const [searchInput, setSearchInput] = useState('');
  const [koreanPopular, setKoreanPopular] = useState<Drama[]>([]);
  const [trendingAsian, setTrendingAsian] = useState<Drama[]>([]);
  const [hiddenGemsLive, setHiddenGemsLive] = useState<Drama[]>([]);
  const [recommendedLive, setRecommendedLive] = useState<Drama[]>([]);
  const [isLoadingFeeds, setIsLoadingFeeds] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const primaryPrefCountry = profile.preferredCountries.find((c) => c !== 'South Korea') ?? 'China';
  const primaryPrefGenre = profile.favouriteGenres[0] ?? 'All';

  useEffect(() => {
    if (!tmdbConfigured) return;

    const controller = new AbortController();
    setIsLoadingFeeds(true);
    setFeedError(null);

    Promise.all([
      dramaService.getPopularKoreanDramas(1, controller.signal),
      dramaService.getTrendingAsianDramas(1, controller.signal),
      dramaService.discoverDramas(
        {
          country: primaryPrefCountry,
          genre: primaryPrefGenre,
          sortBy: 'popularity.desc',
          page: 1,
        },
        controller.signal
      ),
      dramaService.getHiddenGems(1, controller.signal),
    ])
      .then(([krRes, trendRes, prefRes, gemRes]) => {
        if (controller.signal.aborted) return;
        const krList = krRes.dramas;
        const trendList = trendRes.dramas;
        const gemList = gemRes.dramas;
        // Blend preferred country picks with K-drama picks for personalized recommendations
        const recPool = dedupeDramasByTmdbId([
          ...krList.slice(1, 5),
          ...prefRes.dramas.slice(0, 6),
        ]);

        setKoreanPopular(krList);
        setTrendingAsian(trendList);
        setRecommendedLive(recPool);
        setHiddenGemsLive(gemList);
        onRegisterDramas([...krList, ...trendList, ...prefRes.dramas, ...gemList]);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setFeedError(
          err instanceof TmdbApiError
            ? err.message
            : 'Could not load Asian dramas from TMDB right now.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingFeeds(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [tmdbConfigured, primaryPrefCountry, primaryPrefGenre, reloadTick, onRegisterDramas]);

  const showLiveTmdb = tmdbConfigured;
  const showSampleFallback = !tmdbConfigured && useSamplePreview;

  const activePool = useMemo(() => {
    if (showLiveTmdb) {
      return dedupeDramasByTmdbId([
        ...koreanPopular,
        ...trendingAsian,
        ...recommendedLive,
        ...hiddenGemsLive,
        ...Object.values(savedDramas),
      ]);
    }
    if (showSampleFallback) {
      return dedupeDramasByTmdbId([...sampleDramas, ...Object.values(savedDramas)]);
    }
    return Object.values(savedDramas);
  }, [
    showLiveTmdb,
    showSampleFallback,
    koreanPopular,
    trendingAsian,
    recommendedLive,
    hiddenGemsLive,
    sampleDramas,
    savedDramas,
  ]);

  const featuredDrama = useMemo(() => {
    if (showLiveTmdb) {
      return (
        koreanPopular.find((d) => Boolean(d.backdropImage)) ??
        koreanPopular[0] ??
        trendingAsian[0] ??
        null
      );
    }
    if (showSampleFallback) {
      return sampleDramas.find((d) => d.isFeatured) ?? sampleDramas[0] ?? null;
    }
    return null;
  }, [showLiveTmdb, showSampleFallback, koreanPopular, trendingAsian, sampleDramas]);

  const continueWatching = useMemo(
    () => activePool.filter((d) => entries[d.id]?.status === 'watching'),
    [activePool, entries]
  );

  const popularKoreanSection = useMemo(() => {
    if (showLiveTmdb) {
      return koreanPopular.filter((d) => d.id !== featuredDrama?.id).slice(0, 4);
    }
    if (showSampleFallback) {
      return sampleDramas
        .filter((d) => d.country === 'South Korea' && d.id !== featuredDrama?.id)
        .slice(0, 4);
    }
    return [];
  }, [showLiveTmdb, showSampleFallback, koreanPopular, sampleDramas, featuredDrama]);

  const recommended = useMemo(() => {
    if (showLiveTmdb) {
      return getRecommendedDramas(recommendedLive, profile, entries, 4);
    }
    if (showSampleFallback) {
      return getRecommendedDramas(sampleDramas, profile, entries, 4);
    }
    return [];
  }, [showLiveTmdb, showSampleFallback, recommendedLive, sampleDramas, profile, entries]);

  const anchorCompletedDrama = useMemo(() => {
    const completed = activePool.filter((d) => entries[d.id]?.status === 'completed');
    const koreanCompleted = completed.find((d) => d.country === 'South Korea');
    return koreanCompleted ?? completed[0] ?? null;
  }, [activePool, entries]);

  const becauseYouWatched = useMemo(
    () => (anchorCompletedDrama ? getSimilarDramas(anchorCompletedDrama, activePool, 4) : []),
    [anchorCompletedDrama, activePool]
  );

  const trendingDramas = useMemo(() => {
    if (showLiveTmdb) {
      return trendingAsian.filter((d) => d.id !== featuredDrama?.id).slice(0, 4);
    }
    if (showSampleFallback) {
      return sampleDramas.filter((d) => d.isTrending && d.id !== featuredDrama?.id).slice(0, 4);
    }
    return [];
  }, [showLiveTmdb, showSampleFallback, trendingAsian, sampleDramas, featuredDrama]);

  const hiddenGems = useMemo(() => {
    if (showLiveTmdb) {
      return hiddenGemsLive.slice(0, 4);
    }
    if (showSampleFallback) {
      return sampleDramas.filter((d) => d.isHiddenGem).slice(0, 4);
    }
    return [];
  }, [showLiveTmdb, showSampleFallback, hiddenGemsLive, sampleDramas]);

  const moodCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const mood of MOOD_DEFINITIONS) {
      counts[mood.id] = activePool.filter((d) =>
        mood.id === 'happy-ending' ? d.happyEnding : d.moods.includes(mood.id)
      ).length;
    }
    return counts;
  }, [activePool]);

  const featuredEntry = featuredDrama ? entries[featuredDrama.id] : undefined;
  const firstName = profile.displayName.split(' ')[0] || 'Friend';

  return (
    <div className="space-y-12 pb-6">
      {/* Welcome Greeting + Search Bar */}
      <section aria-label="Welcome and search" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 lg:hidden mb-2">
              <BlossomEmblem className="w-5 h-5" />
              <span className="font-display text-base font-semibold text-[#493C43]">
                Dorama Bloom
              </span>
            </div>
            <p className="text-sm font-medium text-[#9E486E]">
              {getTimeGreeting()}, {firstName}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#493C43] tracking-tight text-balance">
              What story will bloom tonight?
            </h1>
          </div>

          <div className="w-full md:max-w-md">
            <SearchBar
              id="home-search-input"
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={() => onSearchSubmit(searchInput)}
              placeholder="Search K-dramas, C-dramas, J-dramas, Thai dramas..."
            />
          </div>
        </div>
      </section>

      {/* Honest TMDB Setup Banner when credentials are not configured yet */}
      {!isCheckingTmdb && !tmdbConfigured && (
        <TmdbSetupNotice
          onRetryConnection={onRetryTmdbStatus}
          onEnableSamplePreview={onEnableSamplePreview}
          isUsingSamplePreview={useSamplePreview}
        />
      )}

      {/* Loading State while checking TMDB or fetching initial live feeds */}
      {(isCheckingTmdb || (showLiveTmdb && isLoadingFeeds && koreanPopular.length === 0)) && (
        <LoadingGridSkeleton count={8} />
      )}

      {/* Live API Error State */}
      {showLiveTmdb && feedError && !isLoadingFeeds && koreanPopular.length === 0 && (
        <ErrorState
          title="Could not reach the Asian drama catalog"
          message={feedError}
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      )}

      {/* Featured Drama Spotlight */}
      {featuredDrama && (
        <section aria-label="Featured drama spotlight">
          <div className="rounded-3xl bg-white border border-[#E8A6BF]/40 overflow-hidden bloom-shadow grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-9 flex flex-col justify-between order-2 lg:order-1">
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold tracking-wide text-[#9E486E]">
                    Featured TV Series
                  </span>
                  <RibbonFlourish className="w-12 h-3.5" />
                </div>

                <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-[#493C43] leading-tight text-balance">
                  {featuredDrama.title}
                </h2>
                {featuredDrama.nativeTitle && featuredDrama.nativeTitle !== featuredDrama.title && (
                  <p className="mt-1 text-xs text-[#76656E]">{featuredDrama.nativeTitle}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#76656E]">
                  <span className="font-medium text-[#493C43]">
                    {featuredDrama.originCountryLabel ?? featuredDrama.country}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{featuredDrama.year ?? 'TBA'}</span>
                  {featuredDrama.episodes && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{featuredDrama.episodes} Episodes</span>
                    </>
                  )}
                  {featuredDrama.rating !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#493C43] font-semibold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#C66F95] text-[#C66F95]" aria-hidden="true" />
                        {featuredDrama.rating.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-4 text-sm text-[#76656E] leading-relaxed line-clamp-4">
                  {featuredDrama.synopsis ??
                    'Synopsis details are not listed yet on TMDB. Open Details to view seasons and credits.'}
                </p>

                {featuredDrama.genres.length > 0 && (
                  <p className="mt-3 text-xs text-[#9E486E] font-medium">
                    {featuredDrama.genres.join(' · ')}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E8A6BF]/25 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDrama(featuredDrama)}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#9E486E] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#863B5C] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  View Details
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSetStatus(
                      featuredDrama,
                      featuredEntry?.status ? featuredEntry.status : 'want_to_watch'
                    )
                  }
                  className={`min-h-[44px] px-4 py-2.5 rounded-full border text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    featuredEntry?.status
                      ? 'bg-[#F7E1EA] border-[#E8A6BF] text-[#9E486E]'
                      : 'bg-[#FFF9F6] border-[#E8A6BF]/50 text-[#493C43] hover:border-[#C66F95]'
                  }`}
                >
                  {featuredEntry?.status ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      In My List
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      Add to List
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavourite(featuredDrama)}
                  aria-pressed={Boolean(featuredEntry?.isFavourite)}
                  aria-label={
                    featuredEntry?.isFavourite
                      ? `Remove ${featuredDrama.title} from favourites`
                      : `Add ${featuredDrama.title} to favourites`
                  }
                  className={`min-h-[44px] min-w-[44px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    featuredEntry?.isFavourite
                      ? 'bg-[#9E486E] border-[#9E486E] text-white'
                      : 'bg-[#FFF9F6] border-[#E8A6BF]/50 text-[#493C43] hover:text-[#9E486E]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${featuredEntry?.isFavourite ? 'fill-current' : ''}`}
                  />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 relative min-h-[240px] sm:min-h-[320px] lg:min-h-[380px] order-1 lg:order-2">
              <DramaPosterArt
                drama={featuredDrama}
                variant="backdrop"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#493C43]/35 via-transparent to-transparent lg:bg-gradient-to-r lg:from-white/15 lg:via-transparent lg:to-transparent"
              />
            </div>
          </div>
        </section>
      )}

      {/* Continue Watching */}
      {continueWatching.length > 0 && (
        <section aria-label="Continue watching" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                Continue Watching
              </h2>
              <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                Pick up right where your last episode faded out.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {continueWatching.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
                onIncrementEpisode={() => onIncrementEpisode(drama)}
                showProgress
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Korean Dramas (Prioritized on Home) */}
      {popularKoreanSection.length > 0 && (
        <section aria-label="Popular Korean dramas" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                Popular Korean Dramas
              </h2>
              <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                Most talked-about K-dramas currently captivating viewers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExplore({ country: 'South Korea' })}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer"
            >
              More K-Dramas
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {popularKoreanSection.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recommended for You */}
      {recommended.length > 0 && (
        <section aria-label="Recommended for you" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                Recommended for You
              </h2>
              <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                Personalized across your preferred Asian regions and genres.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExplore()}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore All
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {recommended.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Find a Drama by Mood */}
      <section
        aria-label="Find a drama by mood"
        className="rounded-3xl bg-[#F3EEFA]/65 border border-[#E9E1F5] p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Find a Drama by Mood
            </h2>
            <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
              Match tonight&rsquo;s series to your exact craving — from soft fluff to palace lanterns.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenExplore({ focusMoods: true })}
            className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            All 12 Moods
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {MOOD_DEFINITIONS.slice(0, 6).map((mood) => (
            <MoodCard
              key={mood.id}
              mood={mood}
              count={moodCounts[mood.id] ?? 0}
              compact
              onSelect={onSelectMood}
            />
          ))}
        </div>
      </section>

      {/* Because You Watched... */}
      {anchorCompletedDrama && becauseYouWatched.length > 0 && (
        <section aria-label="Because you watched" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#9E486E]">Because you watched</p>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                {anchorCompletedDrama.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectDrama(anchorCompletedDrama)}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Revisit Title
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {becauseYouWatched.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending Asian Dramas */}
      {trendingDramas.length > 0 && (
        <section aria-label="Trending Asian dramas" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                Trending Asian Dramas
              </h2>
              <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                Rising TV series across Korea, China, Japan, Thailand, Taiwan, and more.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExplore()}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore All
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {trendingDramas.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Hidden Gems */}
      {hiddenGems.length > 0 && (
        <section aria-label="Hidden gems" className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#493C43]">
                Hidden Gems
              </h2>
              <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
                Critically loved Asian TV series waiting to be discovered.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenExplore()}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Catalog
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {hiddenGems.map((drama) => (
              <DramaCard
                key={drama.id}
                drama={drama}
                entry={entries[drama.id]}
                onSelect={() => onSelectDrama(drama)}
                onToggleFavourite={() => onToggleFavourite(drama)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
