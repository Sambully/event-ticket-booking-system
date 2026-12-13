/**
 * Domain constants. SQLite has no enum type, so these string unions are the
 * single source of truth for the values the application accepts.
 */

export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const EVENT_CATEGORIES = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/**
 * The most tickets one booking may hold.
 *
 * The UI offers at most this many, but the limit belongs here: the API must
 * enforce it rather than trust whatever the client sends.
 */
export const MAX_TICKETS_PER_BOOKING = 10;

/** Pagination bounds shared by every list endpoint. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
