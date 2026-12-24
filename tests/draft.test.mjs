import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diff, merge, revert, same, problems } from '../admin/js/draft.js';

const it = (id, v = 1) => ({ id, v });
const ids = (l) => l.map((i) => i.id).join('');
const all = (websites) => ({ portfolio: [], blog: [], websites, gallery: [] });

test('urutan kunci, nilai kosong, dan "order" bukan perubahan', () => {
  assert.ok(same({ id: 'a', x: 1, order: 0 }, { order: 5, x: 1, id: 'a', y: '', z: null, t: [] }));
  assert.ok(!same({ id: 'a', x: 1 }, { id: 'a', x: 2 }));
});
test('diff mengenali baru, diubah, dihapus, dan urutan', () => {
  const d = diff(all([it('a'), it('b'), it('c')]), all([it('c'), it('b', 2), it('d')]));
  assert.deepEqual(d.map((c) => [c.kind, c.id]), [['changed', 'b'], ['added', 'd'], ['removed', 'a'], ['moved', '']]);
});
test('menggabungkan perubahan pada item berbeda tanpa konflik', () => {
  const r = merge([it('a'), it('b')], [it('a', 2), it('b')], [it('n'), it('a'), it('b', 3)]);
  assert.deepEqual(r, { items: [it('n'), it('a', 2), it('b', 3)], conflicts: [] });
});
test('item sama diubah dua pihak: versi saya dipertahankan dan dilaporkan', () => {
  const r = merge([it('a')], [it('a', 2)], [it('a', 3)]);
  assert.deepEqual(r, { items: [it('a', 2)], conflicts: [{ id: 'a', theirs: it('a', 3) }] });
});
test('hapus di satu sisi', () => {
  assert.equal(ids(merge([it('a'), it('b')], [it('b')], [it('a'), it('b')]).items), 'b');
  assert.equal(ids(merge([it('a'), it('b')], [it('a'), it('b')], [it('b')]).items), 'b');
  assert.equal(ids(merge([it('a')], [], [it('a', 2)]).items), 'a'); // edited by the other side: not lost
  assert.deepEqual(merge([it('a')], [it('a', 2)], []).conflicts, [{ id: 'a', theirs: null }]);
});
test('urutan saya dipakai bila saya yang mengurutkan', () => {
  assert.equal(ids(merge([it('a'), it('b'), it('c')], [it('c'), it('a'), it('b')], [it('a'), it('n'), it('b'), it('c')]).items), 'canb');
  assert.equal(ids(merge([it('a'), it('b')], [it('a'), it('m'), it('b')], [it('b'), it('a')]).items), 'bam');
});
test('batalkan satu perubahan mengembalikan item atau urutannya', () => {
  const base = all([it('a'), it('b'), it('c')]);
  assert.equal(ids(revert(base, all([it('a'), it('c')]), { type: 'websites', id: 'b', kind: 'removed' })), 'abc');
  assert.equal(ids(revert(base, all([it('c'), it('n'), it('a')]), { type: 'websites', id: '', kind: 'moved' })), 'anc');
  assert.deepEqual(revert(base, all([it('a', 9)]), { type: 'websites', id: 'a', kind: 'changed' }), [it('a')]);
});
test('syarat terbit', () => {
  assert.deepEqual(problems('blog', { title: 'x', date: '2026-01-01', content: '', draft: true }), []);
  assert.equal(problems('blog', { title: '', date: '', content: '<p></p>' }).length, 3);
  assert.equal(problems('websites', { name: 'x', url: 'https://' }).length, 1);
});
