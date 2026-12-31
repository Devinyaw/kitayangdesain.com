/* Admin panel: sign in, navigation and publishing. */
import { h, button, icon, toast, dialog, confirmDialog, download, uid } from './ui.js';
import { api, onSignedOut } from './api.js';
import { state, onChange, changes, load, refresh, publish, setList, checkLive, rebuild } from './state.js';
import { problems, revert } from './draft.js';
import { KINDS, listPage, editPage, galleryPage, nameOf } from './forms.js';
import { inboxPage, historyPage, accountPage } from './pages.js';
import { swipePages } from './swipe.js';
import { captcha } from './captcha.js';

const app = document.getElementById('app');
const PAGES = [...Object.entries(KINDS).map(([type, k]) => ({ path: k.path, nav: k.nav, icon: k.icon, type })),
  { path: 'pesan', nav: 'Pesan', icon: 'inbox' }, { path: 'riwayat', nav: 'Riwayat', icon: 'history' }, { path: 'akun', nav: 'Akun', icon: 'account' }];

/* ── Sign in ── */
function signInForm(done, { again } = {}) {
  const user = h('input', { type: 'text', id: uid(), name: 'username', autocomplete: 'username', autocapitalize: 'none', required: true, value: state.user });
  const pass = h('input', { type: 'password', id: uid(), name: 'password', autocomplete: 'current-password', required: true });
  const show = h('input', { type: 'checkbox', onchange: () => { pass.type = show.checked ? 'text' : 'password'; } });
  const human = captcha(), error = h('p', { class: 'form-error', role: 'alert', hidden: true }), go = h('button', { type: 'submit', class: 'btn btn-primary btn-block' }, 'Masuk');
  return h('form', { class: 'stack', onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true; go.textContent = 'Memeriksa…'; error.hidden = true;
    let sent = false;
    try {
      const answer = await human.take(); sent = true;
      const r = await api('login', { method: 'POST', body: { username: user.value, password: pass.value, captcha: answer }, retry: false }); state.user = r.username; await done();
    } catch (err) {
      error.textContent = err.message; error.hidden = false;
      if (sent) human.again();
      if (err.status === 401) { pass.value = ''; pass.focus(); }
    }
    go.disabled = false; go.textContent = 'Masuk';
  } }, again && h('p', {}, 'Sesi Anda berakhir. Draf tetap tersimpan; masuk lagi untuk melanjutkan.'),
  h('div', { class: 'field' }, h('label', { htmlFor: user.id }, 'Nama pengguna'), user), h('div', { class: 'field' }, h('label', { htmlFor: pass.id }, 'Password'), pass),
  h('label', { class: 'check' }, show, h('span', {}, 'Tampilkan password')), human.el, error, go);
}
function signInPage() {
  document.body.classList.remove('has-changes', 'editing');
  app.replaceChildren(h('main', { class: 'signin' }, h('div', { class: 'signin-box' }, h('h1', {}, 'Kitayangdesain'), h('p', { class: 'lead' }, 'Masuk untuk mengelola isi situs.'), signInForm(start), h('a', { class: 'signin-back', href: '/' }, 'Kembali ke situs'))));
  app.querySelector('input').focus();
}
let asking = null;
let started = false;
onSignedOut(() => {
  if (!started) return Promise.resolve(false);
  return asking ||= new Promise((resolve) => {
    let ok = false;
    const el = dialog('Masuk lagi', signInForm(async () => { ok = true; el.close(); }, { again: true }), button('Nanti saja', () => el.close()));
    el.addEventListener('close', () => { asking = null; resolve(ok); });
  });
});

