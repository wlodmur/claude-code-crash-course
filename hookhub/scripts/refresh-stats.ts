import { config } from '../src/config.ts';
import { openDatabase } from '../src/db/connection.ts';
import { fetchRepoStats } from '../src/github.ts';
import { HookModel } from '../src/models/hook.ts';

const hooks = new HookModel(openDatabase(config.databasePath));
const repos = hooks.repos();
let failed = 0;

for (const repo of repos) {
  try {
    hooks.updateStats(repo, await fetchRepoStats(repo, process.env.GITHUB_TOKEN));
  } catch (error) {
    failed += 1;
    console.error(`${repo}: ${error instanceof Error ? error.message : error} (old stats kept)`);
  }
}

if (repos.length === 0) console.error('No hooks in the database. Run "npm run db:seed" first.');
else console.log(`Refreshed ${repos.length - failed} of ${repos.length} hooks.`);
if (failed > 0 || repos.length === 0) process.exitCode = 1;
