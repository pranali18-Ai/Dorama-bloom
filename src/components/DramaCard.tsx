import React from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { Drama, UserDramaEntry } from '../types/drama';
import { DramaPosterArt } from './BloomMotifs';

interface DramaCardProps {
  drama: Drama;
  entry?: UserDramaEntry;
  onSelect: (dramaId: string) => void;
  onToggleFavourite: (dramaId: string) => void;
  onIncrementEpisode?: (dramaId: string) => void;
  masonry?: boolean;
  showProgress?: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  want_to_watch: 'Want to Watch',
  watching: 'Watching',
  completed: 'Completed',
  dropped: 'Dropped',
};

export function DramaCard({
  drama,
  entry,
  onSelect,
  onToggleFavourite,
  onIncrementEpisode,
  masonry = false,
  showProgress = false,
}: DramaCardProps) {
  const isFavourite = Boolean(entry?.isFavourite);
  const episodesWatched = entry?.episodesWatched ?? 0;
  const totalEpisodes = drama.episodes;
  const progressPercent =
    totalEpisodes && totalEpisodes > 0
      ? Math.min(100, Math.round((episodesWatched / totalEpisodes) * 100))
      : 0;

  const countryDisplay = drama.originCountryLabel || drama.country;

  // Pinterest-style subtle height rhythm when used in masonry mode
  const aspectClass = masonry
    ? drama.posterTheme.aspectVariant === 'tall'
      ? 'aspect-[3/4.35]'
      : drama.posterTheme.aspectVariant === 'editorial'
      ? 'aspect-[3/3.65]'
      : 'aspect-[3/4]'
    : 'aspect-[3/4]';

  return (
    <article className="group relative flex flex-col">
      <div className="relative rounded-2xl overflow-hidden bg-white bloom-shadow transition-all duration-200 group-hover:-translate-y-1 group-hover:bloom-shadow-hover">
        {/* Main clickable poster surface */}
        <button
          type="button"
          onClick={() => onSelect(drama.id)}
          aria-label={`Open details for ${drama.title}`}
          className={`block w-full ${aspectClass} overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2`}
        >
          <DramaPosterArt
            drama={drama}
            className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Independent favourite toggle button (never nested inside card button) */}
        <button
          type="button"
          onClick={() => onToggleFavourite(drama.id)}
          aria-pressed={isFavourite}
          aria-label={
            isFavourite
              ? `Remove ${drama.title} from favourites`
              : `Add ${drama.title} to favourites`
          }
          className={`absolute top-2.5 right-2.5 z-10 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-sm transition-all duration-150 cursor-pointer ${
            isFavourite
              ? 'bg-[#9E486E] text-white shadow-sm'
              : 'bg-white/88 text-[#493C43] hover:bg-white hover:text-[#9E486E]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Clean editorial metadata below poster — zero static pill boxes */}
      <div className="pt-3 px-0.5 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onSelect(drama.id)}
          className="text-left cursor-pointer group/title focus-visible:outline-2 focus-visible:outline-offset-2 rounded"
        >
          <h3 className="font-display text-[15px] sm:text-base font-semibold text-[#493C43] leading-snug line-clamp-2 group-hover/title:text-[#9E486E] transition-colors">
            {drama.title}
          </h3>
        </button>

        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#76656E]">
          <span>{countryDisplay}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{drama.year ?? 'TBA'}</span>
          {drama.rating !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-[#493C43] font-medium tabular-nums">
                <Star className="w-3 h-3 fill-[#C66F95] text-[#C66F95]" aria-hidden="true" />
                {drama.rating.toFixed(1)}
              </span>
            </>
          )}
        </div>

        {entry?.status && !showProgress && (
          <p className="text-[11px] font-medium text-[#9E486E]">
            {STATUS_LABELS[entry.status]}
            {entry.userRating ? ` · Rated ${entry.userRating}/5` : ''}
          </p>
        )}

        {showProgress && (
          <div className="mt-1.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#76656E] tabular-nums">
              <span>
                {totalEpisodes ? `Ep ${episodesWatched} of ${totalEpisodes}` : `Ep ${episodesWatched} watched`}
              </span>
              {totalEpisodes ? (
                <span className="font-medium text-[#9E486E]">{progressPercent}%</span>
              ) : null}
            </div>
            {totalEpisodes ? (
              <div className="h-1.5 w-full rounded-full bg-[#E9E1F5] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#C66F95] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            ) : null}
            {onIncrementEpisode && (!totalEpisodes || episodesWatched < totalEpisodes) && (
              <button
                type="button"
                onClick={() => onIncrementEpisode(drama.id)}
                aria-label={`Log next episode for ${drama.title}`}
                className="w-full min-h-[40px] mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F7E1EA]/75 hover:bg-[#F7E1EA] text-[#9E486E] text-xs font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Watched Ep {episodesWatched + 1}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
