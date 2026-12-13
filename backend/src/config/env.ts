import 'dotenv/config';

/**
 * Environment configuration, validated once at startup.
 *
 * Failing fast here means a misconfigured deployment crashes immediately with a
 * clear message instead of surfacing as a confusing runtime error later.
 */

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isTest,
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL', 'file:./dev.db'),
  // Tests get a deterministic secret so they never depend on a local .env file.
  jwtSecret: isTest
    ? 'test-only-secret'
    : required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  bcryptRounds: isTest ? 4 : 10, // low cost in tests keeps the suite fast

  /**
   * Browser origins allowed to call this API. Comma-separated in the
   * environment; the Vite dev server is the default so a fresh clone works.
   */
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  /**
   * Largest JSON body accepted. Every legitimate request here is a handful of
   * short fields, so anything larger is a mistake or an attempt to exhaust
   * memory.
   */
  jsonBodyLimit: process.env.JSON_BODY_LIMIT ?? '100kb',
} as const;
