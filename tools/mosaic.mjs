/* Mosaic: which cells the n-th of N tiles takes (columns x rows), as "phone desktop"
   classes such as "m1x2 d2x2". A phone has 2 columns, a wide screen 4. The pattern
   repeats; the last tiles are changed so that any number ends without a hole.
   ends[r] = the tiles for the r left over after the last full pattern;
   { cut, add } also replaces the last `cut` tiles of that pattern. */
const FOUR = ['1x1', '1x1', '1x1', '1x1'];
export const PHOTO = {
  phone: { cycle: ['1x2', '1x1', '1x1', '2x1', '1x1', '1x2', '1x1'],
    ends: [[], ['2x1'], ['1x1', '1x1'], ['1x2', '1x1', '1x1'], ['1x2', '1x1', '1x1', '2x1'], ['1x2', ...FOUR], ['1x2', '1x1', '1x1', '2x1', '1x1', '1x1']] },
  desktop: { cycle: ['2x2', '1x1', '1x2', '1x1', '1x2', '1x1', '2x2', '1x1'], one: ['2x2'],
    ends: [[], { cut: 4, add: ['1x1', '1x1', '2x2', '1x1', '1x1'] }, ['2x1', '2x1'], ['2x1', '1x1', '1x1'], ['2x2', '1x1', '1x2', '1x1'], ['2x2', ...FOUR], ['2x2', '2x2', ...FOUR], ['2x2', ...FOUR, '2x1', '2x1']] },
};
export const FILM = {
  phone: { cycle: ['2x2', ...FOUR], ends: [[], ['2x2'], ['1x1', '1x1'], ['2x2', '1x1', '1x1'], FOUR] },
  desktop: { cycle: ['2x2', ...FOUR, '2x2', ...FOUR], one: ['2x2'],
    ends: [[], { cut: 5, add: ['2x2', '2x2', ...FOUR] }, ['2x2', '2x2'], ['2x2', '2x1', '2x1'], ['2x2', '1x1', '1x1', '2x1'], ['2x2', ...FOUR], ['2x2', '2x2', ...FOUR], ['2x2', ...FOUR, '2x2', '2x2'], ['2x2', ...FOUR, '2x2', '2x1', '2x1'], ['2x2', ...FOUR, '2x2', '1x1', '1x1', '2x1']] },
};
function side({ cycle, ends, one }, n) {
  if (n === 1 && one) return one;
  const rest = n % cycle.length, end = ends[rest];
  const full = Array.from({ length: n - rest }, (_, i) => cycle[i % cycle.length]);
  return end.cut ? [...full.slice(0, -end.cut), ...end.add] : [...full, ...end];
}
export function tiles(kind, n) {
  const desktop = side(kind.desktop, n);
  return side(kind.phone, n).map((p, i) => `m${p} d${desktop[i]}`);
}
