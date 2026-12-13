import bcrypt from 'bcryptjs';
import { prisma } from '../../src/lib/prisma.js';
import { env } from '../../src/config/env.js';
import type { Role } from '../../src/lib/constants.js';

/**
 * Test data builders.
 *
 * Each builder takes partial overrides so a test only states the fields it
 * actually cares about. That keeps the intent of a test visible instead of
 * burying it in setup noise.
 */

let sequence = 0;
const nextId = (): number => ++sequence;

export async function createUser(
  overrides: Partial<{
    email: string;
    password: string;
    name: string;
    role: Role;
  }> = {},
) {
  const n = nextId();
  const password = overrides.password ?? 'Password123!';
  const user = await prisma.user.create({
    data: {
      email: overrides.email ?? `user${n}@example.com`,
      name: overrides.name ?? `Test User ${n}`,
      role: overrides.role ?? 'USER',
      passwordHash: await bcrypt.hash(password, env.bcryptRounds),
    },
  });
  // Return the plaintext too, so tests can log this user in.
  return { ...user, password };
}

export function createAdmin(
  overrides: Partial<{ email: string; password: string; name: string }> = {},
) {
  return createUser({ ...overrides, role: 'ADMIN' });
}

/** A date a given number of days from now, used for upcoming/past events. */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export async function createEvent(
  overrides: Partial<{
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPriceMinor: number;
    seatsAvailable: number;
  }> = {},
) {
  const n = nextId();
  return prisma.event.create({
    data: {
      eventCode: overrides.eventCode ?? `EVT-${String(n).padStart(4, '0')}`,
      name: overrides.name ?? `Test Event ${n}`,
      venue: overrides.venue ?? 'Test Arena',
      category: overrides.category ?? 'CONCERT',
      dateTime: overrides.dateTime ?? daysFromNow(30),
      ticketPriceMinor: overrides.ticketPriceMinor ?? 50_000, // Rs 500.00
      seatsAvailable: overrides.seatsAvailable ?? 100,
    },
  });
}
