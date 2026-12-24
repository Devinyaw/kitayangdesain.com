import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { setup, reset, call, signIn, PASSWORD } from './helpers.mjs';
import { rows } from '../functions/_lib/db.mjs';
import { checkPassword } from '../functions/_lib/accounts.mjs';

let lite;
before(async () => { lite = await setup(); });
beforeEach(reset);
after(() => lite.close());

test('login pertama memindahkan akun admin ke database', async () => {
  const cookie = await signIn();
  assert.match(cookie, /^__Host-kyd_session=.{40,}/);
  assert.equal((await rows('select username from admins')).length, 1);
  const saved = process.env.ADMIN_PASS_HASH;
  delete process.env.ADMIN_PASS_HASH; // no longer needed after the first sign-in
  assert.ok(await signIn());
  process.env.ADMIN_PASS_HASH = saved;
});

test('cookie sesi HttpOnly, Secure, Strict; database hanya menyimpan hash', async () => {
  const r = await call('login', { method: 'POST', body: { username: 'admin', password: PASSWORD } });
  const c = r.headers.get('set-cookie');
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(c.includes(flag), flag);
  const token = c.split(';')[0].split('=')[1];
  const [{ token_hash }] = await rows('select token_hash from sessions');
  assert.equal(token_hash, createHash('sha256').update(token).digest('hex'));
});

test('password salah dan pengguna tak dikenal mendapat jawaban yang sama', async () => {
  const a = await call('login', { method: 'POST', body: { username: 'admin', password: 'salah' }, ip: '1' });
  const b = await call('login', { method: 'POST', body: { username: 'siapa', password: PASSWORD }, ip: '2' });
  assert.equal(a.status, 401); assert.equal(b.status, 401); assert.deepEqual(a.data, b.data);
});

test('terkunci setelah 5 kali gagal, juga bila dicoba bersamaan', async () => {
  const tries = await Promise.all(Array.from({ length: 12 }, () => call('login', { method: 'POST', body: { username: 'admin', password: 'salah' } })));
  assert.equal(tries.filter((t) => t.status === 401).length, 5);
  assert.equal((await call('login', { method: 'POST', body: { username: 'admin', password: PASSWORD } })).status, 429);
  assert.equal((await call('login', { method: 'POST', body: { username: 'admin', password: PASSWORD }, ip: '10.0.0.2' })).status, 200);
  await rows("update login_attempts set last_at = now() - interval '16 minutes'");
  assert.equal((await call('login', { method: 'POST', body: { username: 'admin', password: PASSWORD } })).status, 200);
});

test('semua endpoint admin menolak tanpa sesi, dengan sesi palsu, dan dengan sesi habis', async () => {
  const cookie = await signIn();
  await rows("update sessions set expires_at = now() - interval '1 second'");
  for (const c of [undefined, '__Host-kyd_session=palsu', cookie]) {
    for (const [name, method] of [['content', 'GET'], ['history', 'GET'], ['messages', 'GET'], ['messages', 'DELETE'], ['account', 'GET'], ['account', 'POST'], ['publish', 'POST'], ['upload', 'POST'], ['rebuild', 'POST']]) {
      const r = await call(name, { method, cookie: c, body: method === 'GET' ? undefined : {} });
      assert.equal(r.status, 401, `${name} ${method}`);
    }
  }
});

test('permintaan dari situs lain ditolak', async () => {
  const cookie = await signIn();
  for (const headers of [{ 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }, { 'sec-fetch-site': '', origin: 'https://jahat.test' }, { 'sec-fetch-site': '' }]) {
    assert.equal((await call('publish', { method: 'POST', cookie, body: {}, headers })).status, 403);
    assert.equal((await call('login', { method: 'POST', body: { username: 'admin', password: PASSWORD }, headers })).status, 403);
  }
});

test('keluar mengakhiri sesi di server', async () => {
  const cookie = await signIn();
  await call('logout', { method: 'POST', cookie });
  assert.equal((await call('content', { cookie })).status, 401);
});

test('ganti password: perlu password lama, mencabut sesi lain', async () => {
  const here = await signIn(), elsewhere = await signIn();
  const change = (current, password) => call('account', { method: 'POST', cookie: here, body: { action: 'password', current, password } });
  assert.equal((await change('salah', 'password-baru-panjang')).status, 422);
  assert.equal((await change(PASSWORD, 'pendek')).status, 422);
  assert.equal((await change(PASSWORD, 'password-baru-panjang')).status, 200);
  assert.equal((await call('content', { cookie: here })).status, 200);
  assert.equal((await call('content', { cookie: elsewhere })).status, 401);
  assert.equal(await signIn(), '');
  assert.ok(await signIn('admin', 'password-baru-panjang'));
});

test('tambah dan hapus admin; tidak bisa menghapus diri sendiri', async () => {
  const cookie = await signIn();
  const act = (body) => call('account', { method: 'POST', cookie, body: { current: PASSWORD, ...body } });
  assert.equal((await act({ action: 'add', username: 'Rina!', password: 'password-untuk-rina' })).status, 422);
  assert.equal((await act({ action: 'add', username: 'rina', password: 'password-untuk-rina' })).data.admins.length, 2);
  assert.equal((await act({ action: 'add', username: 'rina', password: 'password-untuk-rina' })).status, 422);
  const rina = await signIn('rina', 'password-untuk-rina');
  assert.ok(rina);
  assert.equal((await act({ action: 'remove', username: 'admin' })).status, 422);
  assert.equal((await act({ action: 'remove', username: 'rina' })).data.admins.length, 1);
  assert.equal((await call('content', { cookie: rina })).status, 401);
});

test('jawaban tidak pernah memuat hash password', async () => {
  const cookie = await signIn();
  for (const n of ['account', 'content']) assert.doesNotMatch(JSON.stringify((await call(n, { cookie })).data), /\$2[aby]\$|password/);
});

test('hash cadangan bukan password yang bisa dipakai', async () => { assert.equal(await checkPassword('tidak-dipakai', undefined), false); });

test('tidak ada password atau token di berkas yang tayang', () => {
  for (const f of [...readdirSync('admin/js').map((n) => `admin/js/${n}`), 'admin/index.html', 'assets/js/site.js', 'assets/js/legacy.js']) {
    assert.ok(!/LOCAL_PASS|\$2[aby]\$|ghp_|github_pat_/.test(readFileSync(f, 'utf8')), f);
  }
});
