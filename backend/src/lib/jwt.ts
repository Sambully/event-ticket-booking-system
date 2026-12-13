import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from './errors.js';
import type { Role } from './constants.js';

/** The claims we put in the token. Deliberately minimal. */
export interface TokenPayload {
  sub: string; // user id
  email: string;
  role: Role;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  } as jwt.SignOptions);
}

/**
 * Verifies a token and returns its claims.
 *
 * Any failure - expired, tampered, wrong secret, wrong shape - collapses into
 * a single UnauthorizedError so callers cannot accidentally leak the reason.
 */
export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string'
    ) {
      throw new UnauthorizedError('Invalid token');
    }
    return decoded as unknown as TokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
}
