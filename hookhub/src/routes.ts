import { Router } from 'express';
import { hooksController } from './controllers/hooks-controller.ts';
import { submissionsController } from './controllers/submissions-controller.ts';
import type { HookModel } from './models/hook.ts';

export function routes(hooks: HookModel): Router {
  const router = Router();
  router.get('/', hooksController(hooks).index);
  router.get('/submit', submissionsController.create);
  return router;
}
