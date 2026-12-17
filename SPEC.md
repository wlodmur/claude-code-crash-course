# HookHub: a marketplace for Claude Code hooks

## Context

Claude Code hooks are scattered across GitHub, and searching for them returns many repos that only mention hooks. HookHub is a single page where a developer can find a useful hook, see what it does and whether it is maintained, and click through to its repository.

Decisions made:
- **Classic MVC app**: Express + EJS in TypeScript, rendered on the server, with a SQLite database.
- **Build fresh** in `hookhub/` on `murawski/marketplace`. The older Next.js app on `project/hookhub` is not reused or changed.
- **Curated list plus GitHub stats**: we choose what is listed; GitHub supplies stars and last-updated dates.
- **Version 1 features**: card grid, text search, category and event filters, sorting, submit a hook.
- **Look**: clean directory, light and dark.

## What the user sees

One page, top to bottom:

1. **Header**: HookHub name, "Submit a hook" button, light/dark toggle (follows the system setting until changed).
2. **Intro**: one sentence on what the site is, with the number of hooks listed.
3. **Controls**: search box, category filter, hook event filter (a dropdown panel of checkboxes under group headings), sort menu.
4. **Result count and card grid**: 1 column on mobile, 2 on tablet, 3 on desktop.
5. **Footer**: date stats were last refreshed, a note that HookHub is unofficial and that hooks run shell commands, so review the code before installing.

**Card**: name, owner, two-line description, category, hook events, stars, last updated. The whole card is one link that opens the GitHub repo in a new tab. Archived repos get an "Archived" label. Stats are left out if they have not been fetched yet.

**Behaviour**
- Search matches name, owner, description and tags; it ignores case, and every word must match.
- One category at a time. Multiple events can be selected, and a hook matches if it uses any of them. Search, category and events combine with AND.
- Sort by most stars (default), recently updated, or name.
- The controls are a normal GET form, so every filtered view has its own URL and works without JavaScript. A small script updates the results as you type.
- No results: a message and a "Clear filters" link.
- Submit opens a prefilled GitHub issue asking for repo URL, description, category and events.

## Architecture

| Route | Controller action | Response |
|---|---|---|
| `GET /` | `hooksController.index` | The page, filtered by `q`, `category`, `event`, `sort` |
| `GET /submit` | `submissionsController.create` | Redirect to the prefilled GitHub issue |
| anything else | `errorsController.notFound` | 404 page |

Request flow: route → controller reads and cleans the query → model queries SQLite → controller renders a view. SQL stays in models; views only display what they are given. Unknown filter values are ignored rather than causing an error.

Main files in `hookhub/`:

| Path | Purpose |
|---|---|
| `src/server.ts`, `src/app.ts`, `src/routes.ts` | Startup, Express setup, routes |
| `src/models/hook.ts` | `search`, `count`, `categories`, `events`, `upsert`, `updateStats` |
| `src/models/hook-events.ts` | The 35 hook events and their groups |
| `src/controllers/` | The three controllers above |
| `src/views/` | `hooks/index.ejs`, error pages, and partials for header, footer, filters, results and card |
| `src/db/schema.sql`, `src/db/connection.ts` | Tables and connection |
| `src/config.ts` | Port, database path, repo that receives submissions |
| `data/hooks.json` | The curated list, edited by hand |
| `scripts/seed.ts`, `scripts/refresh-stats.ts` | Load the list; fetch GitHub stats |
| `public/` | `styles.css`, `app.js` |
| `README.md` | How to run it, add a hook and refresh stats |

**Dependencies are kept small**: Express, EJS, Helmet and Zod. SQLite comes from Node's built-in `node:sqlite`, and Node 24 runs TypeScript directly, so there is no native package or build step. CSS is plain. Tests use Node's test runner with Supertest.

## Data

- `hooks`: repo (`owner/name`, unique), name, description, category, stars, last push date, archived flag, stats refresh time.
- `hook_events` and `hook_tags`: one row per hook and event or tag.

