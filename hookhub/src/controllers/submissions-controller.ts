import type { Request, Response } from 'express';
import { config } from '../config.ts';
import { CATEGORIES } from '../models/categories.ts';

const ISSUE_BODY = `**Repository URL**
https://github.com/

**What does it do?**


**Category** (keep one)
${Object.values(CATEGORIES).join(', ')}

**Hook events it uses** (for example PreToolUse, Stop)

`;

export const submissionsController = {
  create(_req: Request, res: Response) {
    const url = new URL(`https://github.com/${config.submissionRepo}/issues/new`);
    url.searchParams.set('title', 'HookHub: add ');
    url.searchParams.set('body', ISSUE_BODY);
    res.redirect(url.href);
  },
};
