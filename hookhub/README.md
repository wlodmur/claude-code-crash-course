# HookHub

A directory of Claude Code hooks on GitHub. Classic MVC: Express, EJS and SQLite, in TypeScript.

## Run it

Needs Node 24 or later.

```bash
npm install
npm run db:seed         # load data/hooks.json into SQLite
npm run stats:refresh   # fetch stars and dates from GitHub
npm run dev             # http://localhost:3000
```

`npm test` runs the tests and `npm run typecheck` checks types. There is no build step.

## Add a hook

1. Add an entry to `data/hooks.json`. Take its events from the repo's own code or README.
2. Run `npm run db:seed`, then `npm run stats:refresh`.

Seeding makes the database match the file: it adds, updates and removes hooks, and keeps existing stats. An invalid entry stops it before anything changes. Categories are listed in `src/models/categories.ts`, and event names in `src/models/hook-events.ts`.

## Settings

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Web server port |
| `DATABASE_PATH` | `data/hookhub.db` | SQLite file |
| `SUBMISSION_REPO` | `wlodmur/claude-code-crash-course` | Receives "Submit a hook" issues; issues must be enabled |
| `GITHUB_TOKEN` | none | Optional; raises GitHub's limit of 60 requests an hour |

## Where things are

- `src/models`: data rules and all SQL
- `src/controllers`: read the request, call a model, render a view
- `src/views`: EJS templates
- `public`: styles and optional browser scripts; filtering also works without JavaScript
- `scripts`: seeding and stats refresh
