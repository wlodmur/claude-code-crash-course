import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.ts';
import { entry, setup } from './support.ts';

const app = createApp(setup().db);
const cards = (html: string) => html.match(/<li class="card">/g)?.length ?? 0;

test('the page lists every hook with a GitHub link', async () => {
  const { status, text } = await request(app).get('/');
  assert.equal(status, 200);
  assert.equal(cards(text), 3);
  assert.match(text, /href="https:\/\/github\.com\/acme\/guard" target="_blank" rel="noopener"/);
});

test('filters come from the URL and stay selected', async () => {
  const { text } = await request(app).get('/?event=Stop&event=Notification&category=notifications&sort=name&q=chime');
  assert.equal(cards(text), 1);
  assert.match(text, /1 of 3 hooks/);
  assert.match(text, /value="Stop" checked/);
  assert.match(text, /value="notifications" selected/);
  assert.match(text, /value="name" selected/);
});

test('the event filter only offers events in use', async () => {
  const { text } = await request(app).get('/');
  assert.match(text, /<legend>Tools<\/legend>/);
  assert.doesNotMatch(text, /value="PostToolUse"/);
  assert.doesNotMatch(text, /<legend>Worktrees<\/legend>/);
});

test('unknown or odd query values are ignored', async () => {
  for (const query of ['category=nope', 'sort=toString', 'event=Nope', 'q[a]=1', 'sort=x&sort=y', 'category=__proto__']) {
    const { status, text } = await request(app).get(`/?${query}`);
    assert.equal(status, 200, query);
    assert.equal(cards(text), 3, query);
  }
});

test('no matches shows a way back', async () => {
  const { text } = await request(app).get('/?q=zzz');
  assert.match(text, /No hooks match/);
});

test('queries and stored text are escaped', async () => {
  const unsafe = createApp(setup([entry({ name: '<img src=x>', description: '<b>bold</b>' })]).db);
  const { text } = await request(unsafe).get('/').query({ q: '"><script>alert(1)</script>' });
  assert.doesNotMatch(text, /<script>alert/);
  const all = await request(unsafe).get('/');
  assert.doesNotMatch(all.text, /<img src=x>|<b>bold/);
});

test('archived hooks are labelled, and missing stats are left out', async () => {
  const { db, hooks } = setup([entry()]);
  const page = createApp(db);
  assert.doesNotMatch((await request(page).get('/')).text, /class="stats"|Archived/);
  hooks.updateStats('acme/guard', { stars: 4011, pushedAt: '2026-12-16T00:00:00Z', archived: true });
  const { text } = await request(page).get('/');
  assert.match(text, /Archived/);
  assert.match(text, /4K/);
  assert.match(text, /16 Dec 2026/);
});

test('submit redirects to a prefilled GitHub issue', async () => {
  const { status, headers } = await request(app).get('/submit');
  assert.equal(status, 302);
  const url = new URL(headers.location!);
  assert.equal(url.origin, 'https://github.com');
  assert.match(url.pathname, /\/issues\/new$/);
  assert.match(url.searchParams.get('body')!, /Repository URL/);
});

test('unknown and malformed addresses get error pages', async () => {
  assert.equal((await request(app).get('/nope')).status, 404);
  assert.equal((await request(app).get('/%E0')).status, 404);
});

test('a failure shows an error page without details', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { db } = setup();
  const broken = createApp(db);
  db.close();
  const { status, text } = await request(broken).get('/');
  assert.equal(status, 500);
  assert.match(text, /Something went wrong/);
  assert.doesNotMatch(text, /database|node_modules/);
});

test('security headers are set', async () => {
  const { headers } = await request(app).get('/');
  assert.match(headers['content-security-policy']!, /script-src 'self'/);
  assert.equal(headers['x-powered-by'], undefined);
});
