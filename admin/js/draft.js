/* What changed, and how to combine it with what someone else published.
   Pure functions: tests/draft.test.mjs runs them in Node. */
export const TYPES = ['portfolio', 'blog', 'websites', 'gallery'];

/* The same content, whatever the order of its keys; `order` follows from the list itself */
const canon = (v, top) => {
  if (Array.isArray(v)) return v.map((x) => canon(x));
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort()
      .filter((k) => !(top && k === 'order') && v[k] !== undefined && v[k] !== null && v[k] !== '' && v[k] !== false && !(Array.isArray(v[k]) && !v[k].length))
      .map((k) => [k, canon(v[k])]));
  }
  return v;
};
export const same = (a, b) => JSON.stringify(canon(a, true)) === JSON.stringify(canon(b, true));

const byId = (list) => new Map(list.map((i) => [i.id, i]));
const orderOf = (list, keep) => list.map((i) => i.id).filter((id) => keep.has(id)).join('\n');
const moved = (a, b) => { const A = byId(a), B = byId(b); return orderOf(a, B) !== orderOf(b, A); };

/* → [{ type, id, kind: 'added' | 'changed' | 'removed' | 'moved', item }] */
export function diff(base, draft) {
  const out = [];
  for (const type of TYPES) {
    const was = byId(base[type]), now = byId(draft[type]);
    for (const [id, item] of now) {
      if (!was.has(id)) out.push({ type, id, kind: 'added', item });
      else if (!same(was.get(id), item)) out.push({ type, id, kind: 'changed', item });
    }
    for (const [id, item] of was) if (!now.has(id)) out.push({ type, id, kind: 'removed', item });
    if (type !== 'blog' && moved(base[type], draft[type])) out.push({ type, id: '', kind: 'moved' });
  }
  return out;
}

/* Three-way merge of one list, item by item.
   Both sides changed the same item → mine is kept and reported in `conflicts`. */
export function merge(base, mine, theirs) {
  const B = byId(base), M = byId(mine), T = byId(theirs);
  const pick = new Map(), conflicts = [];
  for (const id of new Set([...T.keys(), ...M.keys()])) {
    const b = B.get(id), m = M.get(id), t = T.get(id);
    if (m && t) {
      if (same(m, t) || (b && same(b, m))) pick.set(id, t);
      else { pick.set(id, m); if (!b || !same(b, t)) conflicts.push({ id, theirs: t }); }
    } else if (m) {
      if (!b) pick.set(id, m);                    // I added it
      else if (!same(b, m)) { pick.set(id, m); conflicts.push({ id, theirs: null }); } // they deleted, I edited
    } else if (!b) pick.set(id, t);               // they added it
    else if (!same(b, t)) { pick.set(id, t); }    // I deleted, they edited: keep theirs
  }
  /* My order when I moved things, otherwise theirs; newcomers keep their neighbour */
  const [lead, rest] = moved(base, mine) ? [mine, theirs] : [theirs, mine];
  const ids = lead.map((i) => i.id).filter((id) => pick.has(id));
  rest.forEach((item, i) => {
    if (!pick.has(item.id) || ids.includes(item.id)) return;
    const before = rest.slice(0, i).reverse().find((x) => ids.includes(x.id));
    ids.splice(before ? ids.indexOf(before.id) + 1 : 0, 0, item.id);
  });
  return { items: ids.map((id) => pick.get(id)), conflicts };
}

/* Put one entry back to how it is online */
export function revert(base, draft, { type, id, kind }) {
  const list = draft[type];
  if (kind === 'moved') {
    const pos = new Map(base[type].map((i, n) => [i.id, n]));
    const known = list.filter((i) => pos.has(i.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id));
    return list.map((i) => (pos.has(i.id) ? known.shift() : i));
  }
  if (kind === 'added') return list.filter((i) => i.id !== id);
  const original = base[type].find((i) => i.id === id);
  if (kind === 'changed') return list.map((i) => (i.id === id ? original : i));
  const at = base[type].findIndex((i) => i.id === id);
  const before = base[type].slice(0, at).reverse().find((x) => list.some((i) => i.id === x.id));
  const next = [...list];
  next.splice(before ? next.findIndex((i) => i.id === before.id) + 1 : 0, 0, original);
  return next;
}

export const words = (html) => (String(html || '').replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;

/* What stops an item from being published */
export function problems(type, i) {
  const out = [];
  if (type === 'portfolio' && !i.title?.trim()) out.push('Nama karya belum diisi');
  if (type === 'blog') {
    if (!i.title?.trim()) out.push('Judul belum diisi');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date || '')) out.push('Tanggal belum diisi');
    if (!i.draft && !words(i.content)) out.push('Isi artikel masih kosong');
  }
  if (type === 'websites') {
    if (!i.name?.trim()) out.push('Nama website belum diisi');
    let ok = false;
    try { ok = /^https?:$/.test(new URL(i.url).protocol); } catch { /* not a URL */ }
    if (!ok) out.push('Alamat website harus diawali https://');
  }
  return out;
}

/* What makes an item look unfinished on the site */
export function hints(type, i) {
  const out = [];
  if (type !== 'gallery' && !i.image && !i.video) out.push('Tanpa gambar');
  if (type === 'portfolio' && !i.description?.trim()) out.push('Tanpa deskripsi');
  if (type === 'websites' && !i.description?.trim()) out.push('Tanpa deskripsi');
  if (type === 'blog' && words(i.content) < 300) out.push(`Hanya ${words(i.content)} kata`);
  return out;
}
