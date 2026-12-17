import express, { type Express } from 'express';
import helmet from 'helmet';
import type { DatabaseSync } from 'node:sqlite';
import { config } from './config.ts';
import { errorsController } from './controllers/errors-controller.ts';
import { CATEGORIES } from './models/categories.ts';
import { HookModel } from './models/hook.ts';
import { routes } from './routes.ts';
import { compactNumber, formatDate } from './views/helpers.ts';

export function createApp(db: DatabaseSync): Express {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', config.viewsDir);
  Object.assign(app.locals, { compactNumber, formatDate, categoryLabels: CATEGORIES });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          styleSrc: ["'self'"],
          // Would force https, which breaks plain-http local use in some browsers.
          upgradeInsecureRequests: null,
        },
      },
    }),
  );
  app.use(express.static(config.publicDir));
  app.use(routes(new HookModel(db)));
  app.use(errorsController.notFound);
  app.use(errorsController.failure);
  return app;
}
