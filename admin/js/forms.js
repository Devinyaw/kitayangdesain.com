/* Lists and edit forms for the four kinds of content. */
import { h, button, iconButton, icon, toast, uid, date, confirmDialog } from './ui.js';
import { uploadImage } from './api.js';
import { state, setList, setItem, statusOf } from './state.js';
import { hints, problems, revert } from './draft.js';
import { richEditor } from './editor.js';

const CATS = { branding: 'Branding & Identitas', digital: 'Desain Digital', print: 'Kemasan & Cetak', spatial: 'Spatial Branding', motion: 'Motion & Event', other: 'Lainnya' };
const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export const KINDS = {
  portfolio: { path: 'karya', nav: 'Karya', one: 'karya', icon: 'work', add: 'Tambah karya', name: (i) => i.title, sub: (i) => [i.client, CATS[i.category], i.year],
    blank: () => ({ id: newId('karya'), title: '', client: '', year: String(new Date().getFullYear()), category: 'branding', tags: [], description: '', result: '', image: null, gallery: [], color: '#C8A96E', featured: false }),
    view: (i) => (i.slug ? `/portfolio.html#${i.slug}` : ''), empty: 'Belum ada karya. Tambahkan proyek pertama yang ingin ditampilkan.' },
  blog: { path: 'artikel', nav: 'Artikel', one: 'artikel', icon: 'article', add: 'Tulis artikel', name: (i) => i.title, sub: (i) => [date(i.date), i.categoryLabel || CATS[i.category]],
    blank: () => ({ id: newId('artikel'), title: '', category: 'branding', categoryLabel: '', date: today(), excerpt: '', content: '', image: null, color: '#C8A96E', draft: true }),
    view: (i) => (i.slug && !i.draft ? `/blog/${i.slug}.html` : ''), empty: 'Belum ada artikel. Tulis yang pertama.' },
  websites: { path: 'website', nav: 'Website', one: 'website', icon: 'site', add: 'Tambah website', name: (i) => i.name, sub: (i) => [i.url?.replace(/^https?:\/\//, ''), i.year],
    blank: () => ({ id: newId('site'), name: '', url: 'https://', year: String(new Date().getFullYear()), tags: [], description: '', image: null }),
    view: (i) => i.url, empty: 'Belum ada website. Tambahkan yang pernah Anda buat.' },
  gallery: { path: 'galeri', nav: 'Galeri', one: 'foto', icon: 'gallery', name: (i) => i.alt || 'Foto tanpa keterangan', empty: 'Belum ada foto. Unggah foto studio atau proses kerja.' },
};
const nameOf = (type, i) => KINDS[type].name(i)?.trim() || `(${KINDS[type].one} tanpa nama)`;
export { nameOf };

/* ── Moving and deleting ── */
function move(type, id, to) {
  const list = [...state.draft[type]], from = list.findIndex((i) => i.id === id);
  if (from < 0 || to < 0 || to >= list.length || to === from) return;
  list.splice(to, 0, list.splice(from, 1)[0]);
  setList(type, list);
}
function remove(type, item) {
  const before = state.draft[type], at = before.findIndex((i) => i.id === item.id);
  setList(type, before.filter((i) => i.id !== item.id));
  toast(`${nameOf(type, item)} dihapus dari draf.`, { action: 'Urungkan', ms: 10_000, onaction: () => {
    const list = [...state.draft[type]];
    if (!list.some((i) => i.id === item.id)) { list.splice(at, 0, item); setList(type, list); }
  } });
}
/* Drag handle: works with mouse and touch; the arrow buttons do the same from the keyboard */
function draggable(row, handle, type, id, selector) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); handle.setPointerCapture(e.pointerId); row.classList.add('dragging');
    let over = null;
    const onmove = (ev) => {
      over?.classList.remove('drop');
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(selector);
      over = el && el !== row ? el : null;
      over?.classList.add('drop');
      if (ev.clientY < 90) scrollBy(0, -14); else if (ev.clientY > innerHeight - 90) scrollBy(0, 14);
    };
    const end = (ev) => {
      handle.removeEventListener('pointermove', onmove); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', end);
      row.classList.remove('dragging'); over?.classList.remove('drop');
      if (over && ev.type === 'pointerup') move(type, id, state.draft[type].findIndex((i) => i.id === over.dataset.id));
    };
    handle.addEventListener('pointermove', onmove); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  });
}
const arrows = (type, item, at, total) => {
  const go = (to, key) => () => { move(type, item.id, to); requestAnimationFrame(() => document.querySelector(`[data-id="${CSS.escape(item.id)}"] [data-move="${key}"]:not(:disabled)`)?.focus()); };
  return [iconButton('up', `Naikkan ${nameOf(type, item)}`, go(at - 1, 'up'), { disabled: at === 0, 'data-move': 'up' }),
    iconButton('down', `Turunkan ${nameOf(type, item)}`, go(at + 1, 'down'), { disabled: at === total - 1, 'data-move': 'down' })];
};
const thumb = (src, video) => (src ? h('img', { class: 'thumb', src, alt: '', loading: 'lazy' }) : h('span', { class: 'thumb thumb-empty' }, icon(video ? 'play' : 'gallery')));
const badge = (text, kind = '') => h('span', { class: `badge ${kind}` }, text);

