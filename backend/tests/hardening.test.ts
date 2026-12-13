import { describe, expect, it } from 'vitest';
import { api, bearer, loginAs } from './helpers/request.js';
import {
  createAdmin,
  createEvent,
  createUser,
  daysFromNow,
} from './helpers/factories.js';
import { prisma } from '../src/lib/prisma.js';

/**
 * Rules found missing during a review of the backend.
 *
 * Each case here describes behaviour the API should already have had. They
 * are written first and expected to fail, in the same red-green rhythm as the
 * original suites.
 */

async function adminToken(): Promise<string> {
  const admin = await createAdmin();
  return loginAs(admin.email, admin.password);
}

async function signedInUser() {
  const user = await createUser();
  return { user, token: await loginAs(user.email, user.password) };
}

function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: 'Audit Event',
    venue: 'Audit Arena',
    category: 'CONCERT',
    dateTime: daysFromNow(30).toISOString(),
    ticketPrice: 500,
    seatsAvailable: 100,
    ...overrides,
  };
}

const seatsOf = async (id: string): Promise<number> =>
  (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

describe('events cannot be scheduled in the past', () => {
  it('rejects creating an event whose date has already passed', async () => {
    const token = await adminToken();

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload({ dateTime: daysFromNow(-1).toISOString() }));

    // A past event is unbookable the moment it exists, so it is junk data.
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/past/i);
  });

  it('rejects moving an existing event into the past', async () => {
    const token = await adminToken();
    const event = await createEvent();

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(token))
      .send({ dateTime: daysFromNow(-2).toISOString() });

    expect(response.status).toBe(400);
  });

  it('still allows an event later today', async () => {
    const token = await adminToken();
    const inAnHour = new Date(Date.now() + 60 * 60 * 1000);

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload({ dateTime: inAnHour.toISOString() }));

    expect(response.status).toBe(201);
  });
});

describe('deleting an event with bookings', () => {
  it('refuses to delete an event that has confirmed bookings', async () => {
    const { token: userTok } = await signedInUser();
    const adminTok = await adminToken();
    const event = await createEvent({ seatsAvailable: 10 });

    await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(userTok))
      .send({ tickets: 2 })
      .expect(201);

    const response = await api()
      .delete(`/api/events/${event.id}`)
      .set(...bearer(adminTok));

    // Cascading the delete would destroy paid booking records silently.
    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/booking/i);

    // And the event must still be there.
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.not.toBeNull();
  });

  it('allows deleting an event whose only bookings are cancelled', async () => {
    const { token: userTok } = await signedInUser();
    const adminTok = await adminToken();
    const event = await createEvent({ seatsAvailable: 10 });

    const booking = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(userTok))
      .send({ tickets: 2 })
      .expect(201);

    await api()
      .post(`/api/bookings/${booking.body.booking.id}/cancel`)
      .set(...bearer(userTok))
      .expect(200);

    const response = await api()
      .delete(`/api/events/${event.id}`)
      .set(...bearer(adminTok));

    expect(response.status).toBe(204);
  });

  it('allows deleting an event with no bookings at all', async () => {
    const adminTok = await adminToken();
    const event = await createEvent();

    await api()
      .delete(`/api/events/${event.id}`)
      .set(...bearer(adminTok))
      .expect(204);
  });
});

describe('seat count is not directly editable', () => {
  it('ignores or rejects seatsAvailable sent to the update endpoint', async () => {
    const { token: userTok } = await signedInUser();
    const adminTok = await adminToken();
    const event = await createEvent({ seatsAvailable: 10 });

    await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(userTok))
      .send({ tickets: 4 })
      .expect(201);

    expect(await seatsOf(event.id)).toBe(6);

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(adminTok))
      .send({ seatsAvailable: 999, name: 'Renamed' });

    // Seats move only through booking, cancellation and add-seats. Letting an
    // update overwrite the live counter would silently desynchronise it from
    // the bookings that have already been taken.
    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(6);
  });

  it('still allows updating the other fields', async () => {
    const adminTok = await adminToken();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(adminTok))
      .send({ name: 'Renamed', ticketPrice: 123 });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe('Renamed');
    expect(await seatsOf(event.id)).toBe(10);
  });
});

