import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, reset, call, signIn } from './helpers.mjs';

let lite;
before(async () => { lite = await setup(); });
beforeEach(reset);
after(() => lite.close());
const ok = { name: 'Budi', email: 'budi@contoh.id', service: 'Branding', message: 'Halo, "saya" <b>tertarik</b>.' };
const send = (body, more = {}) => call('contact', { method: 'POST', body, ...more });

test('pesan masuk ke kotak masuk admin; bisa dibaca dan dihapus', async () => {
  assert.equal((await send(ok)).status, 200);
  const cookie = await signIn();
  const inbox = async () => (await call('messages', { cookie })).data.messages;
  const [m] = await inbox();
  assert.equal(m.message, ok.message); assert.equal(m.read, false);
  await call('messages', { method: 'PATCH', cookie, body: { id: m.id, read: true } });
  assert.equal((await inbox())[0].read, true);
  assert.equal((await call('messages', { method: 'DELETE', cookie, body: { id: 'x' } })).status, 400);
  await call('messages', { method: 'DELETE', cookie, body: { id: m.id } });
  assert.equal((await inbox()).length, 0);
});

test('isian tidak lengkap ditolak dalam bahasa halaman; bot diabaikan', async () => {
  assert.match((await send({ ...ok, name: '' })).data.error, /Lengkapi/);
  assert.match((await send({ ...ok, email: 'bukan', lang: 'en' })).data.error, /not valid/);
  assert.equal((await send({ ...ok, message: 'x'.repeat(5001) })).status, 422);
  assert.equal((await send({ ...ok, website: 'http://spam' })).status, 200);
  assert.equal((await call('messages', { cookie: await signIn() })).data.messages.length, 0);
});

test('tanpa JavaScript: kembali ke halaman kontak', async () => {
  const r = await call('contact', { method: 'POST', form: { ...ok, lang: 'en' } });
  assert.equal(r.status, 303);
  assert.equal(r.headers.get('location'), '/en/collab.html#form-sent');
});
