/* Checks and cleans everything the admin panel sends before it reaches the
   database. Unknown fields are dropped, article HTML goes through an allowlist. */
import sanitizeHtml from './sanitize-html.gen.mjs'; // made by tools/bundle-sanitize.mjs
import { HttpError } from './http.mjs';
import { parseVideo } from './video.mjs';

const CATEGORIES = ['branding', 'digital', 'print', 'spatial', 'motion', 'other'];
export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const LOCAL_IMAGE = /^\/assets\/img\/[\w./-]+\.(jpe?g|png|webp|gif|avif)$/i;

const HTML_RULES = {
  allowedTags: ['p', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'hr', 'br',
    'figure', 'figcaption', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'div', 'span', 'sup', 'sub', 'kbd', 'mark'],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'width', 'height', 'loading'],
    th: ['colspan', 'rowspan', 'scope'], td: ['colspan', 'rowspan'],
  },
  allowedClasses: { code: ['language-*'], div: ['table-wrap', 'blog-img-*'], figure: ['blog-img-*'] },
  allowedSchemes: ['https', 'http', 'mailto', 'tel'],
  allowedSchemesByTag: { img: [] }, // only pictures uploaded to this site
  allowProtocolRelative: false,
  exclusiveFilter: (f) => f.tag === 'img' && !LOCAL_IMAGE.test(f.attribs.src || ''),
  transformTags: {
    a: (tagName, a) => ({ tagName, attribs: a.target === '_blank' ? { ...a, rel: 'noopener' } : a }),
  },
};

export const cleanHtml = (html) => sanitizeHtml(String(html || ''), HTML_RULES).trim();

const fail = (label, msg) => { throw new HttpError(422, `${label}: ${msg}`); };

function text(v, max, label, { required = false } = {}) {
  if (v !== undefined && v !== null && typeof v !== 'string' && typeof v !== 'number') fail(label, 'isi tidak valid.');
  const s = String(v ?? '').trim();
  if (required && !s) fail(label, 'wajib diisi.');
  if (s.length > max) fail(label, `terlalu panjang (maks. ${max} karakter).`);
  return s;
}
const tags = (v) => (Array.isArray(v) ? v : []).map((t) => String(t ?? '').trim().slice(0, 40)).filter(Boolean).slice(0, 12);
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#C8A96E');
const category = (v) => (CATEGORIES.includes(v) ? v : 'other');

function image(v, label) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'string' && !v.includes('..') && LOCAL_IMAGE.test(v)) return v;
  return fail(label, 'gambar harus diunggah ke situs ini.');
}

function webUrl(v, label) {
  let u;
  try { u = new URL(String(v || '').trim()); } catch { fail(label, 'alamat website tidak valid.'); }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) fail(label, 'alamat website harus diawali https://');
  return u.href.replace(/\/$/, '');
}

function video(v, label) {
  const s = text(v, 300, label);
  if (s && !parseVideo(s)) fail(label, 'video harus berupa tautan berkas Google Drive, YouTube, atau Vimeo.');
  return s;
}

function isoDate(v, label) {
  const s = String(v || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) fail(label, 'tanggal tidak valid.');
  return s;
}

export const slugify = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function shortSlug(s, max = 70) {
  const full = slugify(s);
  if (full.length <= max) return full;
  const cut = full.slice(0, max);
  return cut.slice(0, cut.lastIndexOf('-') > 20 ? cut.lastIndexOf('-') : max);
}

const id = (v, label) => (/^[\w-]{1,80}$/.test(String(v || '')) ? String(v) : fail(label, 'id tidak valid.'));

/* English text + the hash that tells the translator what it was made from */
function english(item, fields) {
  const out = {};
  for (const [f, clean] of Object.entries(fields)) {
    const v = item[`${f}_en`];
    if (v !== undefined && v !== null && v !== '') out[`${f}_en`] = clean(v);
  }
  const marks = Object.entries(item._i18n || {}).filter(([k, v]) => k in fields && /^[a-f0-9]{12}$/.test(v));
  if (marks.length) out._i18n = Object.fromEntries(marks);
  return out;
}

