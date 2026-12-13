import express from 'express';
import { env } from './config/env.js';
import {
  authRateLimit,
  corsPolicy,
  generalRateLimit,
  securityHeaders,
} from './middleware/security.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { eventsRouter } from './modules/events/events.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';

/**
 * Builds the Express application.
 *
 * The app is exported separately from the server so tests can drive it
 * in-process with supertest, without binding a port.
 */
export const app = express();

// Order matters: headers and origin checks before anything reads the body.
app.use(securityHeaders());
app.use(corsPolicy());
app.use(express.json({ limit: env.jsonBodyLimit }));
app.use(generalRateLimit());

/** Liveness probe, handy for deployment platforms. */
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// The credential endpoints are the ones worth brute-forcing, so they carry
// a tighter budget than the rest of the API.
app.use('/api/auth', authRateLimit(), authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/bookings', bookingsRouter);

// Order matters: unmatched routes first, then the error translator last.
app.use(notFoundHandler);
app.use(errorHandler);
