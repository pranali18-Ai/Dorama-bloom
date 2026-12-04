import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { createTmdbRouter } from './tmdbProxy.ts';

interface CapturedRequest {
  url: string;
  headers: Record<string, string>;
}

async function withProxyServer(
  options: {
    readAccessToken?: string;
    apiKey?: string;
    handler?: (url: URL, req: CapturedRequest) => {
      status?: number;
      headers?: Record<string, string>;
      body: unknown;
    };
  },
  fn: (baseUrl: string, calls: CapturedRequest[]) => Promise<void>
): Promise<void> {
  const calls: CapturedRequest[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const urlStr = typeof input === 'string' ? input : input.toString();
    const headers: Record<string, string> = {};
    if (init?.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)) {
      for (const [k, v] of Object.entries(init.headers)) {
        headers[k.toLowerCase()] = String(v);
      }
    }
    const captured: CapturedRequest = { url: urlStr, headers };
    calls.push(captured);

    const parsed = new URL(urlStr);
    const mock = options.handler
      ? options.handler(parsed, captured)
      : { status: 200, body: { page: 1, total_pages: 1, total_results: 0, results: [] } };

    return new Response(JSON.stringify(mock.body), {
      status: mock.status ?? 200,
      headers: {
        'content-type': 'application/json',
        ...(mock.headers ?? {}),
      },
    });
  };

  const app = express();
  app.use(
    '/api/tmdb',
    createTmdbRouter({
      fetchImpl,
      getCredentials: () => ({
        readAccessToken: options.readAccessToken,
        apiKey: options.apiKey,
      }),
    })
  );

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await fn(baseUrl, calls);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('returns unconfigured status and 503 when server credentials are missing', async () => {
  await withProxyServer({}, async (baseUrl, calls) => {
    const statusRes = await fetch(`${baseUrl}/api/tmdb/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { configured: boolean; authMethod: string };
    assert.deepEqual(statusJson, { configured: false, authMethod: 'none' });

    const discoverRes = await fetch(`${baseUrl}/api/tmdb/discover?country=KR`);
    assert.equal(discoverRes.status, 503);
    const errorJson = (await discoverRes.json()) as { code: string };
    assert.equal(errorJson.code, 'TMDB_NOT_CONFIGURED');
    assert.equal(calls.length, 0);
  });
});

test('fetches Korean, Chinese, Japanese, and Thai dramas with validated origin country filters and Bearer auth', async () => {
  const countrySamples: Record<string, { id: number; name: string; origin_country: string[] }> = {
    KR: { id: 94796, name: 'Crash Landing on You', origin_country: ['KR'] },
    CN: { id: 210733, name: 'Hidden Love', origin_country: ['CN'] },
    JP: { id: 135238, name: 'First Love', origin_country: ['JP'] },
    TH: { id: 100757, name: '2gether', origin_country: ['TH'] },
  };

  await withProxyServer(
    {
      readAccessToken: 'test-read-token-123',
      handler: (url) => {
        const country = url.searchParams.get('with_origin_country') ?? 'KR';
        const sample = countrySamples[country];
        return {
          status: 200,
          body: {
            page: Number(url.searchParams.get('page') ?? 1),
            total_pages: 3,
            total_results: 60,
            results: sample ? [sample] : [],
          },
        };
      },
    },
    async (baseUrl, calls) => {
      const statusRes = await fetch(`${baseUrl}/api/tmdb/status`);
      const statusJson = (await statusRes.json()) as { configured: boolean; authMethod: string };
      assert.deepEqual(statusJson, { configured: true, authMethod: 'bearer_token' });

      for (const code of ['KR', 'CN', 'JP', 'TH'] as const) {
        const res = await fetch(`${baseUrl}/api/tmdb/discover?country=${code}&page=1`);
        assert.equal(res.status, 200);
        const json = (await res.json()) as {
          results: Array<{ id: number; name: string; origin_country: string[] }>;
        };
        assert.equal(json.results.length, 1);
        assert.equal(json.results[0].name, countrySamples[code].name);
        assert.deepEqual(json.results[0].origin_country, [code]);
      }

      assert.equal(calls.length, 4);
      for (const call of calls) {
        assert.ok(call.url.startsWith('https://api.themoviedb.org/3/discover/tv?'));
        assert.equal(call.headers.authorization, 'Bearer test-read-token-123');
        assert.ok(!call.url.includes('api_key='));
      }
    }
  );
});

test('supports pagination and caches identical upstream requests', async () => {
  await withProxyServer(
    {
      apiKey: 'test-api-key-456',
      handler: (url) => {
        const page = Number(url.searchParams.get('page') ?? 1);
        return {
          status: 200,
          body: {
            page,
            total_pages: 5,
            total_results: 100,
            results: [{ id: 1000 + page, name: `Drama Page ${page}`, origin_country: ['KR'] }],
          },
        };
      },
    },
    async (baseUrl, calls) => {
      const p1a = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=1`).then((r) => r.json());
      const p1b = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=1`).then((r) => r.json());
      const p2 = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=2`).then((r) => r.json());

      assert.deepEqual(p1a, p1b);
      assert.equal((p1a as { page: number }).page, 1);
      assert.equal((p2 as { page: number }).page, 2);
      // Page 1 should only have been fetched once thanks to server TTL cache
      assert.equal(calls.length, 2);
    }
  );
});

