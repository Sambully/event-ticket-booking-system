import type { Event, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { ConflictError, NotFoundError } from '../../lib/errors.js';
import { toMajorUnits, toMinorUnits } from '../../lib/money.js';
import type { EventCategory } from '../../lib/constants.js';
import type {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from './events.schema.js';

/** The event shape the API exposes: price in major units, no internals. */
export interface PublicEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export function toPublicEvent(event: Event): PublicEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category as EventCategory,
    dateTime: event.dateTime,
    ticketPrice: toMajorUnits(event.ticketPriceMinor),
    seatsAvailable: event.seatsAvailable,
  };
}

/**
 * Guards the unique-event-code rule.
 *
 * `excludeId` lets an update keep its own code: without it, saving an event
 * without changing its code would collide with itself.
 */
async function assertEventCodeIsFree(
  eventCode: string,
  excludeId?: string,
): Promise<void> {
  const existing = await prisma.event.findUnique({ where: { eventCode } });

  if (existing && existing.id !== excludeId) {
    throw new ConflictError(
      `Event code "${eventCode}" is already in use by another event`,
      'EVENT_CODE_TAKEN',
    );
  }
}

export async function createEvent(
  input: CreateEventInput,
): Promise<PublicEvent> {
  await assertEventCodeIsFree(input.eventCode);

  const event = await prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPriceMinor: toMinorUnits(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    },
  });

  return toPublicEvent(event);
}

/** Upcoming events only, soonest first - the default homepage listing. */
export async function listUpcomingEvents(): Promise<PublicEvent[]> {
  const events = await prisma.event.findMany({
    where: { dateTime: { gte: new Date() } },
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toPublicEvent);
}

/**
 * Search across every supported filter.
 *
 * Filters are additive (AND). Any filter left out simply does not constrain
 * the query, so `/search` with no parameters behaves like the plain listing.
 * SQLite's LIKE is case-insensitive for ASCII, which gives `contains` the
 * case-insensitive matching the tests expect without a collation change.
 */
export async function searchEvents(
  filters: SearchEventsInput,
): Promise<PublicEvent[]> {
  const where: Prisma.EventWhereInput = {
    dateTime: { gte: new Date() },
  };

  if (filters.name) {
    where.name = { contains: filters.name };
  }

  if (filters.venue) {
    where.venue = { contains: filters.venue };
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.startDate || filters.endDate) {
    where.dateTime = {
      // Never widen past "upcoming": an explicit startDate may narrow it.
      gte: filters.startDate ?? new Date(),
      ...(filters.endDate ? { lte: filters.endDate } : {}),
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.ticketPriceMinor = {
      ...(filters.minPrice !== undefined
        ? { gte: toMinorUnits(filters.minPrice) }
        : {}),
      ...(filters.maxPrice !== undefined
        ? { lte: toMinorUnits(filters.maxPrice) }
        : {}),
    };
  }

  const events = await prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });

  return events.map(toPublicEvent);
}

export async function getEventOrThrow(id: string): Promise<Event> {
  const event = await prisma.event.findUnique({ where: { id } });

  if (!event) {
    throw new NotFoundError('Event');
  }

  return event;
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput,
): Promise<PublicEvent> {
  await getEventOrThrow(id);

  if (input.eventCode) {
    await assertEventCodeIsFree(input.eventCode, id);
  }

  const event = await prisma.event.update({
    where: { id },
    data: {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPriceMinor: toMinorUnits(input.ticketPrice) }
        : {}),
      ...(input.seatsAvailable !== undefined
        ? { seatsAvailable: input.seatsAvailable }
        : {}),
    },
  });

  return toPublicEvent(event);
}

export async function deleteEvent(id: string): Promise<void> {
  await getEventOrThrow(id);
  await prisma.event.delete({ where: { id } });
}
