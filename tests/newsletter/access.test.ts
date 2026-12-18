import { execFileSync } from 'node:child_process';
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

function readSql(path: string) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n').replace(/^--.*\n/gm, '').trim();
}

const setup = readSql('supabase-newsletter-setup.sql');
const migration = readSql('supabase/migrations/20261218092930_newsletter_subscriber_access.sql');

it('keeps SQL Editor and fresh migration installs equivalent', () => {
  expect(migration).toBe(setup);
});

// Use a disposable cluster. PostgreSQL single-user mode bypasses RLS even after SET ROLE.
const pgBin = process.env.TEST_POSTGRES_BIN ?? '';
it.runIf(pgBin)('protects fresh and previously public subscriber tables', () => {
  const parent = realpathSync('node_modules');
  const temp = mkdtempSync(join(parent, '.newsletter-pg-'));
  const data = join(temp, 'data');
  const passwordFile = join(temp, 'password');
  const password = randomBytes(24).toString('hex');
  const port = String(randomInt(49152, 65536));
  const pgctl = join(pgBin, 'pg_ctl');
  const options = { windowsHide: true, stdio: 'pipe' as const, timeout: 20_000 };
  try {
    writeFileSync(passwordFile, password, { mode: 0o600 });
    execFileSync(join(pgBin, 'initdb'), [
      '-D', data, '--no-sync', '--no-locale', '--encoding=UTF8', '-U', 'postgres',
      '--auth=scram-sha-256', '--pwfile', passwordFile,
    ], options);
    execFileSync(pgctl, [
      '-D', data, '-l', join(temp, 'postgres.log'), '-o', `-h 127.0.0.1 -p ${port} -F`,
      '-t', '15', '-w', 'start',
    ], { ...options, stdio: 'ignore' });
    try {
      execFileSync(join(pgBin, 'psql'), [
        '-X', '-w', '-h', '127.0.0.1', '-p', port, '-U', 'postgres', '-d', 'postgres',
        '-v', 'ON_ERROR_STOP=1', '-f', 'tests/newsletter/permissions.sql',
      ], { ...options, env: { ...process.env, PGPASSWORD: password } });
    } finally {
      execFileSync(pgctl, ['-D', data, '-m', 'fast', '-t', '15', '-w', 'stop'], options);
    }
  } finally {
    const target = realpathSync(temp);
    if (target === temp && dirname(target) === parent && !existsSync(join(data, 'postmaster.pid'))) {
      rmSync(target, { recursive: true, force: true });
    }
  }
}, 60_000);