describe('tickets per booking are capped', () => {
  it('rejects a booking above the per-booking limit', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 500 });

    const response = await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 11 });

    // The UI offers at most 10; the API must enforce it rather than trust it.
    expect(response.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(500);
  });

  it('allows exactly the limit', async () => {
    const { token } = await signedInUser();
    const event = await createEvent({ seatsAvailable: 500 });

    await api()
      .post(`/api/events/${event.id}/book`)
      .set(...bearer(token))
      .send({ tickets: 10 })
      .expect(201);
  });
});

describe('search range validation', () => {
  it('rejects a date range that ends before it starts', async () => {
    const response = await api().get('/api/events/search').query({
      startDate: daysFromNow(20).toISOString(),
      endDate: daysFromNow(10).toISOString(),
    });

    expect(response.status).toBe(400);
  });

  it('rejects a price range whose maximum is below its minimum', async () => {
    const response = await api()
      .get('/api/events/search')
      .query({ minPrice: 900, maxPrice: 100 });

    expect(response.status).toBe(400);
  });
});

describe('listing endpoints are paginated', () => {
  it('caps the page size and reports pagination metadata', async () => {
    for (let i = 0; i < 5; i += 1) {
      await createEvent({ dateTime: daysFromNow(i + 1) });
    }

    const response = await api().get('/api/events').query({ limit: 2 });

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.meta).toMatchObject({
      total: 5,
      limit: 2,
      offset: 0,
    });
  });

  it('honours an offset', async () => {
    await createEvent({ name: 'First', dateTime: daysFromNow(1) });
    await createEvent({ name: 'Second', dateTime: daysFromNow(2) });

    const response = await api()
      .get('/api/events')
      .query({ limit: 1, offset: 1 });

    expect(response.body.events[0].name).toBe('Second');
  });

  it('rejects a nonsensical page size', async () => {
    const response = await api().get('/api/events').query({ limit: 0 });
    expect(response.status).toBe(400);
  });

  it('paginates the caller\'s bookings too', async () => {
    const { token } = await signedInUser();
    for (let i = 0; i < 3; i += 1) {
      const event = await createEvent();
      await api()
        .post(`/api/events/${event.id}/book`)
        .set(...bearer(token))
        .send({ tickets: 1 })
        .expect(201);
    }

    const response = await api()
      .get('/api/bookings/me')
      .query({ limit: 2 })
      .set(...bearer(token));

    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.meta.total).toBe(3);
  });
});

describe('GET /api/events/:id', () => {
  it('returns a single event', async () => {
    const event = await createEvent({ name: 'Just this one' });

    const response = await api().get(`/api/events/${event.id}`);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      name: 'Just this one',
    });
  });

  it('404s for an unknown id', async () => {
    const response = await api().get('/api/events/nope');
    expect(response.status).toBe(404);
  });

  it('returns a past event by id even though listings hide it', async () => {
    // Direct lookup should still work - a user needs to see the event behind
    // an old booking.
    const event = await createEvent({ dateTime: daysFromNow(-5) });

    const response = await api().get(`/api/events/${event.id}`);

    expect(response.status).toBe(200);
  });
});

describe('transport hardening', () => {
  it('sets security headers', async () => {
    const response = await api().get('/api/health');

    // helmet's baseline: no MIME sniffing, no framing, no referrer leak.
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBeDefined();
  });

  it('does not advertise the server framework', async () => {
    const response = await api().get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects an oversized JSON body', async () => {
    const token = await adminToken();

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload({ name: 'x'.repeat(200_000) }));

    expect(response.status).toBe(413);
  });
});
