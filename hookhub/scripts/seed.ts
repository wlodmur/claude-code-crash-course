import { readFileSync } from 'node:fs';
import { config } from '../src/config.ts';
import { openDatabase } from '../src/db/connection.ts';
import { parseHookEntries } from '../src/models/hook-entry.ts';
import { HookModel } from '../src/models/hook.ts';

try {
  const entries = parseHookEntries(JSON.parse(readFileSync(config.hooksFile, 'utf8')));
  const hooks = new HookModel(openDatabase(config.databasePath));
  hooks.sync(entries);
  console.log(`Seeded ${hooks.count()} hooks.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error('Nothing was changed.');
  process.exitCode = 1;
}
