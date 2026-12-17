import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { HookEntry } from './hook-entry.ts';
import { HOOK_EVENTS } from './hook-events.ts';

export const SORTS = {
  stars: 'Most stars',
  updated: 'Recently updated',
  name: 'Name',
} as const;

export type Sort = keyof typeof SORTS;

export interface HookFilters {
  q?: string;
  category?: string;
  events?: string[];
  sort?: Sort;
}

export interface HookStats {
  stars: number;
  pushedAt: string;
  archived: boolean;
}

export interface Hook {
  repo: string;
  owner: string;
  name: string;
  description: string;
  category: string;
  events: string[];
  stars: number | null;
  pushedAt: string | null;
  archived: boolean;
  url: string;
}

const ORDER_BY: Record<Sort, string> = {
  stars: 'h.stars DESC NULLS LAST, h.name COLLATE NOCASE',
  updated: 'h.pushed_at DESC NULLS LAST, h.name COLLATE NOCASE',
  name: 'h.name COLLATE NOCASE, h.repo',
};

const MAX_SEARCH_WORDS = 10;

const likePattern = (word: string) => `%${word.replace(/[\\%_]/g, '\\$&')}%`;

export class HookModel {
  readonly #db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.#db = db;
  }

  search({ q = '', category, events = [], sort = 'stars' }: HookFilters = {}): Hook[] {
    const where: string[] = [];
    const params: SQLInputValue[] = [];

    // Every word has to match somewhere. "repo" holds owner/name, so it covers the owner.
    for (const word of q.split(/\s+/).filter(Boolean).slice(0, MAX_SEARCH_WORDS)) {
      const pattern = likePattern(word);
      where.push(`(h.name LIKE ? ESCAPE '\\' OR h.repo LIKE ? ESCAPE '\\' OR h.description LIKE ? ESCAPE '\\'
        OR EXISTS (SELECT 1 FROM hook_tags t WHERE t.hook_id = h.id AND t.tag LIKE ? ESCAPE '\\'))`);
      params.push(pattern, pattern, pattern, pattern);
    }
    if (category) {
      where.push('h.category = ?');
      params.push(category);
    }
    if (events.length > 0) {
      const marks = events.map(() => '?').join(', ');
      where.push(`EXISTS (SELECT 1 FROM hook_events e WHERE e.hook_id = h.id AND e.event IN (${marks}))`);
      params.push(...events);
    }

    const rows = this.#db
      .prepare(
        `SELECT h.*, (SELECT json_group_array(event) FROM hook_events WHERE hook_id = h.id) AS events
         FROM hooks h
         ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''}
         ORDER BY ${ORDER_BY[sort]}`,
      )
      .all(...params);
    return rows.map(toHook);
  }

  count(): number {
    return Number(this.#db.prepare('SELECT count(*) AS n FROM hooks').get()?.n);
  }

  /** Category keys used by at least one hook. */
  categories(): string[] {
    return this.#db.prepare('SELECT DISTINCT category FROM hooks').all().map((row) => String(row.category));
  }

  /** Events used by at least one hook. */
  events(): string[] {
    return this.#db.prepare('SELECT DISTINCT event FROM hook_events').all().map((row) => String(row.event));
  }

  repos(): string[] {
    return this.#db.prepare('SELECT repo FROM hooks ORDER BY repo').all().map((row) => String(row.repo));
  }

  statsUpdatedAt(): string | null {
    return (this.#db.prepare('SELECT max(stats_updated_at) AS at FROM hooks').get()?.at ?? null) as string | null;
  }

  /** Makes the table match the curated list, keeping the stats of hooks that stay. */
  sync(entries: HookEntry[]): void {
    this.#db.exec('BEGIN IMMEDIATE');
    try {
      const keep = new Set(entries.map((entry) => entry.repo.toLowerCase()));
      const remove = this.#db.prepare('DELETE FROM hooks WHERE repo = ?');
      for (const repo of this.repos()) {
        if (!keep.has(repo.toLowerCase())) remove.run(repo);
      }
      for (const entry of entries) this.upsert(entry);
      this.#db.exec('COMMIT');
    } catch (error) {
      this.#db.exec('ROLLBACK');
      throw error;
    }
  }

  upsert(entry: HookEntry): void {
    const row = this.#db
      .prepare(
        `INSERT INTO hooks (repo, name, description, category) VALUES (?, ?, ?, ?)
         ON CONFLICT (repo) DO UPDATE SET
           repo = excluded.repo, name = excluded.name,
           description = excluded.description, category = excluded.category
         RETURNING id`,
      )
      .get(entry.repo, entry.name, entry.description, entry.category);
    const id = Number(row?.id);

    this.#db.prepare('DELETE FROM hook_events WHERE hook_id = ?').run(id);
    this.#db.prepare('DELETE FROM hook_tags WHERE hook_id = ?').run(id);
    const addEvent = this.#db.prepare('INSERT INTO hook_events (hook_id, event) VALUES (?, ?)');
    for (const event of entry.events) addEvent.run(id, event);
    const addTag = this.#db.prepare('INSERT INTO hook_tags (hook_id, tag) VALUES (?, ?)');
    for (const tag of entry.tags) addTag.run(id, tag);
  }

  updateStats(repo: string, stats: HookStats, updatedAt = new Date().toISOString()): void {
    this.#db
      .prepare('UPDATE hooks SET stars = ?, pushed_at = ?, archived = ?, stats_updated_at = ? WHERE repo = ?')
      .run(stats.stars, stats.pushedAt, stats.archived ? 1 : 0, updatedAt, repo);
  }
}

function toHook(row: Record<string, unknown>): Hook {
  const repo = String(row.repo);
  const events = new Set<string>(JSON.parse(String(row.events)));
  return {
    repo,
    owner: repo.split('/')[0]!,
    name: String(row.name),
    description: String(row.description),
    category: String(row.category),
    events: HOOK_EVENTS.filter((event) => events.has(event)), // lifecycle order
    stars: row.stars as number | null,
    pushedAt: row.pushed_at as string | null,
    archived: row.archived === 1,
    url: `https://github.com/${repo}`,
  };
}
