/* The field of dots behind the opening of the home page. Dots step aside for the mouse and
   spring back; a click or a tap sends a ripple through them. Nothing runs while it is quiet. */
(function () {
  'use strict';
  var area = document.querySelector('.hero-top'), canvas = area && area.querySelector('.hero-dots');
  var ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var REACH = 210, SPEED = 620, BAND = 90, LIFE = 2.2; // px, px/s, px, s
  var W = 0, H = 0, n = 0, hx, hy, x, y, vx, vy, glow;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, to: 0 }, rings = [];
  var frame = 0, last = 0, seen = true;

  function layout(force) {
    var r = area.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (force !== true && Math.round(r.width) === W && Math.round(r.height) === H) return;
    W = Math.round(r.width); H = Math.round(r.height);
    var gap = W < 700 ? 24 : 28, cols = Math.floor(W / gap) + 1, rows = Math.floor(H / gap) + 1;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* No dots behind small text and buttons: they must stay easy to read */
    var texts = [].map.call(area.querySelectorAll('.lead, .btn'), function (el) { var t = el.getBoundingClientRect(); return [t.left - r.left - 14, t.top - r.top - 8, t.right - r.left + 14, t.bottom - r.top + 8]; });
    var px = [], py = [];
    for (var i = 0; i < cols * rows; i++) {
      var a = (W - (cols - 1) * gap) / 2 + (i % cols) * gap, b = (H - (rows - 1) * gap) / 2 + Math.floor(i / cols) * gap;
      if (!texts.some(function (t) { return a > t[0] && a < t[2] && b > t[1] && b < t[3]; })) { px.push(a); py.push(b); }
    }
    n = px.length; hx = new Float32Array(px); hy = new Float32Array(py); vx = new Float32Array(n); vy = new Float32Array(n); glow = new Float32Array(n);
    x = hx.slice(); y = hy.slice();
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(26,23,20,.2)';
    ctx.beginPath();
    for (var i = 0; i < n; i++) if (glow[i] < .02) ctx.rect(x[i] - 1, y[i] - 1, 2, 2);
    ctx.fill();
    for (i = 0; i < n; i++) {
      var g = glow[i];
      if (g < .02) continue;
      g = Math.min(1, g);
      ctx.fillStyle = 'rgba(' + (60 + 128 * g | 0) + ',' + (52 + 100 * g | 0) + ',' + (42 + 42 * g | 0) + ',' + (.24 + .72 * g).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(x[i], y[i], 1.1 + g * 3.6, 0, 6.2832); ctx.fill();
    }
  }

  function tick(now) {
    var dt = Math.min(.033, (now - last) / 1000 || .016), busy = false; last = now;
    var ease = 1 - Math.exp(-dt * 13);
    mouse.x += (mouse.tx - mouse.x) * ease; mouse.y += (mouse.ty - mouse.y) * ease;
    mouse.on += (mouse.to - mouse.on) * (1 - Math.exp(-dt * 6));
    if (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > .3 || Math.abs(mouse.to - mouse.on) > .005) busy = true;
    rings = rings.filter(function (r) { r.age += dt; return r.age < LIFE; });
    var damp = Math.exp(-dt * 7.5), fade = 1 - Math.exp(-dt * 7);
    for (var i = 0; i < n; i++) {
      var fx = hx[i], fy = hy[i], want = 0, dx = fx - mouse.x, dy = fy - mouse.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d < REACH && mouse.on > .005) {
        var f = (1 - d / REACH) * mouse.on; f = f * f * (3 - 2 * f);
        fx += dx / d * f * 26; fy += dy / d * f * 26; want = f;
      }
      for (var k = 0; k < rings.length; k++) {
        var r = rings[k]; dx = hx[i] - r.x; dy = hy[i] - r.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
        var w = 1 - Math.abs(d - r.age * SPEED) / BAND;
        if (w > 0) { w *= w * (1 - r.age / LIFE) * r.power; fx += dx / d * w * 24; fy += dy / d * w * 24; want = Math.max(want, w); }
      }
      vx[i] = (vx[i] + (fx - x[i]) * 150 * dt) * damp; vy[i] = (vy[i] + (fy - y[i]) * 150 * dt) * damp;
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      glow[i] += (want - glow[i]) * (want > glow[i] ? Math.min(1, fade * 2.5) : fade);
      if (!busy && (Math.abs(vx[i]) + Math.abs(vy[i]) > .6 || Math.abs(glow[i] - want) > .01)) busy = true;
    }
    draw();
    frame = (busy || rings.length) && seen ? requestAnimationFrame(tick) : 0;
  }
  function wake() { if (!frame && seen && !still) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function ring(px, py, power) { rings.push({ x: px, y: py, power: power, age: 0 }); if (rings.length > 4) rings.shift(); wake(); }

  layout();
  if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(area);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(true); });
  if (still) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) wake(); }).observe(area);

  function at(e) { var r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function leave() { if (mouse.to) { mouse.to = 0; area.classList.remove('is-lit'); wake(); } }
  /* On the document: the header lies over the dots */
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var p = at(e);
    if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return leave();
    if (mouse.on < .02) { mouse.x = p.x; mouse.y = p.y; }
    mouse.tx = p.x; mouse.ty = p.y; mouse.to = 1;
    area.style.setProperty('--mx', p.x + 'px'); area.style.setProperty('--my', p.y + 'px'); area.classList.add('is-lit');
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', leave);
  area.addEventListener('click', function (e) { if (!e.target.closest('a, button')) { var p = at(e); ring(p.x, p.y, 1); } });

  /* One ripple from the headline says that this moves */
  setTimeout(function () { ring(W * .3, H * .62, .8); }, 500);
})();
