/* Phones: drag the page sideways to reach the menu next to it. The page follows
   the finger with its neighbour beside it. Vertical movement stays with the
   browser (touch-action: pan-y in admin.css). */
const EDGE = 24; // the outer edges belong to the phone's own back gesture
const SKIP = 'input, textarea, select, [contenteditable], .grip';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const scrollsSideways = (el, end) => {
  for (; el && el !== end; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
};

/* page: the element that moves. enabled(): may it move now. peek(step): the
   neighbour as an element, or null at either end. go(step): show it for real. */
export function swipePages(page, { enabled, peek, go }) {
  let drag = null, pane = null, side = 0, timer = 0;
  const width = () => page.offsetWidth;
  const place = (dx, animate) => {
    for (const el of [page, pane]) {
      if (!el) continue;
      el.style.transition = animate ? 'transform .24s cubic-bezier(.2, .8, .3, 1)' : 'none';
      el.style.transform = `translateX(${dx + (el === pane ? side * width() : 0)}px)`;
    }
  };
  function reset() {
    clearTimeout(timer); timer = 0; drag = null; side = 0;
    pane?.remove(); pane = null;
    page.style.transition = page.style.transform = '';
  }
  function turn(to) {
    if (to === side) return;
    pane?.remove(); side = to;
    const el = peek(to);
    pane = el && Object.assign(document.createElement('div'), { className: 'main peek', inert: true });
    if (!pane) return;
    pane.style.top = `${Math.max(scrollY, 0) + page.offsetTop}px`;
    pane.append(el); page.after(pane);
  }
  function settle(commit) {
    const step = side;
    drag = null;
    place(commit ? -step * width() : 0, !calm.matches);
    timer = setTimeout(() => { reset(); if (commit) go(step); }, calm.matches ? 0 : 240);
  }

  page.addEventListener('pointerdown', (e) => {
    if (drag?.locked) { if (!e.isPrimary) settle(false); return; }
    drag = null;
    if (timer || e.pointerType !== 'touch' || !e.isPrimary || !enabled() || e.clientX < EDGE || e.clientX > innerWidth - EDGE
      || e.target.closest(SKIP) || scrollsSideways(e.target, page)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, locked: false, trail: [] };
  });
  page.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.locked) {
      if (Math.hypot(dx, dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { drag = null; return; }
      drag.locked = true;
    }
    drag.dx = dx;
    drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 100), { t: e.timeStamp, x: e.clientX }];
    if (dx) turn(dx < 0 ? 1 : -1);
    place(pane ? dx : dx / 4); // nothing there: it gives a little, then springs back
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.locked) { drag = null; return; }
    const { dx, trail } = drag, first = trail[0], ms = e.timeStamp - first.t;
    const speed = ms > 0 ? (e.clientX - first.x) / ms : 0, onward = -side;
    /* The finger that dragged must not also press what lies under it */
    const eat = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    page.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => page.removeEventListener('click', eat, { capture: true }), 60);
    settle(!!pane && e.type === 'pointerup' && speed * onward > -.2 && (Math.abs(dx) > width() * .35 || (speed * onward > .35 && Math.abs(dx) > 30)));
  };
  page.addEventListener('pointerup', end);
  page.addEventListener('pointercancel', end);
  return { reset };
}
