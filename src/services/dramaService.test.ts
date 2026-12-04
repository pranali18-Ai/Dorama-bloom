import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTmdbImageUrl } from './tmdb.ts';
import {
  dedupeDramasByTmdbId,
  extractTmdbIdFromDramaId,
  mapCountryToIsoCode,
  mapYearRangeToDates,
  normalizeTmdbSeasonEpisodes,
  normalizeTmdbTvDetails,
  normalizeTmdbTvSummary,
  resolveCountryFromIso,
} from './dramaService.ts';

test('normalizes Korean, Chinese, Japanese, Thai, and Other Asian TV series accurately without mislabeling', () => {
  const kr = normalizeTmdbTvSummary({
    id: 94796,
    name: 'Crash Landing on You',
    original_name: '사랑의 불시착',
    origin_country: ['KR'],
    original_language: 'ko',
    first_air_date: '2019-12-14',
    vote_average: 8.74,
    vote_count: 1200,
    poster_path: '/cloy.jpg',
    backdrop_path: '/cloy_bg.jpg',
    genre_ids: [18, 35],
    overview: 'A South Korean heiress crash-lands in North Korea.',
  });
  assert.equal(kr.id, 'tmdb-tv-94796');
  assert.equal(kr.tmdbId, 94796);
  assert.equal(kr.mediaType, 'tv');
  assert.equal(kr.dataSource, 'tmdb');
  assert.equal(kr.country, 'South Korea');
  assert.equal(kr.originCountryLabel, 'South Korea');
  assert.equal(kr.year, 2019);
  assert.equal(kr.rating, 8.7);
  assert.equal(kr.posterImage, 'https://image.tmdb.org/t/p/w500/cloy.jpg');
  assert.equal(kr.backdropImage, 'https://image.tmdb.org/t/p/w1280/cloy_bg.jpg');

  const cn = normalizeTmdbTvSummary({
    id: 210733,
    name: 'Hidden Love',
    origin_country: ['CN'],
    original_language: 'zh',
    first_air_date: '2023-06-20',
  });
  assert.equal(cn.country, 'China');
  assert.equal(cn.originCountryLabel, 'China');

  const jp = normalizeTmdbTvSummary({
    id: 135238,
    name: 'First Love',
    origin_country: ['JP'],
    original_language: 'ja',
    first_air_date: '2022-11-24',
  });
  assert.equal(jp.country, 'Japan');
  assert.equal(jp.originCountryLabel, 'Japan');

  const th = normalizeTmdbTvSummary({
    id: 100757,
    name: '2gether',
    origin_country: ['TH'],
    original_language: 'th',
    first_air_date: '2020-02-21',
  });
  assert.equal(th.country, 'Thailand');
  assert.equal(th.originCountryLabel, 'Thailand');

  // Singapore show must map to Other Asia with exact label 'Singapore', never South Korea
  const sg = normalizeTmdbTvSummary({
    id: 55555,
    name: 'Emerald Hill',
    origin_country: ['SG'],
    original_language: 'zh',
  });
  assert.equal(sg.country, 'Other Asia');
  assert.equal(sg.originCountryLabel, 'Singapore');
  assert.notEqual(sg.country, 'South Korea');
});

test('never fabricates missing ratings, dates, episode counts, posters, or synopses', () => {
  const sparse = normalizeTmdbTvDetails({
    id: 777001,
    name: 'Upcoming Untested Drama',
    origin_country: ['TW'],
    original_language: 'zh',
    first_air_date: '',
    overview: '   ',
    poster_path: null,
    backdrop_path: null,
    vote_average: 0,
    vote_count: 0,
    number_of_episodes: 0,
    number_of_seasons: 0,
    episode_run_time: [],
    networks: [],
    genres: [],
  });

  assert.equal(sparse.country, 'Taiwan');
  assert.equal(sparse.year, null);
  assert.equal(sparse.firstAirDate, null);
  assert.equal(sparse.rating, null);
  assert.equal(sparse.episodes, null);
  assert.equal(sparse.seasons, null);
  assert.equal(sparse.runtimeMinutes, null);
  assert.equal(sparse.network, null);
  assert.equal(sparse.synopsis, null);
  assert.equal(sparse.posterImage, null);
  assert.equal(sparse.backdropImage, null);
  assert.deepEqual(sparse.cast, []);
});

