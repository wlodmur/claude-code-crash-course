import type { Request, Response } from 'express';
import { CATEGORIES } from '../models/categories.ts';
import { groupEvents } from '../models/hook-events.ts';
import { SORTS, type HookModel, type Sort } from '../models/hook.ts';

const MAX_QUERY_LENGTH = 100;

const asList = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).filter((item) => typeof item === 'string');

const isSort = (value: string | undefined): value is Sort => value !== undefined && Object.hasOwn(SORTS, value);

export function hooksController(hooks: HookModel) {
  return {
    index(req: Request, res: Response) {
      const usedCategories = new Set(hooks.categories());
      const categories = Object.entries(CATEGORIES)
        .filter(([key]) => usedCategories.has(key))
        .map(([key, label]) => ({ key, label }));
      const eventGroups = groupEvents(hooks.events());
      const knownEvents = new Set(eventGroups.flatMap((group) => group.events));

      // Anything unknown in the URL is dropped, so old or mistyped links still work.
      const category = asList(req.query.category)[0];
      const sort = asList(req.query.sort)[0];
      const filters = {
        q: (asList(req.query.q)[0] ?? '').trim().slice(0, MAX_QUERY_LENGTH),
        category: category && usedCategories.has(category) ? category : '',
        events: [...new Set(asList(req.query.event))].filter((event) => knownEvents.has(event)),
        sort: isSort(sort) ? sort : ('stars' as const),
      };

      res.render('hooks/index', {
        title: 'HookHub: Claude Code hooks',
        hooks: hooks.search(filters),
        total: hooks.count(),
        statsUpdatedAt: hooks.statsUpdatedAt(),
        filters,
        isFiltered: Boolean(filters.q || filters.category || filters.events.length),
        categories,
        eventGroups,
        sorts: Object.entries(SORTS).map(([key, label]) => ({ key, label })),
      });
    },
  };
}
