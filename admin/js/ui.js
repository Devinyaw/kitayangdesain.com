/* Small DOM helpers. Text always goes in as text, never as HTML. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && !['list', 'form', 'role'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const PATHS = {
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  'eye-off': 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 4l16 16',
  work: 'M4 7h16v12H4zM9 7V5h6v2', article: 'M6 4h9l4 4v12H6zM9 12h7M9 16h5', site: 'M3 5h18v14H3zM3 9h18', gallery: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  inbox: 'M4 5h16v14H4zM4 13h5l1 2h4l1-2h5', history: 'M12 7v5l3 2M4 12a8 8 0 1 0 3-6.2M4 4v4h4', account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1-4 4-5 7-5s6 1 7 5',
  up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', back: 'M14 6l-6 6 6 6', open: 'M8 7h9v9M17 7L7 17', close: 'M6 6l12 12M18 6L6 18',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z', play: 'M8 5l11 7-11 7z',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', out: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', `icon icon-${name}`); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]); svg.append(p);
  return svg;
}
export const button = (label, onclick, { kind = '', ...props } = {}) => h('button', { type: 'button', class: `btn ${kind}`, onclick, ...props }, label);
/* A password field with an eye that shows what was typed */
export function withEye(input) {
  const eye = iconButton('eye', 'Tampilkan password', () => {
    const shown = input.type === 'password', label = shown ? 'Sembunyikan password' : 'Tampilkan password';
    input.type = shown ? 'text' : 'password';
    eye.title = label; eye.setAttribute('aria-label', label); eye.replaceChildren(icon(shown ? 'eye-off' : 'eye'));
  });
  return h('div', { class: 'secret' }, input, eye);
}
export const iconButton = (name, label, onclick, props = {}) => h('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': label, onclick, ...props }, icon(name));

export function toast(text, { action, onaction, error, ms = 6000 } = {}) {
  const box = document.getElementById('toasts');
  const el = h('div', { class: `toast${error ? ' toast-error' : ''}` }, h('span', {}, text),
    action && button(action, () => { el.remove(); onaction(); }, { kind: 'btn-link' }),
    iconButton('close', 'Tutup', () => el.remove()));
  box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  if (!error) setTimeout(() => el.remove(), ms);
}

let count = 0;
export const uid = (p = 'f') => `${p}-${++count}`;

/* Dialog with its own heading; resolves when it closes */
export function dialog(title, body, actions, { wide, locked } = {}) {
  const id = uid('dlg');
  const el = h('dialog', { class: wide ? 'dialog dialog-wide' : 'dialog', 'aria-labelledby': id },
    h('h2', { id }, title), h('div', { class: 'dialog-body' }, body), h('div', { class: 'dialog-actions' }, actions));
  if (locked) el.addEventListener('cancel', (e) => e.preventDefault());
  el.addEventListener('close', () => el.remove());
  document.body.append(el);
  el.showModal();
  return el;
}
export const confirmDialog = (title, text, yes, { danger } = {}) => new Promise((resolve) => {
  let answer = false;
  const el = dialog(title, h('p', {}, text), [
    button('Batal', () => el.close()),
    button(yes, () => { answer = true; el.close(); }, { kind: danger ? 'btn-danger' : 'btn-primary' }),
  ]);
  el.addEventListener('close', () => resolve(answer));
});

const dt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const tm = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
export const date = (iso) => (iso && !Number.isNaN(Date.parse(iso)) ? dt.format(new Date(iso)) : 'Tanpa tanggal');
export const dateTime = (iso) => `${dt.format(new Date(iso))}, ${tm.format(new Date(iso))}`;

export function download(name, data) {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
