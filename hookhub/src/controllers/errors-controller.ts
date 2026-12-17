import type { NextFunction, Request, Response } from 'express';

export const errorsController = {
  notFound(_req: Request, res: Response) {
    res.status(404).render('errors/show', {
      title: 'Page not found',
      message: 'There is nothing at this address.',
    });
  },

  // Express recognises error handlers by their four parameters.
  failure(error: unknown, _req: Request, res: Response, next: NextFunction) {
    if (res.headersSent) return next(error);
    console.error(error);
    res.status(500).render('errors/show', {
      title: 'Something went wrong',
      message: 'The page could not be loaded. Please try again.',
    });
  },
};
