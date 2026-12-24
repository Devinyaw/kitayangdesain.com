/* A real Postgres that runs inside Node, for npm run dev and the tests. */
import { PGlite } from '@electric-sql/pglite';
import { useDb } from '../functions/_lib/db.mjs';

export async function openLocalDb(dir) {
  const lite = await PGlite.create(dir);
  useDb({
    query: (text, params) => lite.query(text, params),
    tx: (fn) => lite.transaction((t) => fn({ query: (text, params) => t.query(text, params) })),
    close: () => lite.close(),
  });
  return lite;
}
