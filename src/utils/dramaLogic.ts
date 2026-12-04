import {
  AchievementBadge,
  Country,
  Drama,
  DramaDnaTrait,
  ExploreFilters,
  Genre,
  JourneyStats,
  MonthlyActivityPoint,
  RankProgress,
  RankTier,
  UserDramaEntry,
  UserProfile,
  YearRange,
} from '../types/drama';

export const DRAMA_RANKS: RankTier[] = [
  {
    id: 'newbie',
    title: 'Drama Newbie',
    minCompleted: 0,
    maxCompleted: 4,
    tagline: 'Just opening the first chapter of your Asian drama bloom.',
  },
  {
    id: 'romance-seeker',
    title: 'Romance Seeker',
    minCompleted: 5,
    maxCompleted: 14,
    tagline: 'Drawn to slow burns, rainy umbrellas, and unforgettable OSTs.',
  },
  {
    id: 'drama-addict',
    title: 'Drama Addict',
    minCompleted: 15,
    maxCompleted: 29,
    tagline: 'One more episode at midnight is your favorite tradition.',
  },
  {
    id: 'drama-enthusiast',
    title: 'Drama Enthusiast',
    minCompleted: 30,
    maxCompleted: 49,
    tagline: 'A seasoned connoisseur across genres, eras, and borders.',
  },
  {
    id: 'drama-royalty',
    title: 'Drama Queen/King',
    minCompleted: 50,
    maxCompleted: 99,
    tagline: 'Curating elite watchlists with effortless taste and devotion.',
  },
  {
    id: 'drama-legend',
    title: 'Asian Drama Legend',
    minCompleted: 100,
    maxCompleted: null,
    tagline: 'A luminous archive of stories spanning the breadth of Asia.',
  },
];

export function getDramaRank(completedCount: number): RankProgress {
  const safeCount = Math.max(0, Math.floor(completedCount));
  let currentIndex = 0;

  for (let i = 0; i < DRAMA_RANKS.length; i++) {
    const tier = DRAMA_RANKS[i];
    if (
      safeCount >= tier.minCompleted &&
      (tier.maxCompleted === null || safeCount <= tier.maxCompleted)
    ) {
      currentIndex = i;
      break;
    }
  }

  const current = DRAMA_RANKS[currentIndex];
  const next = currentIndex < DRAMA_RANKS.length - 1 ? DRAMA_RANKS[currentIndex + 1] : null;

  if (!next) {
    return {
      current,
      next: null,
      completedCount: safeCount,
      dramasToNext: 0,
      progressPercent: 100,
    };
  }

  const span = next.minCompleted - current.minCompleted;
  const withinSpan = safeCount - current.minCompleted;
  const progressPercent = Math.min(100, Math.max(0, Math.round((withinSpan / span) * 100)));

  return {
    current,
    next,
    completedCount: safeCount,
    dramasToNext: Math.max(0, next.minCompleted - safeCount),
    progressPercent,
  };
}

export function matchesYearRange(year: number | null, range: YearRange): boolean {
  if (range === 'all') return true;
  if (year === null) return false;
  switch (range) {
    case '2024-2026':
      return year >= 2024 && year <= 2026;
    case '2020-2023':
      return year >= 2020 && year <= 2023;
    case '2016-2019':
      return year >= 2016 && year <= 2019;
    case 'classic':
      return year < 2016;
  }
}

