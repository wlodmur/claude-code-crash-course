import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { config } from '../src/config.ts';
import { parseHookEntries } from '../src/models/hook-entry.ts';
import { groupEvents, HOOK_EVENTS } from '../src/models/hook-events.ts';
import type { HookFilters } from '../src/models/hook.ts';
import { entry, sample, setup } from './support.ts';

const names = (filters: HookFilters, hooks = setup().hooks) => hooks.search(filters).map((hook) => hook.name);

test('search covers name, owner, description and tags, ignoring case', () => {
  assert.deepEqual(names({ q: 'GUARD' }), ['Guard']);
  assert.deepEqual(names({ q: 'bob' }), ['chime']);
  assert.deepEqual(names({ q: 'tool calls' }), ['Logger']);
  assert.deepEqual(names({ q: 'python' }), ['Logger']);
});

test('every search word must match, and wildcards are literal', () => {
  assert.deepEqual(names({ q: 'cat python' }), ['Logger']);
  assert.deepEqual(names({ q: 'cat audio' }), []);
  assert.deepEqual(names({ q: '%' }), ['chime']);
  assert.deepEqual(names({ q: '_' }), []);
  assert.deepEqual(names({ q: "' OR 1=1 --" }), []);
});

test('events combine with OR; search, category and events combine with AND', () => {
  assert.deepEqual(names({ events: ['Notification', 'PreToolUse'] }), ['chime', 'Guard', 'Logger']);
  assert.deepEqual(names({ events: ['PreToolUse'], category: 'safety' }), ['Guard']);
  assert.deepEqual(names({ events: ['PreToolUse'], category: 'safety', q: 'python' }), []);
});

test('sorts by stars, date and name, with missing stats last', () => {
  const { hooks } = setup();
  hooks.updateStats('cat/logger', { stars: 5, pushedAt: '2026-01-01T00:00:00Z', archived: false });
  hooks.updateStats('bob/chime', { stars: 1, pushedAt: '2026-06-01T00:00:00Z', archived: true });
  assert.deepEqual(names({ sort: 'stars' }, hooks), ['Logger', 'chime', 'Guard']);
  assert.deepEqual(names({ sort: 'updated' }, hooks), ['chime', 'Logger', 'Guard']);
  assert.deepEqual(names({ sort: 'name' }, hooks), ['chime', 'Guard', 'Logger']);
});

test('sync adds, updates and removes hooks while keeping stats', () => {
  const { hooks } = setup();
  hooks.updateStats('acme/guard', { stars: 9, pushedAt: '2026-01-01T00:00:00Z', archived: false });
  hooks.sync([entry({ repo: 'Acme/Guard', name: 'Guard 2', events: ['Stop'], tags: [] }), entry({ repo: 'new/one', name: 'One' })]);
  const [guard, one, ...rest] = hooks.search();
  assert.equal(rest.length, 0);
  assert.equal(guard?.name, 'Guard 2');
  assert.equal(guard?.stars, 9);
  assert.deepEqual(guard?.events, ['Stop']);
  assert.equal(one?.stars, null);
});

test('a failed sync changes nothing', () => {
  const { hooks } = setup();
  assert.throws(() => hooks.sync([entry({ repo: 'new/one', events: ['Stop', 'Stop'] })]));
  assert.equal(hooks.count(), sample.length);
});

test('invalid entries are rejected', () => {
  const bad: [object, RegExp][] = [
    [{ repo: 'https://evil.example/x' }, /owner\/name/],
    [{ repo: 'acme/..' }, /owner\/name/],
    [{ events: ['NotAnEvent'] }, /events/],
    [{ events: [] }, /events/],
    [{ category: 'other' }, /category/],
    [{ extra: true }, /extra/],
  ];
  for (const [change, message] of bad) {
    assert.throws(() => parseHookEntries([{ ...entry(), ...change }]), message);
  }
  assert.throws(() => parseHookEntries([entry(), entry({ repo: 'ACME/guard' })]), /duplicate repo/);
});

test('the real hook list is valid', () => {
  assert.ok(parseHookEntries(JSON.parse(readFileSync(config.hooksFile, 'utf8'))).length > 0);
});

test('there are 35 distinct events, and grouping hides unused ones', () => {
  assert.equal(new Set(HOOK_EVENTS).size, 35);
  assert.equal(HOOK_EVENTS.length, 35);
  assert.deepEqual(groupEvents(['Stop', 'PreToolUse', 'PostToolUse']), [
    { label: 'Tools', events: ['PreToolUse', 'PostToolUse'] },
    { label: 'Turn end', events: ['Stop'] },
  ]);
});

test('hook events are listed in lifecycle order', () => {
  const { hooks } = setup([entry({ events: ['ConfigChange', 'Stop', 'PreToolUse'] })]);
  assert.deepEqual(hooks.search()[0]?.events, ['PreToolUse', 'Stop', 'ConfigChange']);
});
