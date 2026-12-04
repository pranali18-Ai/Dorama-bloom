import React from 'react';
import { RankProgress } from '../types/drama';
import { DRAMA_RANKS } from '../utils/dramaLogic';
import { BlossomEmblem, RibbonFlourish } from './BloomMotifs';

interface RankCardProps {
  rank: RankProgress;
  displayName: string;
}

export function RankCard({ rank, displayName }: RankCardProps) {
  return (
    <section
      aria-label="Current drama rank"
      className="rounded-3xl bg-white border border-[#E8A6BF]/45 p-6 sm:p-8 bloom-shadow overflow-hidden relative"
    >
      {/* Soft pastel corner glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#E9E1F5]/65 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-16 w-52 h-52 rounded-full bg-[#F7E1EA]/70 blur-2xl"
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F7E1EA] flex items-center justify-center shrink-0">
              <BlossomEmblem className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#9E486E]">
                {displayName}&rsquo;s Drama Rank
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#493C43] leading-tight">
                {rank.current.title}
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#76656E] leading-relaxed">{rank.current.tagline}</p>

          <RibbonFlourish className="w-16 h-4" />
        </div>

        <div className="w-full lg:w-80 space-y-3 bg-[#FFF9F6] rounded-2xl p-5 border border-[#E8A6BF]/35">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#76656E]">Completed dramas</span>
            <span className="font-display text-2xl font-semibold text-[#493C43] tabular-nums">
              {rank.completedCount}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={rank.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress toward next drama rank"
            className="h-2.5 w-full rounded-full bg-[#E9E1F5] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#E8A6BF] to-[#C66F95] transition-all duration-300"
              style={{ width: `${rank.progressPercent}%` }}
            />
          </div>

          {rank.next ? (
            <p className="text-xs text-[#76656E] leading-relaxed">
              <span className="font-semibold text-[#9E486E] tabular-nums">
                {rank.dramasToNext} more {rank.dramasToNext === 1 ? 'drama' : 'dramas'}
              </span>{' '}
              to bloom into <span className="font-medium text-[#493C43]">{rank.next.title}</span>.
            </p>
          ) : (
            <p className="text-xs font-medium text-[#9E486E]">
              Highest rank achieved — true Asian Drama Legend.
            </p>
          )}
        </div>
      </div>

      {/* Subtle Rank Ladder */}
      <div className="relative z-10 mt-6 pt-5 border-t border-[#E8A6BF]/25 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {DRAMA_RANKS.map((tier) => {
          const isCurrent = tier.id === rank.current.id;
          const isReached = rank.completedCount >= tier.minCompleted;
          const rangeText =
            tier.maxCompleted === null
              ? `${tier.minCompleted}+`
              : `${tier.minCompleted}–${tier.maxCompleted}`;

          return (
            <div
              key={tier.id}
              className={`rounded-xl px-3 py-2.5 border transition-colors ${
                isCurrent
                  ? 'bg-[#F7E1EA]/75 border-[#C66F95]'
                  : isReached
                  ? 'bg-[#FFF9F6] border-[#E8A6BF]/40'
                  : 'bg-transparent border-[#E9E1F5]/70 opacity-70'
              }`}
            >
              <p
                className={`text-xs font-semibold truncate ${
                  isCurrent ? 'text-[#9E486E]' : 'text-[#493C43]'
                }`}
              >
                {tier.title}
              </p>
              <p className="text-[11px] text-[#76656E] tabular-nums mt-0.5">
                {rangeText} dramas
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
