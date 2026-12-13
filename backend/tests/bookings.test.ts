import { describe, expect, it } from 'vitest';
import { api, bearer, loginAs } from './helpers/request.js';
import {
  createAdmin,
  createEvent,
  createUser,
  daysFromNow,
} from './helpers/factories.js';
import { prisma } from '../src/lib/prisma.js';

async function signedInUser() {
  const user = await createUser();
  const token = await loginAs(user.email, user.password);
  return { user, token };
}

async function signedInAdmin() {
  const admin = await createAdmin();
  const token = await loginAs(admin.email, admin.password);
  return { admin, token };
}

/** Reads seats straight from the database, bypassing the API under test. */
async function seatsOf(eventId: string): Promise<number> {
  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  return event.seatsAvailable;
}

describe('POST /api/events/:id/book', () => {
  it('books tickets and decreases the seats available', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 100 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      tickets: 2,
      status: 'CONFIRMED',
    });
    expect(await seatsOf(event.id)).toBe(98);
  });

  it('stores the full booking record', async () => {
    const { user, token } = await signedInUser();
    const event = await createEvent({ ticketPriceMinor: 25000, seatsAvailable: 10 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 3 });

    const stored = await prisma.booking.findUniqueOrThrow({
      where: { id: response.body.booking.id },
    });

    expect(stored.userId).toBe(user.id);
    expect(stored.eventId).toBe(event.id);
    expect(stored.tickets).toBe(3);
    expect(stored.unitPriceMinor).toBe(25000);
    expect(stored.totalPriceMinor).toBe(75000);
    expect(stored.status).toBe('CONFIRMED');
    expect(stored.bookedAt).toBeInstanceOf(Date);
  });

  it('charges the price at the time of booking, not the later price', async () => {
    const { token } = await signedInUser();
    const { token: adminTok } = await signedInAdmin();
    const event = await createEvent({ ticketPriceMinor: 10000, seatsAvailable: 10 });

    const booking = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 1 });

    await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(adminTok))
      .send({ ticketPrice: 999 })
      .expect(200);

    const stored = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.body.booking.id },
    });
    expect(stored.totalPriceMinor).toBe(10000);
  });

  it('requires authentication', async () => {
    const event = await createEvent();
    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 });
    expect(response.status).toBe(401);
  });

  it('404s for an unknown event', async () => {
    const { token } = await signedInUser();
    const response = await api()
      .post('/api/events/does-not-exist/book')
      .set(...bearer(token))
      .send({ tickets: 1 });
    expect(response.status).toBe(404);
  });

  it.each([
    ['zero tickets', 0],
    ['a negative number of tickets', -3],
    ['a fractional number of tickets', 1.5],
  ])('rejects %s and leaves seats untouched', async (_label, tickets) => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 50 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets });

    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(50);
  });

  it('rejects booking more tickets than remain, leaving seats untouched', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 5 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 6 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/seats/i);
    expect(await seatsOf(event.id)).toBe(5);
  });

  it('allows booking exactly the remaining seats', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 4 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 4 });

    expect(response.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('refuses to book an event that has already started', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 10 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/already started|past/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('never oversells when bookings arrive at the same time', async () => {
    const { token: a } = await signedInUser();
    const { token: b } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 3 });

    const [first, second] = await Promise.all([
      api().post(`/api/events/${event.id}/book`).set(...bearer(a)).send({ tickets: 2 }),
      api().post(`/api/events/${event.id}/book`).set(...bearer(b)).send({ tickets: 2 }),
    ]);

    const succeeded = [first, second].filter((r) => r.status === 201);
    // Only one 2-ticket booking can fit in 3 seats.
    expect(succeeded).toHaveLength(1);
    expect(await seatsOf(event.id)).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const { token } = await signedInAdmin();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await api()
      .post(`/api/events/${event.id}/add-seats`)
      .set(...bearer(token))
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(60);
  });

  it('forbids a non-admin from adding seats', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await api()
      .post(`/api/events/${event.id}/add-seats`)
      .set(...bearer(token))
      .send({ seats: 50 });

    expect(response.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['zero', 0],
    ['a negative count', -10],
    ['a fractional count', 2.5],
  ])('rejects %s seats', async (_label, seats) => {
    const { token } = await signedInAdmin();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await api()
      .post(`/api/events/${event.id}/add-seats`)
      .set(...bearer(token))
      .send({ seats });

    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the calling user\'s bookings, newest first', async () => {
    const { token: mine } = await signedInUser();
    const { token: theirs } = await signedInUser();
    const eventA = await createEvent({ name: 'Mine A' });
    const eventB = await createEvent({ name: 'Mine B' });
    const eventC = await createEvent({ name: 'Theirs' });

    await api().post(`/api/events/${eventA.id}/book`).set(...bearer(mine)).send({ tickets: 1 });
    await api().post(`/api/events/${eventB.id}/book`).set(...bearer(mine)).send({ tickets: 1 });
    await api().post(`/api/events/${eventC.id}/book`).set(...bearer(theirs)).send({ tickets: 1 });

    const response = await api().get('/api/bookings/me').set(...bearer(mine));

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    const eventNames = response.body.bookings.map(
      (b: { event: { name: string } }) => b.event.name,
    );
    expect(eventNames).toEqual(['Mine B', 'Mine A']);
  });

  it('includes the event details and total price with each booking', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ name: 'Detail Check', ticketPriceMinor: 20000 });

    await api().post(`/api/events/${event.id}/book`).set(...bearer(token)).send({ tickets: 2 });

    const response = await api().get('/api/bookings/me').set(...bearer(token));

    expect(response.body.bookings[0]).toMatchObject({
      tickets: 2,
      totalPrice: 400,
      status: 'CONFIRMED',
      event: { name: 'Detail Check' },
    });
  });

  it('requires authentication', async () => {
    const response = await api().get('/api/bookings/me');
    expect(response.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  async function bookedTicket(seats = 10, tickets = 2, dateTime = daysFromNow(30)) {
    const { user, token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: seats, dateTime });
    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets })
      .expect(201);
    return { user, token, event, bookingId: response.body.booking.id as string };
  }

  it('cancels the booking and returns the seats', async () => {
    const { token, event, bookingId } = await bookedTicket(10, 2);
    expect(await seatsOf(event.id)).toBe(8);

    const response = await api()
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(...bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('records when the cancellation happened', async () => {
    const { token, bookingId } = await bookedTicket();

    await api().post(`/api/bookings/${bookingId}/cancel`).set(...bearer(token)).expect(200);

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(stored.cancelledAt).toBeInstanceOf(Date);
  });

  it('refuses a second cancellation and does not return seats twice', async () => {
    const { token, event, bookingId } = await bookedTicket(10, 2);

    await api().post(`/api/bookings/${bookingId}/cancel`).set(...bearer(token)).expect(200);
    const second = await api()
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(...bearer(token));

    expect(second.status).toBe(409);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('forbids a different user from cancelling', async () => {
    const { event, bookingId } = await bookedTicket(10, 2);
    const { token: stranger } = await signedInUser();

    const response = await api()
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(...bearer(stranger));

    expect(response.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('refuses to cancel once the event has started', async () => {
    // Book while the event is still upcoming, then move it into the past.
    const { token, event, bookingId } = await bookedTicket(10, 2);
    await prisma.event.update({
      where: { id: event.id },
      data: { dateTime: daysFromNow(-1) },
    });

    const response = await api()
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(...bearer(token));

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/started/i);
  });

  it('404s for an unknown booking', async () => {
    const { token } = await signedInUser();
    const response = await api()
      .post('/api/bookings/does-not-exist/cancel')
      .set(...bearer(token));
    expect(response.status).toBe(404);
  });

  it('requires authentication', async () => {
    const { bookingId } = await bookedTicket();
    const response = await api().post(`/api/bookings/${bookingId}/cancel`);
    expect(response.status).toBe(401);
  });
});