/* ── Lists ── */
const search = {};
export function listPage(type) {
  const kind = KINDS[type], sortable = type !== 'blog';
  const holder = h('div');
  const field = h('input', { type: 'search', class: 'search', placeholder: `Cari ${kind.one}`, 'aria-label': `Cari ${kind.one}`, value: search[type] || '', oninput: () => { search[type] = field.value; draw(); } });
  function row(item, at, total, filtered) {
    const status = statusOf(type, item), bad = problems(type, item);
    const handle = sortable && !filtered && h('span', { class: 'grip', title: 'Seret untuk mengurutkan', 'aria-hidden': 'true' }, icon('grip'));
    const el = h('li', { class: 'row', 'data-id': item.id }, handle, thumb(item.image, item.video),
      h('div', { class: 'row-main' },
        h('a', { class: 'row-title', href: `#${kind.path}/${item.id}` }, nameOf(type, item)),
        h('p', { class: 'row-sub' }, kind.sub(item).filter(Boolean).join(', '))),
      h('p', { class: 'badges' }, status && badge(status, 'badge-change'), item.draft && badge('Draf, belum tayang', 'badge-draft'), item.video && badge('Video'), item.featured && badge('Unggulan'),
        bad.map((t) => badge(t, 'badge-bad')), hints(type, item).length > 0 && badge(hints(type, item).join(', ').replace(/, (.)/g, (_, c) => `, ${c.toLowerCase()}`), 'badge-hint')),
      h('div', { class: 'row-actions' }, sortable && !filtered && arrows(type, item, at, total), iconButton('trash', `Hapus ${nameOf(type, item)}`, () => remove(type, item))));
    if (handle) draggable(el, handle, type, item.id, '.row');
    return el;
  }
  function draw() {
    const q = (search[type] || '').trim().toLowerCase(), all = state.draft[type];
    let list = q ? all.filter((i) => JSON.stringify([kind.name(i), ...kind.sub(i), i.tags, i.description, i.excerpt]).toLowerCase().includes(q)) : [...all];
    if (type === 'blog') list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    holder.replaceChildren(list.length ? h('ul', { class: 'rows' }, list.map((i, n) => row(i, n, list.length, !!q)))
      : h('p', { class: 'empty' }, q ? `Tidak ada ${kind.one} yang cocok dengan "${search[type]}".` : kind.empty));
  }
  draw();
  const add = () => { const item = kind.blank(); setItem(type, item); location.hash = `${kind.path}/${item.id}`; };
  return { el: h('section', {}, h('header', { class: 'page-head' }, h('h1', {}, kind.nav), field, button([icon('plus'), kind.add], add, { kind: 'btn-primary' })), holder), draw };
}

/* ── Fields ── */
function field(label, control, { hint, wide } = {}) {
  const id = control.id || uid(); control.id = id;
  const note = hint && h('p', { class: 'hint', id: `${id}-hint` }, hint);
  if (note) control.setAttribute('aria-describedby', note.id);
  return h('div', { class: wide ? 'field field-wide' : 'field' }, h('label', { htmlFor: id }, label), control, note);
}
const options = (pairs, value) => pairs.map(([v, t]) => h('option', { value: v, selected: v === value }, t));