test('searches Asian dramas by title, filters out non-Asian shows, and handles empty results', async () => {
  await withProxyServer(
    {
      readAccessToken: 'test-token',
      handler: (url) => {
        const q = url.searchParams.get('query');
        if (q === 'no-such-drama-xyz') {
          return {
            status: 200,
            body: { page: 1, total_pages: 0, total_results: 0, results: [] },
          };
        }
        return {
          status: 200,
          body: {
            page: 1,
            total_pages: 1,
            total_results: 3,
            results: [
              { id: 101, name: 'Lovely Runner', origin_country: ['KR'] },
              { id: 102, name: 'US Non-Asian Show', origin_country: ['US'] },
              { id: 103, name: 'Love Between Fairy and Devil', origin_country: ['CN'] },
            ],
          },
        };
      },
    },
    async (baseUrl) => {
      const allRes = await fetch(`${baseUrl}/api/tmdb/search?q=Love`).then((r) => r.json()) as {
        results: Array<{ id: number; origin_country: string[] }>;
      };
      assert.equal(allRes.results.length, 2);
      assert.deepEqual(
        allRes.results.map((r) => r.id),
        [101, 103]
      );

      const cnRes = await fetch(`${baseUrl}/api/tmdb/search?q=Love&country=CN`).then((r) => r.json()) as {
        results: Array<{ id: number }>;
      };
      assert.deepEqual(
        cnRes.results.map((r) => r.id),
        [103]
      );

      const emptyRes = await fetch(`${baseUrl}/api/tmdb/search?q=no-such-drama-xyz`).then((r) => r.json()) as {
        total_results: number;
        results: unknown[];
      };
      assert.equal(emptyRes.total_results, 0);
      assert.equal(emptyRes.results.length, 0);
    }
  );
});

test('fetches TV details, seasons, episodes and rejects malformed or traversal IDs', async () => {
  await withProxyServer(
    {
      readAccessToken: 'test-token',
      handler: (url) => {
        if (url.pathname.endsWith('/tv/94796')) {
          return {
            status: 200,
            body: {
              id: 94796,
              name: 'Crash Landing on You',
              origin_country: ['KR'],
              number_of_seasons: 1,
              number_of_episodes: 16,
            },
          };
        }
        if (url.pathname.endsWith('/tv/94796/season/1')) {
          return {
            status: 200,
            body: {
              id: 134565,
              season_number: 1,
              name: 'Season 1',
              episode_count: 16,
              episodes: [{ id: 1, episode_number: 1, season_number: 1, name: 'Episode 1' }],
            },
          };
        }
        if (url.pathname.endsWith('/tv/94796/season/1/episode/1')) {
          return {
            status: 200,
            body: { id: 1, episode_number: 1, season_number: 1, name: 'Episode 1' },
          };
        }
        return { status: 404, body: { status_message: 'Not found' } };
      },
    },
    async (baseUrl, calls) => {
      const detailRes = await fetch(`${baseUrl}/api/tmdb/tv/94796`);
      assert.equal(detailRes.status, 200);
      const detail = (await detailRes.json()) as { id: number; name: string };
      assert.equal(detail.id, 94796);

      const seasonRes = await fetch(`${baseUrl}/api/tmdb/tv/94796/season/1`);
      assert.equal(seasonRes.status, 200);
      const season = (await seasonRes.json()) as { episodes: Array<{ name: string }> };
      assert.equal(season.episodes[0].name, 'Episode 1');

      const epRes = await fetch(`${baseUrl}/api/tmdb/tv/94796/season/1/episode/1`);
      assert.equal(epRes.status, 200);

      // Malformed IDs must be rejected with 400 and never trigger upstream fetch
      const callsBeforeBad = calls.length;
      const badId1 = await fetch(`${baseUrl}/api/tmdb/tv/not-a-number`);
      assert.equal(badId1.status, 400);
      const badId2 = await fetch(`${baseUrl}/api/tmdb/tv/94796/season/abc`);
      assert.equal(badId2.status, 400);
      assert.equal(calls.length, callsBeforeBad);
    }
  );
});

test('propagates 429 rate-limit Retry-After, 401 auth errors, and 500 upstream errors cleanly', async () => {
  await withProxyServer(
    {
      readAccessToken: 'test-token',
      handler: (url) => {
        const page = url.searchParams.get('page');
        if (page === '1') {
          return { status: 429, headers: { 'retry-after': '15' }, body: { status_message: 'Rate limit' } };
        }
        if (page === '2') {
          return { status: 401, body: { status_message: 'Invalid API key' } };
        }
        return { status: 500, body: { status_message: 'Internal error' } };
      },
    },
    async (baseUrl) => {
      const rateLimited = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=1`);
      assert.equal(rateLimited.status, 429);
      assert.equal(rateLimited.headers.get('retry-after'), '15');
      const rlBody = (await rateLimited.json()) as { code: string; retryAfterSeconds: number };
      assert.equal(rlBody.code, 'TMDB_RATE_LIMITED');
      assert.equal(rlBody.retryAfterSeconds, 15);

      const authFailed = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=2`);
      assert.equal(authFailed.status, 401);
      const authBody = (await authFailed.json()) as { code: string };
      assert.equal(authBody.code, 'TMDB_AUTH_FAILED');

      const upstreamErr = await fetch(`${baseUrl}/api/tmdb/discover?country=KR&page=3`);
      assert.equal(upstreamErr.status, 502);
      const upBody = (await upstreamErr.json()) as { code: string };
      assert.equal(upBody.code, 'TMDB_UPSTREAM_ERROR');
    }
  );
});
