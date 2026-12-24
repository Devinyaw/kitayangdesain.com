/* ============================================================
   site.js — Kitayangdesain (shared by every public page)
   Header, mobile menu, portfolio filter + modal,
   gallery lightbox, contact form
============================================================ */
(function () {
  'use strict';

  var KYD = {};
  try { KYD = JSON.parse(document.getElementById('kyd-strings').textContent); } catch (e) { /* page works without it */ }
  var body = document.body;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var onMedia = function (mq, fn) { mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn); };

  /* ── Header state + back to top ───────────────────────── */
  var header = $('#site-header');
  var toTop = $('.to-top');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 8);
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

  /* ── Contact form → /api/contact ──────────────────────── */
  var form = $('#contact-form');
  if (form && window.fetch) {
    var L = KYD.form || {};
    var errorEl = $('#form-error');
    var submitBtn = $('[type="submit"]', form);
    var submitText = submitBtn.textContent;
    var preset = new URLSearchParams(location.search).get('service');
    var select = $('#f-service');
    if (preset) $$('option', select).forEach(function (o) { if (o.value === preset) select.value = preset; });

    var whatsappLink = function (data) {
      var a = document.createElement('a');
      a.href = L.whatsapp + '?text=' + encodeURIComponent(L.greeting + ' ' + data.name + '. ' + data.service + ': ' + data.message.slice(0, 600));
      a.target = '_blank'; a.rel = 'noopener'; a.className = 'text-link';
      a.textContent = L.viaWhatsapp;
      return a;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = String(v); });
      errorEl.hidden = true;
      submitBtn.disabled = true;
      submitBtn.textContent = L.sending;
      fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            if (res.ok && body.ok) return;
            var err = new Error(res.status === 422 && body.error ? body.error : L.failed);
            throw err;
          });
        })
        .then(function () {
          var sent = $('#form-sent');
          sent.appendChild(whatsappLink(data));
          form.parentElement.classList.add('is-sent');
          sent.focus();
        })
        .catch(function (err) {
          errorEl.textContent = (err instanceof TypeError ? L.failed : err.message) + ' ';
          errorEl.appendChild(whatsappLink(data));
          errorEl.hidden = false;
        })
        .then(function () { submitBtn.disabled = false; submitBtn.textContent = submitText; });
    });
  }

  /* ── One of a row is open: hero shelf and website list ── */
  $$('[data-pick]').forEach(function (list) {
    var items = Array.prototype.slice.call(list.children);
    var hero = list.getAttribute('data-pick') === 'shelf' && list.closest('.hero');
    var notes = hero ? $$('.shelf-notes p') : [];
    var small = window.matchMedia('(max-width: 860px)');
    var touch = false, timer;
    function pick(i) {
      if (!items[i] || items[i].classList.contains('is-open')) return;
      items.forEach(function (li, k) { li.classList.toggle('is-open', k === i); });
      notes.forEach(function (p, k) { p.classList.toggle('is-open', k === i); });
    }
    list.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; }, true);
    items.forEach(function (li, i) {
      li.addEventListener('pointerenter', function (e) {
        clearTimeout(timer);
        if (e.pointerType === 'mouse' && !small.matches) timer = setTimeout(function () { pick(i); }, 70);
      });
      li.addEventListener('focusin', function () { if (!touch) pick(i); });
      /* Without hover the first tap opens, the second one follows the link */
      li.addEventListener('click', function (e) {
        if (!touch || small.matches || li.classList.contains('is-open')) return;
        e.preventDefault(); e.stopPropagation(); pick(i);
      }, true);
    });
    list.addEventListener('pointerleave', function () { clearTimeout(timer); });
    list.addEventListener('keydown', function (e) {
      touch = false;
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      var next = step && items[items.indexOf(e.target.closest('li')) + step];
      if (next) { e.preventDefault(); $('a', next).focus(); }
    });
    /* On a phone the shelf is swiped: the plate in view is the open one */
    if (hero) list.addEventListener('scroll', function () {
      if (!small.matches) return;
      var x = list.scrollLeft, end = x + list.clientWidth >= list.scrollWidth - 4, best = 0;
      items.forEach(function (li, i) { if (Math.abs(li.offsetLeft - items[0].offsetLeft - x) < Math.abs(items[best].offsetLeft - items[0].offsetLeft - x)) best = i; });
      pick(end ? items.length - 1 : best);
    }, { passive: true });
  });

  /* ── Figures count up once, when they come into view ──── */
  var figures = $('.figures-list');
  if (figures && !reduceMotion && 'IntersectionObserver' in window) {
    var counting = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      counting.disconnect();
      var numbers = $$('[data-count]', figures).map(function (el) { return { el: el, to: Number(el.textContent) }; });
      var start = performance.now();
      requestAnimationFrame(function step(now) {
        var t = Math.min(1, Math.max(0, now - start) / 1400), k = 1 - Math.pow(1 - t, 4);
        numbers.forEach(function (n) { n.el.textContent = Math.round(n.to * k); });
        if (t < 1) requestAnimationFrame(step);
      });
    }, { threshold: .4 });
    counting.observe(figures);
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
    var grid = $('.works'), layouts = grid ? JSON.parse(grid.getAttribute('data-layouts')) : {};
    var filtered = grid ? $$('[data-work]', grid) : [];
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var cat = chip.getAttribute('data-filter');
        var shown = 0;
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        var layout = layouts[filtered.filter(function (c) { return cat === 'all' || c.getAttribute('data-cat') === cat; }).length] || [];
        filtered.forEach(function (card) {
          var show = cat === 'all' || card.getAttribute('data-cat') === cat;
          card.parentElement.hidden = !show;
          if (show) card.parentElement.className = layout[shown++] || '';
        });
        if (countEl) countEl.textContent = shown;
        if (emptyEl) emptyEl.hidden = shown > 0;
      });
    });

    if (!canDialog) return; /* without <dialog>, cards simply link to their anchor */

    var visible = function () {
      return cards.filter(function (c) { return !c.parentElement.hidden; })
        .map(function (c) { return c.getAttribute('data-work'); })
        .filter(function (slug, i, all) { return all.indexOf(slug) === i; });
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
      stage.classList.toggle('is-video', !!w.video);
      thumbs.innerHTML = '';
      var imgs = w.video ? [] : w.images || [];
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
      } else if (w.video) {
        stage.innerHTML = '';
        var own = w.video.charAt(0) === '/';
        var player = document.createElement(own ? 'video' : 'iframe');
        if (own) {
          player.controls = player.autoplay = player.playsInline = true;
          player.setAttribute('aria-label', w.title);
          if (w.images[0]) player.poster = w.images[0];
        } else {
          player.title = w.title;
          player.allow = 'autoplay; fullscreen; picture-in-picture';
          player.allowFullscreen = true;
        }
        player.src = w.video;
        stage.appendChild(player);
      } else {
        stage.innerHTML = '';
        var ph = document.createElement('span');
        ph.className = 'work-placeholder';
        ph.textContent = w.title;
        stage.appendChild(ph);
      }
      setText('wm-cat', [w.cat, w.year].filter(Boolean).join(', '));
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
      stage.innerHTML = ''; /* stops a playing video */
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
