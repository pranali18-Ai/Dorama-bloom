import React from 'react';
import { Drama, UserDramaEntry } from '../types/drama';
import { DramaCard } from './DramaCard';
import { EmptyState, ErrorState, LoadingGridSkeleton } from './StateViews';

interface PosterGridProps {
  dramas: Drama[];
  entries: Record<string, UserDramaEntry>;
  onSelectDrama: (dramaId: string) => void;
  onToggleFavourite: (dramaId: string) => void;
  onIncrementEpisode?: (dramaId: string) => void;
  layout?: 'masonry' | 'grid';
  showProgress?: boolean;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

/**
 * Reusable Pinterest-style masonry or structured poster grid with built-in
 * loading, empty, and error states.
 */
export function PosterGrid({
  dramas,
  entries,
  onSelectDrama,
  onToggleFavourite,
  onIncrementEpisode,
  layout = 'grid',
  showProgress = false,
  isLoading = false,
  error = null,
  onRetry,
  emptyTitle = 'No dramas match your filters',
  emptyDescription = 'Try widening your country, year, or mood selection to discover more Asian stories.',
  emptyActionLabel,
  onEmptyAction,
}: PosterGridProps) {
  if (isLoading) {
    return <LoadingGridSkeleton count={8} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (dramas.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  if (layout === 'masonry') {
    return (
      <div className="columns-2 sm:columns-3 lg:columns-4 gap-5 space-y-6">
        {dramas.map((drama) => (
          <div key={drama.id} className="break-inside-avoid pb-1">
            <DramaCard
              drama={drama}
              entry={entries[drama.id]}
              onSelect={onSelectDrama}
              onToggleFavourite={onToggleFavourite}
              onIncrementEpisode={onIncrementEpisode}
              masonry
              showProgress={showProgress}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
      {dramas.map((drama) => (
        <DramaCard
          key={drama.id}
          drama={drama}
          entry={entries[drama.id]}
          onSelect={onSelectDrama}
          onToggleFavourite={onToggleFavourite}
          onIncrementEpisode={onIncrementEpisode}
          showProgress={showProgress}
        />
      ))}
    </div>
  );
}
