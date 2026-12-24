/* ============================================================
   Auto-translate ID → EN with DeepL, run by publish.mjs before saving.

   For every translatable field `f`, the English text goes in `f_en`.
   `_i18n[f]` stores a short hash of the Indonesian source that `f_en` was
   made from, so a field is translated again only when its Indonesian text
   changes. An `f_en` with no recorded hash was written by hand: it is kept.

   Env: DEEPL_API_KEY (a Free key ends in ":fx" and uses api-free.deepl.com)
============================================================ */
import { createHash } from 'node:crypto';

/* Which fields each data file translates. html: true sends the text with
   DeepL tag handling so the markup of blog articles stays intact. */
export const FIELDS = {
  portfolio: [{ f: 'title' }, { f: 'description' }, { f: 'result' }, { f: 'tags', list: true }],
  blog: [{ f: 'title' }, { f: 'excerpt' }, { f: 'categoryLabel' }, { f: 'content', html: true }],
  websites: [{ f: 'description' }, { f: 'tags', list: true }],
};

const MAX_TEXTS = 50;          // DeepL: texts per request
const MAX_BYTES = 100 * 1024;  // DeepL: 128 KiB per request, keep a margin

const hash = (v) => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 12);

const isEmpty = (v) => (Array.isArray(v) ? !v.some((s) => String(s || '').trim()) : !String(v || '').trim());

/* Inline images (data: URIs) are swapped for short tokens so they are not sent to DeepL. */
function stashImages(html) {
  const saved = [];
  const text = html.replace(/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+/gi, (m) => `kyd-img-${saved.push(m) - 1}`);
  return { text, restore: (out) => out.replace(/kyd-img-(\d+)/g, (m, i) => saved[+i] ?? m) };
}

async function deepl(texts, { html, key, signal }) {
  const host = key.trim().endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
  const res = await fetch(`${host}/v2/translate`, {
    method: 'POST',
    headers: { 'Authorization': `DeepL-Auth-Key ${key.trim()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: texts,
      source_lang: 'ID',
      target_lang: 'EN-US',
      preserve_formatting: true,
      ...(html ? { tag_handling: 'html' } : {}),
    }),
    signal,
  });
  if (res.status === 456) throw new Error('Kuota DeepL bulan ini habis');
  if (res.status === 403) throw new Error('Kunci DeepL ditolak (cek DEEPL_API_KEY)');
  if (!res.ok) throw new Error(`DeepL error ${res.status}`);
  const { translations } = await res.json();
  return translations.map((t) => t.text);
}

/* Translate a list of strings in as few requests as DeepL allows. */
async function translateAll(texts, opts) {
  const out = [];
  let batch = [], bytes = 0;
  const flush = async () => {
    if (!batch.length) return;
    out.push(...(await deepl(batch, opts)));
    batch = []; bytes = 0;
  };
  for (const t of texts) {
    const b = Buffer.byteLength(t);
    if (batch.length && (batch.length >= MAX_TEXTS || bytes + b > MAX_BYTES)) await flush();
    batch.push(t); bytes += b;
  }
  await flush();
  return out;
}

/**
 * Fill in the `_en` fields of `items` (mutated in place).
 * Returns { translated, skipped, error }: error is set, and nothing is
 * changed, when DeepL is not configured or fails; the deploy goes on anyway.
 */
export async function translateItems(type, items, { key = process.env.DEEPL_API_KEY, timeoutMs = 6000 } = {}) {
  const fields = FIELDS[type];
  if (!fields || !Array.isArray(items)) return { translated: 0, skipped: 0 };

  /* 1. Work out which fields need a (new) translation. */
  const jobs = [];
  let skipped = 0;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    for (const { f, html, list } of fields) {
      const src = item[f];
      const enKey = `${f}_en`;
      if (isEmpty(src)) continue;
      const h = hash(src);
      const done = item._i18n?.[f];
      if (!isEmpty(item[enKey]) && (done === h || done === undefined)) {
        // Up to date, or written by hand: keep it, and remember its source.
        item._i18n = { ...item._i18n, [f]: h };
        skipped++;
        continue;
      }
      jobs.push({ item, f, enKey, h, html: !!html, list: !!list, src });
    }
  }
  if (!jobs.length) return { translated: 0, skipped };
  if (!key) return { translated: 0, skipped, error: 'DEEPL_API_KEY belum diisi di Netlify', pending: jobs.length };

  /* 2. Translate: plain texts in one group, HTML in another. */
  const signal = AbortSignal.timeout(timeoutMs);
  const plain = [], rich = [];
  for (const j of jobs) {
    if (j.list) {
      j.parts = j.src.map((s) => String(s || '').trim()).filter(Boolean);
      j.at = plain.length; plain.push(...j.parts);
    } else if (j.html) {
      j.stash = stashImages(String(j.src));
      j.at = rich.length; rich.push(j.stash.text);
    } else {
      j.at = plain.length; plain.push(String(j.src));
    }
  }
  let plainOut, richOut;
  try {
    [plainOut, richOut] = await Promise.all([
      plain.length ? translateAll(plain, { html: false, key, signal }) : [],
      rich.length ? translateAll(rich, { html: true, key, signal }) : [],
    ]);
  } catch (err) {
    const msg = err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'DeepL terlalu lama merespons' : err.message;
    return { translated: 0, skipped, error: msg, pending: jobs.length };
  }

  /* 3. Write the results back. */
  for (const j of jobs) {
    if (j.list) j.item[j.enKey] = plainOut.slice(j.at, j.at + j.parts.length);
    else if (j.html) j.item[j.enKey] = j.stash.restore(richOut[j.at]);
    else j.item[j.enKey] = plainOut[j.at];
    j.item._i18n = { ...j.item._i18n, [j.f]: j.h };
  }
  return { translated: jobs.length, skipped };
}
