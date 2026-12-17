import { z } from 'zod';
import { CATEGORIES } from './categories.ts';
import { HOOK_EVENTS } from './hook-events.ts';

const unique = (items: string[]) => new Set(items).size === items.length;

/** One entry in data/hooks.json. */
const hookEntry = z.strictObject({
  // The strict owner/name format also guarantees that links can only go to github.com.
  repo: z
    .string()
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]*\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/, 'must look like "owner/name"'),
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(200),
  category: z.enum(Object.keys(CATEGORIES)),
  events: z.array(z.enum(HOOK_EVENTS)).min(1).refine(unique, 'has duplicates'),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).refine(unique, 'has duplicates'),
});

export type HookEntry = z.infer<typeof hookEntry>;

const hookList = z.array(hookEntry).superRefine((entries, ctx) => {
  const seen = new Set<string>();
  entries.forEach((entry, index) => {
    const key = entry.repo.toLowerCase();
    if (seen.has(key)) {
      ctx.addIssue({ code: 'custom', path: [index, 'repo'], message: `duplicate repo ${entry.repo}` });
    }
    seen.add(key);
  });
});

/** Validates the curated list, throwing one readable error that covers every problem. */
export function parseHookEntries(data: unknown): HookEntry[] {
  const result = hookList.safeParse(data);
  if (!result.success) throw new Error(`Invalid hook list:\n${z.prettifyError(result.error)}`);
  return result.data;
}
