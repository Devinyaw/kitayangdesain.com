import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILM, PHOTO, tiles } from '../tools/mosaic.mjs';

/* Places tiles as the browser does with grid-auto-flow: dense */
function holes(sizes, cols) {
  const used = [];
  const free = (r, c) => c < cols && !used[r]?.[c];
  for (const size of sizes) {
    const [w, hgt] = size.split('x').map(Number);
    for (let r = 0, done = false; !done; r++) for (let c = 0; c < cols && !done; c++) {
      const cells = Array.from({ length: w * hgt }, (_, i) => [r + Math.floor(i / w), c + (i % w)]);
      if (cells.every(([y, x]) => free(y, x))) { for (const [y, x] of cells) (used[y] ||= [])[x] = 1; done = true; }
    }
  }
  return used.length * cols - used.flat().filter(Boolean).length;
}
test('mosaik tidak pernah berlubang, berapa pun jumlah karyanya', () => {
  for (const [name, kind] of Object.entries({ PHOTO, FILM })) for (let n = 1; n <= 60; n++) {
    const t = tiles(kind, n).map((c) => /^m(\dx\d) d(\dx\d)$/.exec(c));
    assert.equal(t.length, n);
    assert.equal(holes(t.map((x) => x[1]), 2), 0, `${name} HP ${n}`);
    if (n > 1) assert.equal(holes(t.map((x) => x[2]), 4), 0, `${name} desktop ${n}`);
  }
});
