/* ============================================================
   home.js — the home page only: header over the hero, sections
   that fade in, counters, cursor, dots that follow the mouse
============================================================ */
(function () {
  'use strict';

  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  document.documentElement.classList.add('js');

  var header = $('#site-header');
  var atTop = function () { header.classList.toggle('is-top', window.scrollY <= 8); };
  window.addEventListener('scroll', atTop, { passive: true });
  atTop();

  /* ── Reveal on scroll ─────────────────────────────────── */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ── Number counters (final value is in the HTML) ─────── */
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        countUp(en.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null;
    var duration = 1400;
    function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ── Custom cursor (desktop only) ─────────────────────── */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    var dot = document.createElement('div');
    var ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    dot.setAttribute('aria-hidden', 'true');
    ring.setAttribute('aria-hidden', 'true');
    body.appendChild(dot);
    body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100, raf = 0;
    var follow = function () {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      raf = (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2) ? requestAnimationFrame(follow) : 0;
    };
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      body.classList.add('has-cursor');
      if (!raf) raf = requestAnimationFrame(follow);
    }, { passive: true });
    document.addEventListener('mouseover', function (e) {
      body.classList.toggle('cursor-hover', !!e.target.closest('a, button, label, input, select, textarea'));
    });
    document.documentElement.addEventListener('mouseleave', function () { body.classList.remove('has-cursor'); });
  }

  /* ── Interactive hero field (home) ────────────────────── */
  var hero = $('.hero');
  var field = hero && $('.hero-field', hero);
  if (field && field.getContext) {
    var ctx = field.getContext('2d');
    var GAP = 28, RADIUS = 200;
    var W = 0, H = 0, dpr = 1, dots = [];
    var px = -9999, py = -9999, tx = -9999, ty = -9999, power = 0, targetPower = 0;
    var heroRaf = 0, heroVisible = true;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    var layout = function () {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      field.width = Math.round(W * dpr); field.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      var ox = (W % GAP) / 2 + GAP / 2, oy = (H % GAP) / 2 + GAP / 2;
      for (var y = oy; y < H; y += GAP) for (var x = ox; x < W; x += GAP) dots.push(x, y);
      draw();
    };

    var draw = function () {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i += 2) {
        var x = dots[i], y = dots[i + 1];
        var dx = x - px, dy = y - py;
        var d = Math.sqrt(dx * dx + dy * dy);
        var f = d < RADIUS ? (1 - d / RADIUS) * power : 0;
        f = f * f * (3 - 2 * f); // smoothstep
        if (f > 0.001) {
          var push = f * 20 / (d || 1);
          x += dx * push; y += dy * push;
        }
        ctx.beginPath();
        ctx.arc(x, y, 1.1 + f * 3.2, 0, 6.2832);
        ctx.fillStyle = f > 0.02
          ? 'rgba(' + Math.round(26 + 174 * f) + ',' + Math.round(23 + 146 * f) + ',' + Math.round(20 + 90 * f) + ',' + (0.22 + f * 0.73) + ')'
          : 'rgba(26,23,20,.22)';
        ctx.fill();
      }
    };

    var tick = function () {
      px += (tx - px) * 0.14; py += (ty - py) * 0.14;
      power += (targetPower - power) * 0.08;
      draw();
      var moving = Math.abs(tx - px) > 0.3 || Math.abs(ty - py) > 0.3 || Math.abs(targetPower - power) > 0.004;
      heroRaf = moving && heroVisible ? requestAnimationFrame(tick) : 0;
    };
    var kick = function () { if (!heroRaf && heroVisible) heroRaf = requestAnimationFrame(tick); };

    layout();
    var resizeTimer;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

    if (canHover) {
      var inHero = false;
      var leaveHero = function () {
        if (!inHero) return;
        inHero = false; targetPower = 0;
        hero.classList.remove('is-pointer');
        kick();
      };
      document.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        var r = hero.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > r.width || y > r.height) { leaveHero(); return; }
        inHero = true; tx = x; ty = y;
        if (power < 0.01) { px = tx; py = ty; }
        targetPower = 1;
        hero.style.setProperty('--mx', tx + 'px');
        hero.style.setProperty('--my', ty + 'px');
        hero.classList.add('is-pointer');
        kick();
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', leaveHero);
      window.addEventListener('scroll', function () { if (inHero && hero.getBoundingClientRect().bottom < ty) leaveHero(); }, { passive: true });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) kick();
        }).observe(hero);
      }
    }
  }
})();