function filePicker(label, onfiles, { multiple } = {}) {
  const input = h('input', { type: 'file', accept: 'image/*', multiple, class: 'visually-hidden', id: uid(), onchange: () => { take([...input.files]); input.value = ''; } });
  const text = h('span', {}, label);
  const zone = h('label', { class: 'dropzone', htmlFor: input.id }, icon('plus'), text);
  async function take(files) {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;
    zone.classList.add('busy');
    const done = [];
    for (const [n, f] of images.entries()) {
      text.textContent = images.length > 1 ? `Mengunggah ${n + 1} dari ${images.length}…` : 'Mengunggah…';
      try { done.push({ path: await uploadImage(f), name: f.name }); } catch (err) { toast(err.message, { error: true }); }
    }
    zone.classList.remove('busy'); text.textContent = label;
    if (done.length) onfiles(done);
  }
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); take([...e.dataTransfer.files]); });
  return h('div', { class: 'picker' }, input, zone);
}

/* One image, or an ordered set whose first image is the cover */
function imagesField(label, get, set, { many, hint } = {}) {
  const box = h('div', { class: 'images' });
  function draw() {
    const list = get();
    box.replaceChildren(...list.map((src, n) => h('figure', { class: 'image' }, h('img', { src, alt: '' }),
      h('figcaption', {}, many && h('span', {}, n === 0 ? 'Sampul' : `Gambar ${n + 1}`),
        many && n > 0 && iconButton('star', 'Jadikan sampul', () => { set([src, ...list.filter((_, i) => i !== n)]); draw(); }),
        many && n > 1 && iconButton('up', 'Majukan gambar', () => { const x = [...list]; [x[n - 1], x[n]] = [x[n], x[n - 1]]; set(x); draw(); }),
        iconButton('trash', 'Hapus gambar', () => { set(list.filter((_, i) => i !== n)); draw(); })))),
    filePicker(many ? 'Tambah gambar' : list.length ? 'Ganti gambar' : 'Pilih atau seret gambar', (files) => { const p = files.map((f) => f.path); set(many ? [...list, ...p] : [p[0]]); draw(); }, { multiple: many }));
  }
  draw();
  return h('div', { class: 'field field-wide' }, h('p', { class: 'label' }, label), box, hint && h('p', { class: 'hint' }, hint));
}

