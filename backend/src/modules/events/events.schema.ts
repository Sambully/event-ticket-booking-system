import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../lib/constants.js';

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

export const createEventSchema = z.object({
  eventCode,
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ required_error: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES, {
    errorMap: () => ({
      message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
    }),
  }),
  dateTime: z.coerce.date({ invalid_type_error: 'Date and time must be a valid date' }),
  ticketPrice,
  seatsAvailable,
});

/**
 * Every field is optional on update, but at least one must be present -
 * an empty body almost always means the client built the request wrong.
 */
export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update' },
);

export const searchEventsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
