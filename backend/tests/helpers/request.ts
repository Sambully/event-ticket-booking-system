import request from 'supertest';
import { app } from '../../src/app.js';

/** A supertest agent bound to the application under test. */
export const api = () => request(app);

/** Registers nothing - just logs an existing user in and returns their token. */
export async function loginAs(email: string, password: string): Promise<string> {
  const response = await api()
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return response.body.token as string;
}

/** Shorthand for the Authorization header a protected route expects. */
export const bearer = (token: string): [string, string] => [
  'Authorization',
  `Bearer ${token}`,
];
