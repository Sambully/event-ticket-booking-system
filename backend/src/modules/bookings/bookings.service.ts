import type { Booking, Event } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../lib/errors.js';
import { toMajorUnits } from '../../lib/money.js';
import {
  toPageMeta,
  type PageMeta,
  type Pagination,
} from '../../lib/pagination.js';
import type { BookingStatus } from '../../lib/constants.js';
import {
  getEventOrThrow,
  toPublicEvent,
  type PublicEvent,
} from '../events/events.service.js';

export interface PublicBooking {
  id: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event?: PublicEvent;
}

export function toPublicBooking(
  booking: Booking & { event?: Event },
): PublicBooking {
  return {
    id: booking.id,
    tickets: booking.tickets,
    unitPrice: toMajorUnits(booking.unitPriceMinor),
    totalPrice: toMajorUnits(booking.totalPriceMinor),
    status: booking.status as BookingStatus,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    ...(booking.event ? { event: toPublicEvent(booking.event) } : {}),
  };
}

/** An event may only be booked or cancelled while it is still in the future. */
function assertNotStarted(event: Event, action: 'book' | 'cancel'): void {
  if (event.dateTime.getTime() <= Date.now()) {
    throw new ValidationError(
      action === 'book'
        ? 'This event has already started and can no longer be booked'
        : 'This event has already started, so the booking can no longer be cancelled',
    );
  }
}

/**
 * Books tickets for an event.
 *
 * Seat capacity is enforced by a conditional UPDATE rather than a
 * read-then-write: the `seatsAvailable: { gte: tickets }` guard means the
 * decrement only applies if the seats are still there when the write lands.
 * Two simultaneous requests for the last seats therefore cannot both succeed,
 * which a check-then-act implementation would allow.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number,
): Promise<PublicBooking> {
  const event = await getEventOrThrow(eventId);
  assertNotStarted(event, 'book');

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });

    if (claimed.count === 0) {
      // Re-read so the message can state what is actually left.
      const current = await tx.event.findUnique({ where: { id: eventId } });
      throw new ValidationError(
        `Only ${current?.seatsAvailable ?? 0} seats are available for this event`,
      );
    }

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        // Captured now, so a later price change cannot rewrite history.
        unitPriceMinor: event.ticketPriceMinor,
        totalPriceMinor: event.ticketPriceMinor * tickets,
        status: 'CONFIRMED',
      },
    });

    return toPublicBooking(booking);
  });
}

export async function addSeats(
  eventId: string,
  seats: number,
): Promise<PublicEvent> {
  await getEventOrThrow(eventId);

  const event = await prisma.event.update({
    where: { id: eventId },
    data: { seatsAvailable: { increment: seats } },
  });

  return toPublicEvent(event);
}

export interface BookingPage {
  bookings: PublicBooking[];
  meta: PageMeta;
}

/**
 * The caller's own bookings, newest first, each with its event.
 *
 * The rows and the count run in one transaction so the total cannot drift
 * from the page beside it.
 */
export async function listBookingsForUser(
  userId: string,
  pagination: Pagination,
): Promise<BookingPage> {
  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
      take: pagination.limit,
      skip: pagination.offset,
    }),
    prisma.booking.count({ where: { userId } }),
  ]);

  return {
    bookings: bookings.map(toPublicBooking),
    meta: toPageMeta(total, pagination),
  };
}

/**
 * Cancels a booking and returns its tickets to the event.
 *
 * The status change and the seat refund happen in one transaction, so a
 * failure cannot leave a cancelled booking whose seats were never returned.
 */
export async function cancelBooking(
  userId: string,
  bookingId: string,
): Promise<PublicBooking> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true },
  });

  if (!booking) {
    throw new NotFoundError('Booking');
  }

  if (booking.userId !== userId) {
    throw new ForbiddenError('You can only cancel your own bookings');
  }

  if (booking.status === 'CANCELLED') {
    throw new ConflictError(
      'This booking has already been cancelled',
      'ALREADY_CANCELLED',
    );
  }

  assertNotStarted(booking.event, 'cancel');

  return prisma.$transaction(async (tx) => {
    // Guarding on the current status makes the cancel idempotent under a
    // double submit: the second write matches nothing instead of refunding
    // the seats a second time.
    const cancelled = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    if (cancelled.count === 0) {
      throw new ConflictError(
        'This booking has already been cancelled',
        'ALREADY_CANCELLED',
      );
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    const updated = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      include: { event: true },
    });

    return toPublicBooking(updated);
  });
}
