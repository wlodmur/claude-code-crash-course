import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchRepoStats } from '../src/github.ts';

const reply = (status: number, body: object = {}, headers = {}) =>
  (async () => Response.json(body, { status, headers })) as typeof fetch;
const body = { full_name: 'acme/guard', stargazers_count: 3, pushed_at: '2026-01-01T00:00:00Z', archived: true };

test('reads stats', async () => {
  assert.deepEqual(await fetchRepoStats('acme/guard', undefined, reply(200, body)), {
    stars: 3,
    pushedAt: '2026-01-01T00:00:00Z',
    archived: true,
  });
});

test('reports missing, renamed and rate-limited repos', async () => {
  await assert.rejects(fetchRepoStats('acme/guard', undefined, reply(404)), /not found/);
  await assert.rejects(fetchRepoStats('acme/old', undefined, reply(200, body)), /renamed to acme\/guard/);
  await assert.rejects(fetchRepoStats('acme/guard', undefined, reply(403, {}, { 'x-ratelimit-remaining': '0' })), /rate limit/);
});
