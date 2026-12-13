import type { Request } from 'express';
import type { ZodSchema } from 'zod';

/**
 * Parses and returns a typed request body.
 *
 * Throwing the ZodError lets the central error handler produce the 400, so
 * controllers never contain validation branching.
 */
export function parseBody<T>(schema: ZodSchema<T>, req: Request): T {
  return schema.parse(req.body);
}

/** Same, for query strings. */
export function parseQuery<T>(schema: ZodSchema<T>, req: Request): T {
  return schema.parse(req.query);
}
