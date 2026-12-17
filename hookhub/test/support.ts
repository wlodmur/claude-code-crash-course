import { openDatabase } from '../src/db/connection.ts';
import type { HookEntry } from '../src/models/hook-entry.ts';
import { HookModel } from '../src/models/hook.ts';

export const entry = (overrides: Partial<HookEntry> = {}): HookEntry => ({
  repo: 'acme/guard',
  name: 'Guard',
  description: 'Blocks risky commands',
  category: 'safety',
  events: ['PreToolUse'],
  tags: ['secrets'],
  ...overrides,
});

export const sample = [
  entry(),
  entry({ repo: 'bob/chime', name: 'chime', description: 'Plays 100% of sounds', category: 'notifications', events: ['Stop', 'Notification'], tags: ['audio'] }),
  entry({ repo: 'cat/logger', name: 'Logger', description: 'Logs tool calls', category: 'observability', events: ['PreToolUse', 'Stop'], tags: ['python'] }),
];

export function setup(entries: HookEntry[] = sample) {
  const db = openDatabase(':memory:');
  const hooks = new HookModel(db);
  hooks.sync(entries);
  return { db, hooks };
}
