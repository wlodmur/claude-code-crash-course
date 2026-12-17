import type { HookStats } from './models/hook.ts';

/** Reads a repository's stats from GitHub. Throws if it is missing, renamed or unreachable. */
export async function fetchRepoStats(repo: string, token?: string, fetcher = fetch): Promise<HookStats> {
  const response = await fetcher(`https://api.github.com/repos/${repo}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'hookhub',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) throw new Error('not found');
  if (!response.ok) {
    const limited = response.headers.get('x-ratelimit-remaining') === '0';
    throw new Error(limited ? 'GitHub rate limit reached; set GITHUB_TOKEN' : `GitHub returned ${response.status}`);
  }

  const data = (await response.json()) as {
    full_name: string;
    stargazers_count: number;
    pushed_at: string;
    archived: boolean;
  };
  // GitHub redirects renamed repositories, so a different name means hooks.json is out of date.
  if (data.full_name.toLowerCase() !== repo.toLowerCase()) throw new Error(`renamed to ${data.full_name}`);
  return { stars: data.stargazers_count, pushedAt: data.pushed_at, archived: data.archived };
}
