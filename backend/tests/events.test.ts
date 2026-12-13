import { describe, expect, it } from 'vitest';
import { api, bearer, loginAs } from './helpers/request.js';
import {
  createAdmin,
  createEvent,
  createUser,
  daysFromNow,
} from './helpers/factories.js';

/** Builds a valid create-event payload, with overrides for the field under test. */
function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: 'EVT-1001',
    name: 'Coldplay Live',
    venue: 'DY Patil Stadium',
    category: 'CONCERT',
    dateTime: daysFromNow(30).toISOString(),
    ticketPrice: 2500,
    seatsAvailable: 500,
    ...overrides,
  };
}

async function adminToken(): Promise<string> {
  const admin = await createAdmin();
  return loginAs(admin.email, admin.password);
}

async function userToken(): Promise<string> {
  const user = await createUser();
  return loginAs(user.email, user.password);
}

const names = (events: Array<{ name: string }>) => events.map((e) => e.name);

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const token = await adminToken();

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload());

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: 'EVT-1001',
      name: 'Coldplay Live',
      venue: 'DY Patil Stadium',
      category: 'CONCERT',
      ticketPrice: 2500,
      seatsAvailable: 500,
    });
    expect(response.body.event.id).toEqual(expect.any(String));
  });

  it('forbids a non-admin from creating an event', async () => {
    const token = await userToken();

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload());

    expect(response.status).toBe(403);
  });

  it('requires authentication', async () => {
    const response = await api().post('/api/events').send(eventPayload());
    expect(response.status).toBe(401);
  });

  it('rejects a duplicate event code', async () => {
    const token = await adminToken();
    await createEvent({ eventCode: 'EVT-DUPE' });

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload({ eventCode: 'EVT-DUPE' }));

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/event code/i);
  });

  it.each([
    ['an unknown category', { category: 'PUPPET_SHOW' }],
    ['a negative price', { ticketPrice: -1 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 10.5 }],
    ['a blank name', { name: '' }],
    ['an invalid date', { dateTime: 'not-a-date' }],
  ])('rejects %s with 400', async (_label, override) => {
    const token = await adminToken();

    const response = await api()
      .post('/api/events')
      .set(...bearer(token))
      .send(eventPayload(override));

    expect(response.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ name: 'Past', dateTime: daysFromNow(-2) });
    await createEvent({ name: 'Later', dateTime: daysFromNow(20) });
    await createEvent({ name: 'Sooner', dateTime: daysFromNow(5) });

    const response = await api().get('/api/events');

    expect(response.status).toBe(200);
    expect(names(response.body.events)).toEqual(['Sooner', 'Later']);
  });

  it('exposes price in major units, not stored minor units', async () => {
    await createEvent({ ticketPriceMinor: 12345 });

    const response = await api().get('/api/events');

    expect(response.body.events[0].ticketPrice).toBe(123.45);
  });
});

describe('GET /api/events/search', () => {
  it('matches on a partial, case-insensitive name', async () => {
    await createEvent({ name: 'Coldplay Live in Mumbai' });
    await createEvent({ name: 'Jazz Night' });

    const response = await api()
      .get('/api/events/search')
      .query({ name: 'coldplay' });

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toMatch(/Coldplay/);
  });

  it('filters by venue, category and price range together', async () => {
    await createEvent({
      name: 'Target',
      venue: 'Wankhede Stadium',
      category: 'SPORTS',
      ticketPriceMinor: 10000,
    });
    await createEvent({
      name: 'Wrong venue',
      venue: 'Elsewhere',
      category: 'SPORTS',
      ticketPriceMinor: 10000,
    });
    await createEvent({
      name: 'Wrong category',
      venue: 'Wankhede Stadium',
      category: 'CONCERT',
      ticketPriceMinor: 10000,
    });
    await createEvent({
      name: 'Too pricey',
      venue: 'Wankhede Stadium',
      category: 'SPORTS',
      ticketPriceMinor: 90000,
    });

    const response = await api().get('/api/events/search').query({
      venue: 'wankhede',
      category: 'SPORTS',
      minPrice: 50,
      maxPrice: 200,
    });

    expect(names(response.body.events)).toEqual(['Target']);
  });

  it('filters by date range inclusively', async () => {
    await createEvent({ name: 'Before', dateTime: daysFromNow(1) });
    await createEvent({ name: 'Inside', dateTime: daysFromNow(10) });
    await createEvent({ name: 'After', dateTime: daysFromNow(40) });

    const response = await api().get('/api/events/search').query({
      startDate: daysFromNow(5).toISOString(),
      endDate: daysFromNow(20).toISOString(),
    });

    expect(names(response.body.events)).toEqual(['Inside']);
  });

  it('returns an empty list rather than an error when nothing matches', async () => {
    await createEvent({ name: 'Something' });

    const response = await api()
      .get('/api/events/search')
      .query({ name: 'nothing-like-this' });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update an event', async () => {
    const token = await adminToken();
    const event = await createEvent({ name: 'Old Name' });

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(token))
      .send({ name: 'New Name', ticketPrice: 999 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      name: 'New Name',
      ticketPrice: 999,
    });
  });

  it('rejects an update that would duplicate another event code', async () => {
    const token = await adminToken();
    await createEvent({ eventCode: 'EVT-TAKEN' });
    const event = await createEvent({ eventCode: 'EVT-MINE' });

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(token))
      .send({ eventCode: 'EVT-TAKEN' });

    expect(response.status).toBe(409);
  });

  it('allows an event to keep its own code on update', async () => {
    const token = await adminToken();
    const event = await createEvent({ eventCode: 'EVT-SAME' });

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(token))
      .send({ eventCode: 'EVT-SAME', name: 'Renamed' });

    expect(response.status).toBe(200);
  });

  it('forbids a non-admin from updating', async () => {
    const token = await userToken();
    const event = await createEvent();

    const response = await api()
      .put(`/api/events/${event.id}`)
      .set(...bearer(token))
      .send({ name: 'Hacked' });

    expect(response.status).toBe(403);
  });

  it('404s for an unknown event', async () => {
    const token = await adminToken();

    const response = await api()
      .put('/api/events/does-not-exist')
      .set(...bearer(token))
      .send({ name: 'Ghost' });

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const token = await adminToken();
    const event = await createEvent();

    const response = await api()
      .delete(`/api/events/${event.id}`)
      .set(...bearer(token));

    expect(response.status).toBe(204);

    const list = await api().get('/api/events');
    expect(list.body.events).toHaveLength(0);
  });

  it('forbids a non-admin from deleting', async () => {
    const token = await userToken();
    const event = await createEvent();

    const response = await api()
      .delete(`/api/events/${event.id}`)
      .set(...bearer(token));

    expect(response.status).toBe(403);
  });

  it('404s for an unknown event', async () => {
    const token = await adminToken();

    const response = await api()
      .delete('/api/events/does-not-exist')
      .set(...bearer(token));

    expect(response.status).toBe(404);
  });
});
