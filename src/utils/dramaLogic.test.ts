import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_USER_STATE, SAMPLE_DRAMAS } from '../data/sampleDramas';
import {
  computeJourneyStats,
  filterDramas,
  getDramaRank,
  getRecommendedDramas,
  getSimilarDramas,
} from './dramaLogic';

test('getDramaRank returns exact rank tiers across all boundaries', () => {
  assert.equal(getDramaRank(0).current.title, 'Drama Newbie');
  assert.equal(getDramaRank(4).current.title, 'Drama Newbie');
  assert.equal(getDramaRank(4).dramasToNext, 1);

  assert.equal(getDramaRank(5).current.title, 'Romance Seeker');
  assert.equal(getDramaRank(14).current.title, 'Romance Seeker');

  assert.equal(getDramaRank(15).current.title, 'Drama Addict');
  assert.equal(getDramaRank(29).current.title, 'Drama Addict');

  assert.equal(getDramaRank(30).current.title, 'Drama Enthusiast');
  assert.equal(getDramaRank(49).current.title, 'Drama Enthusiast');

  assert.equal(getDramaRank(50).current.title, 'Drama Queen/King');
  assert.equal(getDramaRank(99).current.title, 'Drama Queen/King');

  const legend = getDramaRank(100);
  assert.equal(legend.current.title, 'Asian Drama Legend');
  assert.equal(legend.next, null);
  assert.equal(legend.progressPercent, 100);
});

test('filterDramas filters accurately by country, genre, mood, trope, year, and query', () => {
  const baseFilters = {
    query: '',
    country: 'All' as const,
    genre: 'All' as const,
    yearRange: 'all' as const,
    mood: 'All' as const,
    trope: 'All' as const,
  };

  const all = filterDramas(SAMPLE_DRAMAS, baseFilters);
  assert.equal(all.length, SAMPLE_DRAMAS.length);

  const koreanOnly = filterDramas(SAMPLE_DRAMAS, { ...baseFilters, country: 'South Korea' });
  assert.ok(koreanOnly.length >= 6);
  assert.ok(koreanOnly.every((d) => d.country === 'South Korea'));

  const chinaFantasy = filterDramas(SAMPLE_DRAMAS, {
    ...baseFilters,
    country: 'China',
    mood: 'fantasy',
  });
  assert.equal(chinaFantasy.length, 1);
  assert.equal(chinaFantasy[0].id, 'cd-lotus-lanterns');

  const happyEnding = filterDramas(SAMPLE_DRAMAS, {
    ...baseFilters,
    mood: 'happy-ending',
  });
  assert.ok(happyEnding.every((d) => d.happyEnding));

  const queryMatch = filterDramas(SAMPLE_DRAMAS, {
    ...baseFilters,
    query: 'Kamakura',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].country, 'Japan');

  const noMatch = filterDramas(SAMPLE_DRAMAS, {
    ...baseFilters,
    query: 'zzznonexistentdrama',
  });
  assert.equal(noMatch.length, 0);
});

test('getRecommendedDramas prioritizes South Korea and excludes completed/dropped titles', () => {
  const recs = getRecommendedDramas(
    SAMPLE_DRAMAS,
    INITIAL_USER_STATE.profile,
    INITIAL_USER_STATE.entries,
    5
  );
  assert.equal(recs.length, 5);
  assert.equal(recs[0].country, 'South Korea');
  for (const drama of recs) {
    const status = INITIAL_USER_STATE.entries[drama.id]?.status;
    assert.notEqual(status, 'completed');
    assert.notEqual(status, 'dropped');
    assert.notEqual(status, 'watching');
  }
});

test('computeJourneyStats computes accurate completed counts, countries, rank, and badges', () => {
  const stats = computeJourneyStats(
    SAMPLE_DRAMAS,
    INITIAL_USER_STATE.entries,
    INITIAL_USER_STATE.monthlyActivity
  );
  assert.equal(stats.completedCount, 6);
  assert.equal(stats.rank.current.title, 'Romance Seeker');
  assert.ok(stats.countriesExplored.length >= 5);
  assert.ok(stats.totalEpisodesWatched > 100);
  assert.equal(stats.badges.find((b) => b.id === 'first-bloom')?.unlocked, true);
  assert.equal(stats.badges.find((b) => b.id === 'passport-petals')?.unlocked, true);
});

test('getSimilarDramas excludes target drama and returns requested count', () => {
  const target = SAMPLE_DRAMAS[0];
  const similar = getSimilarDramas(target, SAMPLE_DRAMAS, 4);
  assert.equal(similar.length, 4);
  assert.ok(similar.every((d) => d.id !== target.id));
});
