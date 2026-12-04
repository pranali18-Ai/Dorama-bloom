import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Heart,
  ListPlus,
  Loader2,
  Minus,
  Plus,
  Star,
  Trash2,
  Tv,
} from 'lucide-react';
import { MOOD_DEFINITIONS } from '../data/sampleDramas';
import {
  CustomList,
  Drama,
  MoodId,
  Trope,
  UserDramaEntry,
  WatchStatus,
} from '../types/drama';
import { useDramaDetails } from '../hooks/useDramaDetails';
import { getSimilarDramas } from '../utils/dramaLogic';
import { DramaPosterArt } from '../components/BloomMotifs';
import { DramaCard } from '../components/DramaCard';
import { ErrorState } from '../components/StateViews';

interface DramaDetailsScreenProps {
  dramaId: string;
  initialDrama: Drama | null;
  allKnownDramas: Drama[];
  entry?: UserDramaEntry;
  entries: Record<string, UserDramaEntry>;
  customLists: CustomList[];
  hideSpoilersByDefault: boolean;
  onBack: () => void;
  onSetStatus: (drama: Drama, status: WatchStatus | undefined) => void;
  onToggleFavourite: (drama: Drama) => void;
  onSetEpisodes: (drama: Drama, episodesWatched: number) => void;
  onSetUserRating: (drama: Drama, rating: number) => void;
  onToggleCustomListMembership: (listId: string, drama: Drama) => void;
  onCreateCustomList: (name: string, description: string, initialDrama?: Drama) => void;
  onSelectDrama: (drama: Drama) => void;
  onExploreMood: (moodId: MoodId) => void;
  onExploreTrope: (trope: Trope) => void;
}

const STATUS_OPTIONS: { value: WatchStatus; label: string }[] = [
  { value: 'want_to_watch', label: 'Want to Watch' },
  { value: 'watching', label: 'Currently Watching' },
  { value: 'completed', label: 'Completed' },
  { value: 'dropped', label: 'Dropped' },
];

