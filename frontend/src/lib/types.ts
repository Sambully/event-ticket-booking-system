/** Shapes returned by the backend API. Kept in one place so a contract
 *  change surfaces as a type error rather than a runtime surprise. */

export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export const EVENT_CATEGORIES: EventCategory[] = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
];

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event?: Event;
}

/**
 * The page descriptor the API returns beside every list. `total` is the
 * number of rows that match, which is not the number returned once a page
 * limit applies - the difference is the whole point of carrying it.
 */
export interface PageMeta {
  total: number;
  limit: number;
  offset: number;
}

/** A page of rows plus the count they were drawn from. */
export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  /** Page size, set by the client rather than the user. */
  limit?: string;
}