/* ── Frame ── */
let view = null, nav, bar, main, pager;
const phone = matchMedia('(max-width: 820px)'); // the same width as in admin.css
function frame() {
  nav = h('nav', { class: 'nav', 'aria-label': 'Menu admin' });
  main = h('main', { class: 'main', id: 'main', tabIndex: -1 });
  bar = h('div', { class: 'publish-bar' });
  app.replaceChildren(h('div', { class: 'frame' }, h('aside', { class: 'side' }, h('p', { class: 'brand' }, 'Kitayangdesain'), nav,
    h('div', { class: 'side-foot' }, h('a', { href: '/', target: '_blank', rel: 'noopener' }, icon('open'), h('span', {}, 'Lihat situs')), h('button', { type: 'button', onclick: signOut }, icon('out'), h('span', {}, 'Keluar')))), main, bar));
  const beside = (step) => PAGES[PAGES.indexOf(current().page) + step];
  let ready = {};
  pager = swipePages(main, {
    enabled: () => phone.matches && !current().id && !document.querySelector('dialog[open]'),
    peek: (step) => { const page = beside(step); return page ? (ready[page.path] ||= build(page)).el : null; },
    go: (step) => { const page = beside(step); history.replaceState(null, '', `#${page.path}`); const made = ready[page.path]; ready = {}; made.draw?.(); route({ made }); },
  });
}
async function signOut() {
  const n = changes().length;
  if (n && !await confirmDialog('Keluar sekarang?', `${n} perubahan belum diterbitkan. Draf tetap tersimpan di perangkat ini.`, 'Keluar')) return;
  try { await api('logout', { method: 'POST', body: {}, retry: false }); } catch (err) { toast(err.message, { error: true }); return; }
  started = false; state.live = null;
  signInPage();
}
const current = () => { const [path, ...id] = decodeURIComponent(location.hash.slice(1)).split('/'); return { page: PAGES.find((p) => p.path === path) || PAGES[0], id: id.join('/') }; };
function drawNav() {
  const { page } = current(), touched = new Set(changes().map((c) => c.type));
  nav.replaceChildren(...PAGES.map((p) => h('a', { href: `#${p.path}`, 'aria-current': p === page ? 'page' : null }, icon(p.icon), h('span', {}, p.nav),
    p.path === 'pesan' && state.unread > 0 && h('span', { class: 'nav-count', 'aria-label': `${state.unread} belum dibaca` }, String(state.unread)),
    touched.has(p.type) && h('span', { class: 'nav-dot', title: 'Ada perubahan yang belum diterbitkan' }))));
}
function drawBar() {
  const n = changes().length, live = state.live;
  const text = { building: 'Tersimpan. Situs sedang dibangun ulang, biasanya 1–2 menit.', done: 'Sudah tayang di situs.', late: 'Tersimpan di database, tetapi situs belum memuat versi terbaru.', failed: `Tersimpan di database, tetapi situs belum dibangun ulang. ${live?.error || ''}` }[live?.status];
  bar.replaceChildren(...[
    live && h('div', { class: `live live-${live.status}`, role: 'status' }, h('span', {}, text), live.status === 'done' && h('a', { href: '/', target: '_blank', rel: 'noopener' }, 'Lihat situs'),
      ['late', 'failed'].includes(live.status) && button('Bangun ulang situs', rebuild, { kind: 'btn-link' }), ['done', 'late', 'failed'].includes(live.status) && button('Tutup', () => { state.live = null; drawBar(); }, { kind: 'btn-link' })),
    n > 0 && h('div', { class: 'pending' }, h('span', {}, `${n} perubahan belum diterbitkan`), button('Tinjau dan terbitkan', review, { kind: 'btn-gold' })),
  ].filter(Boolean));
  document.body.classList.toggle('has-changes', bar.children.length > 0);
}
let shown = '';
const build = (page, id) => (page.type === 'gallery' ? galleryPage() : page.type ? (id ? editPage(page.type, id) : listPage(page.type))
  : page.path === 'pesan' ? inboxPage(drawNav) : page.path === 'riwayat' ? historyPage() : accountPage());
function route({ keep, made } = {}) {
  pager.reset();
  const { page, id } = current(), key = `${page.path}/${id}`;
  view = made || build(page, id);
  document.body.classList.toggle('editing', !!id);
  main.replaceChildren(oldDraftNotice() || '', view.el);
  document.title = `${main.querySelector('h1')?.textContent || page.nav} | Admin Kitayangdesain`;
  drawNav();
  if (!keep && shown && shown !== key) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  shown = key;
}

