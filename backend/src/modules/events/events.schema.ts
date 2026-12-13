import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../lib/constants.js';
import { paginationSchema } from '../../lib/pagination.js';

/**
 * Request schemas for the event endpoints.
 *
 * Query parameters arrive as strings, so the search schema coerces. Body
 * fields are not coerced: sending `"500"` where a number belongs is a client
 * bug worth surfacing as a 400 rather than silently accepting.
 */

const eventCode = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .min(1, 'Event code is required')
  .max(32, 'Event code must be 32 characters or fewer');

const ticketPrice = z
  .number({ required_error: 'Ticket price is required' })
  .finite('Ticket price must be a finite number')
  .nonnegative('Ticket price cannot be negative');

const seatsAvailable = z
  .number({ required_error: 'Seats available is required' })
  .int('Seats available must be a whole number')
  .nonnegative('Seats available cannot be negative');

/**
 * An event must be scheduled in the future.
 *
 * A past event cannot be booked the moment it exists, so creating one only
 * produces data that every listing then has to filter out.
 */
const futureDateTime = z.coerce
  .date({ invalid_type_error: 'Date and time must be a valid date' })
  .refine((value) => value.getTime() > Date.now(), {
    message: 'Date and time must be in the future, not the past',
  });

export const createEventSchema = z.object({
  eventCode,
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ required_error: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
    }),
  }),
  dateTime: futureDateTime,
  ticketPrice,
  seatsAvailable,
});

/**
 * Update accepts every create field except `seatsAvailable`.
 *
 * Seats move only through booking, cancellation and add-seats. If an update
 * could overwrite the live counter it would silently desynchronise from the
 * bookings already taken - an admin saving an unrelated field with a stale
 * form would hand out seats that do not exist.
 *
 * `.strict()` makes that refusal explicit: sending the field is a 400 rather
 * than being quietly dropped, so a client is told its write did not happen.
 */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .strict({
    message:
      'seatsAvailable cannot be set directly; use /events/:id/add-seats instead',
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
  })
  .merge(paginationSchema)
  // An inverted range always returns nothing, which looks like "no results"
  // rather than the mistake it is. Say so instead.
  .refine(
    (f) => !f.startDate || !f.endDate || f.startDate <= f.endDate,
    { message: 'startDate must be on or before endDate', path: ['startDate'] },
  )
  .refine(
    (f) =>
      f.minPrice === undefined ||
      f.maxPrice === undefined ||
      f.minPrice <= f.maxPrice,
    { message: 'minPrice must be less than or equal to maxPrice', path: ['minPrice'] },
  );

export const listEventsSchema = paginationSchema;

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
