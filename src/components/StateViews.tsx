import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { BlossomEmblem } from './BloomMotifs';

export function LoadingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dramas"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[3/4] rounded-2xl bg-[#E9E1F5]/70" />
          <div className="mt-3 h-4 w-4/5 rounded-md bg-[#E8A6BF]/30" />
          <div className="mt-2 h-3 w-3/5 rounded-md bg-[#E9E1F5]/70" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="rounded-3xl bg-white border border-[#E8A6BF]/35 px-6 py-12 text-center bloom-shadow max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-2xl bg-[#F7E1EA] mx-auto flex items-center justify-center mb-4">
        <BlossomEmblem className="w-7 h-7" />
      </div>
      <h3 className="font-display text-xl font-semibold text-[#493C43]">{title}</h3>
      <p className="mt-2 text-sm text-[#76656E] max-w-md mx-auto leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 px-5 py-2.5 min-h-[44px] rounded-full bg-[#9E486E] text-white text-sm font-medium hover:bg-[#863B5C] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load dramas right now',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-3xl bg-white border border-[#C66F95]/45 px-6 py-10 text-center bloom-shadow max-w-xl mx-auto"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#F7E1EA] mx-auto flex items-center justify-center mb-4 text-[#9E486E]">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="font-display text-xl font-semibold text-[#493C43]">{title}</h3>
      <p className="mt-2 text-sm text-[#76656E] max-w-md mx-auto leading-relaxed">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#9E486E] text-white text-sm font-medium hover:bg-[#863B5C] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
