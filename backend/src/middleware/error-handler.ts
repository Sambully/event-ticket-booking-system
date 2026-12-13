import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { env } from '../config/env.js';

/** Shape every error response shares, so clients can parse one format. */
interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/** 404 handler for unmatched routes. Registered after all other routes. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Cannot ${req.method} ${req.path}`,
    },
  } satisfies ErrorBody);
}

/** Errors from Express middleware that already know their status code. */
interface HttpishError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

function isHttpishError(error: unknown): error is HttpishError {
  if (!(error instanceof Error)) return false;
  const candidate = error as HttpishError;
  return (
    typeof candidate.status === 'number' ||
    typeof candidate.statusCode === 'number'
  );
}

/**
 * Central error translator: the only place that maps domain failures to HTTP.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  // Express identifies error middleware by arity, so `next` must stay.
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        // With a single problem, lead with it. A client that only shows
        // `message` would otherwise display "Request validation failed" and
        // leave the user to guess which field was wrong.
        message:
          details.length === 1 && details[0]
            ? details[0].message
            : `Request validation failed (${details.length} problems)`,
        details,
      },
    } satisfies ErrorBody);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    } satisfies ErrorBody);
    return;
  }

  // Errors thrown by body-parser and CORS are client problems, not bugs, and
  // carry their own status. Translating them keeps a 413 from being reported
  // to the caller as an internal error.
  if (isHttpishError(error)) {
    const status = error.status ?? error.statusCode ?? 400;
    res.status(status).json({
      error: {
        code:
          error.type === 'entity.too.large'
            ? 'PAYLOAD_TOO_LARGE'
            : 'BAD_REQUEST',
        message:
          error.type === 'entity.too.large'
            ? 'Request body is too large'
            : error.message,
      },
    } satisfies ErrorBody);
    return;
  }

  if (error instanceof Error && error.message.includes('not allowed by CORS')) {
    res.status(403).json({
      error: { code: 'ORIGIN_NOT_ALLOWED', message: error.message },
    } satisfies ErrorBody);
    return;
  }

  // Anything reaching here is a bug rather than an expected failure.
  if (!env.isTest) {
    console.error('Unhandled error:', error);
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  } satisfies ErrorBody);
}
