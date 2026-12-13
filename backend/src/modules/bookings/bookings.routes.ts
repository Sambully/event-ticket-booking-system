import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/async-handler.js';

/**
 * Bookings routes.
 *
 * Only the authentication guard is wired up at this point - the handlers are
 * filled in by the booking and cancellation test cycles.
 */
export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get(
  '/me',
  asyncHandler(async (_req, res) => {
    res.status(200).json({ bookings: [] });
  }),
);
