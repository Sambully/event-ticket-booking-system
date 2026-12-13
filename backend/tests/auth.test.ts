import { describe, expect, it } from 'vitest';
import { api, bearer } from './helpers/request.js';
import { createUser } from './helpers/factories.js';

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token', async () => {
    const response = await api().post('/api/auth/register').send({
      email: 'alice@example.com',
      password: 'Password123!',
      name: 'Alice',
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      email: 'alice@example.com',
      name: 'Alice',
      role: 'USER',
    });
  });

  it('never returns the password or its hash', async () => {
    const response = await api().post('/api/auth/register').send({
      email: 'bob@example.com',
      password: 'Password123!',
      name: 'Bob',
    });

    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email', async () => {
    await createUser({ email: 'taken@example.com' });

    const response = await api().post('/api/auth/register').send({
      email: 'taken@example.com',
      password: 'Password123!',
      name: 'Impostor',
    });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already registered/i);
  });

  it('treats email as case-insensitive when detecting duplicates', async () => {
    await createUser({ email: 'case@example.com' });

    const response = await api().post('/api/auth/register').send({
      email: 'CASE@example.com',
      password: 'Password123!',
      name: 'Shouty',
    });

    expect(response.status).toBe(409);
  });

  it.each([
    ['a missing email', { password: 'Password123!', name: 'No Email' }],
    ['a malformed email', { email: 'not-an-email', password: 'Password123!', name: 'Bad' }],
    ['a password under 8 characters', { email: 'short@example.com', password: 'Pass1!', name: 'Short' }],
    ['a missing name', { email: 'noname@example.com', password: 'Password123!' }],
  ])('rejects %s with 400', async (_label, payload) => {
    const response = await api().post('/api/auth/register').send(payload);
    expect(response.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for correct credentials', async () => {
    const user = await createUser({ email: 'login@example.com' });

    const response = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.email).toBe('login@example.com');
  });

  it('rejects a wrong password with 401', async () => {
    const user = await createUser({ email: 'wrongpass@example.com' });

    const response = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'NotThePassword1!' });

    expect(response.status).toBe(401);
  });

  it('rejects an unknown email with 401', async () => {
    const response = await api()
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'Password123!' });

    expect(response.status).toBe(401);
  });

  it('gives the same message for unknown email and wrong password', async () => {
    const user = await createUser({ email: 'enum@example.com' });

    const unknown = await api()
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });
    const wrong = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'NotThePassword1!' });

    // Identical responses stop the endpoint leaking which emails exist.
    expect(unknown.body.error.message).toBe(wrong.body.error.message);
  });
});

describe('authentication middleware', () => {
  it('rejects a protected route with no token', async () => {
    const response = await api().get('/api/bookings/me');
    expect(response.status).toBe(401);
  });

  it('rejects a protected route with a malformed token', async () => {
    const response = await api()
      .get('/api/bookings/me')
      .set(...bearer('not-a-real-jwt'));
    expect(response.status).toBe(401);
  });
});
