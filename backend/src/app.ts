import express from 'express';
import cors from 'cors';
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

app.use(cors());
app.use(express.json());

/** Liveness probe, handy for deployment platforms. */
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/bookings', bookingsRouter);

// Order matters: unmatched routes first, then the error translator last.
app.use(notFoundHandler);
app.use(errorHandler);
