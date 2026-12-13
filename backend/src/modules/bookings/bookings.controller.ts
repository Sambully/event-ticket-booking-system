import type { Request, Response } from 'express';
import { parseBody, parseQuery } from '../../middleware/validate.js';
import { UnauthorizedError } from '../../lib/errors.js';
import {
  addSeatsSchema,
  bookTicketsSchema,
  listBookingsSchema,
} from './bookings.schema.js';
import * as bookingsService from './bookings.service.js';

/** Every handler below sits behind `authenticate`, so this never throws. */
function callerId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.sub;
}

export async function book(req: Request, res: Response): Promise<void> {
  const { tickets } = parseBody(bookTicketsSchema, req);
  const booking = await bookingsService.bookTickets(
    callerId(req),
    req.params.id as string,
    tickets,
  );
  res.status(201).json({ booking });
}

export async function addSeats(req: Request, res: Response): Promise<void> {
  const { seats } = parseBody(addSeatsSchema, req);
  const event = await bookingsService.addSeats(req.params.id as string, seats);
  res.status(200).json({ event });
}

export async function listMine(req: Request, res: Response): Promise<void> {
  const pagination = parseQuery(listBookingsSchema, req);
  const page = await bookingsService.listBookingsForUser(
    callerId(req),
    pagination,
  );
  res.status(200).json(page);
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const booking = await bookingsService.cancelBooking(
    callerId(req),
    req.params.id as string,
  );
  res.status(200).json({ booking });
}
