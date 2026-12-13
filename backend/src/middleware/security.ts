import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';

/**
 * Transport-level hardening.
 *
 * None of this changes what the API does; it narrows what an attacker or a
 * misbehaving client can do to it.
 */

/** Baseline security headers, and it removes X-Powered-By. */
export const securityHeaders = (): RequestHandler =>
  helmet({
    // The API serves JSON only, never a document, so the restrictive default
    // CSP has nothing to protect and only complicates error pages.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

/**
 * CORS restricted to known origins.
 *
 * A wide-open `cors()` lets any site on the internet make credentialed calls
 * on behalf of a signed-in user. Origins come from config so deployments can
 * add their own without a code change.
 */
export const corsPolicy = (): RequestHandler =>
  cors({
    origin(origin, callback) {
      // Same-origin and non-browser callers (curl, server-to-server, and the
      // test suite) send no Origin header at all.
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  });

/**
 * Rate limit for the credential endpoints.
 *
 * Registration and login are the two routes worth brute-forcing, so they get
 * a tighter budget than the rest of the API. Disabled under test, where the
 * suite legitimately logs in far more often than a human would.
 */
export const authRateLimit = (): RequestHandler =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // The suite signs in far more often than a human would.
    skip: () => env.isTest,
    message: {
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many attempts. Please wait a few minutes and try again.',
      },
    },
  });

/** A looser limit for everything else, to blunt scraping and accidents. */
export const generalRateLimit = (): RequestHandler =>
  rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.isTest,
    message: {
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests. Please slow down.',
      },
    },
  });
