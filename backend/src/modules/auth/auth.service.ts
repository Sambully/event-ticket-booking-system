import bcrypt from 'bcryptjs';
import type { User } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { signToken } from '../../lib/jwt.js';
import { ConflictError, UnauthorizedError } from '../../lib/errors.js';
import type { Role } from '../../lib/constants.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

/** The user shape that may safely cross the API boundary. */
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/**
 * Strips the password hash. Every path out of this module goes through here,
 * so a hash cannot reach a response by accident.
 */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as Role,
    createdAt: user.createdAt,
  };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new ConflictError(
      'That email address is already registered',
      'EMAIL_TAKEN',
    );
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash: await bcrypt.hash(input.password, env.bcryptRounds),
    },
  });

  return { user: toPublicUser(user), token: issueToken(user) };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Identical failure for "no such user" and "bad password" so the endpoint
  // cannot be used to discover which emails have accounts.
  const invalid = new UnauthorizedError('Invalid email or password');

  if (!user) {
    // Still hash something, so a missing account is not measurably faster
    // than a wrong password.
    await bcrypt.compare(input.password, DUMMY_HASH);
    throw invalid;
  }

  if (!(await bcrypt.compare(input.password, user.passwordHash))) {
    throw invalid;
  }

  return { user: toPublicUser(user), token: issueToken(user) };
}

function issueToken(user: User): string {
  return signToken({
    sub: user.id,
    email: user.email,
    role: user.role as Role,
  });
}

/** A valid bcrypt hash of a throwaway value, used for timing equalisation. */
const DUMMY_HASH = '$2a$04$kR2VhIbOIZG0oLhPiGYeJeCM8IsKLE0QLt4nUOmQ0J8jJ8ZK9Z5Hy';