**Seeding** (`npm run db:seed`) validates `data/hooks.json` and makes the database match it: adds, updates and removes hooks while keeping existing stats. An invalid or duplicate entry stops it with nothing changed. The database file is gitignored because it can always be rebuilt.

**Stats** (`npm run stats:refresh`) fetches stars, last push date and archived status. It uses `GITHUB_TOKEN` if set, and reports missing or renamed repos while keeping their old values. Page visits never call GitHub.

**Categories**: safety, observability, notifications, context & memory, code quality, workflow, SDKs & tools, learning & collections.

**Events**: `src/models/hook-events.ts` holds all 35 events from the official hooks reference (code.claude.com/docs/en/hooks, checked 2026-12-17), in groups. Seeding rejects any other event name. The filter uses the same groups, and shows only events that a listed hook uses; empty groups are hidden.

| Group | Events |
|---|---|
| Session | `SessionStart`, `Setup`, `SessionEnd` |
| Prompt | `UserPromptSubmit`, `UserPromptExpansion`, `PreSkillShellCommand` |
| Tools | `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PostToolBatch` |
| Permissions | `PermissionRequest`, `PermissionDenied` |
| Turn end | `Stop`, `StopFailure`, `Interrupt` |
| Display | `Notification`, `MessageDisplay` |
| Agents and tasks | `SubagentStart`, `SubagentStop`, `TeammateIdle`, `TaskCreated`, `TaskCompleted` |
| Context | `InstructionsLoaded`, `PreCompact`, `PostCompact` |
| Model | `PreModelSwitch`, `PostModelSwitch` |
| Files and config | `ConfigChange`, `CwdChanged`, `DirectoryAdded`, `FileChanged` |
| Worktrees | `WorktreeCreate`, `WorktreeRemove` |
| MCP input | `Elicitation`, `ElicitationResult` |

**Initial list**: about 24 real repos. Candidates found so far include `disler/claude-code-hooks-mastery`, `disler/claude-code-hooks-multi-agent-observability`, `karanb192/claude-code-hooks`, `GowayLee/cchooks`, `coo-quack/sensitive-canary` and `Dicklesworthstone/post_compact_reminder`. I will read each README before adding a repo, and take its events from its README or code, never guess them. Repos that only mention hooks are left out.

## Quality requirements

- **Security**: parameterised SQL, escaped EJS output, Helmet headers, and links restricted to `https://github.com/`.
- **Accessibility**: full keyboard use, visible focus, labelled controls, announced result count, AA contrast in both themes, reduced motion respected.

## Build order

1. Project setup, database schema and connection.
2. Hook model with tests.
3. Curated list, seed and stats scripts, first refresh.
4. Controllers, routes and views.
5. Styling, theme and search-as-you-type.
6. Verify, fix, write the README.

## Things to know

- **Hosting**: this needs a host that runs Node. Static hosting such as GitHub Pages will not work.
- **Submissions** will point to your fork, `wlodmur/claude-code-crash-course`. GitHub turns issues off on forks by default; I will check, and if they are off you will need to enable them in the repo settings.
- **Your deleted files**: `README.md` and `static/banner.png` currently show as deleted but uncommitted. I will leave them as they are.
- **Git**: I will not commit or push unless you ask.

## Not in version 1

Filtering by handler type (command, HTTP, prompt and so on), accounts, ratings, admin pages, hook detail pages, one-click install, automatic discovery, scheduled stats refresh, deployment.

## Verification

- `npm run typecheck` and `npm test` pass. Tests use a temporary database and cover search, combined filters, event grouping (unused events and empty groups hidden), each sort, seeding (including rejected entries and kept stats), the routes, invalid query values and HTML escaping.
- From a clean copy: `npm install`, `npm run db:seed`, `npm run stats:refresh`, `npm run dev` gives a working site. The refresh also confirms that every listed repo exists.
- In a real browser, using the `playwright-cli` skill:
  - search, filter, sort, clear, and reload a filtered URL, with JavaScript on and off
  - card links and the submit link have the right destinations
  - keyboard-only use works, and there are no console errors
  - screenshots at mobile and desktop widths in both themes look right
