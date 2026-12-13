import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from './constants.js';

/**
 * Shared pagination contract.
 *
 * Every list endpoint accepts the same `limit` and `offset`, and returns the
 * same `meta` block, so a client learns the convention once. The upper bound
 * exists so a single request cannot ask the database for everything.
 */
export const paginationSchema = z.object({
  limit: z.coerce
    .number()
    .int('limit must be a whole number')
    .min(1, 'limit must be at least 1')
    .max(MAX_PAGE_SIZE, `limit cannot exceed ${MAX_PAGE_SIZE}`)
    .default(DEFAULT_PAGE_SIZE),
  offset: z.coerce
    .number()
    .int('offset must be a whole number')
    .min(0, 'offset cannot be negative')
    .default(0),
});

export type Pagination = z.infer<typeof paginationSchema>;

export interface PageMeta {
  total: number;
  limit: number;
  offset: number;
}

export const toPageMeta = (
  total: number,
  { limit, offset }: Pagination,
): PageMeta => ({ total, limit, offset });