export function DramaDetailsScreen({
  dramaId,
  initialDrama,
  allKnownDramas,
  entry,
  entries,
  customLists,
  hideSpoilersByDefault,
  onBack,
  onSetStatus,
  onToggleFavourite,
  onSetEpisodes,
  onSetUserRating,
  onToggleCustomListMembership,
  onCreateCustomList,
  onSelectDrama,
  onExploreMood,
  onExploreTrope,
}: DramaDetailsScreenProps) {
  const {
    drama,
    isLoading,
    error,
    activeSeasonNumber,
    seasonEpisodes,
    isLoadingSeason,
    seasonError,
    selectSeason,
    retry,
  } = useDramaDetails(dramaId, initialDrama);

  const [showListPicker, setShowListPicker] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListError, setNewListError] = useState('');
  const [spoilerRevealed, setSpoilerRevealed] = useState(!hideSpoilersByDefault);
  const [failedCastImages, setFailedCastImages] = useState<Record<string, boolean>>({});

  const similarDramas = useMemo(() => {
    if (!drama) return [];
    if (drama.recommendations && drama.recommendations.length > 0) {
      return drama.recommendations.slice(0, 4);
    }
    return getSimilarDramas(drama, allKnownDramas, 4);
  }, [drama, allKnownDramas]);

  const dramaMoodLabels = useMemo(() => {
    if (!drama) return [];
    return drama.moods
      .map((id) => MOOD_DEFINITIONS.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [drama]);

  if (!drama && isLoading) {
    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/45 text-sm font-medium text-[#493C43] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#9E486E]" aria-hidden="true" />
          Back
        </button>
        <div className="rounded-3xl bg-white border border-[#E8A6BF]/35 p-10 flex flex-col items-center justify-center gap-3 text-center bloom-shadow">
          <Loader2 className="w-7 h-7 text-[#9E486E] animate-spin" aria-hidden="true" />
          <p className="text-sm text-[#76656E]">Loading TV series details from TMDB...</p>
        </div>
      </div>
    );
  }

  if (!drama && error) {
    return (
      <div className="space-y-6 pb-8">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/45 text-sm font-medium text-[#493C43] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#9E486E]" aria-hidden="true" />
          Back
        </button>
        <ErrorState title="Could not load drama details" message={error} onRetry={retry} />
      </div>
    );
  }

  if (!drama) {
    return null;
  }

  const isFavourite = Boolean(entry?.isFavourite);
  const currentStatus = entry?.status;
  const episodesWatched = entry?.episodesWatched ?? 0;
  const userRating = entry?.userRating ?? 0;
  const maxEpisodes = drama.episodes;

  const genreDisplayList =
    drama.rawGenres && drama.rawGenres.length > 0 ? drama.rawGenres : drama.genres;

  const handleCreateInlineList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) {
      setNewListError('Please enter a list name.');
      return;
    }
    onCreateCustomList(trimmed, `Curated around ${drama.title}`, drama);
    setNewListName('');
    setNewListError('');
  };

  return (
    <div className="space-y-10 pb-8">
      {/* Top Back Action */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/45 text-sm font-medium text-[#493C43] hover:border-[#C66F95] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#9E486E]" aria-hidden="true" />
          Back
        </button>

        {isLoading && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#76656E]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E486E]" aria-hidden="true" />
            Refreshing cast &amp; episodes...
          </span>
        )}
      </div>

      {error && (
        <ErrorState
          title="Some TMDB details could not be refreshed"
          message={error}
          onRetry={retry}
        />
      )}

      {/* Hero Backdrop + Poster + Primary Metadata */}
      <section className="rounded-3xl bg-white border border-[#E8A6BF]/40 overflow-hidden bloom-shadow">
        {/* Backdrop */}
        <div className="relative h-52 sm:h-68 lg:h-76 w-full overflow-hidden">
          <DramaPosterArt drama={drama} variant="backdrop" hideTitle className="w-full h-full object-cover" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#493C43]/75 via-[#493C43]/25 to-transparent"
          />
          {drama.rating !== null && (
            <div className="absolute bottom-4 right-6 sm:right-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#493C43]/70 backdrop-blur-sm px-3.5 py-1.5 text-white font-semibold text-sm tabular-nums">
                <Star className="w-4 h-4 fill-[#E8A6BF] text-[#E8A6BF]" aria-hidden="true" />
                {drama.rating.toFixed(1)}
                {drama.voteCount ? (
                  <span className="text-xs font-normal text-white/80">
                    ({drama.voteCount.toLocaleString()})
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Floating Poster Column */}
          <div className="lg:col-span-4 xl:col-span-3 -mt-20 sm:-mt-24 lg:-mt-28 relative z-10">
            <div className="w-40 sm:w-48 lg:w-full max-w-[240px] aspect-[3/4] rounded-2xl overflow-hidden border-4 border-white bloom-shadow bg-white">
              <DramaPosterArt drama={drama} variant="poster" />
            </div>

            {/* Real Metadata Stats (never fabricated when TMDB omits a value) */}
            <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#FFF9F6] p-3 border border-[#E8A6BF]/25">
                <dt className="text-[#76656E]">Episodes</dt>
                <dd className="mt-0.5 font-semibold text-[#493C43] tabular-nums">
                  {drama.episodes !== null ? `${drama.episodes} eps` : 'Not listed'}
                </dd>
              </div>
              <div className="rounded-xl bg-[#FFF9F6] p-3 border border-[#E8A6BF]/25">
                <dt className="text-[#76656E]">Seasons</dt>
                <dd className="mt-0.5 font-semibold text-[#493C43] tabular-nums">
                  {drama.seasons !== null
                    ? `${drama.seasons} ${drama.seasons === 1 ? 'Season' : 'Seasons'}`
                    : 'Not listed'}
                </dd>
              </div>
              <div className="rounded-xl bg-[#FFF9F6] p-3 border border-[#E8A6BF]/25">
                <dt className="text-[#76656E]">First Aired</dt>
                <dd className="mt-0.5 font-semibold text-[#493C43] tabular-nums">
                  {drama.firstAirDate ?? (drama.year ? String(drama.year) : 'TBA')}
                </dd>
              </div>
              <div className="rounded-xl bg-[#FFF9F6] p-3 border border-[#E8A6BF]/25">
                <dt className="text-[#76656E]">Status</dt>
                <dd className="mt-0.5 font-semibold text-[#493C43] truncate">
                  {drama.seriesStatus ?? (drama.runtimeMinutes ? `${drama.runtimeMinutes} min` : 'TV Series')}
                </dd>
              </div>
            </dl>

            {/* External links when available from TMDB */}
            {(drama.tmdbId || drama.externalIds?.imdbId) && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                {drama.tmdbId && (
                  <a
                    href={`https://www.themoviedb.org/tv/${drama.tmdbId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#9E486E] hover:text-[#493C43]"
                  >
                    View on TMDB
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
                {drama.externalIds?.imdbId && /^tt\d+$/.test(drama.externalIds.imdbId) && (
                  <a
                    href={`https://www.imdb.com/title/${drama.externalIds.imdbId}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#9E486E] hover:text-[#493C43]"
                  >
                    IMDb
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Right Detail Column */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#9E486E] flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                  TV Series
                </span>
                <span aria-hidden="true">·</span>
                <span>{drama.originCountryLabel ?? drama.country}</span>
                {drama.network && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{drama.network}</span>
                  </>
                )}
                {drama.nativeTitle && drama.nativeTitle !== drama.title && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{drama.nativeTitle}</span>
                  </>
                )}
              </p>

              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#493C43] leading-tight text-balance">
                {drama.title}
              </h1>

              <p className="mt-2 text-sm text-[#76656E]">
                {genreDisplayList.length > 0 ? genreDisplayList.join(' · ') : 'Asian Television Drama'}
                {drama.runtimeMinutes ? ` · ${drama.runtimeMinutes} min / ep` : ''}
                {drama.happyEnding ? ' · Happy Ending' : ''}
              </p>
            </div>

            {/* Interactive Tracking Controls */}
            <div className="rounded-2xl bg-[#FFF9F6] border border-[#E8A6BF]/35 p-5 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#493C43]">Watch Status</span>
                  {currentStatus && (
                    <button
                      type="button"
                      onClick={() => onSetStatus(drama, undefined)}
                      className="text-xs text-[#76656E] hover:text-[#9E486E] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove from list
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = currentStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onSetStatus(drama, opt.value)}
                        aria-pressed={active}
                        className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer border whitespace-nowrap ${
                          active
                            ? 'bg-[#9E486E] text-white border-[#9E486E] shadow-sm'
                            : 'bg-white text-[#493C43] border-[#E8A6BF]/45 hover:border-[#C66F95]'
                        }`}
                      >
                        {active ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5 text-[#C66F95]" aria-hidden="true" />
                        )}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8A6BF]/25 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onToggleFavourite(drama)}
                  aria-pressed={isFavourite}
                  className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
                    isFavourite
                      ? 'bg-[#9E486E] border-[#9E486E] text-white'
                      : 'bg-white border-[#E8A6BF]/50 text-[#493C43] hover:border-[#C66F95]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} aria-hidden="true" />
                  {isFavourite ? 'Favourited' : 'Add to Favourites'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowListPicker((prev) => !prev)}
                  aria-expanded={showListPicker}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#E8A6BF]/50 text-sm font-medium text-[#493C43] hover:border-[#C66F95] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ListPlus className="w-4 h-4 text-[#9E486E]" aria-hidden="true" />
                  Custom Lists
                </button>

                <div className="flex items-center gap-2 sm:ml-auto">
                  <span className="text-xs font-medium text-[#76656E]">Your Rating:</span>
                  <div
                    role="group"
                    aria-label="Rate this drama out of 5 stars"
                    className="flex items-center gap-0.5"
                  >
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const filled = starValue <= userRating;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => onSetUserRating(drama, starValue)}
                          aria-label={`Rate ${starValue} out of 5 stars`}
                          aria-pressed={filled}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#F7E1EA]/70 transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              filled ? 'fill-[#C66F95] text-[#C66F95]' : 'text-[#D6BDC7]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Episode Progress Stepper */}
              <div className="pt-4 border-t border-[#E8A6BF]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#493C43]">Episode Progress</p>
                  <p className="text-xs text-[#76656E] tabular-nums">
                    {maxEpisodes !== null
                      ? `${episodesWatched} of ${maxEpisodes} episodes watched`
                      : `${episodesWatched} episodes watched`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={episodesWatched <= 0}
                    onClick={() => onSetEpisodes(drama, Math.max(0, episodesWatched - 1))}
                    aria-label="Decrease watched episodes"
                    className="min-w-[42px] min-h-[42px] rounded-xl bg-white border border-[#E8A6BF]/45 flex items-center justify-center text-[#493C43] hover:border-[#C66F95] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <span className="min-w-[76px] text-center text-sm font-semibold text-[#493C43] tabular-nums">
                    {maxEpisodes !== null
                      ? `Ep ${episodesWatched} / ${maxEpisodes}`
                      : `Ep ${episodesWatched}`}
                  </span>

                  <button
                    type="button"
                    disabled={maxEpisodes !== null && episodesWatched >= maxEpisodes}
                    onClick={() =>
                      onSetEpisodes(
                        drama,
                        maxEpisodes !== null
                          ? Math.min(maxEpisodes, episodesWatched + 1)
                          : episodesWatched + 1
                      )
                    }
                    aria-label="Increase watched episodes"
                    className="min-w-[42px] min-h-[42px] rounded-xl bg-[#9E486E] text-white flex items-center justify-center hover:bg-[#863B5C] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showListPicker && (
                <div className="pt-4 border-t border-[#E8A6BF]/25 space-y-3">
                  <p className="text-xs font-semibold text-[#493C43]">Save to your custom lists</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {customLists.map((list) => {
                      const included = list.dramaIds.includes(drama.id);
                      return (
                        <button
                          key={list.id}
                          type="button"
                          onClick={() => onToggleCustomListMembership(list.id, drama)}
                          aria-pressed={included}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            included
                              ? 'bg-[#F7E1EA]/80 border-[#C66F95] text-[#9E486E] font-medium'
                              : 'bg-white border-[#E8A6BF]/40 text-[#493C43] hover:border-[#C66F95]'
                          }`}
                        >
                          <span className="truncate">{list.name}</span>
                          {included && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  <form onSubmit={handleCreateInlineList} className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor="inline-new-list" className="sr-only">
                      New custom list name
                    </label>
                    <input
                      id="inline-new-list"
                      type="text"
                      value={newListName}
                      onChange={(e) => {
                        setNewListName(e.target.value);
                        if (newListError) setNewListError('');
                      }}
                      placeholder="Create a new custom list..."
                      className="flex-1 h-11 px-3.5 rounded-xl bg-white border border-[#E8A6BF]/45 text-sm text-[#493C43] placeholder:text-[#8E7B85] focus:border-[#C66F95] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 rounded-xl bg-[#9E486E] text-white text-sm font-medium hover:bg-[#863B5C] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Create &amp; Add
                    </button>
                  </form>
                  {newListError && (
                    <p role="alert" className="text-xs text-[#9E486E] font-medium">
                      {newListError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Synopsis */}
            <div className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#493C43]">Synopsis</h2>
              <p className="text-sm sm:text-[15px] text-[#493C43]/90 leading-relaxed max-w-3xl">
                {drama.synopsis ?? 'No synopsis is currently available for this series on TMDB.'}
              </p>

              {drama.spoilerNote && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSpoilerRevealed((prev) => !prev)}
                    aria-expanded={spoilerRevealed}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E486E] hover:text-[#493C43] cursor-pointer"
                  >
                    {spoilerRevealed ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Hide story note
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Reveal story note (contains mild spoiler)
                      </>
                    )}
                  </button>
                  {spoilerRevealed && (
                    <p className="mt-2 rounded-2xl bg-[#F3EEFA]/75 px-4 py-3 text-xs sm:text-sm text-[#493C43] leading-relaxed">
                      {drama.spoilerNote}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Moods & Tropes */}
            {(dramaMoodLabels.length > 0 || drama.tropes.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E8A6BF]/25">
                {dramaMoodLabels.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#76656E] mb-2">Explore by Mood</h3>
                    <div className="flex flex-wrap gap-2">
                      {dramaMoodLabels.map((mood) => (
                        <button
                          key={mood.id}
                          type="button"
                          onClick={() => onExploreMood(mood.id)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F7E1EA]/75 hover:bg-[#E8A6BF]/50 text-xs font-medium text-[#9E486E] transition-colors cursor-pointer"
                        >
                          {mood.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {drama.tropes.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#76656E] mb-2">Story Tropes</h3>
                    <div className="flex flex-wrap gap-2">
                      {drama.tropes.map((trope) => (
                        <button
                          key={trope}
                          type="button"
                          onClick={() => onExploreTrope(trope)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#E9E1F5]/75 hover:bg-[#E9E1F5] text-xs font-medium text-[#493C43] transition-colors cursor-pointer"
                        >
                          {trope}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cast & Key Crew */}
            <div className="space-y-3 pt-2 border-t border-[#E8A6BF]/25">
              <h2 className="font-display text-xl font-semibold text-[#493C43]">Main Cast</h2>
              {drama.cast.length === 0 ? (
                <p className="text-xs sm:text-sm text-[#76656E]">
                  {isLoading
                    ? 'Loading cast credits...'
                    : 'Cast information has not been listed for this series on TMDB yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {drama.cast.map((member) => {
                    const castKey = `${member.id ?? member.actor}-${member.role}`;
                    const showPhoto = Boolean(member.profileImage && !failedCastImages[castKey]);
                    return (
                      <div
                        key={castKey}
                        className="flex items-center gap-3 rounded-2xl bg-[#FFF9F6] p-3 border border-[#E8A6BF]/25"
                      >
                        {showPhoto && member.profileImage ? (
                          <img
                            src={member.profileImage}
                            alt={member.actor}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setFailedCastImages((prev) => ({ ...prev, [castKey]: true }))
                            }
                            className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#E8A6BF]/40"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="w-10 h-10 rounded-full bg-[#E9E1F5] text-[#493C43] font-display font-semibold text-sm flex items-center justify-center shrink-0"
                          >
                            {member.initials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#493C43] truncate">
                            {member.actor}
                          </p>
                          <p className="text-xs text-[#76656E] truncate">as {member.role}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {drama.crew && drama.crew.length > 0 && (
                <div className="pt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#76656E]">
                  {drama.crew.map((person, index) => (
                    <span key={`${person.id ?? person.name}-${index}`}>
                      <span className="font-semibold text-[#493C43]">{person.name}</span> ·{' '}
                      {person.job}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Real TMDB Seasons & Episodes Explorer */}
            {drama.seasonsList && drama.seasonsList.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-[#E8A6BF]/25">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-[#493C43]">
                    Seasons &amp; Episodes
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {drama.seasonsList.map((season) => {
                      const active = activeSeasonNumber === season.seasonNumber;
                      return (
                        <button
                          key={season.id}
                          type="button"
                          onClick={() => selectSeason(season.seasonNumber)}
                          aria-pressed={active}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#9E486E] text-white border-[#9E486E]'
                              : 'bg-[#FFF9F6] text-[#493C43] border-[#E8A6BF]/45 hover:border-[#C66F95]'
                          }`}
                        >
                          {season.name} ({season.episodeCount})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isLoadingSeason ? (
                  <div className="flex items-center gap-2 text-xs text-[#76656E] py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-[#9E486E]" aria-hidden="true" />
                    Loading season episodes...
                  </div>
                ) : seasonError ? (
                  <p className="text-xs text-[#9E486E]">{seasonError}</p>
                ) : seasonEpisodes.length === 0 ? (
                  <p className="text-xs text-[#76656E]">
                    Episode listings are not yet available for this season on TMDB.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {seasonEpisodes.map((ep) => (
                      <div
                        key={ep.id}
                        className="rounded-2xl bg-[#FFF9F6] border border-[#E8A6BF]/25 p-3.5 flex flex-col sm:flex-row gap-3.5"
                      >
                        {ep.stillImage && (
                          <img
                            src={ep.stillImage}
                            alt={`Episode ${ep.episodeNumber}: ${ep.name}`}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full sm:w-32 h-24 sm:h-20 rounded-xl object-cover shrink-0 bg-[#E9E1F5]"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#493C43]">
                              <span className="tabular-nums text-[#9E486E] mr-1.5">
                                E{ep.episodeNumber}
                              </span>
                              {ep.name}
                            </h3>
                            <span className="text-[11px] text-[#76656E] tabular-nums shrink-0">
                              {[
                                ep.airDate,
                                ep.runtimeMinutes ? `${ep.runtimeMinutes}m` : null,
                                ep.rating !== null ? `★ ${ep.rating.toFixed(1)}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                          {ep.overview && (
                            <p className="text-xs text-[#76656E] leading-relaxed line-clamp-2">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Similar / Recommended Dramas */}
      {similarDramas.length > 0 && (
        <section aria-label="Similar dramas" className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#493C43]">
            More Like {drama.title}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {similarDramas.map((sim) => (
              <DramaCard
                key={sim.id}
                drama={sim}
                entry={entries[sim.id]}
                onSelect={() => onSelectDrama(sim)}
                onToggleFavourite={() => onToggleFavourite(sim)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
