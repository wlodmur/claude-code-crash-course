import { fileURLToPath } from 'node:url';

const fromRoot = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export const config = {
  port: Number(process.env.PORT) || 3000,
  databasePath: process.env.DATABASE_PATH || fromRoot('data/hookhub.db'),
  hooksFile: fromRoot('data/hooks.json'),
  viewsDir: fromRoot('src/views'),
  publicDir: fromRoot('public'),
  /** GitHub repository ("owner/name") that receives "Submit a hook" issues. */
  submissionRepo: process.env.SUBMISSION_REPO || 'wlodmur/claude-code-crash-course',
};
