# HookHub: notes for AI sessions

State as of 2026-12-17: version 1 of `../SPEC.md` is complete. It is not deployed. Setup, settings and how to add a hook are in `README.md`; this file covers what is not obvious from there.

## Stack

Express 5, EJS, Helmet, Zod and SQLite (`node:sqlite`) on Node 24+. Node runs the TypeScript directly: no build step, no bundler, plain CSS.

- Import local files with their `.ts` extension, and use only erasable syntax (no enums or constructor parameter properties). `npm run typecheck` enforces this.
- `node:sqlite` prints an experimental warning; the npm scripts silence it.

## Request flow

`src/routes.ts` → controller cleans the query → `HookModel` queries SQLite → EJS view.

- All SQL lives in `src/models/hook.ts`. Views only display what they are given.
- Unknown query values are ignored, never an error.
- `GET /submit` redirects to a prefilled issue on `SUBMISSION_REPO`.

## Data

- `data/hooks.json` is the source of truth. `data/hookhub.db` is gitignored and can be rebuilt with `db:seed` and `stats:refresh`.
- Stats live only in the database. Page visits never call GitHub. Refreshing is manual.
- The schema uses `CREATE TABLE IF NOT EXISTS` and there are no migrations: after a schema change, delete the database and reseed.
- `src/models/hook-events.ts` holds the 35 events from https://code.claude.com/docs/en/hooks, in filter groups. A test checks the count, so update both when the docs change.
- Take a hook's events from its repo's code, config or README; never guess. Listed repos were read, not installed or security-reviewed.
- Left out on purpose: `cso1z/claude-ip-guard` (built around avoiding account bans for restricted locations) and `win4r/claude-code-hooks` (tied to one chat setup).

## Front end

- Filters are a GET form that must keep working without JavaScript. `public/app.js` fetches the same URL and swaps in the `data-results`, `data-count` and `data-clear` parts, so keep those attributes.
- `public/theme.js` loads in `<head>` to avoid a flash of the wrong theme.
- The content security policy blocks inline scripts and styles. Put them in `public/`.
- Colours are `light-dark()` variables at the top of `public/styles.css`.

## Differences from the spec

- Card descriptions show up to three lines, not two.
- Cards show three events, then "+N more".

## Checks

Run `npm run typecheck` and `npm test` (23 tests, in-memory database) after changes. Check UI changes in a browser in both themes, at phone and desktop widths. There are no committed browser tests and no CI for this app.

## Open items

- Not confirmed: that GitHub accepts issues on the default `SUBMISSION_REPO`.
- Outside version 1: handler type filter, accounts, ratings, admin, detail pages, one-click install, automatic discovery, scheduled stats refresh, deployment.
