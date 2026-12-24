/* Shared helpers for the /api/* functions. */

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: [['Content-Type', 'application/json; charset=utf-8'], ['Cache-Control', 'no-store'], ['X-Content-Type-Options', 'nosniff'],
      ...(Array.isArray(headers) ? headers : Object.entries(headers))],
  });
}

/* An error whose message may be shown to the user as it is. */
export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export async function readBody(req, maxBytes) {
  if (Number(req.headers.get('content-length') || 0) > maxBytes) throw new HttpError(413, 'Data terlalu besar.');
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, 'Data terlalu besar.');
  return text;
}

export async function readJson(req, maxBytes = 1024 * 1024) {
  const text = await readBody(req, maxBytes);
  let data;
  try { data = JSON.parse(text); } catch { throw new HttpError(400, 'Permintaan tidak valid.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'Permintaan tidak valid.');
  return data;
}

/* CSRF guard: a request that changes something must come from our own pages.
   Browsers set both headers themselves; a page cannot forge them. */
export function assertSameOrigin(req) {
  const site = req.headers.get('sec-fetch-site');
  if (site) {
    if (site === 'same-origin') return;
    throw new HttpError(403, 'Permintaan ditolak.');
  }
  const origin = req.headers.get('origin');
  let host = '';
  try { host = new URL(origin).host; } catch { /* missing or "null" */ }
  if (!host || (host !== new URL(req.url).host && host !== req.headers.get('host'))) {
    throw new HttpError(403, 'Permintaan ditolak.');
  }
}

/* Wraps a handler: method check + errors as JSON, without leaking internals. */
export function handler(methods, fn) {
  return async (req, context = {}) => {
    if (!methods.includes(req.method)) return json({ error: 'Metode tidak didukung.' }, 405, { Allow: methods.join(', ') });
    try {
      if (req.method !== 'GET') assertSameOrigin(req);
      return await fn(req, context);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message, ...err.extra }, err.status);
      console.error(err);
      return json({ error: 'Terjadi kesalahan di server. Coba lagi sebentar lagi.' }, 500);
    }
  };
}
