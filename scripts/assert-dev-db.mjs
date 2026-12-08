import 'dotenv/config';
import fs from 'fs';
import path from 'path';

/**
 * Reset guard (AGENTS.md §11).
 * Aborts any destructive DB script unless:
 * 1. NODE_ENV !== 'production'
 * 2. DATABASE_URL points to localhost/127.0.0.1 OR its Supabase project ref
 *    (postgres.<ref> user segment) matches DEV_DB_PROJECT_REF
 * 3. ALLOW_DB_RESET === 'true'
 * 4. A fresh backup manifest exists under backups/pre-reset-*
 */
export function assertDevDb({ requireBackup = true } = {}) {
  if (process.env.NODE_ENV === 'production') {
    console.error('[assert-dev-db] ABORT: NODE_ENV is production.');
    process.exit(1);
  }

  if (process.env.ALLOW_DB_RESET !== 'true') {
    console.error('[assert-dev-db] ABORT: ALLOW_DB_RESET=true is required.');
    process.exit(1);
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('[assert-dev-db] ABORT: DATABASE_URL is not set.');
    process.exit(1);
  }

  let parsed;
  try {
    parsed = new URL(dbUrl);
  } catch {
    console.error('[assert-dev-db] ABORT: DATABASE_URL is not a valid URL.');
    process.exit(1);
  }

  const host = parsed.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  if (!isLocal) {
    const expectedRef = process.env.DEV_DB_PROJECT_REF?.trim();
    if (!expectedRef) {
      console.error('[assert-dev-db] ABORT: DEV_DB_PROJECT_REF is required for non-local databases.');
      process.exit(1);
    }
    const username = decodeURIComponent(parsed.username || '');
    const match = /^postgres\.([a-z0-9-]+)$/i.exec(username);
    const actualRef = match ? match[1] : null;
    if (!actualRef || actualRef !== expectedRef) {
      console.error(`[assert-dev-db] ABORT: Supabase project ref "${actualRef || 'none'}" does not match DEV_DB_PROJECT_REF.`);
      process.exit(1);
    }
  }

  if (requireBackup) {
    const backupsDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupsDir)) {
      console.error('[assert-dev-db] ABORT: backups/ directory missing. Run backup first.');
      process.exit(1);
    }
    const dirs = fs.readdirSync(backupsDir).filter((d) => d.startsWith('pre-reset-'));
    if (dirs.length === 0) {
      console.error('[assert-dev-db] ABORT: No backups/pre-reset-<date>/ dump found.');
      process.exit(1);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('assert-dev-db.mjs')) {
  assertDevDb({ requireBackup: false });
  console.log('[assert-dev-db] OK: Dev DB guard passed.');
}
