import bcrypt from 'bcryptjs';
import { openLocalDb } from '../tools/local-db.mjs';
import { migrate, rows } from '../functions/_lib/db.mjs';
import { useRebuild } from '../functions/_lib/rebuild.mjs';

export const PASSWORD = 'kata-sandi-uji-coba';
export const rebuilds = [];

export async function setup() {
  delete process.env.TURNSTILE_SITEKEY; delete process.env.TURNSTILE_SECRET; delete process.env.DEEPL_API_KEY; delete process.env.RESEND_API_KEY;
  process.env.ADMIN_PASS_HASH = bcrypt.hashSync(PASSWORD, 4);
  useRebuild(async () => { rebuilds.push(1); return { ok: true }; });
  const lite = await openLocalDb();
  await migrate();
  return lite;
}
export const reset = () => rows('truncate content, revisions, images, admins, sessions, devices, login_attempts, messages restart identity');

export async function call(name, { method = 'GET', body, cookie, ip = '10.0.0.1', query = '', headers = {}, form } = {}) {
  const { default: fn, config } = await import(`../functions/${name}.mjs`);
  const res = await fn(new Request(`https://situs.test${config.path}${query}`, {
    method,
    headers: { 'sec-fetch-site': 'same-origin', 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    body: form ? new URLSearchParams(form).toString() : body === undefined ? undefined : JSON.stringify(body),
  }), { ip });
  const text = await res.text();
  return { status: res.status, headers: res.headers, data: text ? JSON.parse(text) : null };
}
export async function signIn(username = 'admin', password = PASSWORD) {
  const r = await call('login', { method: 'POST', body: { username, password } });
  return (r.headers.get('set-cookie') || '').split(';')[0];
}
export const site = (id, name = id, more = {}) => ({ id, name, url: 'https://contoh.id', ...more });
