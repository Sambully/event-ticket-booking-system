import { PrismaClient } from '@prisma/client';

/**
 * Shared Prisma client.
 *
 * A single instance is reused across the process so we do not exhaust the
 * connection pool. In watch mode the instance is cached on `globalThis` to
 * survive module reloads.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
