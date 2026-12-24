/* Each test plays one kind of attack against the real functions. */
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { setup, reset, call, signIn, site, PASSWORD } from './helpers.mjs';
import { rows, connectionOptions } from '../functions/_lib/db.mjs';
import { DUMMY } from '../functions/_lib/accounts.mjs';
import { HEADERS } from '../tools/headers.mjs';
import image from '../functions/image.mjs';

let lite;
before(async () => { lite = await setup(); });
beforeEach(reset);
after(() => lite.close());
const login = (password, ip, more = {}) => call('login', { method: 'POST', body: { username: 'admin', password }, ip, ...more });
const contact = (ip, body = {}) => call('contact', { method: 'POST', ip, body: { name: 'A', email: 'a@contoh.id', service: 'Branding', message: 'x', ...body } });

test('credential stuffing: tebakan dari banyak alamat IP tetap dihentikan', async () => {
  await signIn();
  let tried = 0;
  for (let i = 0; i < 40; i++) if ((await login('salah', `10.1.${i}.1`)).status === 401) tried++;
  assert.equal(tried, 25);
  assert.equal((await login(PASSWORD, '10.9.9.9')).status, 429, 'perangkat asing ikut tertahan');
});

test('credential stuffing: pemilik tetap bisa masuk dari perangkat yang pernah dipakai', async () => {
  const r = await login(PASSWORD, '10.2.0.1');
  const device = r.headers.getSetCookie().find((c) => c.startsWith('__Host-kyd_device='));
  assert.match(device, /HttpOnly; Secure; SameSite=Strict/);
  for (let i = 0; i < 30; i++) await login('salah', `10.1.${i}.1`);
  const cookie = device.split(';')[0];
  assert.equal((await login(PASSWORD, '10.2.0.1', { cookie })).status, 200);
  assert.equal((await login(PASSWORD, '10.2.0.1', { cookie: '__Host-kyd_device=' + 'A'.repeat(43) })).status, 429, 'cookie palsu tidak berlaku');
});

test('brute force: alamat IPv6 dari jaringan yang sama dihitung satu', async () => {
  const codes = [];
  for (let i = 1; i <= 7; i++) codes.push((await login('salah', `2001:db8:1:2::${i}`)).status);
  assert.deepEqual(codes, [401, 401, 401, 401, 401, 429, 429]);
});

test('menebak nama pengguna: hash pembanding seberat hash asli', () => {
  assert.equal(bcrypt.getRounds(DUMMY), 12);
});

test('SQL injection: isian berbahaya disimpan sebagai teks biasa', async () => {
  const evil = "'); drop table admins; --";
  assert.equal((await call('login', { method: 'POST', body: { username: "admin' or '1'='1", password: "' or 1=1 --" } })).status, 401);
  assert.equal((await contact('10.3.0.1', { name: evil, message: evil })).status, 200);
  const cookie = await signIn();
  assert.equal((await call('messages', { cookie })).data.messages[0].name, evil);
  assert.equal((await call('history', { cookie, query: `?type=${encodeURIComponent(evil)}` })).status, 400);
  const saved = await call('publish', { method: 'POST', cookie, body: { changes: { websites: [site('a', evil)] }, base: { websites: 0 } } });
  assert.equal(saved.data.content.websites.data[0].name, evil);
  assert.equal((await rows('select 1 from admins')).length, 1);
});

test('XSS: skrip, SVG, gambar luar, dan alamat javascript: tidak pernah tersimpan', async () => {
  const cookie = await signIn();
  const evil = ['<img src=x onerror=alert(1)>', '<svg/onload=alert(1)>', '<a href="java\tscript:alert(1)">x</a>', '<a href="data:text/html,<script>1</script>">x</a>', '<math><mtext><style><img src=x onerror=1></style></mtext></math>',
    '<p style="background:url(//jahat.id)">x</p>', '<form action="//jahat.id"><input name=p></form>', '<meta http-equiv=refresh content="0;url=//jahat.id">', '<img src="https://jahat.id/pelacak.gif">', '<base href="//jahat.id">', '<object data="//jahat.id"></object>'];
  const r = await call('publish', { method: 'POST', cookie, body: { changes: { blog: [{ id: 'p', title: '<script>1</script>', date: '2026-12-01', content: `<p>ok</p>${evil.join('')}`, content_en: `<p>ok</p>${evil.join('')}` }] }, base: { blog: 0 } } });
  const { content, content_en } = r.data.content.blog.data[0];
  for (const html of [content, content_en]) assert.doesNotMatch(html, /jahat|script|onerror|onload|style|<(svg|math|form|input|meta|base|object)/i);
  for (const src of ['https://jahat.id/a.jpg', '//jahat.id/a.jpg', '/assets/img/../../x.jpg']) {
    assert.equal((await call('publish', { method: 'POST', cookie, body: { changes: { gallery: [{ id: 'g', image: src }] }, base: { gallery: 0 } } })).status, 422, src);
  }
});

test('bot spam: formulir dibatasi per jaringan dan secara keseluruhan', async () => {
  const same = [];
  for (let i = 0; i < 8; i++) same.push((await contact('10.4.0.1')).status);
  assert.deepEqual(same, [200, 200, 200, 200, 200, 429, 429, 429]);
  let stored = 5;
  for (let i = 0; i < 70; i++) if ((await contact(`10.5.${i}.1`)).status === 200) stored++;
  assert.equal(stored, 60);
});

test('membanjiri alamat gambar tidak membanjiri database', async () => {
  const codes = {};
  for (let i = 0; i < 400; i++) {
    const { status } = await image(new Request(`https://situs.test/assets/img/content/${String(i).padStart(16, '0')}.png`));
    codes[status] = (codes[status] || 0) + 1;
  }
  assert.ok(codes[404] <= 120 && codes[429] >= 280, JSON.stringify(codes));
});

test('defacement: riwayat 14 hari terakhir tidak bisa disapu dengan terbit berkali-kali', async () => {
  const cookie = await signIn();
  let rev = 0;
  for (let i = 0; i < 75; i++) rev = (await call('publish', { method: 'POST', cookie, body: { changes: { websites: [site('a', `v${i}`)] }, base: { websites: rev } } })).data.content.websites.rev;
  const { versions } = (await call('history', { cookie, query: '?type=websites' })).data;
  assert.equal(versions.length, 75);
});

test('MitM: HTTPS wajib, dan koneksi database memeriksa sertifikat', () => {
  assert.match(HEADERS['/*']['Strict-Transport-Security'], /max-age=(\d{8,})/);
  for (const q of ['', '?sslmode=disable', '?sslmode=prefer', '?sslmode=require&channel_binding=require']) {
    const o = connectionOptions(`postgresql://u:p%40ss@db.contoh.id/isi${q}`);
    assert.deepEqual(o.ssl, { rejectUnauthorized: true }, q);
    assert.doesNotMatch(o.connectionString, /sslmode/);
    assert.match(o.connectionString, /p%40ss/);
  }
  assert.equal(connectionOptions('postgresql://u:p@localhost/isi').ssl, undefined);
});

test('CSP: tidak ada skrip atau gambar dari luar, dan situs tidak bisa dibingkai', () => {
  const csp = HEADERS['/*']['Content-Security-Policy'];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self';/); assert.match(csp, /frame-ancestors 'none'/); assert.match(csp, /img-src 'self' data:;/);
});
