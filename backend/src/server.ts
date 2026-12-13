import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

/** Process entry point. Kept separate from app.ts so tests never bind a port. */
const server = app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received, shutting down.`);
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
