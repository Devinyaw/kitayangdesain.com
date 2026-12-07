/* ============================================================
   admin.js — Panel Admin Online
   Auth    : bcrypt hash via Netlify Function
   Storage : localStorage → Deploy ke GitHub via API
   kitayangdesain.com
============================================================ */
(function () {
  'use strict';

  const SESSION_KEY = 'kyd_admin_token';

  /* ── State ─────────────────────────────────────────────── */
  let allItems     = [];
  let editingId    = null;
  let pendingImg   = null;
  let galleryImages = []; // gallery photos
  let dragSrcIdx   = null;

  let currentTab   = 'portfolio';
  let allGalleryItems = [];
  let allBlogPosts = [];
  let blogEditingId   = null;
  let blogPendingImg  = null;
  let blogDragSrcIdx  = null;
  let allSites       = [];
  let siteEditingId  = null;
  let sitePendingImg = null;
  let siteDragIdx    = null;

  const $ = id => document.getElementById(id);

  function getToken() { return sessionStorage.getItem(SESSION_KEY) || ''; }

  /* ── INIT ──────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', async () => {
    if (await checkSession()) { showApp(); startSessionWatch(); }
    else showLogin();
  });

  let sessionTimer = null;

  /* ── SESSION ───────────────────────────────────────────── */
  async function checkSession() {
    const token = getToken();
    if (!token) return false;
    // Local token (fallback)
    if (token.startsWith('local-token:')) return true;
    // JWT token (online)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp * 1000 <= Date.now()) { doLogout(); return false; }
      return true;
    } catch { doLogout(); return false; }
  }
  function saveSession(token) {
    sessionStorage.setItem(SESSION_KEY, token);
    startSessionWatch();
  }

  function startSessionWatch() {
    clearInterval(sessionTimer);
    sessionTimer = setInterval(async () => {
      if (!(await checkSession())) {
        toast('Sesi habis (30 menit). Silakan login ulang.');
        doLogout();
      }
    }, 60000);
  }

  function doLogout() {
    clearInterval(sessionTimer);
    sessionStorage.clear();
    localStorage.clear();
    showLogin();
  }

  /* ── LOGIN ─────────────────────────────────────────────── */
  // Fallback password untuk testing lokal (tanpa Netlify Functions)
  // Ganti dengan password kamu di sini untuk test lokal
  const LOCAL_PASS = 'KYD1001@1';

  function showLogin() {
    $('screen-login').style.display = '';
    $('screen-app').style.display   = 'none';
  }
  async function showApp() {
    $('screen-login').style.display = 'none';
    $('screen-app').style.display   = 'grid';
    await initApp();
  }

  $('login-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const pw = $('login-pw')?.value || '';
    const btn = e.target.querySelector('.login-btn');
    const err = $('login-err');
    if (btn) { btn.disabled = true; btn.textContent = 'Memverifikasi...'; }
    if (err) err.style.display = 'none';

    // Fallback: coba function dulu
    try {
      const res = await fetch('/.netlify/functions/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        saveSession(data.token);
        $('login-pw').value = '';
        showApp();
        return;
      } else {
        if (err) { err.textContent = data.error || 'Password salah.'; err.style.display = 'block'; }
        $('login-pw').value = '';
        $('login-pw').focus();
        return;
      }
    } catch (ex) {
      // Function tidak tersedia (lokal), pakai fallback
      if (pw === LOCAL_PASS) {
        saveSession('local-token:' + Date.now());
        $('login-pw').value = '';
        showApp();
      } else {
        if (err) { err.textContent = 'Password salah.'; err.style.display = 'block'; }
        $('login-pw').value = '';
        $('login-pw').focus();
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Masuk →'; }
    }
  });

  $('login-pw')?.addEventListener('input', () => {
    const err = $('login-err');
    if (err) err.style.display = 'none';
  });

  $('toggle-pw')?.addEventListener('click', () => {
    const inp = $('login-pw');
    const btn = $('toggle-pw');
    if (!inp || !btn) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.innerHTML = show ? '&#128584;' : '&#128065;';
  });

  /* ── APP INIT ──────────────────────────────────────────── */
  async function initApp() {
    // Portfolio: pakai localStorage kalau ada draft, else fetch deployed JSON
    if (PortfolioStorage.hasDraft()) {
      allItems = PortfolioStorage.getAll();
    } else {
      try {
        allItems = await PortfolioStorage.fetchPublic();
        localStorage.setItem(KYD_KEY, JSON.stringify(allItems));
      } catch (e) {
        allItems = PortfolioStorage.getAll();
      }
    }

    // Blog: pola sama
    if (BlogStorage.hasDraft()) {
      allBlogPosts = BlogStorage.getAll();
    } else {
      try {
        allBlogPosts = await BlogStorage.fetchPublic();
        localStorage.setItem(KYD_BLOG_KEY, JSON.stringify(allBlogPosts));
      } catch (e) {
        allBlogPosts = BlogStorage.getAll();
      }
    }

    // Gallery: pola sama (fetchPublic bisa return object/array)
    if (GalleryStorage.hasDraft()) {
      allGalleryItems = GalleryStorage.getAll();
    } else {
      try {
        const raw = await GalleryStorage.fetchPublic();
        allGalleryItems = Array.isArray(raw) ? raw : (raw.gallery || []);
        localStorage.setItem(KYD_GALLERY_KEY, JSON.stringify(allGalleryItems));
      } catch (e) {
        allGalleryItems = GalleryStorage.getAll();
      }
    }

    // Website: pola sama
    if (WebsiteStorage.hasDraft()) {
      allSites = WebsiteStorage.getAll();
    } else {
      try {
        allSites = await WebsiteStorage.fetchPublic();
        WebsiteStorage.setAll(allSites);
      } catch (e) {
        allSites = WebsiteStorage.getAll();
      }
    }

    renderList(allItems);
    renderBlogList(allBlogPosts);
    updateSidebar();
    bindFormEvents();
    bindBlogFormEvents();
    bindSiteFormEvents();
    bindSearch();

    $('btn-new')?.addEventListener('click', () => {
      if (currentTab === 'blog') openBlogNew();
      else if (currentTab === 'gallery') galAddPhotos();
      else if (currentTab === 'websites') openSiteNew();
      else openNew();
    });
    $('btn-deploy')?.addEventListener('click', doDeploy);
    $('btn-export')?.addEventListener('click', doExport);
    $('import-file')?.addEventListener('change', doImport);
    $('btn-reset')?.addEventListener('click', doReset);
    $('btn-logout')?.addEventListener('click', () => {
      if (confirm('Keluar dari admin?')) doLogout();
    });
  }

  /* ── TAB SWITCHING ─────────────────────────────────────── */
  window.switchTab = function(tab) {
    currentTab = tab;
    $('tab-portfolio')?.classList.toggle('active', tab === 'portfolio');
    $('tab-blog')?.classList.toggle('active', tab === 'blog');
    $('tab-gallery')?.classList.toggle('active', tab === 'gallery');
    $('tab-websites')?.classList.toggle('active', tab === 'websites');

    // Toggle topbar
    const topbar = document.querySelector('.topbar');
    const content = document.querySelector('.content');
    if (tab === 'blog') {
      if (topbar) {
        topbar.querySelector('.topbar-l').innerHTML = `
          <input class="adm-search" id="search" type="search" placeholder="🔍  Cari artikel..."/>
          <select class="adm-filter" id="filter-cat">
            <option value="all">Semua Kategori</option>
            <option value="branding">Branding</option>
            <option value="digital">Digital</option>
            <option value="print">Print</option>
            <option value="other">Bisnis Kreatif</option>
          </select>
          <span id="item-count"></span>`;
        const newBtn = topbar.querySelector('#btn-new-topbar');
        if (newBtn) { newBtn.style.display = ''; newBtn.textContent = '+ Tambah Artikel'; }
        bindSearch();
      }
      if (content) {
        content.innerHTML = `
          <div style="background:var(--white);border:1px solid var(--border);border-radius:8px;padding:1rem 1.25rem;margin-bottom:1.25rem;font-size:.78rem;color:var(--fg2);line-height:1.8;display:flex;align-items:flex-start;gap:.75rem;">
            <span style="font-size:1.25rem;flex-shrink:0">🚀</span>
            <span>
              <strong style="color:var(--fg)">Online Mode:</strong>
              Tulis artikel dalam bahasa Indonesia → klik <strong>Deploy</strong> → versi Inggris dibuat otomatis, data ter-push ke GitHub, Netlify update.
            </span>
          </div>
          <div id="blog-list"></div>`;
      }
      renderBlogList(allBlogPosts);
      updateSidebar();
    } else if (tab === 'gallery') {
      if (topbar) {
        topbar.querySelector('.topbar-l').innerHTML = `<span id="item-count"></span>`;
        const newBtn = topbar.querySelector('#btn-new-topbar');
        if (newBtn) newBtn.style.display = 'none';
      }
      if (content) {
        content.innerHTML = `
          <div style="background:var(--white);border:1px solid var(--border);border-radius:8px;padding:1rem 1.25rem;margin-bottom:1.25rem;font-size:.78rem;color:var(--fg2);line-height:1.8;display:flex;align-items:flex-start;gap:.75rem;">
            <span style="font-size:1.25rem;flex-shrink:0">📸</span>
            <span>
              <strong style="color:var(--fg)">Galeri:</strong>
              Klik area di bawah atau tombol <strong>+ Tambah Foto</strong> untuk upload. Drag foto untuk mengurutkan. Hover untuk menghapus.
            </span>
          </div>
          <div id="gallery-grid-wrap">
            <div class="img-drop" id="gal-drop" style="margin-bottom:1.25rem;cursor:pointer">
              <input type="file" id="gal-upload-input" accept="image/*" multiple style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%"/>
              <div class="img-drop-ico">📷</div>
              <div class="img-drop-txt">Klik atau drag gambar ke sini</div>
              <div class="img-drop-hint">JPG / PNG / WebP · Bisa pilih lebih dari 1</div>
            </div>
            <div id="gallery-grid"></div>
          </div>`;
      }
      bindGalleryUpload();
      renderGalleryGrid();
      updateSidebar();
    } else if (tab === 'websites') {
      if (topbar) {
        topbar.querySelector('.topbar-l').innerHTML = `<span id="item-count"></span>`;
        const newBtn = topbar.querySelector('#btn-new-topbar');
        if (newBtn) { newBtn.style.display = ''; newBtn.textContent = '+ Tambah Website'; }
      }
      if (content) {
        content.innerHTML = `
          <div style="background:var(--white);border:1px solid var(--border);border-radius:8px;padding:1rem 1.25rem;margin-bottom:1.25rem;font-size:.78rem;color:var(--fg2);line-height:1.8;display:flex;align-items:flex-start;gap:.75rem;">
            <span style="font-size:1.25rem;flex-shrink:0">🌐</span>
            <span>
              <strong style="color:var(--fg)">Website:</strong>
              Situs buatan kita yang tampil di bagian <em>Website</em> halaman Portofolio. Isi dalam bahasa Indonesia saja; versi Inggris dibuat otomatis saat <strong>Deploy</strong>. Drag untuk mengurutkan.
            </span>
          </div>
          <div id="site-list"></div>`;
      }
      renderSiteList();
      updateSidebar();
    } else {
      if (topbar) {
        topbar.querySelector('.topbar-l').innerHTML = `
          <input class="adm-search" id="search" type="search" placeholder="🔍  Cari karya..."/>
          <select class="adm-filter" id="filter-cat">
            <option value="all">Semua Kategori</option>
            <option value="branding">Branding</option>
            <option value="digital">Digital</option>
            <option value="print">Print</option>
            <option value="spatial">Spatial</option>
            <option value="motion">Motion</option>
            <option value="other">Lainnya</option>
          </select>
          <span id="item-count"></span>`;
        const newBtn = topbar.querySelector('#btn-new-topbar');
        if (newBtn) { newBtn.style.display = ''; newBtn.textContent = '+ Tambah Karya'; }
        bindSearch();
      }
      if (content) {
        content.innerHTML = `
          <div style="background:var(--white);border:1px solid var(--border);border-radius:8px;padding:1rem 1.25rem;margin-bottom:1.25rem;font-size:.78rem;color:var(--fg2);line-height:1.8;display:flex;align-items:flex-start;gap:.75rem;">
            <span style="font-size:1.25rem;flex-shrink:0">🚀</span>
            <span>
              <strong style="color:var(--fg)">Online Mode:</strong>
              Isi karya dalam bahasa Indonesia → klik <strong>Deploy</strong> → versi Inggris dibuat otomatis, data ter-push ke GitHub, Netlify update.
            </span>
          </div>
          <div id="admin-list"></div>`;
      }
      renderList(allItems);
      updateSidebar();
    }
  };

  /* ── SIDEBAR info ──────────────────────────────────────── */
  function updateSidebar() {
    if (currentTab === 'portfolio') {
      setText('sidebar-count',   allItems.length + ' karya');
      setText('sidebar-storage', PortfolioStorage.storageSize() + ' / ~5MB');
      const draftBanner = $('draft-banner');
      if (draftBanner) draftBanner.style.display = PortfolioStorage.hasDraft() ? 'block' : 'none';
    } else if (currentTab === 'gallery') {
      setText('sidebar-count',   allGalleryItems.length + ' foto');
      setText('sidebar-storage', GalleryStorage.storageSize() + ' / ~5MB');
      const draftBanner = $('draft-banner');
      if (draftBanner) draftBanner.style.display = GalleryStorage.hasDraft() ? 'block' : 'none';
    } else if (currentTab === 'websites') {
      setText('sidebar-count',   allSites.length + ' website');
      setText('sidebar-storage', WebsiteStorage.storageSize() + ' / ~5MB');
      const draftBanner = $('draft-banner');
      if (draftBanner) draftBanner.style.display = WebsiteStorage.hasDraft() ? 'block' : 'none';
    } else {
      setText('sidebar-count',   allBlogPosts.length + ' artikel');
      setText('sidebar-storage', BlogStorage.storageSize() + ' / ~5MB');
      const draftBanner = $('draft-banner');
      if (draftBanner) draftBanner.style.display = BlogStorage.hasDraft() ? 'block' : 'none';
    }
  }

  /* ── RENDER LIST ───────────────────────────────────────── */
  function renderList(data) {
    const list = $('admin-list');
    if (!list) return;
    setText('item-count', data.length + ' karya');

    if (!data.length) {
      list.innerHTML = `
        <div class="adm-empty">
          <div style="font-size:2.5rem;margin-bottom:.75rem">📂</div>
          <p>Belum ada karya.<br>Klik <strong>+ Tambah Karya</strong> untuk mulai.</p>
        </div>`;
      return;
    }

    list.innerHTML = data.map((item, idx) => `
      <div class="adm-item" draggable="true" data-id="${item.id}" data-idx="${idx}">
        <div class="adm-drag" title="Drag untuk urutkan">⠿</div>
        <div class="adm-thumb" style="background:${bg(item)}">
          ${item.image
            ? `<img src="${item.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:4px">`
            : `<span style="font-size:1.6rem">${item.emoji || '🎨'}</span>`}
        </div>
        <div class="adm-info">
          <div class="adm-title">${x(item.title)}</div>
          <div class="adm-meta">
            <span class="cat-badge cat-${item.category}">${x(item.categoryLabel)}</span>
            <span>${x(item.client)} · ${x(item.year)}</span>
            ${item.featured ? '<span class="feat-pill">★ Featured</span>' : ''}
            ${item.gallery?.length ? `<span class="gal-pill">🖼 ${item.gallery.length}</span>` : ''}
          </div>
          <div class="adm-tags">${(item.tags || []).slice(0, 4).map(t => `<span class="adm-tag">${x(t)}</span>`).join('')}</div>
        </div>
        <div class="adm-actions">
          <button class="adm-btn ghost" onclick="adminStar('${item.id}')" title="Toggle featured">
            ${item.featured ? '★' : '☆'}
          </button>
          <button class="adm-btn outline" onclick="adminEdit('${item.id}')">Edit</button>
          <button class="adm-btn danger" onclick="adminDel('${item.id}','${x(item.title)}')">Hapus</button>
        </div>
      </div>`).join('');

    bindDrag();
    updateSidebar();
  }

  /* ── SEARCH ────────────────────────────────────────────── */
  function bindSearch() {
    $('search')?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase().trim();
      renderList(!q ? allItems : allItems.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.client.toLowerCase().includes(q) ||
        (i.categoryLabel || '').toLowerCase().includes(q)));
    });
    $('filter-cat')?.addEventListener('change', e => {
      const cat = e.target.value;
      renderList(cat === 'all' ? allItems : allItems.filter(i => i.category === cat));
    });
  }

  /* ── DRAG & DROP ───────────────────────────────────────── */
  function bindDrag() {
    document.querySelectorAll('.adm-item[draggable]').forEach(row => {
      row.addEventListener('dragstart', e => {
        dragSrcIdx = parseInt(row.dataset.idx);
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend',  () => row.classList.remove('dragging'));
      row.addEventListener('dragover', e => { e.preventDefault(); row.classList.add('drag-over'); });
      row.addEventListener('dragleave',() => row.classList.remove('drag-over'));
      row.addEventListener('drop', e => {
        e.preventDefault(); row.classList.remove('drag-over');
        const to = parseInt(row.dataset.idx);
        if (dragSrcIdx !== null && dragSrcIdx !== to) {
          allItems = PortfolioStorage.reorder(dragSrcIdx, to);
          renderList(allItems);
          toast('✓ Urutan diubah — klik Deploy untuk push ke GitHub');
        }
        dragSrcIdx = null;
      });
    });
  }

  /* ── FORM OPEN ─────────────────────────────────────────── */
  function openNew() {
    editingId = null; pendingImg = null; galleryImages = [];
    clearForm();
    setText('panel-title', '+ Tambah Karya Baru');
    setText('submit-btn',  'Simpan Karya');
    openPanel();
  }

  window.adminEdit = function (id) {
    const item = allItems.find(i => i.id === id);
    if (!item) return;
    editingId  = id;
    pendingImg = item.image || null;
    galleryImages = item.gallery || [];
    fillForm(item);
    renderGallery();
    setText('panel-title', 'Edit Karya');
    setText('submit-btn',  'Update Karya');
    openPanel();
  };

  function openPanel() {
    $('panel')?.classList.add('open');
    $('overlay')?.classList.add('open');
    document.body.style.overflow = 'hidden';
    clearStatus();
    setTimeout(() => $('f-title')?.focus(), 80);
  }
  function closePanel() {
    $('panel')?.classList.remove('open');
    $('overlay')?.classList.remove('open');
    document.body.style.overflow = '';
    editingId = null; pendingImg = null; galleryImages = [];
  }
  $('btn-close-panel')?.addEventListener('click', closePanel);
  $('btn-cancel')?.addEventListener('click', closePanel);
  $('overlay')?.addEventListener('click', closePanel);

  /* ── FORM EVENTS ───────────────────────────────────────── */
  function bindFormEvents() {
    $('item-form')?.addEventListener('submit', e => { e.preventDefault(); saveItem(); });

    $('f-image')?.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      setStatus('⏳ Memproses gambar...', 'info');
      try {
        pendingImg = await PortfolioStorage.compressImage(file);
        showPreview(pendingImg);
        setStatus(`✓ Gambar siap (${imgSize(pendingImg)}) — tersimpan sebagai base64`, 'success');
      } catch (err) {
        setStatus('✗ ' + err.message, 'error');
      }
    });

    $('btn-rm-img')?.addEventListener('click', () => {
      pendingImg = null;
      if ($('f-image')) $('f-image').value = '';
      hidePreview();
      setStatus('Gambar dihapus.', 'info');
    });

    $('f-color')?.addEventListener('input', updatePrev);
    $('f-emoji')?.addEventListener('input', updatePrev);

    // Gallery upload
    $('f-gallery')?.addEventListener('change', async e => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      setStatus('⏳ Memproses gambar...', 'info');
      try {
        for (const file of files) {
          const b64 = await PortfolioStorage.compressImage(file, 1400, 0.85);
          galleryImages.push({ id: Date.now() + Math.random(), image: b64, size: 'medium', position: 'left' });
        }
        renderGallery();
        setStatus(`✓ ${galleryImages.length} foto galeri siap`, 'success');
      } catch (err) {
        setStatus('✗ ' + err.message, 'error');
      }
      if ($('f-gallery')) $('f-gallery').value = '';
    });

    updatePrev();
  }

  function renderGallery() {
    const list = $('f-gallery-list');
    if (!list) return;
    if (!galleryImages.length) {
      list.innerHTML = '<p style="font-size:.75rem;color:var(--fg3);text-align:center;padding:.5rem">Belum ada foto. Upload di atas.</p>';
      return;
    }
    list.innerHTML = galleryImages.map((g, idx) => `
      <div class="gallery-item" data-idx="${idx}">
        <img src="${g.image}" alt=""/>
        <div class="g-info">
          <div style="font-size:.7rem;color:var(--fg3)">Ukuran</div>
          <div class="g-size">
            <button type="button" onclick="setGallerySize(${idx},'small')" class="${g.size==='small'?'active':''}">S</button>
            <button type="button" onclick="setGallerySize(${idx},'medium')" class="${g.size==='medium'?'active':''}">M</button>
            <button type="button" onclick="setGallerySize(${idx},'large')" class="${g.size==='large'?'active':''}">L</button>
          </div>
        </div>
        <div class="g-info">
          <div style="font-size:.7rem;color:var(--fg3)">Posisi</div>
          <select class="g-pos" onchange="setGalleryPos(${idx},this.value)">
            <option value="left" ${g.position==='left'?'selected':''}>Kiri</option>
            <option value="center" ${g.position==='center'?'selected':''}>Tengah</option>
            <option value="right" ${g.position==='right'?'selected':''}>Kanan</option>
          </select>
        </div>
        <button class="g-del" onclick="removeGalleryItem(${idx})" title="Hapus">✕</button>
      </div>
    `).join('');
  }

  window.setGallerySize = function(idx, size) {
    if (galleryImages[idx]) { galleryImages[idx].size = size; renderGallery(); }
  };
  window.setGalleryPos = function(idx, pos) {
    if (galleryImages[idx]) { galleryImages[idx].position = pos; renderGallery(); }
  };
  window.removeGalleryItem = function(idx) {
    galleryImages.splice(idx, 1); renderGallery();
  };

  /* ── SAVE ──────────────────────────────────────────────── */
  function saveItem() {
    const title = ($('f-title')?.value || '').trim();
    if (!title) { setStatus('✗ Judul wajib diisi.', 'error'); return; }

    const catMap = {
      branding: 'Branding & Identity', digital: 'UI/UX Design',
      print: 'Packaging & Print', spatial: 'Spatial Branding',
      motion: 'Motion & Event', other: 'Lainnya'
    };
    const cat = $('f-category')?.value || 'other';

    const payload = {
      title,
      client       : ($('f-client')?.value   || '').trim() || '—',
      year         : ($('f-year')?.value      || '').trim() || String(new Date().getFullYear()),
      category     : cat,
      categoryLabel: catMap[cat] || 'Lainnya',
      color        : $('f-color')?.value  || '#C8A96E',
      emoji        : ($('f-emoji')?.value  || '').trim() || '🎨',
      description  : ($('f-desc')?.value   || '').trim(),
      result       : ($('f-result')?.value || '').trim(),
      tags         : ($('f-tags')?.value   || '').split(',').map(t => t.trim()).filter(Boolean),
      featured     : !!$('f-featured')?.checked,
      image        : pendingImg || null,
      gallery      : galleryImages,
    };

    const saved = editingId
      ? PortfolioStorage.update(editingId, payload)
      : PortfolioStorage.add(payload);

    if (saved) {
      allItems = PortfolioStorage.getAll();
      renderList(allItems);
      setStatus(`✓ "${saved.title}" tersimpan!`, 'success');
      toast('✓ Tersimpan — klik Deploy untuk push ke GitHub');
      setTimeout(closePanel, 900);
    } else {
      setStatus('✗ Gagal menyimpan (storage penuh?)', 'error');
    }
  }

  /* ── DELETE ────────────────────────────────────────────── */
  window.adminDel = function (id, title) {
    if (!confirm(`Hapus karya "${title}"?`)) return;
    PortfolioStorage.remove(id);
    allItems = PortfolioStorage.getAll();
    renderList(allItems);
    toast(`✓ "${title}" dihapus`);
  };

  /* ── TOGGLE FEATURED ───────────────────────────────────── */
  window.adminStar = function (id) {
    const updated = PortfolioStorage.toggleFeatured(id);
    if (updated) {
      allItems = PortfolioStorage.getAll();
      renderList(allItems);
      toast(updated.featured ? '★ Ditambahkan ke Featured' : '☆ Dihapus dari Featured');
    }
  };

  /* ── EXPORT JSON ────────────────────────────────────────── */
  function doExport() {
    if (currentTab === 'blog') {
      BlogStorage.exportJSON();
      toast('✓ blog.json didownload');
    } else if (currentTab === 'gallery') {
      GalleryStorage.exportJSON();
      toast('✓ gallery.json didownload');
    } else if (currentTab === 'websites') {
      WebsiteStorage.exportJSON();
      toast('✓ websites.json didownload');
    } else {
      PortfolioStorage.exportJSON();
      toast('✓ portfolio.json didownload');
    }
  }

  /* ── DEPLOY ────────────────────────────────────────────── */
  async function doDeploy() {
    const type = ['blog', 'gallery', 'websites'].includes(currentTab) ? currentTab : 'portfolio';
    let data;
    if (type === 'blog') data = BlogStorage.getAll();
    else if (type === 'gallery') data = { gallery: GalleryStorage.getAll() };
    else if (type === 'websites') data = WebsiteStorage.exportData();
    else data = PortfolioStorage.getAll();

    const token = getToken();
    if (!token) { toast('✗ Sesi habis, silakan login ulang'); doLogout(); return; }

    toast('⏳ Deploying ' + type + '.json...');
    try {
      const res = await fetch('/.netlify/functions/deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ type, data })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        // Simpan data hasil server (sudah berisi terjemahan Inggris) sebagai salinan lokal
        if (Array.isArray(result.data)) {
          if (type === 'blog') { localStorage.setItem(KYD_BLOG_KEY, JSON.stringify(result.data)); allBlogPosts = BlogStorage.getAll(); }
          else if (type === 'websites') { WebsiteStorage.setAll(result.data); allSites = WebsiteStorage.getAll(); }
          else if (type === 'portfolio') { localStorage.setItem(KYD_KEY, JSON.stringify(result.data)); allItems = PortfolioStorage.getAll(); }
        }
        const i18n = result.i18n || {};
        if (i18n.error) {
          toast('✓ Deploy berhasil, tapi terjemahan Inggris gagal: ' + i18n.error + '. Versi EN memakai teks Indonesia dulu.', 7000);
        } else if (i18n.translated) {
          toast('✓ Deploy berhasil · ' + i18n.translated + ' teks diterjemahkan ke Inggris', 4500);
        } else {
          toast('✓ ' + type + '.json berhasil di-deploy ke GitHub!');
        }
        if (type === 'blog') BlogStorage.clearDraft();
        else if (type === 'gallery') GalleryStorage.clearDraft();
        else if (type === 'websites') WebsiteStorage.clearDraft();
        else PortfolioStorage.clearDraft();
        updateSidebar();
      } else if (res.status === 401) {
        toast('✗ Sesi habis, silakan login ulang');
        doLogout();
      } else {
        toast('✗ Deploy gagal. ' + (result.error || 'Unknown error'), 10000);
      }
    } catch (ex) {
      toast('✗ Gagal terhubung ke server: ' + ex.message);
    }
  }

  /* ── IMPORT ────────────────────────────────────────────── */
  async function doImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (currentTab === 'blog') {
        const count = await BlogStorage.importJSON(file);
        allBlogPosts = BlogStorage.getAll();
        renderBlogList(allBlogPosts);
        toast('✓ ' + count + ' artikel berhasil diimport');
      } else if (currentTab === 'gallery') {
        const count = await GalleryStorage.importJSON(file);
        allGalleryItems = GalleryStorage.getAll();
        renderGalleryGrid();
        toast('✓ ' + count + ' foto berhasil diimport');
      } else if (currentTab === 'websites') {
        const count = await WebsiteStorage.importJSON(file);
        allSites = WebsiteStorage.getAll();
        renderSiteList();
        toast('✓ ' + count + ' website berhasil diimport');
      } else {
        const count = await PortfolioStorage.importJSON(file);
        allItems = PortfolioStorage.getAll();
        renderList(allItems);
        toast('✓ ' + count + ' karya berhasil diimport');
      }
    } catch (err) {
      toast('✗ Import gagal: ' + err.message);
    }
    e.target.value = '';
  }

  /* ── RESET ─────────────────────────────────────────────── */
  function doReset() {
    if (currentTab === 'blog') {
      if (!confirm('Reset semua artikel ke default?\nTidak bisa dibatalkan!')) return;
      allBlogPosts = BlogStorage.reset();
      renderBlogList(allBlogPosts);
      toast('Artikel direset ke default');
    } else if (currentTab === 'gallery') {
      if (!confirm('Reset semua foto galeri?\nTidak bisa dibatalkan!')) return;
      allGalleryItems = GalleryStorage.reset();
      renderGalleryGrid();
      toast('Galeri direset');
    } else if (currentTab === 'websites') {
      if (!confirm('Buang perubahan website yang belum di-deploy?\nData kembali ke versi yang sedang online.')) return;
      WebsiteStorage.clearDraft();
      WebsiteStorage.fetchPublic().then(list => {
        allSites = list; WebsiteStorage.setAll(list);
        renderSiteList(); updateSidebar();
        toast('Website dikembalikan ke versi online');
      }).catch(err => toast('✗ Gagal memuat data online: ' + err.message));
    } else {
      if (!confirm('Reset semua data ke default?\nTidak bisa dibatalkan!')) return;
      allItems = PortfolioStorage.reset();
      renderList(allItems);
      toast('Data direset ke default');
    }
  }

  /* ============================================================
     GALLERY MANAGEMENT — Standalone photo gallery
  ============================================================ */

  let galDragIdx = null;

  function galAddPhotos() {
    const inp = $('gal-upload-input');
    if (inp) inp.click();
  }

  function bindGalleryUpload() {
    const inp = $('gal-upload-input');
    if (!inp) return;
    inp.addEventListener('change', async function(e) {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      let count = 0;
      for (const file of files) {
        try {
          const b64 = await PortfolioStorage.compressImage(file, 1400, 0.85);
          GalleryStorage.add({ image: b64 });
          count++;
        } catch (err) {
          console.error('Gagal upload:', err);
        }
      }
      allGalleryItems = GalleryStorage.getAll();
      renderGalleryGrid();
      updateSidebar();
      toast(count + ' foto ditambahkan');
      e.target.value = '';
    });
  }

  function renderGalleryGrid() {
    const grid = $('gallery-grid');
    if (!grid) return;
    setText('item-count', allGalleryItems.length + ' foto');

    if (!allGalleryItems.length) {
      grid.innerHTML = `
        <div class="gal-empty">
          <div class="gal-empty-icon">📷</div>
          <p>Belum ada foto. Upload di area di atas.</p>
        </div>`;
      return;
    }

    grid.innerHTML = `
      <div class="gal-grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">
        ${allGalleryItems.map((photo, idx) => `
          <div class="gal-thumb" draggable="true" data-idx="${idx}" style="cursor:grab;position:relative">
            <img src="${photo.image}" alt=""/>
            <div style="position:absolute;top:3px;left:3px;background:rgba(0,0,0,.5);color:#fff;border-radius:4px;padding:1px 5px;font-size:.6rem;pointer-events:none">${idx + 1}</div>
            <div class="gal-thumb-overlay">
              <button onclick="event.stopPropagation();galDeleteItem('${photo.id}')" title="Hapus" style="background:var(--danger);color:#fff">✕</button>
            </div>
          </div>
        `).join('')}
      </div>`;

    bindGalDrag();
  }

  function bindGalDrag() {
    document.querySelectorAll('.gal-thumb[draggable]').forEach(function(thumb) {
      thumb.addEventListener('dragstart', function(e) {
        galDragIdx = parseInt(thumb.dataset.idx);
        thumb.style.opacity = '0.4';
        e.dataTransfer.effectAllowed = 'move';
      });
      thumb.addEventListener('dragend', function() {
        thumb.style.opacity = '1';
        document.querySelectorAll('.gal-thumb').forEach(function(t) { t.style.borderColor = 'transparent'; });
      });
      thumb.addEventListener('dragover', function(e) {
        e.preventDefault();
        thumb.style.borderColor = 'var(--accent)';
      });
      thumb.addEventListener('dragleave', function() {
        thumb.style.borderColor = 'transparent';
      });
      thumb.addEventListener('drop', function(e) {
        e.preventDefault();
        thumb.style.borderColor = 'transparent';
        var toIdx = parseInt(thumb.dataset.idx);
        if (galDragIdx !== null && galDragIdx !== toIdx) {
          allGalleryItems = GalleryStorage.reorder(galDragIdx, toIdx);
          renderGalleryGrid();
          updateSidebar();
          toast('✓ Urutan foto diubah');
        }
        galDragIdx = null;
      });
    });
  }

  window.galDeleteItem = function(id) {
    if (!confirm('Hapus foto ini?')) return;
    GalleryStorage.remove(id);
    allGalleryItems = GalleryStorage.getAll();
    renderGalleryGrid();
    updateSidebar();
    toast('Foto dihapus');
  };

  /* ============================================================
     WEBSITE MANAGEMENT — section "Website" di halaman Portofolio
  ============================================================ */

  function renderSiteList() {
    const list = $('site-list');
    if (!list) return;
    setText('item-count', allSites.length + ' website');

    if (!allSites.length) {
      list.innerHTML = `
        <div class="adm-empty">
          <div style="font-size:2.5rem;margin-bottom:.75rem">🌐</div>
          <p>Belum ada website.<br>Klik <strong>+ Tambah Website</strong> untuk mulai.</p>
        </div>`;
      return;
    }

    list.innerHTML = allSites.map((s, idx) => `
      <div class="adm-item" draggable="true" data-id="${x(s.id)}" data-idx="${idx}">
        <div class="adm-drag" title="Drag untuk urutkan">⠿</div>
        <div class="adm-thumb site-thumb" style="background:#EEEAE4">
          ${s.image
            ? `<img src="${x(s.image)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:4px">`
            : '<span style="font-size:1.6rem">🌐</span>'}
        </div>
        <div class="adm-info">
          <div class="adm-title">${x(s.name)}</div>
          <div class="adm-meta">
            <a class="adm-link" href="${x(s.url)}" target="_blank" rel="noopener">${x(String(s.url || '').replace(/^https?:\/\//, '').replace(/\/$/, ''))} ↗</a>
            ${s.year ? `<span>· ${x(s.year)}</span>` : ''}
            ${s.image ? '' : '<span style="color:var(--danger)">· belum ada screenshot</span>'}
          </div>
          <div class="adm-tags">${(s.tags || []).slice(0, 4).map(t => `<span class="adm-tag">${x(t)}</span>`).join('')}</div>
        </div>
        <div class="adm-actions">
          <button class="adm-btn outline" onclick="siteEdit('${x(s.id)}')">Edit</button>
          <button class="adm-btn danger" onclick="siteDel('${x(s.id)}')">Hapus</button>
        </div>
      </div>`).join('');

    bindSiteDrag();
    updateSidebar();
  }

  function bindSiteDrag() {
    document.querySelectorAll('#site-list .adm-item[draggable]').forEach(row => {
      row.addEventListener('dragstart', e => {
        siteDragIdx = parseInt(row.dataset.idx);
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend',  () => row.classList.remove('dragging'));
      row.addEventListener('dragover', e => { e.preventDefault(); row.classList.add('drag-over'); });
      row.addEventListener('dragleave',() => row.classList.remove('drag-over'));
      row.addEventListener('drop', e => {
        e.preventDefault(); row.classList.remove('drag-over');
        const to = parseInt(row.dataset.idx);
        if (siteDragIdx !== null && siteDragIdx !== to) {
          allSites = WebsiteStorage.reorder(siteDragIdx, to);
          renderSiteList();
          toast('✓ Urutan diubah, klik Deploy untuk push ke GitHub');
        }
        siteDragIdx = null;
      });
    });
  }

  function openSiteNew() {
    siteEditingId = null; sitePendingImg = null;
    $('site-form')?.reset();
    setVal('s-year', String(new Date().getFullYear()));
    hideSitePreview(); setSiteStatus('');
    setText('site-panel-title', '+ Tambah Website');
    setText('site-submit-btn', 'Simpan Website');
    openSitePanel();
  }

  window.siteEdit = function (id) {
    const s = allSites.find(i => i.id === id);
    if (!s) return;
    siteEditingId = id;
    sitePendingImg = s.image || null;
    setVal('s-name', s.name);
    setVal('s-url', s.url);
    setVal('s-year', s.year);
    setVal('s-tags', (s.tags || []).join(', '));
    setVal('s-desc', s.description || '');
    s.image ? showSitePreview(s.image) : hideSitePreview();
    setSiteStatus('');
    setText('site-panel-title', 'Edit Website');
    setText('site-submit-btn', 'Update Website');
    openSitePanel();
  };

  window.siteDel = function (id) {
    const s = allSites.find(i => i.id === id);
    if (!s || !confirm(`Hapus website "${s.name}" dari portofolio?`)) return;
    WebsiteStorage.remove(id);
    allSites = WebsiteStorage.getAll();
    renderSiteList();
    toast(`✓ "${s.name}" dihapus, klik Deploy untuk menerapkan`);
  };

  function openSitePanel() {
    $('site-panel')?.classList.add('open');
    $('site-overlay')?.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('s-name')?.focus(), 80);
  }
  function closeSitePanel() {
    $('site-panel')?.classList.remove('open');
    $('site-overlay')?.classList.remove('open');
    document.body.style.overflow = '';
    siteEditingId = null; sitePendingImg = null;
  }

  function bindSiteFormEvents() {
    $('btn-close-site-panel')?.addEventListener('click', closeSitePanel);
    $('btn-cancel-site')?.addEventListener('click', closeSitePanel);
    $('site-overlay')?.addEventListener('click', closeSitePanel);
    $('site-form')?.addEventListener('submit', e => { e.preventDefault(); saveSite(); });

    $('s-image')?.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      setSiteStatus('⏳ Memproses screenshot...', 'info');
      try {
        sitePendingImg = await WebsiteStorage.compressScreenshot(file);
        showSitePreview(sitePendingImg);
        setSiteStatus(`✓ Screenshot siap (${imgSize(sitePendingImg)})`, 'success');
      } catch (err) {
        setSiteStatus('✗ ' + err.message, 'error');
      }
      e.target.value = '';
    });

    $('btn-rm-site-img')?.addEventListener('click', () => {
      sitePendingImg = null;
      hideSitePreview();
      setSiteStatus('Screenshot dihapus.', 'info');
    });
  }

  function saveSite() {
    const name = ($('s-name')?.value || '').trim();
    let url = ($('s-url')?.value || '').trim();
    const description = ($('s-desc')?.value || '').trim();
    if (!name) { setSiteStatus('✗ Nama website wajib diisi.', 'error'); return; }
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url)) { setSiteStatus('✗ Alamat website tidak valid (cth: https://contoh.com).', 'error'); return; }
    if (!description) { setSiteStatus('✗ Deskripsi wajib diisi.', 'error'); return; }
    if (!sitePendingImg) { setSiteStatus('✗ Upload screenshot dulu supaya kartunya tidak kosong.', 'error'); return; }

    const payload = {
      name,
      url: url.replace(/\/$/, ''),
      year: ($('s-year')?.value || '').trim() || String(new Date().getFullYear()),
      tags: ($('s-tags')?.value || '').split(',').map(t => t.trim()).filter(Boolean),
      description,
      image: sitePendingImg,
    };

    const saved = siteEditingId ? WebsiteStorage.update(siteEditingId, payload) : WebsiteStorage.add(payload);
    if (!saved) { setSiteStatus('✗ Gagal menyimpan (storage penuh?)', 'error'); return; }
    allSites = WebsiteStorage.getAll();
    renderSiteList();
    setSiteStatus(`✓ "${saved.name}" tersimpan!`, 'success');
    toast('✓ Tersimpan, klik Deploy untuk push ke GitHub');
    setTimeout(closeSitePanel, 900);
  }

  function showSitePreview(src) {
    const w = $('site-img-wrap'); const i = $('site-img-prev');
    if (i) i.src = src; if (w) w.style.display = 'block';
  }
  function hideSitePreview() { const w = $('site-img-wrap'); if (w) w.style.display = 'none'; }
  function setSiteStatus(msg, type) {
    const el = $('site-form-status'); if (!el) return;
    el.textContent = msg; el.className = 'form-status ' + (type || '');
  }

  /* ============================================================
     BLOG MANAGEMENT
  ============================================================ */

  /* ── RENDER BLOG LIST ──────────────────────────────────── */
  function renderBlogList(data) {
    const list = $('blog-list');
    if (!list) return;
    setText('item-count', data.length + ' artikel');

    if (!data.length) {
      list.innerHTML = '<div class="adm-empty"><div style="font-size:2.5rem;margin-bottom:.75rem">📝</div><p>Belum ada artikel.<br>Klik <strong>+ Tambah Artikel</strong> untuk mulai.</p></div>';
      return;
    }

    list.innerHTML = data.map(function(item, idx) {
      return '<div class="adm-item" draggable="true" data-id="' + item.id + '" data-idx="' + idx + '">'
        + '<div class="adm-drag" title="Drag untuk urutkan">⠿</div>'
        + '<div class="adm-thumb" style="background:' + bg(item) + '">'
        + (item.image
          ? '<img src="' + item.image + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:4px">'
          : '<span style="font-size:1.6rem">' + (item.emoji || '✦') + '</span>')
        + '</div>'
        + '<div class="adm-info">'
        + '<div class="adm-title">' + x(item.title) + '</div>'
        + '<div class="adm-meta">'
        + '<span class="cat-badge cat-' + item.category + '">' + x(item.categoryLabel || item.category) + '</span>'
        + '<span>' + x(item.date) + '</span>'
        + '<span>' + x(item.readTime) + '</span>'
        + '</div>'
        + '<div class="adm-excerpt">' + x((item.excerpt || '').substring(0, 80)) + ((item.excerpt || '').length > 80 ? '...' : '') + '</div>'
        + '</div>'
        + '<div class="adm-actions">'
        + '<button class="adm-btn outline" onclick="blogEdit(\'' + item.id + '\')">Edit</button>'
        + '<button class="adm-btn danger" onclick="blogDel(\'' + item.id + '\',\'' + x(item.title).replace(/'/g, "\\'") + '\')">Hapus</button>'
        + '</div></div>';
    }).join('');

    bindBlogDrag();
    updateSidebar();
  }

  /* ── BLOG SEARCH (wired via switchTab) ─────────────────── */
  function bindBlogSearch() {
    $('search')?.addEventListener('input', function(e) {
      var q = e.target.value.toLowerCase().trim();
      renderBlogList(!q ? allBlogPosts : allBlogPosts.filter(function(p) {
        return p.title.toLowerCase().includes(q) ||
          (p.categoryLabel || '').toLowerCase().includes(q) ||
          (p.excerpt || '').toLowerCase().includes(q);
      }));
    });
    $('filter-cat')?.addEventListener('change', function(e) {
      var cat = e.target.value;
      renderBlogList(cat === 'all' ? allBlogPosts : allBlogPosts.filter(function(p) { return p.category === cat; }));
    });
  }

  /* ── BLOG DRAG & DROP ──────────────────────────────────── */
  function bindBlogDrag() {
    document.querySelectorAll('.adm-item[draggable]').forEach(function(row) {
      row.addEventListener('dragstart', function(e) {
        blogDragSrcIdx = parseInt(row.dataset.idx);
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend', function() { row.classList.remove('dragging'); });
      row.addEventListener('dragover', function(e) { e.preventDefault(); row.classList.add('drag-over'); });
      row.addEventListener('dragleave', function() { row.classList.remove('drag-over'); });
      row.addEventListener('drop', function(e) {
        e.preventDefault(); row.classList.remove('drag-over');
        var to = parseInt(row.dataset.idx);
        if (blogDragSrcIdx !== null && blogDragSrcIdx !== to) {
          allBlogPosts = BlogStorage.reorder(blogDragSrcIdx, to);
          renderBlogList(allBlogPosts);
          toast('✓ Urutan diubah — klik Deploy untuk push ke GitHub');
        }
        blogDragSrcIdx = null;
      });
    });
  }

  /* ── BLOG FORM OPEN ────────────────────────────────────── */
  function openBlogNew() {
    blogEditingId = null; blogPendingImg = null;
    clearBlogForm();
    setText('blog-panel-title', '+ Tambah Artikel Baru');
    setText('blog-submit-btn', 'Simpan Artikel');
    openBlogPanel();
  }

  window.blogEdit = function(id) {
    var item = allBlogPosts.find(function(p) { return p.id === id; });
    if (!item) return;
    blogEditingId = id;
    blogPendingImg = item.image || null;
    fillBlogForm(item);
    setText('blog-panel-title', 'Edit Artikel');
    setText('blog-submit-btn', 'Update Artikel');
    openBlogPanel();
  };

  function openBlogPanel() {
    $('blog-panel')?.classList.add('open');
    $('blog-overlay')?.classList.add('open');
    document.body.style.overflow = 'hidden';
    clearBlogStatus();
    setTimeout(function() { $('b-title')?.focus(); }, 80);
  }
  function closeBlogPanel() {
    $('blog-panel')?.classList.remove('open');
    $('blog-overlay')?.classList.remove('open');
    document.body.style.overflow = '';
    blogEditingId = null; blogPendingImg = null;
  }

  /* ── BLOG FORM EVENTS ──────────────────────────────────── */
  function bindBlogFormEvents() {
    $('btn-close-blog-panel')?.addEventListener('click', closeBlogPanel);
    $('btn-cancel-blog')?.addEventListener('click', closeBlogPanel);
    $('blog-overlay')?.addEventListener('click', closeBlogPanel);

    $('blog-form')?.addEventListener('submit', function(e) { e.preventDefault(); saveBlogItem(); });

    $('b-image')?.addEventListener('change', async function(e) {
      var file = e.target.files?.[0];
      if (!file) return;
      setBlogStatus('⏳ Memproses gambar...', 'info');
      try {
        blogPendingImg = await PortfolioStorage.compressImage(file);
        showBlogPreview(blogPendingImg);
        setBlogStatus('✓ Gambar siap (' + imgSize(blogPendingImg) + ')', 'success');
      } catch (err) {
        setBlogStatus('✗ ' + err.message, 'error');
      }
    });

    $('btn-rm-blog-img')?.addEventListener('click', function() {
      blogPendingImg = null;
      if ($('b-image')) $('b-image').value = '';
      hideBlogPreview();
      setBlogStatus('Gambar dihapus.', 'info');
    });

    $('b-color')?.addEventListener('input', updateBlogPrev);
    $('b-emoji')?.addEventListener('input', updateBlogPrev);
    updateBlogPrev();

    // Insert image into content
    $('btn-insert-img')?.addEventListener('click', function() {
      $('insert-img-file')?.click();
    });
    $('insert-img-file')?.addEventListener('change', async function(e) {
      var file = e.target.files?.[0];
      if (!file) return;
      var ta = $('b-content');
      if (!ta) return;
      var align = $('insert-img-align')?.value || 'full';
      setBlogStatus('⏳ Memproses gambar...', 'info');
      try {
        var b64 = await PortfolioStorage.compressImage(file, 1200, 0.80);
        var styleMap = {
          full: 'width:100%;border-radius:6px;margin:1.5rem 0',
          center: 'display:block;margin:1.5rem auto;max-width:100%;border-radius:6px',
          left: 'float:left;margin:0 1.5rem 1rem 0;max-width:50%;border-radius:6px',
          right: 'float:right;margin:0 0 1rem 1.5rem;max-width:50%;border-radius:6px'
        };
        var imgTag = '<div class="blog-img-wrap blog-img-' + align + '" style="overflow:hidden;margin:1.5rem 0">'
          + '<img src="' + b64 + '" alt="" style="' + (styleMap[align] || styleMap.full) + '">'
          + '</div>';
        // Insert at cursor position
        var start = ta.selectionStart;
        var end = ta.selectionEnd;
        var before = ta.value.substring(0, start);
        var after = ta.value.substring(end);
        // Add newlines if needed
        var prefix = (before.length > 0 && before[before.length - 1] !== '\n') ? '\n' : '';
        var suffix = (after.length > 0 && after[0] !== '\n') ? '\n' : '';
        ta.value = before + prefix + imgTag + suffix + after;
        // Move cursor after inserted image
        var newPos = start + prefix.length + imgTag.length + suffix.length;
        ta.setSelectionRange(newPos, newPos);
        ta.focus();
        setBlogStatus('✓ Gambar disisipkan (' + imgSize(b64) + ') — posisi: ' + align, 'success');
      } catch (err) {
        setBlogStatus('✗ ' + err.message, 'error');
      }
      e.target.value = '';
    });
  }

  /* ── BLOG SAVE ─────────────────────────────────────────── */
  function saveBlogItem() {
    var title = ($('b-title')?.value || '').trim();
    var content = ($('b-content')?.value || '').trim();
    var excerpt = ($('b-excerpt')?.value || '').trim();
    if (!title) { setBlogStatus('✗ Judul wajib diisi.', 'error'); return; }
    if (!content) { setBlogStatus('✗ Konten artikel wajib diisi.', 'error'); return; }
    if (!excerpt) { setBlogStatus('✗ Ringkasan wajib diisi.', 'error'); return; }

    var catMap = {
      branding: 'Branding', digital: 'UI/UX',
      print: 'Packaging', spatial: 'Spatial',
      motion: 'Motion & Video', other: 'Lainnya'
    };
    var cat = $('b-category')?.value || 'other';

    // Format tanggal dari date input (YYYY-MM-DD) ke format Indonesia
    var dateVal = '';
    var dateInput = $('b-date')?.value || '';
    if (dateInput) {
      var months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      var parts = dateInput.split('-');
      dateVal = parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
    } else {
      dateVal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // Waktu baca: angka + "menit baca"
    var readMin = parseInt($('b-readtime')?.value) || 5;
    var readTimeVal = readMin + ' menit baca';

    var payload = {
      title        : title,
      category     : cat,
      categoryLabel: ($('b-catlabel')?.value || '').trim() || catMap[cat] || 'Lainnya',
      date         : dateVal,
      readTime     : readTimeVal,
      excerpt      : excerpt,
      content      : content,
      image        : blogPendingImg || null,
      color        : $('b-color')?.value || '#C8A96E',
      emoji        : ($('b-emoji')?.value || '').trim() || '✦'
    };

    var saved = blogEditingId
      ? BlogStorage.update(blogEditingId, payload)
      : BlogStorage.add(payload);

    if (saved) {
      allBlogPosts = BlogStorage.getAll();
      renderBlogList(allBlogPosts);
      setBlogStatus('✓ "' + saved.title + '" tersimpan!', 'success');
      toast('✓ Tersimpan — jangan lupa Export & Deploy');
      setTimeout(closeBlogPanel, 900);
    } else {
      setBlogStatus('✗ Gagal menyimpan (storage penuh?)', 'error');
    }
  }

  /* ── BLOG DELETE ────────────────────────────────────────── */
  window.blogDel = function(id, title) {
    if (!confirm('Hapus artikel "' + title + '"?')) return;
    BlogStorage.remove(id);
    allBlogPosts = BlogStorage.getAll();
    renderBlogList(allBlogPosts);
    toast('✓ "' + title + '" dihapus');
  };

  /* ── BLOG FORM HELPERS ──────────────────────────────────── */
  function clearBlogForm() {
    $('blog-form')?.reset();
    if ($('b-color')) $('b-color').value = '#C8A96E';
    hideBlogPreview(); updateBlogPrev(); clearBlogStatus();
  }

  function fillBlogForm(item) {
    setVal('b-title',     item.title);
    setVal('b-category',  item.category);
    setVal('b-catlabel',  item.categoryLabel || '');
    setVal('b-excerpt',   item.excerpt || '');
    setVal('b-content',   item.content || '');
    setVal('b-color',     item.color || '#C8A96E');
    setVal('b-emoji',     item.emoji || '');

    // Parse tanggal Indonesia → YYYY-MM-DD untuk input date
    if (item.date) {
      var months = {'Januari':'01','Februari':'02','Maret':'03','April':'04','Mei':'05','Juni':'06','Juli':'07','Agustus':'08','September':'09','Oktober':'10','November':'11','Desember':'12'};
      var dp = item.date.split(' ');
      if (dp.length === 3 && months[dp[1]]) {
        setVal('b-date', dp[2] + '-' + months[dp[1]] + '-' + dp[0].padStart(2, '0'));
      } else {
        // fallback: kosongkan, biar user pilih ulang
        setVal('b-date', '');
      }
    } else {
      setVal('b-date', '');
    }

    // Parse "8 menit baca" → 8
    var rt = (item.readTime || '').replace(/[^0-9]/g, '');
    setVal('b-readtime', rt || '');

    item.image ? showBlogPreview(item.image) : hideBlogPreview();
    updateBlogPrev(); clearBlogStatus();
  }

  function showBlogPreview(src) {
    var w = $('blog-img-wrap'); var i = $('blog-img-prev');
    if (i) i.src = src; if (w) w.style.display = 'block';
  }
  function hideBlogPreview() {
    var w = $('blog-img-wrap'); if (w) w.style.display = 'none';
  }
  function updateBlogPrev() {
    var el = $('blog-color-prev'); if (!el) return;
    el.style.background = 'linear-gradient(135deg,' + ($('b-color')?.value||'#C8A96E') + '55,' + ($('b-color')?.value||'#C8A96E') + '22)';
    el.textContent = $('b-emoji')?.value || '✦';
  }
  function setBlogStatus(msg, type) {
    var el = $('blog-form-status'); if (!el) return;
    el.textContent = msg; el.className = 'form-status ' + (type || '');
  }
  function clearBlogStatus() { setBlogStatus(''); }

  /* ── FORM HELPERS ──────────────────────────────────────── */
  function clearForm() {
    $('item-form')?.reset();
    if ($('f-color')) $('f-color').value = '#C8A96E';
    if ($('f-year'))  $('f-year').value  = String(new Date().getFullYear());
    hidePreview(); updatePrev(); clearStatus();
    renderGallery();
  }

  function fillForm(item) {
    setVal('f-title',  item.title);
    setVal('f-client', item.client);
    setVal('f-year',   item.year);
    setVal('f-category', item.category);
    setVal('f-color',    item.color || '#C8A96E');
    setVal('f-emoji',    item.emoji || '');
    setVal('f-desc',     item.description || '');
    setVal('f-result',   item.result || '');
    setVal('f-tags',     (item.tags || []).join(', '));
    if ($('f-featured')) $('f-featured').checked = !!item.featured;
    item.image ? showPreview(item.image) : hidePreview();
    renderGallery();
    updatePrev(); clearStatus();
  }

  function showPreview(src) {
    const w = $('img-wrap'); const i = $('img-prev');
    if (i) i.src = src; if (w) w.style.display = 'block';
  }
  function hidePreview() {
    const w = $('img-wrap'); if (w) w.style.display = 'none';
  }
  function updatePrev() {
    const el = $('color-prev'); if (!el) return;
    el.style.background = `linear-gradient(135deg,${$('f-color')?.value||'#C8A96E'}55,${$('f-color')?.value||'#C8A96E'}22)`;
    el.textContent = $('f-emoji')?.value || '🎨';
  }
  function setStatus(msg, type = '') {
    const el = $('form-status'); if (!el) return;
    el.textContent = msg; el.className = 'form-status ' + type;
  }
  function clearStatus() { setStatus(''); }

  /* ── TOAST ─────────────────────────────────────────────── */
  let toastT;
  function toast(msg, ms) {
    const t = $('admin-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), ms || 3200);
  }

  /* ── UTILS ─────────────────────────────────────────────── */
  function bg(item) {
    return item.color
      ? `linear-gradient(135deg,${item.color}44,${item.color}22)`
      : '#EEEAE4';
  }
  function x(s) {
    return String(s || '').replace(/[&<>"']/g,
      c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  function setText(id, v) { const el = $(id); if (el) el.textContent = v; }
  function setVal(id, v)  { const el = $(id); if (el) el.value = v ?? ''; }
  function imgSize(b64) {
    const b = Math.round(b64.length * 3 / 4);
    return b > 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.round(b / 1024) + ' KB';
  }
})();