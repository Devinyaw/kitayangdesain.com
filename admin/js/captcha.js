/* The Cloudflare Turnstile box in the sign-in form. The server says whether it
   is on (GET /api/login) and checks the answer itself. */
import { h } from './ui.js';
import { api } from './api.js';

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;
const script = () => loading ||= new Promise((resolve, reject) => {
  const el = h('script', { src: SRC, async: true });
  el.onload = () => resolve(window.turnstile);
  el.onerror = () => { loading = null; el.remove(); reject(new Error('blocked')); };
  document.head.append(el);
});

export function captcha() {
  const box = h('div'), note = h('p', { class: 'hint', role: 'status' }), el = h('div', { class: 'captcha', hidden: true }, box, note);
  let on = null, token = '', id = null, ts = null, starting = null; // on: null = not known yet
  const FAILED = 'Pemeriksaan keamanan tidak bisa dimuat. Periksa internet atau matikan pemblokir iklan, lalu tekan Masuk lagi.';

  async function begin() {
    const { captcha: key } = await api('login', { retry: false });
    on = !!key;
    if (!on) return;
    el.hidden = false; note.textContent = 'Memuat pemeriksaan keamanan…';
    try { ts = await script(); } catch { note.textContent = ''; throw new Error(FAILED); }
    note.textContent = '';
    id = ts.render(box, {
      sitekey: key, action: 'login', language: 'id', theme: 'light', size: 'flexible',
      callback: (t) => { token = t; note.textContent = ''; },
      'expired-callback': () => { token = ''; },
      'error-callback': () => { token = ''; note.textContent = 'Pemeriksaan keamanan gagal. Muat ulang halaman, lalu coba lagi.'; return true; },
    });
  }
  const start = () => starting ||= begin().catch((err) => { starting = null; throw err; });
  start().catch((err) => { if (on) note.textContent = err.message; });

  return {
    el,
    /* The answer to send along; each one works once */
    async take() {
      await start();
      if (!on) return undefined;
      if (!token) throw new Error('Selesaikan pemeriksaan keamanan dulu, lalu tekan Masuk lagi.');
      const t = token; token = '';
      return t;
    },
    again() { if (id !== null) { token = ''; ts.reset(id); } },
  };
}
