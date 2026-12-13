import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as eventsController from './events.controller.js';

export const eventsRouter = Router();

// Browsing is public so visitors can see what is on before signing up.
// `/search` is declared before `/:id` routes so it is never read as an id.
eventsRouter.get('/', asyncHandler(eventsController.list));
eventsRouter.get('/search', asyncHandler(eventsController.search));

// Everything that changes the catalogue is admin-only.
eventsRouter.post(
  '/',
  authenticate,
  requireAdmin,
  asyncHandler(eventsController.create),
);
eventsRouter.put(
  '/:id',
  authenticate,
  requireAdmin,
  asyncHandler(eventsController.update),
);
eventsRouter.delete(
  '/:id',
  authenticate,
  requireAdmin,
  asyncHandler(eventsController.remove),
);
