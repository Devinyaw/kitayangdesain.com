/* Content in the database. `content` holds the current rows; every publish
   also keeps a full copy in `revisions`, for conflict checks and for undo. */
import { db, rows, lock } from './db.mjs';
import { HttpError } from './http.mjs';

export const TYPES = ['portfolio', 'blog', 'websites', 'gallery'];
/* Kept per type: the newest 60, and everything of the last 14 days, so an intruder
   cannot push the good versions out by publishing over and over */
const KEEP = 60, DAYS = 14;

/* → { portfolio: { rev, data: [...] }, … } */
export async function readContent() {
  return db().tx(async (t) => {
    await t.query('set transaction isolation level repeatable read');
    const items = (await t.query('select type, data from content order by type, position')).rows;
    const revs = (await t.query('select type, max(id)::int as rev from revisions group by type')).rows;
    return Object.fromEntries(TYPES.map((type) => [type, {
      rev: revs.find((r) => r.type === type)?.rev || 0,
      data: items.filter((i) => i.type === type).map((i) => i.data),
    }]));
  });
}

/* changes: { type: items } · expected: { type: rev the edit started from } */
export async function saveContent(changes, expected, author) {
  return db().tx(async (t) => {
    await lock(t);
    const revs = {}, conflicts = [];
    for (const type of Object.keys(changes)) {
      const { rows: [r] } = await t.query('select coalesce(max(id), 0)::int as rev from revisions where type = $1', [type]);
      if (r.rev !== (expected[type] ?? 0)) conflicts.push(type);
    }
    if (conflicts.length) throw new HttpError(409, 'Konten di database sudah berubah sejak Anda mulai mengedit.', { conflicts });
    for (const [type, items] of Object.entries(changes)) {
      const list = JSON.stringify(items);
      await t.query("delete from content where type = $1 and id not in (select x->>'id' from jsonb_array_elements($2::jsonb) x)", [type, list]);
      await t.query(`insert into content (type, id, position, data)
        select $1, x->>'id', n - 1, x from jsonb_array_elements($2::jsonb) with ordinality as e(x, n)
        on conflict (type, id) do update set position = excluded.position, data = excluded.data,
          updated_at = case when content.data = excluded.data then content.updated_at else now() end`, [type, list]);
      const { rows: [r] } = await t.query('insert into revisions (type, items, author) values ($1, $2::jsonb, $3) returning id::int as rev', [type, list, author]);
      revs[type] = r.rev;
      await t.query(`delete from revisions where type = $1 and created_at < now() - $3 * interval '1 day'
        and id not in (select id from revisions where type = $1 order by id desc limit $2)`, [type, KEEP, DAYS]);
    }
    return revs;
  });
}

export const listRevisions = (type) => rows(
  'select id::int as rev, author, created_at as at, jsonb_array_length(items) as count from revisions where type = $1 order by id desc limit 500', [type]);

export async function readRevision(rev) {
  const [r] = await rows('select type, items from revisions where id = $1', [rev]);
  if (!r) throw new HttpError(404, 'Versi ini sudah tidak tersimpan.');
  return r;
}

export const saveImage = (name, mime, buf) => rows(
  'insert into images (name, mime, bytes) values ($1, $2, $3) on conflict (name) do nothing', [name, mime, buf]);

export async function readImage(name) {
  const [r] = await rows('select mime, bytes from images where name = $1', [name]);
  return r ? { mime: r.mime, bytes: Buffer.from(r.bytes) } : null;
}