/* ── Edit page ── */
export function editPage(type, id) {
  const kind = KINDS[type];
  let item = state.draft[type].find((i) => i.id === id);
  if (!item) return { el: h('section', {}, h('p', { class: 'empty' }, `${kind.nav} ini sudah tidak ada. `, h('a', { href: `#${kind.path}` }, `Kembali ke daftar ${kind.one}`))) };
  const status = h('span', { class: 'saved', role: 'status' });
  const issues = h('ul', { class: 'issues' });
  const undo = button('Batalkan perubahan', async () => {
    const isNew = statusOf(type, item) === 'Baru';
    if (!await confirmDialog('Batalkan perubahan?', isNew ? `${kind.nav} baru ini akan dihapus dari draf.` : 'Isinya kembali seperti yang tersimpan di database.', 'Batalkan perubahan', { danger: true })) return;
    setList(type, revert(state.base, state.draft, { type, id, kind: isNew ? 'added' : 'changed' }));
    if (isNew) location.hash = kind.path; else dispatchEvent(new Event('kyd-redraw'));
  });
  const heading = h('h1', {}, nameOf(type, item));
  function sync() {
    const s = statusOf(type, item);
    status.textContent = s ? 'Tersimpan sebagai draf, belum diterbitkan' : 'Sama dengan yang sudah diterbitkan';
    undo.hidden = !s;
    heading.textContent = nameOf(type, item);
    issues.replaceChildren(...problems(type, item).map((t) => h('li', {}, t)));
  }
  const update = (patch) => { item = { ...state.draft[type].find((i) => i.id === id) || item, ...patch }; setItem(type, item); sync(); };

  /* Text typed by hand in English is kept; otherwise it is translated when published */
  const setEnglish = (f, v) => { const marks = { ...item._i18n }; delete marks[f]; update({ [`${f}_en`]: v, _i18n: marks }); };
  const input = (f, label, { area, hint, wide, max, type: t = 'text', en, ...rest } = {}) => {
    const key = en ? `${f}_en` : f, value = item[key] ?? '';
    const el = h(area ? 'textarea' : 'input', { ...(area ? { rows: area } : { type: t }), value, maxLength: max, ...rest,
      oninput: () => (en ? setEnglish(f, el.value) : update({ [f]: el.value })) });
    return field(label, el, { hint, wide: wide || !!area });
  };
  const tagsInput = (label, en) => {
    const f = en ? 'tags_en' : 'tags';
    const el = h('input', { type: 'text', value: (item[f] || []).join(', '), oninput: () => { const v = el.value.split(',').map((x) => x.trim()).filter(Boolean); if (en) setEnglish('tags', v); else update({ tags: v }); } });
    return field(label, el, { wide: true, hint: 'Pisahkan dengan koma.' });
  };
  const check = (f, label, hint) => { const el = h('input', { type: 'checkbox', checked: !!item[f], onchange: () => update({ [f]: el.checked }) }); return h('div', { class: 'field field-wide' }, h('label', { class: 'check' }, el, h('span', {}, label, h('small', {}, hint)))); };
  const color = () => { const el = h('input', { type: 'color', value: item.color || '#C8A96E', oninput: () => update({ color: el.value }) }); return field('Warna latar', el, { hint: 'Terlihat di belakang gambar dan saat gambar kosong.' }); };
  const slug = (prefix) => input('slug', 'Alamat halaman', { hint: `Dibuat otomatis dari judul bila kosong. Mengubahnya membuat tautan lama ke ${prefix} ini tidak berfungsi.`, wide: true, pattern: '[a-z0-9-]*' });
  const english = (...fields) => h('details', { class: 'more' }, h('summary', {}, 'Versi Inggris'), h('p', { class: 'hint' }, 'Diterjemahkan otomatis saat diterbitkan. Teks yang Anda tulis di sini dipakai apa adanya; kosongkan untuk menerjemahkan ulang.'), h('div', { class: 'grid' }, fields));
  const advanced = (...fields) => h('details', { class: 'more' }, h('summary', {}, 'Pengaturan lain'), h('div', { class: 'grid' }, fields));
  const oneImage = (hint) => imagesField('Gambar', () => (item.image ? [item.image] : []), ([src]) => update({ image: src || null }), { hint });

  const forms = {
    portfolio: () => [h('div', { class: 'grid' },
      input('title', 'Nama karya', { wide: true, max: 140 }), input('client', 'Klien', { max: 120 }), input('year', 'Tahun', { max: 9, inputMode: 'numeric' }),
      field('Kategori', (() => { const s = h('select', { onchange: () => update({ category: s.value }) }, options(Object.entries(CATS), item.category)); return s; })()), color(),
      imagesField('Gambar', () => [item.image, ...(item.gallery || []).map((g) => g.image)].filter(Boolean), ([cover, ...rest]) => update({ image: cover || null, gallery: rest.map((image) => ({ image })) }), { many: true, hint: 'Gambar pertama menjadi sampul. Tekan bintang untuk menjadikan gambar lain sampul.' }),
      input('video', 'Video', { wide: true, max: 300, hint: 'Boleh kosong. Tempel tautan video dari Google Drive, YouTube, atau Vimeo. Di Drive: Bagikan > Siapa saja yang memiliki link > Salin link. Karya dengan video tampil di bagian Video.' }),
      input('description', 'Deskripsi', { area: 6, max: 3000, hint: 'Apa masalah klien dan apa yang Anda rancang.' }), input('result', 'Hasil', { area: 3, max: 1500, hint: 'Boleh kosong. Isi bila ada dampak yang bisa disebutkan.' }), tagsInput('Tag'),
      check('featured', 'Karya unggulan', 'Didahulukan di beranda.')),
    english(input('title', 'Nama', { en: true, wide: true }), input('description', 'Deskripsi', { en: true, area: 5 }), input('result', 'Hasil', { en: true, area: 3 }), tagsInput('Tag', true)), advanced(slug('karya'))],

    blog: () => {
      const cats = Object.entries({ ...CATS, other: 'Bisnis Kreatif' });
      return [h('div', { class: 'grid' }, input('title', 'Judul', { wide: true, max: 200 }), input('excerpt', 'Ringkasan', { area: 3, max: 500, hint: 'Satu atau dua kalimat. Tampil di daftar artikel dan hasil pencarian Google.' }),
        h('div', { class: 'field field-wide' }, h('p', { class: 'label' }, 'Isi artikel'), richEditor({ value: item.content, label: 'Isi artikel', onchange: (content) => update({ content }) })),
        oneImage('Sampul artikel, sebaiknya mendatar 16:9.'), input('date', 'Tanggal', { type: 'date' }),
        field('Kategori', (() => { const s = h('select', { onchange: () => update({ category: s.value }) }, options(cats, item.category)); return s; })()),
        input('categoryLabel', 'Label kategori', { max: 40, hint: 'Nama yang terlihat pembaca, misalnya "Tipografi".' }), check('draft', 'Simpan sebagai draf', 'Tersimpan di database, tetapi tidak tampil di situs.')),
      english(input('title', 'Judul', { en: true, wide: true }), input('excerpt', 'Ringkasan', { en: true, area: 3 }), input('categoryLabel', 'Label kategori', { en: true }),
        h('div', { class: 'field field-wide' }, h('p', { class: 'label' }, 'Isi artikel'), richEditor({ value: item.content_en, label: 'Isi artikel bahasa Inggris', onchange: (v) => setEnglish('content', v) }))), advanced(color(), slug('artikel'))];
    },
    websites: () => [h('div', { class: 'grid' }, input('name', 'Nama website', { max: 100 }), input('year', 'Tahun', { max: 9, inputMode: 'numeric' }), input('url', 'Alamat', { type: 'url', wide: true }),
      oneImage('Tangkapan layar halaman depan.'), input('description', 'Deskripsi', { area: 4, max: 800 }), tagsInput('Tag')), english(input('description', 'Deskripsi', { en: true, area: 4 }), tagsInput('Tag', true))],
  };
  const view = kind.view(item);
  const el = h('section', { class: 'edit' },
    h('header', { class: 'edit-head' }, h('a', { class: 'back', href: `#${kind.path}` }, icon('back'), kind.nav), heading,
      h('div', { class: 'edit-state' }, status, undo, view && h('a', { class: 'btn', href: view, target: '_blank', rel: 'noopener' }, 'Lihat di situs', icon('open')))),
    issues, forms[type](),
    h('footer', { class: 'edit-foot' }, h('a', { class: 'btn btn-primary', href: `#${kind.path}` }, 'Selesai'), button(`Hapus ${kind.one}`, () => { remove(type, item); location.hash = kind.path; }, { kind: 'btn-quiet-danger' })));
  sync();
  return { el };
}

