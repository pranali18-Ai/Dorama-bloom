import React, { useMemo } from 'react';
import { ChevronRight, EyeOff } from 'lucide-react';
import { SUPPORTED_COUNTRIES } from '../data/sampleDramas';
import {
  Country,
  Drama,
  MonthlyActivityPoint,
  UserDramaEntry,
  UserProfile,
} from '../types/drama';
import { computeJourneyStats } from '../utils/dramaLogic';
import { AchievementBadge } from '../components/AchievementBadge';
import { RankCard } from '../components/RankCard';

interface JourneyScreenProps {
  dramas: Drama[];
  entries: Record<string, UserDramaEntry>;
  profile: UserProfile;
  monthlyActivity: MonthlyActivityPoint[];
  onExploreCountry: (country: Country) => void;
  onOpenProfileSettings: () => void;
}

const DNA_BAR_COLORS = {
  rose: 'bg-[#C66F95]',
  blush: 'bg-[#E8A6BF]',
  lavender: 'bg-[#8E7AB5]',
  ink: 'bg-[#6F5C66]',
};

export function JourneyScreen({
  dramas,
  entries,
  profile,
  monthlyActivity,
  onExploreCountry,
  onOpenProfileSettings,
}: JourneyScreenProps) {
  const stats = useMemo(
    () => computeJourneyStats(dramas, entries, monthlyActivity),
    [dramas, entries, monthlyActivity]
  );

  const maxMonthlyEpisodes = useMemo(
    () => Math.max(10, ...monthlyActivity.map((m) => m.episodes)),
    [monthlyActivity]
  );

  const unlockedBadgesCount = stats.badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-8 pb-6">
      {/* Page Header */}
      <section>
        <p className="text-xs font-medium text-[#9E486E]">Personal Progress Dashboard</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#493C43] tracking-tight">
          Drama Journey
        </h1>
        <p className="mt-1 text-sm text-[#76656E] max-w-2xl">
          Every completed episode blooms into ranks, regional milestones, and your unique Drama DNA.
        </p>
      </section>

      {/* Rank Card */}
      <RankCard rank={stats.rank} displayName={profile.displayName} />

      {/* 4 Core KPI Summary Row */}
      <section
        aria-label="Key watching statistics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-2xl bg-white border border-[#E8A6BF]/35 p-5 bloom-shadow">
          <p className="text-xs font-medium text-[#76656E]">Completed Dramas</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#493C43] tabular-nums">
            {stats.completedCount}
          </p>
          <p className="mt-1 text-xs text-[#9E486E] tabular-nums">
            {stats.watchingCount} currently watching
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E8A6BF]/35 p-5 bloom-shadow">
          <p className="text-xs font-medium text-[#76656E]">Countries Explored</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#493C43] tabular-nums">
            {stats.countriesExplored.length}
            <span className="text-base font-sans font-normal text-[#76656E]">
              {' '}
              / {SUPPORTED_COUNTRIES.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#76656E]">Across Asia</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E8A6BF]/35 p-5 bloom-shadow">
          <p className="text-xs font-medium text-[#76656E]">Episodes Watched</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#493C43] tabular-nums">
            {stats.totalEpisodesWatched}
          </p>
          <p className="mt-1 text-xs text-[#76656E] tabular-nums">
            ~{Math.round((stats.totalEpisodesWatched * 55) / 60)} hours enjoyed
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E8A6BF]/35 p-5 bloom-shadow">
          <p className="text-xs font-medium text-[#76656E]">Average Rating</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#493C43] tabular-nums">
            {stats.averageRating !== null ? `${stats.averageRating} / 5` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#76656E] tabular-nums">
            {unlockedBadgesCount} of {stats.badges.length} badges earned
          </p>
        </div>
      </section>

      {/* Drama DNA + Favourite Genres (2-column desktop split) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Drama DNA */}
        <div className="rounded-3xl bg-white border border-[#E8A6BF]/35 p-6 sm:p-7 bloom-shadow space-y-5">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">Taste Signature</p>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Your Drama DNA
            </h2>
            <p className="text-xs text-[#76656E] mt-0.5">
              Derived automatically from the moods of dramas you watch and complete.
            </p>
          </div>

          <div className="space-y-4">
            {stats.dramaDna.map((trait) => (
              <div key={trait.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-[#493C43]">{trait.label}</span>
                  <span className="font-semibold text-[#9E486E] tabular-nums">
                    {trait.percentage}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#FFF9F6] border border-[#E8A6BF]/25 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${DNA_BAR_COLORS[trait.tone]}`}
                    style={{ width: `${Math.max(6, trait.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Favourite Genres */}
        <div className="rounded-3xl bg-white border border-[#E8A6BF]/35 p-6 sm:p-7 bloom-shadow space-y-5">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">Most Watched</p>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Favourite Genres
            </h2>
            <p className="text-xs text-[#76656E] mt-0.5">
              Top storytelling genres across your completed and ongoing watchlist.
            </p>
          </div>

          {stats.favouriteGenres.length === 0 ? (
            <p className="text-sm text-[#76656E] py-6">
              Start tracking dramas to see your genre distribution bloom here.
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.favouriteGenres.map((item, idx) => (
                <div key={item.genre} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-[#493C43]">
                      0{idx + 1}. {item.genre}
                    </span>
                    <span className="text-[#76656E] tabular-nums">
                      {item.count} {item.count === 1 ? 'title' : 'titles'} · {item.percentage}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E9E1F5]/75 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C66F95]"
                      style={{ width: `${Math.max(10, item.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Countries Explored + Monthly Watching Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Countries Explored Passport */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#E8A6BF]/35 p-6 sm:p-7 bloom-shadow space-y-5">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">Regional Passport</p>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Countries Explored
            </h2>
            <p className="text-xs text-[#76656E] mt-0.5">
              Tap any country to discover new stories from that region.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SUPPORTED_COUNTRIES.map((country) => {
              const found = stats.countryCounts.find((c) => c.country === country);
              const count = found?.count ?? 0;
              const visited = count > 0;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => onExploreCountry(country)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    visited
                      ? 'bg-[#FDF1F5] border-[#E8A6BF]/60 hover:border-[#C66F95]'
                      : 'bg-[#FFF9F6] border-[#E9E1F5] hover:border-[#E8A6BF]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-[#493C43]">{country}</p>
                    <p className="text-[11px] text-[#76656E] tabular-nums">
                      {visited
                        ? `${count} ${count === 1 ? 'drama' : 'dramas'} tracked`
                        : 'Not explored yet'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#9E486E] shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Monthly Watching Activity */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#E8A6BF]/35 p-6 sm:p-7 bloom-shadow flex flex-col justify-between space-y-5">
          <div>
            <p className="text-xs font-medium text-[#9E486E]">6-Month Rhythm</p>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Monthly Watching Activity
            </h2>
            <p className="text-xs text-[#76656E] mt-0.5">
              Episodes watched per month across your sample journal.
            </p>
          </div>

          {!profile.privacy.showActivityInJourney ? (
            <div className="rounded-2xl bg-[#FFF9F6] border border-[#E9E1F5] p-6 text-center space-y-3 my-auto">
              <EyeOff className="w-6 h-6 text-[#9E486E] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#493C43]">
                Monthly activity is hidden by your privacy settings.
              </p>
              <button
                type="button"
                onClick={onOpenProfileSettings}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#F7E1EA] text-[#9E486E] text-xs font-medium hover:bg-[#E8A6BF]/50 cursor-pointer"
              >
                Manage Privacy Settings
              </button>
            </div>
          ) : (
            <div
              aria-label="Monthly episodes watched chart"
              className="pt-4 grid grid-cols-6 gap-3 items-end h-56"
            >
              {monthlyActivity.map((point) => {
                const heightPercent = Math.max(
                  14,
                  Math.round((point.episodes / maxMonthlyEpisodes) * 100)
                );
                return (
                  <div key={point.month} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-xs font-semibold text-[#493C43] tabular-nums">
                      {point.episodes}
                    </span>
                    <div className="w-full max-w-[44px] h-36 rounded-2xl bg-[#FFF9F6] border border-[#E8A6BF]/25 flex items-end p-1 overflow-hidden">
                      <div
                        className="w-full rounded-xl bg-gradient-to-t from-[#C66F95] to-[#E8A6BF] transition-all duration-300"
                        style={{ height: `${heightPercent}%` }}
                        title={`${point.month}: ${point.episodes} episodes (${point.dramasCompleted} completed)`}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-medium text-[#493C43]">{point.month}</p>
                      <p className="text-[10px] text-[#76656E] tabular-nums">
                        {point.dramasCompleted} fin
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Achievement Badges */}
      <section aria-label="Achievement badges" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#493C43]">
              Achievement Badges
            </h2>
            <p className="text-xs sm:text-sm text-[#76656E] mt-0.5">
              Collect keepsakes as you complete dramas, rate favourites, and explore new countries.
            </p>
          </div>
          <span className="text-xs sm:text-sm font-medium text-[#9E486E] tabular-nums shrink-0">
            {unlockedBadgesCount} / {stats.badges.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.badges.map((badge) => (
            <AchievementBadge key={badge.id} badge={badge} />
          ))}
        </div>
      </section>
    </div>
  );
}
