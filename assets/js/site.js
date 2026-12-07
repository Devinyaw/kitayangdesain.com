/* ============================================================
   site.js — Kitayangdesain (shared by every public page)
   Header · mobile menu · reveal · counters · cursor ·
   portfolio filter + modal · gallery lightbox · contact form
============================================================ */
(function () {
  'use strict';

  var KYD = window.KYD || {};
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var onMedia = function (mq, fn) { mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn); };

  /* ── Header state + back to top ───────────────────────── */
  var header = $('#site-header');
  var toTop = $('.to-top');
  var ticking = false;
  var isHome = body.classList.contains('page-home');
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 8);
      if (isHome) header.classList.toggle('is-top', y <= 8);
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ── Nav dropdown (desktop) ───────────────────────────── */
  $$('.nav-sub-toggle').forEach(function (btn) {
    var item = btn.parentElement;
    var setOpen = function (open) { btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    item.addEventListener('mouseleave', function () { setOpen(false); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) setOpen(false); });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) { if (!item.contains(e.target)) setOpen(false); });
  });

  /* ── Mobile menu ──────────────────────────────────────── */
  var toggle = $('.menu-toggle');
  var menu = $('#mobile-menu');
  function setMenu(open, restoreFocus) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? KYD.menuClose : KYD.menuOpen);
    menu.hidden = !open;
    body.classList.toggle('menu-open', open);
    if (open) { var first = $('a', menu); if (first) first.focus({ preventScroll: true }); }
    else if (restoreFocus) toggle.focus();
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) setMenu(false, true);
    });
    onMedia(window.matchMedia('(min-width: 1081px)'), function (e) { if (e.matches) setMenu(false); });
  }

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

  /* ── Toast ────────────────────────────────────────────── */
  var toastEl = $('.toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 3200);
  }

  /* ── Contact form → mailto ────────────────────────────── */
  var form = $('#contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = new FormData(form);
      var L = KYD.mail || {};
      var v = function (k) { return String(data.get(k) || '').trim() || '-'; };
      var lines = [
        L.name + ': ' + v('name'),
        L.email + ': ' + v('email'),
        L.company + ': ' + v('company'),
        L.whatsapp + ': ' + v('whatsapp'),
        L.service + ': ' + v('service'),
        '',
        L.message + ':',
        v('message')
      ];
      window.location.href = 'mailto:' + form.getAttribute('data-to') +
        '?subject=' + encodeURIComponent((L.subject || 'New project') + ': ' + v('service')) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      toast(KYD.opening);
    });
  }

  /* ── Portfolio: filter + detail modal ─────────────────── */
  var worksData = $('#works-data');
  if (worksData) {
    try { initWorks(JSON.parse(worksData.textContent)); } catch (err) { /* keep static page usable */ }
  }

  function initWorks(items) {
    var byslug = {};
    items.forEach(function (w) { byslug[w.slug] = w; });
    var modal = $('#work-modal');
    var cards = $$('[data-work]');
    var canDialog = modal && typeof modal.showModal === 'function';
    var current = null;

    /* Filter */
    var chips = $$('[data-filter]');
    var countEl = $('[data-filter-count]');
    var emptyEl = $('.work-empty');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var cat = chip.getAttribute('data-filter');
        var shown = 0;
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        cards.forEach(function (card) {
          var show = cat === 'all' || card.getAttribute('data-cat') === cat;
          card.parentElement.hidden = !show;
          if (show) shown++;
        });
        if (countEl) countEl.textContent = shown;
        if (emptyEl) emptyEl.hidden = shown > 0;
      });
    });

    if (!canDialog) return; /* without <dialog>, cards simply link to their anchor */

    var visible = function () {
      return cards.filter(function (c) { return !c.parentElement.hidden; })
        .map(function (c) { return c.getAttribute('data-work'); });
    };
    var el = function (id) { return document.getElementById(id); };
    var setText = function (id, text, lang) {
      var node = el(id);
      node.textContent = text || '';
      if (lang) node.setAttribute('lang', lang); else node.removeAttribute('lang');
    };

    var stage = el('wm-stage');
    var thumbs = el('wm-thumbs');

    function showImage(w, i) {
      stage.innerHTML = '';
      var im = document.createElement('img');
      im.src = w.images[i];
      im.alt = w.images.length > 1 ? w.title + ', ' + (i + 1) + '/' + w.images.length : w.title;
      im.decoding = 'async';
      stage.appendChild(im);
      if (w.images.length > 1) {
        var count = document.createElement('span');
        count.className = 'modal-count';
        count.setAttribute('aria-hidden', 'true');
        count.textContent = (i + 1) + ' / ' + w.images.length;
        stage.appendChild(count);
      }
      $$('button', thumbs).forEach(function (b, k) {
        if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    }

    function render(w) {
      stage.style.setProperty('--c', w.color);
      thumbs.innerHTML = '';
      var imgs = w.images || [];
      thumbs.hidden = imgs.length < 2;
      if (imgs.length) {
        if (imgs.length > 1) {
          imgs.forEach(function (src, i) {
            var b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-label', w.title + ', ' + (i + 1));
            var t = document.createElement('img');
            t.src = src; t.alt = ''; t.loading = 'lazy'; t.decoding = 'async';
            b.appendChild(t);
            b.addEventListener('click', function () { showImage(w, i); });
            thumbs.appendChild(b);
          });
        }
        showImage(w, 0);
      } else {
        stage.innerHTML = '';
        var ph = document.createElement('span');
        ph.className = 'work-placeholder';
        ph.textContent = w.title;
        stage.appendChild(ph);
      }
      setText('wm-cat', [w.cat, w.year].filter(Boolean).join(' · '));
      setText('wm-title', w.title);
      setText('wm-client', w.client ? (KYD.client + ': ' + w.client) : '');
      var tags = el('wm-tags');
      tags.innerHTML = '';
      (w.tags || []).forEach(function (t) {
        var li = document.createElement('li');
        li.textContent = t;
        tags.appendChild(li);
      });
      setText('wm-desc', w.desc, w.descLang);
      setText('wm-result', w.result, w.resultLang);
      el('wm-desc-wrap').hidden = !w.desc;
      el('wm-result-wrap').hidden = !w.result;
    }

    function updateNav() {
      var order = visible();
      var i = order.indexOf(current);
      $('[data-prev]', modal).disabled = i <= 0;
      $('[data-next]', modal).disabled = i < 0 || i >= order.length - 1;
    }

    function open(slug) {
      var w = byslug[slug];
      if (!w) return;
      current = slug;
      render(w);
      if (!modal.open) modal.showModal();
      history.replaceState(null, '', '#' + slug);
      $('.modal-content', modal).scrollTop = 0;
      $('.modal-inner', modal).scrollTop = 0;
      updateNav();
    }

    function step(dir) {
      var order = visible();
      var next = order[order.indexOf(current) + dir];
      if (next) open(next);
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function (e) {
        e.preventDefault();
        open(card.getAttribute('data-work'));
      });
    });
    $('[data-prev]', modal).addEventListener('click', function () { step(-1); });
    $('[data-next]', modal).addEventListener('click', function () { step(1); });
    $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', function () { modal.close(); }); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    modal.addEventListener('close', function () {
      var card = current && $('[data-work="' + current + '"]');
      current = null;
      history.replaceState(null, '', location.pathname + location.search);
      if (card) card.focus({ preventScroll: true });
    });

    /* Deep link: /portfolio.html#nevval */
    var fromHash = function () {
      var slug = decodeURIComponent(location.hash.slice(1));
      if (byslug[slug]) open(slug);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  /* ── Grid / list view toggle (Venture) ────────────────── */
  var viewTarget = $('#ventures');
  var viewBtns = $$('[data-view]');
  if (viewTarget && viewBtns.length) {
    var setView = function (view) {
      viewTarget.classList.toggle('is-grid', view === 'grid');
      viewBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === view)); });
      try { localStorage.setItem('kyd_view_ventures', view); } catch (e) { /* private mode */ }
    };
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () { setView(b.getAttribute('data-view')); });
    });
    var saved = null;
    try { saved = localStorage.getItem('kyd_view_ventures'); } catch (e) { /* ignore */ }
    if (saved === 'grid') setView('grid');
  }

  /* ── Gallery lightbox ─────────────────────────────────── */
  var lightbox = $('#lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    var lbImg = $('img', lightbox);
    $$('[data-lightbox]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lbImg.src = btn.getAttribute('data-lightbox');
        lbImg.alt = ($('img', btn) || {}).alt || '';
        lightbox.showModal();
      });
    });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.closest('[data-close]')) lightbox.close();
    });
    lightbox.addEventListener('close', function () { lbImg.removeAttribute('src'); });
  }
})();
