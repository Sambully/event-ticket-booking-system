import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

/**
 * Creates the test database once per test run, from the committed migrations.
 *
 * Using `migrate deploy` rather than `db push` means the suite exercises the
 * same SQL a deployment runs, so a migration that is wrong fails here instead
 * of in production.
 *
 * The database file is deleted first so each run starts from nothing. That is
 * safe: it is this harness's own throwaway file, named test.db, recreated on
 * the next line. Individual tests then truncate between cases.
 *
 * Note the path: Prisma resolves a relative SQLite URL against the directory
 * holding schema.prisma, so `file:./test.db` lives in prisma/, not the
 * backend root.
 */
export default function globalSetup(): void {
  const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const databaseFile = resolve(backendRoot, 'prisma', 'test.db');

  rmSync(databaseFile, { force: true });
  rmSync(`${databaseFile}-journal`, { force: true });

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
