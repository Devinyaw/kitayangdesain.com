/* Where the build gets its content from:
   1. the database, when one is connected (an empty one is filled from data/)
   2. CONTENT_FILE, written by tools/dev.mjs
   3. data/*.json */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databaseUrl, db, migrate, rows } from '../functions/_lib/db.mjs';
import { TYPES, readContent, readImage, saveContent, saveImage } from '../functions/_lib/store.mjs';
import { MIME, validateItems } from '../functions/_lib/validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES = join(ROOT, 'assets/img/content');
const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new Error(`${file}: ${e.message}`); } };
const fromFiles = () => Object.fromEntries(TYPES.map((t) => [t, read(join(ROOT, 'data', `${t}.json`))]));

/* Creates the tables and, only when nothing was ever saved, imports data/*.json */
export async function prepareDatabase() {
  await migrate();
  const [{ n }] = await rows('select count(*)::int as n from revisions');
  if (n) return false;
  for (const f of existsSync(IMAGES) ? readdirSync(IMAGES) : []) {
    if (MIME[extname(f).slice(1)]) await saveImage(f, MIME[extname(f).slice(1)], readFileSync(join(IMAGES, f)));
  }
  const data = fromFiles();
  await saveContent(Object.fromEntries(TYPES.map((t) => [t, validateItems(t, data[t])])), {}, 'impor awal');
  return true;
}

/* → { from, data: {type: items}, revs: {type: n}, image(name) } */
export async function loadContent() {
  const split = (c) => ({
    data: Object.fromEntries(TYPES.map((t) => [t, c[t].data])),
    revs: Object.fromEntries(TYPES.map((t) => [t, c[t].rev])),
  });
  if (process.env.CONTENT_FILE) return { from: 'server lokal', ...split(read(process.env.CONTENT_FILE)), image: async () => null };
  if (!databaseUrl()) {
    console.warn('⚠ Database belum terhubung (DATABASE_URL kosong): memakai data/*.json. Perubahan dari panel admin tidak ikut.');
    return { from: 'data/*.json', data: fromFiles(), revs: {}, image: async () => null };
  }
  if (await prepareDatabase()) console.log('✓ Database baru diisi dari data/*.json');
  return { from: 'database', ...split(await readContent()), image: readImage };
}

export const closeDatabase = async () => { if (databaseUrl() && !process.env.CONTENT_FILE) await db().close?.(); };
