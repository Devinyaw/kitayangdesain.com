#!/usr/bin/env node
/* Brings data/*.json from the old admin panel to the current format:
   base64 images → files, stable ids and slugs, ISO dates. Safe to run again. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { imageExt, validateItems } from '../functions/_lib/validate.mjs';

const root = new URL('../', import.meta.url);
const MONTHS = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const read = (t) => JSON.parse(readFileSync(new URL(`data/${t}.json`, root), 'utf8'));
let extracted = 0;

function toFile(src) {
  const m = /^data:image\/[a-z+.-]+;base64,([\s\S]+)$/i.exec(String(src || '').trim());
  if (!m) return src || null;
  const buf = Buffer.from(m[1].replace(/\s+/g, ''), 'base64');
  const ext = imageExt(buf);
  if (!ext) throw new Error('Format gambar tidak dikenal');
  const path = `/assets/img/content/${createHash('sha1').update(buf).digest('hex').slice(0, 16)}.${ext}`;
  mkdirSync(new URL('assets/img/content/', root), { recursive: true });
  if (!existsSync(new URL('.' + path, root))) writeFileSync(new URL('.' + path, root), buf);
  extracted++;
  return path;
}

const isoDate = (s) => {
  const m = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(String(s || '').trim());
  return m ? `${m[3]}-${String(MONTHS.indexOf(m[2].toLowerCase()) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : s;
};
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

const next = {
  portfolio: read('portfolio').sort(byOrder).map((w) => {
    const image = toFile(w.image);
    const rest = [...(w.images || []), ...(w.gallery || []).map((g) => g?.image || g)].map(toFile).filter((p) => p && p !== image);
    return { ...w, image, gallery: [...new Set(rest)].map((p) => ({ image: p })) };
  }),
  blog: read('blog').map((p) => ({
    ...p, date: isoDate(p.date), image: toFile(p.image),
    content: p.content.replace(/(src=)(["'])(data:image\/[^"']+)\2/gi, (_, a, q, d) => `${a}${q}${toFile(d)}${q}`),
  })).sort((a, b) => b.date.localeCompare(a.date)),
  websites: read('websites').sort(byOrder).map((s, i) => ({ ...s, id: s.id || `site-${i + 1}`, image: toFile(s.image) })),
  gallery: (Array.isArray(read('gallery')) ? read('gallery') : read('gallery').gallery).map((g) => ({ ...g, image: toFile(g.image) })),
};

for (const [type, items] of Object.entries(next)) {
  const out = JSON.stringify(validateItems(type, items), null, 2) + '\n';
  writeFileSync(new URL(`data/${type}.json`, root), out);
  console.log(`${type}: ${items.length} item, ${Math.round(out.length / 1024)} KB`);
}
console.log(`${extracted} gambar base64 dipindah menjadi file`);
