/* Cloudflare Turnstile on the admin sign-in. On when both variables are set;
   the local server and the tests run without it. */
import { HttpError } from './http.mjs';

const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const env = (k) => (process.env[k] || '').trim();
export const ACTION = 'login';

/* The public key for the page, or null when the check is off. Only one of the
   two set is a mistake: say so instead of quietly leaving the door open. */
export function captchaKey() {
  const key = env('TURNSTILE_SITEKEY'), secret = env('TURNSTILE_SECRET');
  if (!key !== !secret) throw new Error('TURNSTILE_SITEKEY dan TURNSTILE_SECRET harus diisi keduanya.');
  return key || null;
}

export async function assertHuman(req, token, ip) {
  if (!captchaKey()) return;
  const failed = new HttpError(403, 'Pemeriksaan keamanan belum lolos. Coba sekali lagi.');
  if (typeof token !== 'string' || !token || token.length > 2048) throw failed;
  let r;
  try {
    const res = await fetch(VERIFY, {
      method: 'POST', signal: AbortSignal.timeout(6000),
      body: new URLSearchParams({ secret: env('TURNSTILE_SECRET'), response: token, ...(ip ? { remoteip: ip } : {}) }),
    });
    r = await res.json();
  } catch (err) {
    console.error('turnstile:', err.message);
    throw new HttpError(503, 'Pemeriksaan keamanan sedang tidak bisa dihubungi. Coba lagi sebentar lagi.');
  }
  /* A token from another site or another form does not count */
  if (r.success === true && r.action === ACTION && r.hostname === new URL(req.url).hostname) return;
  console.error('turnstile:', JSON.stringify({ codes: r['error-codes'], action: r.action, hostname: r.hostname }));
  throw failed;
}
