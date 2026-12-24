import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, reset, call, signIn, site, rebuilds } from './helpers.mjs';
import { rows } from '../functions/_lib/db.mjs';
import { prepareDatabase } from '../tools/content-source.mjs';
import { readContent, readImage } from '../functions/_lib/store.mjs';
import image from '../functions/image.mjs';

let lite, cookie;
before(async () => { lite = await setup(); });
beforeEach(async () => { await reset(); cookie = await signIn(); });
after(() => lite.close());
const publish = (changes, base) => call('publish', { method: 'POST', cookie, body: { changes, base } });
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('terbitkan menyimpan ke database, menjaga urutan, dan memicu build', async () => {
  const before = rebuilds.length;
  const r = await publish({ websites: [site('a'), site('b'), site('c')] }, { websites: 0 });
  assert.equal(r.status, 200);
  assert.equal(rebuilds.length, before + 1);
  const rev = r.data.content.websites.rev;
  await publish({ websites: [site('c'), site('a', 'Baru')] }, { websites: rev });
  const { websites, blog } = (await call('content', { cookie })).data.content;
  assert.deepEqual(websites.data.map((s) => s.name), ['c', 'Baru']);
  assert.deepEqual(blog, { rev: 0, data: [] });
});

test('dua admin menerbitkan bersamaan: yang kedua mendapat konflik, tidak menimpa', async () => {
  const [x, y] = await Promise.all([publish({ websites: [site('x')] }, { websites: 0 }), publish({ websites: [site('y')] }, { websites: 0 })]);
  assert.deepEqual([x.status, y.status].sort(), [200, 409]);
  assert.deepEqual([x, y].find((r) => r.status === 409).data.conflicts, ['websites']);
  assert.equal((await rows('select 1 from content')).length, 1);
});

test('konflik di satu jenis membatalkan semuanya', async () => {
  await publish({ websites: [site('x')] }, { websites: 0 });
  const r = await publish({ gallery: [{ id: 'g', image: '/assets/img/a.jpg' }], websites: [] }, { gallery: 0, websites: 0 });
  assert.equal(r.status, 409);
  assert.equal((await readContent()).gallery.data.length, 0);
});

test('konten tidak valid ditolak sebelum menyentuh database', async () => {
  for (const [type, item] of [['websites', site('a', '')], ['websites', { ...site('a'), url: 'javascript:alert(1)' }], ['gallery', { id: 'g', image: 'data:image/svg+xml,x' }], ['blog', { id: 'p', title: 'Judul', date: '2026-13-40', content: '<p>x</p>' }]]) {
    assert.equal((await publish({ [type]: [item] }, { [type]: 0 })).status, 422);
  }
  assert.equal((await publish({ admins: [] }, {})).status, 400);
  assert.equal((await publish({ websites: [site('a'), site('a')] }, { websites: 0 })).status, 422);
  assert.equal((await rows('select 1 from revisions')).length, 0);
});

test('HTML artikel dibersihkan dari skrip', async () => {
  const content = '<p onclick="x()">Halo <script>alert(1)</script><a href="javascript:x">a</a><img src=x onerror=alert(1)><iframe src="//x"></iframe><strong>tebal</strong></p>';
  const r = await publish({ blog: [{ id: 'p', title: 'Judul', date: '2026-12-01', content }] }, { blog: 0 });
  const html = r.data.content.blog.data[0].content;
  assert.doesNotMatch(html, /script|onclick|onerror|iframe|javascript/);
  assert.match(html, /<strong>tebal<\/strong>/);
});

test('riwayat menyimpan versi lama yang bisa dibaca lagi; yang tua dibuang setelah 60 versi', async () => {
  let rev = 0;
  for (let i = 0; i < 63; i++) rev = (await publish({ websites: [site('a', `v${i}`)] }, { websites: rev })).data.content.websites.rev;
  await rows("update revisions set created_at = now() - interval '15 days'");
  rev = (await publish({ websites: [site('a', 'v63')] }, { websites: rev })).data.content.websites.rev;
  const { versions } = (await call('history', { cookie, query: '?type=websites' })).data;
  assert.equal(versions.length, 60);
  assert.equal(versions[0].author, 'admin');
  assert.equal((await call('history', { cookie, query: `?rev=${versions[1].rev}` })).data.items[0].name, 'v62');
  assert.equal((await call('history', { cookie, query: '?rev=1' })).status, 404);
  assert.equal((await call('history', { cookie, query: "?type=x'--" })).status, 400);
});

test('unggah gambar: isi diperiksa, tersimpan di database, bisa langsung dilihat', async () => {
  const up = (data) => call('upload', { method: 'POST', cookie, body: { data } });
  assert.equal((await up(Buffer.from('<svg onload=alert(1)>........').toString('base64'))).status, 415);
  const { data: { path } } = await up(PNG);
  assert.match(path, /^\/assets\/img\/content\/[a-f0-9]{16}\.png$/);
  assert.ok((await readImage(path.split('/').pop())).bytes.equals(Buffer.from(PNG, 'base64')));
  const res = await image(new Request(`https://situs.test${path}`));
  assert.equal(res.headers.get('content-type'), 'image/png');
  assert.equal((await image(new Request('https://situs.test/assets/img/content/0000000000000000.png'))).status, 404);
});

test('impor awal dari data/*.json lengkap dan hanya sekali', async () => {
  assert.equal(await prepareDatabase(), true);
  const c = await readContent();
  assert.deepEqual([c.portfolio, c.blog, c.websites, c.gallery].map((t) => t.data.length), [21, 12, 7, 5]);
  assert.equal((await rows('select count(*)::int as n from images'))[0].n, 64);
  await publish({ gallery: [] }, { gallery: c.gallery.rev });
  assert.equal(await prepareDatabase(), false);
  assert.equal((await readContent()).gallery.data.length, 0);
});
