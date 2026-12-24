/* Postgres. Works with any provider: DATABASE_URL (Neon, Supabase, …) or the
   address Netlify Database fills in by itself. */
import pg from 'pg';
import { HttpError } from './http.mjs';

export const databaseUrl = () => (process.env.DATABASE_URL || process.env.NETLIFY_DB_URL || '').trim();

/* The connection to a database elsewhere is always encrypted and its certificate
   checked, whatever the address says. Only sslmode=no-verify, typed on purpose for a
   provider with its own certificate, skips the check. */
export function connectionOptions(address) {
  let u;
  try { u = new URL(address); } catch { throw new HttpError(503, 'DATABASE_URL di Netlify tidak valid.'); }
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return { connectionString: address };
  const mode = u.searchParams.get('sslmode');
  u.searchParams.delete('sslmode');
  return { connectionString: u.href, ssl: { rejectUnauthorized: mode !== 'no-verify' } };
}

let client;
/* tools/dev.mjs and the tests plug in a local database here */
export const useDb = (db) => { client = db; };

function connect() {
  const connectionString = databaseUrl();
  if (!connectionString) throw new HttpError(503, 'Database belum terhubung: isi DATABASE_URL di Netlify.');
  const pool = new pg.Pool({ ...connectionOptions(connectionString), max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 });
  pool.on('error', (err) => console.error('db:', err.message));
  return {
    query: (text, params) => pool.query(text, params),
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query('begin');
        const out = await fn({ query: (text, params) => c.query(text, params) });
        await c.query('commit');
        return out;
      } catch (err) { await c.query('rollback').catch(() => {}); throw err; }
      finally { c.release(); }
    },
    close: () => pool.end(),
  };
}

export const db = () => (client ||= connect());
export const rows = async (text, params) => (await db().query(text, params)).rows;

/* One statement per entry; every one of them is safe to run again. */
export const SCHEMA = [
  `create table if not exists content (
    type text not null, id text not null, position integer not null, data jsonb not null,
    updated_at timestamptz not null default now(), primary key (type, id))`,
  `create table if not exists revisions (
    id serial primary key, type text not null, items jsonb not null, author text not null default '',
    created_at timestamptz not null default now())`,
  `create index if not exists revisions_type_id on revisions (type, id desc)`,
  `create table if not exists images (
    name text primary key, mime text not null, bytes bytea not null, created_at timestamptz not null default now())`,
  `create table if not exists admins (
    id serial primary key, username text not null unique, password_hash text not null,
    created_at timestamptz not null default now())`,
  `create table if not exists sessions (
    token_hash text primary key, admin_id integer not null references admins (id) on delete cascade,
    created_at timestamptz not null default now(), expires_at timestamptz not null)`,
  `create table if not exists devices (
    token_hash text primary key, admin_id integer not null references admins (id) on delete cascade,
    created_at timestamptz not null default now())`,
  `create table if not exists login_attempts (
    key text primary key, fails integer not null, last_at timestamptz not null default now())`,
  `create table if not exists messages (
    id serial primary key, name text not null, email text not null, company text not null default '',
    whatsapp text not null default '', service text not null, message text not null, lang text not null default 'id',
    read boolean not null default false, created_at timestamptz not null default now())`,
];

const LOCK = 73210421; // one writer at a time
export const lock = (t) => t.query('select pg_advisory_xact_lock($1)', [LOCK]);

export const migrate = () => db().tx(async (t) => {
  await lock(t);
  for (const sql of SCHEMA) await t.query(sql);
});
