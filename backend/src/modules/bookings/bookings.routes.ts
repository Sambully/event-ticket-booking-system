import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as bookingsController from './bookings.controller.js';

/** Routes mounted at /api/bookings. All of them require a signed-in caller. */
export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', asyncHandler(bookingsController.listMine));
bookingsRouter.post('/:id/cancel', asyncHandler(bookingsController.cancel));