export function filterDramas(dramas: Drama[], filters: ExploreFilters): Drama[] {
  const trimmedQuery = filters.query.trim().toLowerCase();

  return dramas.filter((drama) => {
    if (filters.country !== 'All' && drama.country !== filters.country) {
      return false;
    }
    if (filters.genre !== 'All' && !drama.genres.includes(filters.genre)) {
      return false;
    }
    if (!matchesYearRange(drama.year, filters.yearRange)) {
      return false;
    }
    if (filters.mood !== 'All') {
      if (filters.mood === 'happy-ending') {
        if (!drama.happyEnding && !drama.moods.includes('happy-ending')) {
          return false;
        }
      } else if (!drama.moods.includes(filters.mood)) {
        return false;
      }
    }
    if (filters.trope !== 'All' && !drama.tropes.includes(filters.trope)) {
      return false;
    }
    if (trimmedQuery) {
      const searchable = [
        drama.title,
        drama.nativeTitle,
        drama.country,
        drama.originCountryLabel ?? '',
        drama.synopsis ?? '',
        ...drama.genres,
        ...(drama.rawGenres ?? []),
        ...drama.tropes,
        ...drama.cast.map((c) => `${c.actor} ${c.role}`),
      ]
        .join(' ')
        .toLowerCase();

      if (!searchable.includes(trimmedQuery)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Generates personalized recommendations prioritizing K-dramas on the home screen
 * while blending in the user's preferred countries, genres, and tropes.
 */
export function getRecommendedDramas(
  dramas: Drama[],
  profile: UserProfile,
  entries: Record<string, UserDramaEntry>,
  limit = 6
): Drama[] {
  const scored = dramas
    .filter((d) => {
      const status = entries[d.id]?.status;
      return status !== 'completed' && status !== 'dropped' && status !== 'watching';
    })
    .map((drama) => {
      let score = drama.rating ?? 6.5;
      if (drama.country === 'South Korea') {
        score += 3.0;
      }
      if (profile.preferredCountries.includes(drama.country)) {
        score += 2.2;
      }
      const genreMatches = drama.genres.filter((g) => profile.favouriteGenres.includes(g)).length;
      score += genreMatches * 1.4;

      const tropeMatches = drama.tropes.filter((t) => profile.favouriteTropes.includes(t)).length;
      score += tropeMatches * 1.6;

      if (drama.isTrending) {
        score += 0.6;
      }
      return { drama, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.drama);
}

export function getSimilarDramas(target: Drama, allDramas: Drama[], limit = 4): Drama[] {
  return allDramas
    .filter((d) => d.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.country === target.country) score += 2.5;
      score += candidate.genres.filter((g) => target.genres.includes(g)).length * 2;
      score += candidate.moods.filter((m) => target.moods.includes(m)).length * 1.5;
      score += candidate.tropes.filter((t) => target.tropes.includes(t)).length * 1.8;
      score += (candidate.rating ?? 6.5) * 0.2;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.candidate);
}

export function computeJourneyStats(
  dramas: Drama[],
  entries: Record<string, UserDramaEntry>,
  monthlyActivity: MonthlyActivityPoint[]
): JourneyStats {
  const dramaById = new Map(dramas.map((d) => [d.id, d]));
  const allEntries = Object.values(entries);

  const completedEntries = allEntries.filter((e) => e.status === 'completed');
  const watchingEntries = allEntries.filter((e) => e.status === 'watching');
  const wantEntries = allEntries.filter((e) => e.status === 'want_to_watch');

  const activeTracked = allEntries.filter(
    (e) => e.status === 'completed' || e.status === 'watching'
  );

  const completedCount = completedEntries.length;
  const rank = getDramaRank(completedCount);

  const totalEpisodesWatched = allEntries.reduce((sum, entry) => {
    const drama = dramaById.get(entry.dramaId);
    const knownEpisodes = drama?.episodes ?? 0;
    const epCount =
      entry.status === 'completed'
        ? Math.max(entry.episodesWatched, knownEpisodes)
        : entry.episodesWatched;
    return sum + Math.max(0, epCount);
  }, 0);

  const ratedEntries = allEntries.filter((e) => typeof e.userRating === 'number' && e.userRating > 0);
  const averageRating =
    ratedEntries.length > 0
      ? Number(
          (
            ratedEntries.reduce((sum, e) => sum + (e.userRating ?? 0), 0) / ratedEntries.length
          ).toFixed(1)
        )
      : null;

  // Countries explored across completed + currently watching
  const countryMap = new Map<Country, number>();
  for (const entry of activeTracked) {
    const drama = dramaById.get(entry.dramaId);
    if (!drama) continue;
    countryMap.set(drama.country, (countryMap.get(drama.country) ?? 0) + 1);
  }

  const countryCounts = Array.from(countryMap.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count);

  const countriesExplored = countryCounts.map((c) => c.country);

  // Favourite genres across completed + watching
  const genreMap = new Map<Genre, number>();
  let totalGenreTags = 0;
  for (const entry of activeTracked) {
    const drama = dramaById.get(entry.dramaId);
    if (!drama) continue;
    for (const genre of drama.genres) {
      genreMap.set(genre, (genreMap.get(genre) ?? 0) + 1);
      totalGenreTags += 1;
    }
  }

  const favouriteGenres = Array.from(genreMap.entries())
    .map(([genre, count]) => ({
      genre,
      count,
      percentage: totalGenreTags > 0 ? Math.round((count / totalGenreTags) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Drama DNA — personality dimensions derived from user's tracked moods
  const dnaBuckets = {
    romantic: 0,
    cozy: 0,
    dreamy: 0,
    heartfelt: 0,
  };

  for (const entry of activeTracked) {
    const drama = dramaById.get(entry.dramaId);
    if (!drama) continue;
    if (
      drama.moods.includes('cute-fluffy') ||
      drama.moods.includes('enemies-to-lovers') ||
      drama.moods.includes('office-romance') ||
      drama.moods.includes('school-romance')
    ) {
      dnaBuckets.romantic += 1;
    }
    if (drama.moods.includes('healing-comfort') || drama.moods.includes('green-flag-ml')) {
      dnaBuckets.cozy += 1;
    }
    if (drama.moods.includes('fantasy') || drama.moods.includes('historical')) {
      dnaBuckets.dreamy += 1;
    }
    if (drama.moods.includes('emotional') || drama.moods.includes('cold-ml')) {
      dnaBuckets.heartfelt += 1;
    }
  }

  const dnaTotal =
    dnaBuckets.romantic + dnaBuckets.cozy + dnaBuckets.dreamy + dnaBuckets.heartfelt;

  const rawDramaDna: DramaDnaTrait[] =
    dnaTotal > 0
      ? [
          {
            label: 'Hopeless Romantic',
            percentage: Math.round((dnaBuckets.romantic / dnaTotal) * 100),
            tone: 'rose',
          },
          {
            label: 'Comfort & Healing Soul',
            percentage: Math.round((dnaBuckets.cozy / dnaTotal) * 100),
            tone: 'blush',
          },
          {
            label: 'Fantasy & Era Dreamer',
            percentage: Math.round((dnaBuckets.dreamy / dnaTotal) * 100),
            tone: 'lavender',
          },
          {
            label: 'Poetic Angsty Heart',
            percentage: Math.round((dnaBuckets.heartfelt / dnaTotal) * 100),
            tone: 'ink',
          },
        ]
      : [
          { label: 'Hopeless Romantic', percentage: 40, tone: 'rose' },
          { label: 'Comfort & Healing Soul', percentage: 30, tone: 'blush' },
          { label: 'Fantasy & Era Dreamer', percentage: 20, tone: 'lavender' },
          { label: 'Poetic Angsty Heart', percentage: 10, tone: 'ink' },
        ];

  const dramaDna: DramaDnaTrait[] = [...rawDramaDna].sort(
    (a, b) => b.percentage - a.percentage
  );

  const favouritesCount = allEntries.filter((e) => e.isFavourite).length;
  const hiddenGemsCompleted = completedEntries.filter((e) => dramaById.get(e.dramaId)?.isHiddenGem).length;
  const historicalTracked = activeTracked.filter((e) =>
    dramaById.get(e.dramaId)?.genres.includes('Historical')
  ).length;
  const comfortCompleted = completedEntries.filter((e) =>
    dramaById.get(e.dramaId)?.moods.includes('healing-comfort')
  ).length;
  const fiveStarCount = ratedEntries.filter((e) => e.userRating === 5).length;
  const peakMonthEpisodes = monthlyActivity.reduce((max, m) => Math.max(max, m.episodes), 0);

  const badges: AchievementBadge[] = [
    {
      id: 'first-bloom',
      title: 'First Bloom',
      description: 'Complete your very first Asian drama.',
      category: 'Milestone',
      unlocked: completedCount >= 1,
      progressLabel: completedCount >= 1 ? 'Unlocked' : `${completedCount}/1 completed`,
      icon: 'bloom',
    },
    {
      id: 'passport-petals',
      title: 'Passport of Petals',
      description: 'Explore dramas from 4 or more Asian countries.',
      category: 'Exploration',
      unlocked: countriesExplored.length >= 4,
      progressLabel:
        countriesExplored.length >= 4
          ? `${countriesExplored.length} countries`
          : `${countriesExplored.length}/4 countries`,
      icon: 'globe',
    },
    {
      id: 'heart-collector',
      title: 'Heart Collector',
      description: 'Save at least 3 dramas to your Favourites.',
      category: 'Curation',
      unlocked: favouritesCount >= 3,
      progressLabel:
        favouritesCount >= 3 ? `${favouritesCount} favourites` : `${favouritesCount}/3 favourites`,
      icon: 'heart',
    },
    {
      id: 'hidden-gem-hunter',
      title: 'Hidden Gem Hunter',
      description: 'Complete 2 curated Hidden Gem dramas.',
      category: 'Discovery',
      unlocked: hiddenGemsCompleted >= 2,
      progressLabel:
        hiddenGemsCompleted >= 2
          ? `${hiddenGemsCompleted} gems found`
          : `${hiddenGemsCompleted}/2 gems`,
      icon: 'gem',
    },
    {
      id: 'comfort-steeped',
      title: 'Warm Tea & Comfort',
      description: 'Finish 2 Healing & Comfort dramas.',
      category: 'Mood',
      unlocked: comfortCompleted >= 2,
      progressLabel:
        comfortCompleted >= 2 ? 'Unlocked' : `${comfortCompleted}/2 comfort dramas`,
      icon: 'tea',
    },
    {
      id: 'five-star-curator',
      title: 'Five-Star Curator',
      description: 'Award a 5-star rating to 3 unforgettable dramas.',
      category: 'Ratings',
      unlocked: fiveStarCount >= 3,
      progressLabel: fiveStarCount >= 3 ? `${fiveStarCount} rated 5★` : `${fiveStarCount}/3 rated 5★`,
      icon: 'star',
    },
    {
      id: 'dynasty-dreamer',
      title: 'Dynasty Dreamer',
      description: 'Watch or complete 2 Historical / Period dramas.',
      category: 'Genre',
      unlocked: historicalTracked >= 2,
      progressLabel:
        historicalTracked >= 2 ? 'Unlocked' : `${historicalTracked}/2 historical`,
      icon: 'crown',
    },
    {
      id: 'midnight-marathoner',
      title: 'Midnight Marathoner',
      description: 'Watch 30+ episodes in a single month.',
      category: 'Activity',
      unlocked: peakMonthEpisodes >= 30 || totalEpisodesWatched >= 120,
      progressLabel:
        peakMonthEpisodes >= 30
          ? `Peak ${peakMonthEpisodes} eps/mo`
          : `${peakMonthEpisodes}/30 eps in a month`,
      icon: 'moon',
    },
  ];

  return {
    rank,
    completedCount,
    watchingCount: watchingEntries.length,
    wantToWatchCount: wantEntries.length,
    totalEpisodesWatched,
    averageRating,
    countriesExplored,
    countryCounts,
    favouriteGenres,
    dramaDna,
    badges,
  };
}