/* ── Gallery ── */
export function galleryPage() {
  const holder = h('div');
  const type = 'gallery';
  const picker = filePicker('Tambah foto', (files) => setList(type, [...files.map((f) => ({ id: newId('gal'), image: f.path, alt: f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').slice(0, 200) })), ...state.draft.gallery]), { multiple: true });
  let typing = false;
  function draw() {
    if (typing || holder.querySelector('input:focus')) return; // never pull a field from under the cursor
    const list = state.draft.gallery;
    holder.replaceChildren(list.length ? h('ul', { class: 'photos' }, list.map((item, n) => {
      const alt = h('input', { type: 'text', value: item.alt || '', maxLength: 200, placeholder: 'Keterangan foto', 'aria-label': `Keterangan foto ${n + 1}`,
        oninput: () => { typing = true; setItem(type, { ...state.draft.gallery.find((i) => i.id === item.id), alt: alt.value }); typing = false; } });
      const handle = h('span', { class: 'grip', title: 'Seret untuk mengurutkan', 'aria-hidden': 'true' }, icon('grip'));
      const el = h('li', { class: 'photo', 'data-id': item.id }, h('img', { src: item.image, alt: item.alt || '', loading: 'lazy' }), alt,
        h('div', { class: 'photo-actions' }, handle, arrows(type, item, n, list.length), statusOf(type, item) && badge(statusOf(type, item), 'badge-change'), h('span', { class: 'spacer' }), iconButton('trash', `Hapus foto ${n + 1}`, () => remove(type, item))));
      draggable(el, handle, type, item.id, '.photo');
      return el;
    })) : h('p', { class: 'empty' }, KINDS.gallery.empty));
  }
  draw();
  return { el: h('section', {}, h('header', { class: 'page-head' }, h('h1', {}, 'Galeri')), h('p', { class: 'lead' }, 'Keterangan foto dibacakan untuk pengunjung yang memakai pembaca layar.'), picker, holder), draw };
}
