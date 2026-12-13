import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/lib/prisma.js';

/**
 * Per-test isolation.
 *
 * Truncating before each test (rather than wrapping tests in a rolled-back
 * transaction) keeps the tests honest: the code under test uses its own
 * transactions, which would not nest cleanly on SQLite.
 *
 * Order matters - children before parents, to respect foreign keys.
 */
beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
