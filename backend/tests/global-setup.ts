import { execSync } from 'node:child_process';

/**
 * Brings the test database's schema in sync once per test run.
 *
 * `db push` is deliberately used without `--force-reset`: the suite does not
 * need to drop the database, because tests/setup.ts truncates every table
 * before each test. That keeps the run idempotent without ever issuing a
 * destructive migration command.
 */
export default function globalSetup(): void {
  execSync('npx prisma db push --skip-generate', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
