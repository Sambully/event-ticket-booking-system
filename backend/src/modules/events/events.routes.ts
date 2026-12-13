import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as eventsController from './events.controller.js';
import * as bookingsController from '../bookings/bookings.controller.js';

export const eventsRouter = Router();

// Browsing is public so visitors can see what is on before signing up.
// `/search` is declared before `/:id` routes so it is never read as an id.
eventsRouter.get('/', asyncHandler(eventsController.list));
eventsRouter.get('/search', asyncHandler(eventsController.search));
// Declared after /search so the literal path is never read as an id.
eventsRouter.get('/:id', asyncHandler(eventsController.getOne));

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

// Booking lives under the event it belongs to, so the event id stays in the
// path. The handlers come from the bookings module - routing placement and
// module ownership are separate concerns.
eventsRouter.post(
  '/:id/book',
  authenticate,
  asyncHandler(bookingsController.book),
);
eventsRouter.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  asyncHandler(bookingsController.addSeats),
);
