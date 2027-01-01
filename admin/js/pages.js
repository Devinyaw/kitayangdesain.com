/* Inbox, history and account. */
import { h, withEye, button, icon, toast, date, dateTime, dialog, confirmDialog, download, uid } from './ui.js';
import { api } from './api.js';
import { state, setList } from './state.js';
import { TYPES } from './draft.js';
import { KINDS } from './forms.js';
import { installCard } from './install.js';

const failed = (holder, retry) => (err) => holder.replaceChildren(h('p', { class: 'empty' }, `${err.message} `, button('Coba lagi', retry, { kind: 'btn-link' })));

/* ── Inbox ── */
export function inboxPage(redrawNav) {
  const holder = h('div', {}, h('p', { class: 'empty' }, 'Memuat pesan…'));
  let list = [];
  const wa = (n) => { const d = n.replace(/\D/g, '').replace(/^0/, '62'); return d.length > 8 ? `https://wa.me/${d}` : ''; };
  const sync = () => { state.unread = list.filter((m) => !m.read).length; redrawNav(); };
  const mark = async (m, read) => { await api('messages', { method: 'PATCH', body: { id: m.id, read } }); m.read = read; sync(); };
  function message(m) {
    const subject = encodeURIComponent(m.lang === 'en' ? `Your enquiry: ${m.service}` : `Pertanyaan Anda: ${m.service}`);
    const el = h('details', { class: `message${m.read ? '' : ' unread'}` },
      h('summary', {}, h('span', { class: 'message-name' }, m.name, !m.read && h('span', { class: 'badge badge-change' }, 'Baru')), h('span', { class: 'message-service' }, m.service), h('time', { dateTime: m.at }, dateTime(m.at))),
      h('div', { class: 'message-body' }, h('p', { class: 'message-text' }, m.message),
        h('dl', {}, [['Email', m.email], ['WhatsApp', m.whatsapp], ['Perusahaan', m.company]].filter(([, v]) => v).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
        h('div', { class: 'message-actions' }, h('a', { class: 'btn btn-primary', href: `mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${subject}` }, 'Balas email'),
          m.whatsapp && wa(m.whatsapp) && h('a', { class: 'btn', href: wa(m.whatsapp), target: '_blank', rel: 'noopener' }, 'Balas WhatsApp'),
          button('Tandai belum dibaca', () => mark(m, false).then(draw).catch((e) => toast(e.message, { error: true }))),
          button('Hapus', async () => {
            if (!await confirmDialog('Hapus pesan ini?', `Pesan dari ${m.name} dihapus permanen.`, 'Hapus pesan', { danger: true })) return;
            try { await api('messages', { method: 'DELETE', body: { id: m.id } }); list = list.filter((x) => x !== m); sync(); draw(); } catch (e) { toast(e.message, { error: true }); }
          }, { kind: 'btn-quiet-danger' }))));
    el.addEventListener('toggle', () => { if (el.open && !m.read) mark(m, true).then(() => { el.classList.remove('unread'); el.querySelector('.badge')?.remove(); }).catch(() => {}); });
    return el;
  }
  const draw = () => holder.replaceChildren(list.length ? h('div', { class: 'messages' }, list.map(message)) : h('p', { class: 'empty' }, 'Belum ada pesan. Pesan dari formulir di halaman Kolaborasi akan muncul di sini.'));
  const load = () => api('messages').then((r) => { list = r.messages; sync(); draw(); }).catch((e) => failed(holder, load)(e));
  load();
  return { el: h('section', {}, h('header', { class: 'page-head' }, h('h1', {}, 'Pesan')), holder) };
}

/* ── History ── */
export function historyPage() {
  let type = 'portfolio';
  const holder = h('div');
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Jenis konten' }, TYPES.map((t) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(t === type), onclick: (e) => {
    type = t; for (const b of tabs.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); load();
  } }, KINDS[t].nav)));
  async function restore(v) {
    try {
      const r = await api(`history?rev=${v.rev}`);
      setList(r.type, r.items);
      toast(`Versi ${dateTime(v.at)} dimuat ke draf. Tinjau, lalu terbitkan.`);
    } catch (e) { toast(e.message, { error: true }); }
  }
  async function load() {
    const t = type;
    holder.replaceChildren(h('p', { class: 'empty' }, 'Memuat riwayat…'));
    try {
      const { versions } = await api(`history?type=${t}`);
      if (t !== type) return;
      holder.replaceChildren(versions.length ? h('ol', { class: 'versions' }, versions.map((v, n) => h('li', {}, h('div', {}, h('strong', {}, dateTime(v.at)), h('span', {}, `oleh ${v.author || 'tidak diketahui'}, ${v.count} ${KINDS[t].one}`)),
        n === 0 ? h('span', { class: 'badge' }, 'Terbaru') : button('Muat ke draf', () => restore(v))))) : h('p', { class: 'empty' }, 'Belum ada riwayat.'));
    } catch (e) { failed(holder, load)(e); }
  }
  const file = h('input', { type: 'file', accept: 'application/json', class: 'visually-hidden', id: uid(), onchange: async () => {
    try {
      const data = JSON.parse(await file.files[0].text()), found = TYPES.filter((t) => Array.isArray(data[t]) && data[t].every((i) => i && typeof i === 'object' && i.id));
      if (!found.length) throw new Error();
      for (const t of found) setList(t, data[t]);
      toast(`Cadangan dimuat ke draf: ${found.map((t) => KINDS[t].nav).join(', ')}. Tinjau, lalu terbitkan.`);
    } catch { toast('Berkas ini bukan cadangan dari panel admin.', { error: true }); }
    file.value = '';
  } });
  load();
  return { el: h('section', {}, h('header', { class: 'page-head' }, h('h1', {}, 'Riwayat')), h('p', { class: 'lead' }, 'Setiap kali diterbitkan, versi lengkapnya disimpan: semua versi 14 hari terakhir, dan paling sedikit 60 versi. Memuat versi lama hanya mengubah draf Anda, situs belum berubah.'), tabs, holder,
    h('div', { class: 'card' }, h('h2', {}, 'Cadangan'), h('p', {}, 'Unduh semua konten yang sudah diterbitkan sebagai satu berkas. Gambar tetap tersimpan di database.'),
      h('div', { class: 'actions' }, button('Unduh cadangan', () => download(`kitayangdesain-${new Date().toISOString().slice(0, 10)}.json`, state.base)), file, h('label', { class: 'btn', htmlFor: file.id }, 'Muat cadangan')))) };
}

