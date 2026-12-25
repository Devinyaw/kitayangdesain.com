/* Keeps a copy of the admin's own files, so the installed app still opens and can
   say so when there is no connection. The network always goes first: a new version
   is never held back. Content and sign-in (/api/) are never stored. */
const CACHE = 'kyd-admin';
const ours = (url) => url.origin === location.origin && (url.pathname.startsWith('/admin/') || url.pathname.startsWith('/assets/fonts/'));

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !ours(new URL(e.request.url))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.status === 200) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      const kept = await cache.match(e.request, { ignoreSearch: true });
      if (kept) return kept;
      throw err;
    }
  })());
});
