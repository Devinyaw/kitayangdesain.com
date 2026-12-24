/* Calls to /api/*. When the session has ended, `onSignedOut` asks to sign in
   again and the call is repeated: nothing the user typed is lost. */
export class ApiError extends Error {
  constructor(message, status, data = {}) { super(message); this.status = status; this.data = data; }
}
let askSignIn = async () => false;
export const onSignedOut = (fn) => { askSignIn = fn; };

export async function api(path, { method = 'GET', body, retry = true } = {}) {
  let res, data = {};
  try {
    res = await fetch(`/api/${path}`, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  } catch { throw new ApiError('Tidak ada koneksi ke server. Periksa internet Anda, lalu coba lagi.', 0); }
  try { data = await res.json(); } catch { /* not JSON: a server error page */ }
  if (res.status === 401 && retry && await askSignIn()) return api(path, { method, body, retry: false });
  if (!res.ok) throw new ApiError(data.error || (res.status === 429 ? 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.' : `Server menjawab dengan kesalahan ${res.status}.`), res.status, data);
  return data;
}

const MAX_SIDE = 2000;
const base64 = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
/* Photos are made smaller before they are sent; GIFs stay as they are (animation) */
async function shrink(file) {
  if (file.type === 'image/gif') return file;
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new ApiError(`"${file.name}" bukan gambar yang bisa dibaca. Pakai JPG, PNG, WebP, atau GIF.`, 415); }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const out = await new Promise((r) => { c.toBlob(r, 'image/webp', 0.86); });
  const keep = k === 1 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= (out?.size ?? Infinity);
  return keep || !out ? file : out;
}
export async function uploadImage(file) {
  if (file.type === 'image/svg+xml') throw new ApiError('SVG tidak didukung. Simpan sebagai PNG dulu.', 415);
  const small = await shrink(file);
  if (small.size > 4 * 1024 * 1024) throw new ApiError(`"${file.name}" terlalu besar (maks. 4 MB).`, 413);
  return (await api('upload', { method: 'POST', body: { data: await base64(small) } })).path;
}

/* ── Draft on this device (IndexedDB) ── */
const open = () => new Promise((resolve, reject) => {
  const r = indexedDB.open('kyd-admin', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
let conn;
async function store(mode, fn) {
  const db = await (conn ||= open());
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode), req = fn(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(req.result); tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
export const loadDraft = () => store('readonly', (s) => s.get('draft'));
export const saveDraft = (v) => store('readwrite', (s) => (v ? s.put(v, 'draft') : s.delete('draft')));