/* ── Review and publish ── */
const KIND = { added: 'Baru', changed: 'Diubah', removed: 'Dihapus', moved: 'Urutan' };
function review() {
  const list = h('div'), error = h('p', { class: 'form-error', role: 'alert', hidden: true });
  const cancel = button('Tutup', () => el.close());
  const go = button('Terbitkan ke situs', send, { kind: 'btn-primary' });
  const el = dialog('Yang akan diterbitkan', [list, error], [cancel, go], { wide: true });
  el.addEventListener('cancel', (e) => { if (cancel.disabled) e.preventDefault(); });
  function draw() {
    const all = changes();
    if (!all.length) { el.close(); return; }
    const issues = all.filter((c) => c.kind !== 'removed' && c.item).flatMap((c) => problems(c.type, c.item).map((text) => ({ ...c, text })));
    list.replaceChildren(
      state.conflicts.length ? h('div', { class: 'note note-warn' }, h('strong', {}, 'Diubah juga oleh orang lain'), h('p', {}, 'Pilih versi yang dipakai:'), h('ul', { class: 'plain' }, state.conflicts.map((c) => {
        const settle = () => { state.conflicts = state.conflicts.filter((x) => x !== c); };
        const mine = state.draft[c.type].find((i) => i.id === c.id);
        return h('li', {}, h('span', {}, nameOf(c.type, mine || c.theirs)), button('Versi saya', () => { settle(); setList(c.type, state.draft[c.type]); draw(); }),
          button(c.theirs ? 'Versi mereka' : 'Hapus, seperti mereka', () => { settle(); setList(c.type, c.theirs ? state.draft[c.type].map((i) => (i.id === c.id ? c.theirs : i)) : state.draft[c.type].filter((i) => i.id !== c.id)); draw(); }));
      }))) : '',
      issues.length ? h('div', { class: 'note note-bad' }, h('strong', {}, 'Lengkapi dulu'), h('ul', { class: 'plain' }, issues.map((c) => h('li', {}, h('span', {}, `${nameOf(c.type, c.item)}: ${c.text}`), h('a', { class: 'btn btn-link', href: `#${KINDS[c.type].path}/${c.id}`, onclick: () => el.close() }, 'Buka'))))) : '',
      ...Object.entries(KINDS).map(([type, k]) => { const mine = all.filter((c) => c.type === type); return mine.length ? h('div', { class: 'review-group' }, h('h3', {}, k.nav), h('ul', { class: 'plain' }, mine.map((c) => h('li', {}, h('span', { class: `badge badge-${c.kind}` }, KIND[c.kind]), h('span', {}, c.item ? nameOf(type, c.item) : `Urutan ${k.one} berubah`),
        button('Batalkan', () => { setList(type, revert(state.base, state.draft, c)); route({ keep: true }); draw(); }, { kind: 'btn-link' }))))) : ''; }));
    go.disabled = !!issues.length || !!state.conflicts.length;
  }
  async function send() {
    error.hidden = true; go.disabled = cancel.disabled = true; go.textContent = 'Menyimpan…'; list.inert = true;
    try {
      const r = await publish();
      el.close(); route({ keep: true });
      if (r.translateError) toast(`Terbit, tetapi versi Inggris belum diperbarui: ${r.translateError}.`, { error: true });
      else if (r.translated) toast(`Terbit. ${r.translated} teks diterjemahkan ke bahasa Inggris.`);
      return;
    } catch (err) {
      error.textContent = err.message; error.hidden = false;
      if (err.status === 409) {
        try { await refresh(); route({ keep: true }); error.textContent = 'Admin lain baru saja menerbitkan perubahan. Keduanya sudah digabung: periksa daftar ini, lalu terbitkan lagi.'; } catch (e) { error.textContent = e.message; }
      }
    }
    list.inert = false; cancel.disabled = false; go.textContent = 'Terbitkan ke situs'; draw();
  }
  draw();
}

/* Drafts left behind by the previous admin panel */
const OLD = { kyd_draft_pending: 'portfolio', kyd_blog_draft_pending: 'blog', kyd_gallery_draft_pending: 'gallery', kyd_websites_draft_pending: 'websites' };
const oldKeys = () => Object.keys(localStorage).filter((k) => /^kyd_/.test(k));
function oldDraftNotice() {
  if (!Object.keys(OLD).some((k) => localStorage.getItem(k))) return null;
  const el = h('div', { class: 'note note-warn' }, h('strong', {}, 'Ada draf dari panel admin lama'), h('p', {}, 'Perubahan itu belum pernah diterbitkan. Unduh dulu bila masih diperlukan.'), h('div', { class: 'actions' },
    button('Unduh draf lama', () => download('draf-admin-lama.json', Object.fromEntries(oldKeys().map((k) => { const v = localStorage.getItem(k); try { return [k, JSON.parse(v)]; } catch { return [k, v]; } })))),
    button('Hapus draf lama', async () => { if (await confirmDialog('Hapus draf lama?', 'Draf ini tidak bisa dikembalikan.', 'Hapus draf', { danger: true })) { oldKeys().forEach((k) => localStorage.removeItem(k)); el.remove(); } }, { kind: 'btn-quiet-danger' })));
  return el;
}

/* ── Start ── */
async function start() {
  await load();
  started = true;
  frame(); route(); drawBar();
  checkLive();
  countUnread();
  if (state.conflicts.length) toast('Sebagian draf Anda juga diubah orang lain. Pilih versinya saat meninjau.');
}
let counted = 0;
function countUnread() {
  counted = Date.now();
  api('messages', { retry: false }).then((r) => { state.unread = r.messages.filter((m) => !m.read).length; drawNav(); }).catch(() => {});
}
/* An installed app stays open for days: look for new messages when it comes back */
document.addEventListener('visibilitychange', () => { if (!document.hidden && started && Date.now() - counted > 60_000) countUnread(); });
onChange(() => { if (!started || !main) return; drawNav(); drawBar(); view?.draw?.(); });
addEventListener('hashchange', () => { if (started) route(); });
addEventListener('kyd-redraw', () => route({ keep: true }));
start().catch((err) => { if (err.status === 401) signInPage(); else app.replaceChildren(h('div', { class: 'boot' }, h('p', {}, err.message), button('Coba lagi', () => location.reload()))); });
