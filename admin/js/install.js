/* The admin as an app on the home screen. */
import { h, button } from './ui.js';

let ask = null; // Android and desktop Chrome hand over their install question
const cards = new Set();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; cards.forEach((draw) => draw()); });
addEventListener('appinstalled', () => { ask = null; cards.forEach((draw) => draw()); });

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function installCard() {
  const el = h('div', { class: 'card install' });
  const draw = () => {
    el.hidden = installed() || !(ask || apple);
    el.replaceChildren(h('h2', {}, 'Pasang di layar utama'), h('p', {}, 'Buka admin seperti aplikasi, tanpa bilah browser.'),
      ask ? h('div', {}, button('Pasang aplikasi', async () => { const e = ask; ask = null; await e.prompt(); draw(); }, { kind: 'btn-primary' }))
        : h('ol', { class: 'steps' }, h('li', {}, 'Buka halaman ini di Safari, lalu ketuk tombol Bagikan.'), h('li', {}, 'Pilih Tambah ke Layar Utama.'), h('li', {}, 'Ketuk Tambah.')));
  };
  cards.clear(); cards.add(draw); draw();
  return el;
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin/sw.js').catch((err) => console.error(err));
