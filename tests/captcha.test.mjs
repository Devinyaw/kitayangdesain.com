import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, reset, call, PASSWORD } from './helpers.mjs';
import { rows } from '../functions/_lib/db.mjs';
import { HEADERS } from '../tools/headers.mjs';

let lite, answer, asked;
const realFetch = globalThis.fetch;
const GOOD = { success: true, action: 'login', hostname: 'situs.test' };
before(async () => { lite = await setup(); });
beforeEach(async () => {
  await reset();
  process.env.TURNSTILE_SITEKEY = 'kunci-umum'; process.env.TURNSTILE_SECRET = 'kunci-rahasia';
  answer = GOOD; asked = [];
  globalThis.fetch = async (url, o) => { asked.push([url, Object.fromEntries(o.body)]); if (answer instanceof Error) throw answer; return Response.json(answer); };
});
after(async () => { globalThis.fetch = realFetch; delete process.env.TURNSTILE_SITEKEY; delete process.env.TURNSTILE_SECRET; await lite.close(); });
const login = (captcha, password = PASSWORD) => call('login', { method: 'POST', body: { username: 'admin', password, captcha } });

test('captcha: lolos lalu masuk; server bertanya dengan kunci rahasia', async () => {
  assert.equal((await login('jawaban')).status, 200);
  assert.deepEqual(asked, [['https://challenges.cloudflare.com/turnstile/v0/siteverify', { secret: 'kunci-rahasia', response: 'jawaban', remoteip: '10.0.0.1' }]]);
});

test('captcha: password benar tetap ditolak tanpa jawaban yang sah', async () => {
  for (const t of [undefined, '', 5, {}, 'x'.repeat(2049)]) assert.equal((await login(t)).status, 403);
  assert.equal(asked.length, 0);
  for (const a of [{ success: false, 'error-codes': ['timeout-or-duplicate'] }, { ...GOOD, action: 'contact' }, { ...GOOD, hostname: 'jahat.test' }, { ...GOOD, success: 'true' }, {}]) {
    answer = a;
    assert.equal((await login('jawaban')).status, 403, JSON.stringify(a));
  }
  assert.equal((await rows('select 1 from sessions')).length, 0);
});

test('captcha: Cloudflare tidak bisa dihubungi, pintu tetap tertutup', async () => {
  answer = new Error('mati');
  assert.equal((await login('jawaban')).status, 503);
});

test('captcha: bot tanpa jawaban tidak bisa mengunci akun pemiliknya', async () => {
  for (let i = 0; i < 30; i++) await login('', 'salah');
  assert.equal((await rows('select 1 from login_attempts')).length, 0);
  assert.equal((await login('jawaban')).status, 200);
});

test('captcha: halaman hanya menerima kunci umum; satu kunci saja dianggap salah', async () => {
  assert.deepEqual((await call('login')).data, { captcha: 'kunci-umum' });
  delete process.env.TURNSTILE_SECRET;
  assert.equal((await call('login')).status, 500);
  assert.equal((await login('jawaban')).status, 500);
  delete process.env.TURNSTILE_SITEKEY;
  assert.deepEqual((await call('login')).data, { captcha: null });
  assert.equal((await login()).status, 200);
});

test('captcha: skrip Cloudflare hanya diizinkan di admin', () => {
  assert.match(HEADERS['/admin/*']['Content-Security-Policy'], /script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
  assert.doesNotMatch(HEADERS['/*']['Content-Security-Policy'], /cloudflare/);
});