/* ── Account ── */
const password = (label, autocomplete, hint) => { const id = uid(); const el = h('input', { type: 'password', id, autocomplete, required: true }); return { el, field: h('div', { class: 'field' }, h('label', { htmlFor: id }, label), withEye(el), hint && h('p', { class: 'hint' }, hint)) }; };
function form(fields, label, submit) {
  const error = h('p', { class: 'form-error', role: 'alert', hidden: true }), go = h('button', { type: 'submit', class: 'btn btn-primary' }, label);
  return h('form', { class: 'stack', onsubmit: async (e) => {
    e.preventDefault(); error.hidden = true; go.disabled = true;
    try { await submit(e.target); } catch (err) { error.textContent = err.message; error.hidden = false; }
    go.disabled = false;
  } }, fields, error, h('div', {}, go));
}
export function accountPage() {
  const holder = h('div', { class: 'cards' }, h('p', { class: 'empty' }, 'Memuat akun…'));
  const act = async (body) => draw(await api('account', { method: 'POST', body }));
  function askRemove(name) {
    const mine = password('Password Anda', 'current-password');
    const dlg = dialog(`Hapus akun ${name}?`, [h('p', {}, 'Akun ini langsung keluar dan tidak bisa masuk lagi.'), form(mine.field, 'Hapus akun', async () => { await act({ action: 'remove', username: name, current: mine.el.value }); dlg.close(); toast(`Akun ${name} dihapus.`); })], button('Batal', () => dlg.close()));
  }
  function draw({ username, admins }) {
    const now = password('Password saat ini', 'current-password'), next = password('Password baru', 'new-password', 'Minimal 12 karakter.'), again = password('Ulangi password baru', 'new-password');
    const uName = h('input', { type: 'text', id: uid(), autocomplete: 'off', autocapitalize: 'none', required: true }), first = password('Password awal', 'new-password', 'Minimal 12 karakter. Bisa diganti pemiliknya nanti.'), mine = password('Password Anda', 'current-password');
    holder.replaceChildren(
      h('div', { class: 'card' }, h('h2', {}, 'Ganti password'), h('p', {}, `Anda masuk sebagai ${username}. Mengganti password mengeluarkan perangkat lain.`), form([now.field, next.field, again.field], 'Ganti password', async () => {
        if (next.el.value !== again.el.value) throw new Error('Kedua password baru tidak sama.');
        await act({ action: 'password', current: now.el.value, password: next.el.value }); toast('Password diganti.');
      })),
      h('div', { class: 'card' }, h('h2', {}, 'Admin'), h('ul', { class: 'admins' }, admins.map((a) => h('li', {}, h('div', {}, h('strong', {}, a.username), h('span', {}, `sejak ${date(a.at)}`)), a.username === username ? h('span', { class: 'badge' }, 'Anda') : button('Hapus', () => askRemove(a.username), { kind: 'btn-quiet-danger' })))),
        h('details', { class: 'more' }, h('summary', {}, 'Tambah admin'), form([h('div', { class: 'field' }, h('label', { htmlFor: uName.id }, 'Nama pengguna'), uName), first.field, mine.field], 'Tambah admin', async () => {
          const name = uName.value.trim().toLowerCase();
          await act({ action: 'add', username: name, password: first.el.value, current: mine.el.value }); toast(`Akun ${name} dibuat.`);
        }))));
  }
  const load = () => api('account').then(draw).catch((e) => failed(holder, load)(e));
  load();
  return { el: h('section', {}, h('header', { class: 'page-head' }, h('h1', {}, 'Akun')), installCard(), holder) };
}