test('normalizes full TV details including cast, crew, seasons, external IDs, and episodes', () => {
  const details = normalizeTmdbTvDetails({
    id: 94796,
    name: 'Crash Landing on You',
    origin_country: ['KR'],
    original_language: 'ko',
    first_air_date: '2019-12-14',
    status: 'Ended',
    number_of_episodes: 16,
    number_of_seasons: 1,
    episode_run_time: [70],
    vote_average: 8.7,
    vote_count: 1450,
    networks: [{ id: 866, name: 'tvN' }],
    genres: [
      { id: 18, name: 'Drama' },
      { id: 35, name: 'Comedy' },
    ],
    seasons: [
      {
        id: 134565,
        season_number: 1,
        name: 'Season 1',
        episode_count: 16,
        air_date: '2019-12-14',
        poster_path: '/s1.jpg',
      },
    ],
    credits: {
      cast: [
        { id: 1, name: 'Hyun Bin', character: 'Ri Jeong-hyeok', profile_path: '/hb.jpg' },
        { id: 2, name: 'Son Ye-jin', character: 'Yoon Se-ri', profile_path: null },
      ],
      crew: [
        { id: 10, name: 'Lee Jung-hyo', job: 'Director', department: 'Directing' },
        { id: 11, name: 'Random Grip', job: 'Key Grip', department: 'Camera' },
      ],
    },
    external_ids: {
      imdb_id: 'tt10850932',
    },
    recommendations: {
      page: 1,
      total_pages: 1,
      total_results: 2,
      results: [
        { id: 999, name: 'Queen of Tears', origin_country: ['KR'] },
        { id: 999, name: 'Queen of Tears Duplicate', origin_country: ['KR'] },
      ],
    },
  });

  assert.equal(details.seriesStatus, 'Ended');
  assert.equal(details.episodes, 16);
  assert.equal(details.seasons, 1);
  assert.equal(details.runtimeMinutes, 70);
  assert.equal(details.network, 'tvN');
  assert.equal(details.cast.length, 2);
  assert.equal(details.cast[0].profileImage, 'https://image.tmdb.org/t/p/w185/hb.jpg');
  assert.equal(details.cast[1].profileImage, null);
  assert.equal(details.crew?.length, 1);
  assert.equal(details.crew?.[0].name, 'Lee Jung-hyo');
  assert.equal(details.externalIds?.imdbId, 'tt10850932');
  assert.equal(details.recommendations?.length, 1);

  const episodes = normalizeTmdbSeasonEpisodes({
    id: 134565,
    season_number: 1,
    name: 'Season 1',
    episode_count: 16,
    episodes: [
      {
        id: 201,
        episode_number: 1,
        season_number: 1,
        name: 'Episode 1',
        overview: 'Paragliding mishap.',
        air_date: '2019-12-14',
        runtime: 71,
        vote_average: 8.5,
        still_path: '/ep1.jpg',
      },
      {
        id: 202,
        episode_number: 2,
        season_number: 1,
        name: '',
        vote_average: 0,
        still_path: null,
      },
    ],
  });

  assert.equal(episodes.length, 2);
  assert.equal(episodes[0].stillImage, 'https://image.tmdb.org/t/p/w500/ep1.jpg');
  assert.equal(episodes[0].rating, 8.5);
  assert.equal(episodes[1].name, 'Episode 2');
  assert.equal(episodes[1].rating, null);
  assert.equal(episodes[1].stillImage, null);
});

test('deduplicates dramas strictly by TMDB ID across paginated pages', () => {
  const page1 = [
    normalizeTmdbTvSummary({ id: 10, name: 'Show A', origin_country: ['KR'] }),
    normalizeTmdbTvSummary({ id: 20, name: 'Show B', origin_country: ['JP'] }),
  ];
  const page2 = [
    normalizeTmdbTvSummary({ id: 20, name: 'Show B (duplicate)', origin_country: ['JP'] }),
    normalizeTmdbTvSummary({ id: 30, name: 'Show C', origin_country: ['CN'] }),
  ];

  const merged = dedupeDramasByTmdbId([...page1, ...page2]);
  assert.deepEqual(
    merged.map((d) => d.tmdbId),
    [10, 20, 30]
  );
  assert.equal(extractTmdbIdFromDramaId('tmdb-tv-94796'), 94796);
  assert.equal(extractTmdbIdFromDramaId('sample-id'), null);
});

test('validates TMDB image paths safely and maps country/year filters accurately', () => {
  assert.equal(
    buildTmdbImageUrl('/validPoster123.jpg', 'w500'),
    'https://image.tmdb.org/t/p/w500/validPoster123.jpg'
  );
  assert.equal(buildTmdbImageUrl(null), null);
  assert.equal(buildTmdbImageUrl('javascript:alert(1)'), null);
  assert.equal(buildTmdbImageUrl('//evil.example/a.jpg'), null);
  assert.equal(buildTmdbImageUrl('/../etc/passwd'), null);
  assert.equal(buildTmdbImageUrl('/path\\evil.jpg'), null);

  assert.equal(mapCountryToIsoCode('South Korea'), 'KR');
  assert.equal(mapCountryToIsoCode('Other Asia'), 'OTHER');
  assert.equal(mapCountryToIsoCode('All'), 'ALL');
  assert.deepEqual(mapYearRangeToDates('2024-2026'), {
    airDateGte: '2024-01-01',
    airDateLte: '2026-12-31',
  });
  assert.equal(resolveCountryFromIso([], 'ja').country, 'Japan');
});
