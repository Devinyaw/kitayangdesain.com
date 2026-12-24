/* A freshly uploaded image, until the next build has written it out as a file
   (preferStatic: the file always wins). */
import { readImage } from './_lib/store.mjs';

/* Made-up addresses must not keep the database busy */
const PER_MINUTE = 120;
let since = 0, asked = 0;
function busy() {
  if (Date.now() - since > 60_000) { since = Date.now(); asked = 0; }
  return ++asked > PER_MINUTE;
}

export default async (req) => {
  const name = new URL(req.url).pathname.split('/').pop();
  const valid = /^[a-f0-9]{16}\.(jpg|png|webp|gif)$/.test(name);
  if (valid && busy()) return new Response('Too many requests', { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
  const image = valid ? await readImage(name).catch(() => null) : null;
  if (!image) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(image.bytes, { headers: { 'Content-Type': image.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' } });
};

export const config = { path: '/assets/img/content/:name', preferStatic: true, method: 'GET' };