const CLEAN = {
  portfolio(w, i) {
    const label = `Karya "${String(w.title || `ke-${i + 1}`).slice(0, 60)}"`;
    const title = text(w.title, 140, `${label}, judul`, { required: true });
    return {
      id: id(w.id, label), slug: shortSlug(w.slug || title, 50), order: i, featured: !!w.featured, title,
      client: text(w.client, 120, `${label}, klien`), year: text(w.year, 9, `${label}, tahun`),
      category: category(w.category), tags: tags(w.tags),
      description: text(w.description, 3000, `${label}, deskripsi`), result: text(w.result, 1500, `${label}, hasil`),
      image: image(w.image, label),
      gallery: (Array.isArray(w.gallery) ? w.gallery : []).slice(0, 40).map((g) => ({ image: image(g?.image ?? g, `${label}, galeri`) })).filter((g) => g.image),
      color: color(w.color), ...(video(w.video, `${label}, video`) ? { video: video(w.video, label) } : {}),
      ...english(w, { title: (v) => text(v, 200, label), description: (v) => text(v, 5000, label), result: (v) => text(v, 2500, label), tags }),
    };
  },
  blog(p, i) {
    const label = `Artikel "${String(p.title || `ke-${i + 1}`).slice(0, 60)}"`;
    const title = text(p.title, 200, `${label}, judul`, { required: true });
    const content = cleanHtml(text(p.content, 400_000, `${label}, isi`));
    if (!content && !p.draft) fail(label, 'isi artikel masih kosong.');
    return {
      id: id(p.id, label), slug: shortSlug(p.slug || title), ...(p.draft ? { draft: true } : {}), title,
      category: category(p.category), categoryLabel: text(p.categoryLabel, 40, `${label}, label kategori`),
      date: isoDate(p.date, label), excerpt: text(p.excerpt, 500, `${label}, ringkasan`),
      content, image: image(p.image, label), color: color(p.color),
      ...english(p, { title: (v) => text(v, 300, label), excerpt: (v) => text(v, 800, label), categoryLabel: (v) => text(v, 60, label), content: cleanHtml }),
    };
  },
  websites(s, i) {
    const label = `Website "${String(s.name || `ke-${i + 1}`).slice(0, 60)}"`;
    return {
      id: id(s.id, label), order: i, name: text(s.name, 100, `${label}, nama`, { required: true }), url: webUrl(s.url, label),
      year: text(s.year, 9, `${label}, tahun`), tags: tags(s.tags), description: text(s.description, 800, `${label}, deskripsi`),
      image: image(s.image, label),
      ...english(s, { description: (v) => text(v, 1200, label), tags }),
    };
  },
  gallery(g, i) {
    const label = `Foto ke-${i + 1}`;
    const src = image(g.image, label);
    if (!src) fail(label, 'gambar kosong.');
    return { id: id(g.id, label), image: src, ...(text(g.alt, 200, label) ? { alt: text(g.alt, 200, label) } : {}) };
  },
};

export function validateItems(type, items) {
  if (!CLEAN[type]) throw new HttpError(400, 'Jenis konten tidak dikenal.');
  if (!Array.isArray(items) || items.length > 1000) throw new HttpError(400, 'Daftar konten tidak valid.');
  const out = items.map((item, i) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new HttpError(400, 'Daftar konten tidak valid.');
    return CLEAN[type](item, i);
  });
  const ids = new Set(), slugs = new Set();
  for (const item of out) {
    if (ids.has(item.id)) throw new HttpError(422, `Ada dua konten dengan id yang sama (${item.id}).`);
    ids.add(item.id);
    if (item.slug === undefined) continue;
    const base = item.slug || type;
    let s = base;
    for (let n = 2; slugs.has(s); n++) s = `${base}-${n}`;
    slugs.add(s); item.slug = s;
  }
  return out;
}

/* Real type of an image, from its first bytes (SVG is refused: it can carry scripts). */
export function imageExt(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (/^GIF8[79]a$/.test(buf.toString('latin1', 0, 6))) return 'gif';
  return null;
}
