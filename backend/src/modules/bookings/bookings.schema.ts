import { z } from 'zod';
import { MAX_TICKETS_PER_BOOKING } from '../../lib/constants.js';
import { paginationSchema } from '../../lib/pagination.js';

/**
 * Request schemas for booking endpoints.
 *
 * The ticket rule - "a whole number of at least 1" - is expressed here rather
 * than in the service, so an invalid count is rejected before any database
 * work happens and seats can never move as a side effect of a bad request.
 */

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ required_error: 'Number of tickets is required' })
    .int('Number of tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket')
    .max(
      MAX_TICKETS_PER_BOOKING,
      `You cannot book more than ${MAX_TICKETS_PER_BOOKING} tickets at once`,
    ),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'Number of seats is required' })
    .int('Number of seats must be a whole number')
    .min(1, 'You must add at least 1 seat'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

/** /bookings/me uses the same pagination contract as the event listings. */
export const listBookingsSchema = paginationSchema;
