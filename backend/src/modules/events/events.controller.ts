import type { Request, Response } from 'express';
import { parseBody, parseQuery } from '../../middleware/validate.js';
import {
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schema.js';
import * as eventsService from './events.service.js';

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseBody(createEventSchema, req);
  const event = await eventsService.createEvent(input);
  res.status(201).json({ event });
}

export async function list(_req: Request, res: Response): Promise<void> {
  const events = await eventsService.listUpcomingEvents();
  res.status(200).json({ events });
}

export async function search(req: Request, res: Response): Promise<void> {
  const filters = parseQuery(searchEventsSchema, req);
  const events = await eventsService.searchEvents(filters);
  res.status(200).json({ events });
}

export async function update(req: Request, res: Response): Promise<void> {
  const input = parseBody(updateEventSchema, req);
  const event = await eventsService.updateEvent(req.params.id as string, input);
  res.status(200).json({ event });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await eventsService.deleteEvent(req.params.id as string);
  res.status(204).send();
}
