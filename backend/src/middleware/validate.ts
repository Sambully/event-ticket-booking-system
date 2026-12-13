import type { Request } from 'express';
import type { z } from 'zod';

/**
 * Typed request parsing.
 *
 * These are generic over the schema rather than over a single `T`, because
 * `ZodSchema<T>` pins input and output to the same type. Schemas that use
 * `.default()` or `.coerce` have a different input than output - pagination
 * takes `limit?: string` and yields `limit: number` - so the return type must
 * be `z.output<S>` for the parsed value to be correctly typed.
 *
 * Throwing the ZodError lets the central error handler produce the 400, so
 * controllers never contain validation branching.
 */

export function parseBody<S extends z.ZodTypeAny>(
  schema: S,
  req: Request,
): z.output<S> {
  return schema.parse(req.body) as z.output<S>;
}

export function parseQuery<S extends z.ZodTypeAny>(
  schema: S,
  req: Request,
): z.output<S> {
  return schema.parse(req.query) as z.output<S>;
}
