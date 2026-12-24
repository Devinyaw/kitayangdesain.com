/* POST /api/upload { data: base64 } → { path } */
import { createHash } from 'node:crypto';
import { handler, json, readJson, HttpError } from './_lib/http.mjs';
import { requireAdmin } from './_lib/session.mjs';
import { saveImage } from './_lib/store.mjs';
import { imageExt, MIME } from './_lib/validate.mjs';

const MAX = 4 * 1024 * 1024;

export default handler(['POST'], async (req) => {
  await requireAdmin(req);
  const { data } = await readJson(req, Math.ceil(MAX * 1.4));
  if (typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new HttpError(400, 'Gambar tidak valid.');
  const buf = Buffer.from(data, 'base64');
  if (buf.length > MAX) throw new HttpError(413, 'Gambar terlalu besar (maks. 4 MB).');
  const ext = imageExt(buf);
  if (!ext) throw new HttpError(415, 'Format gambar tidak didukung. Pakai JPG, PNG, WebP, atau GIF.');
  const name = `${createHash('sha1').update(buf).digest('hex').slice(0, 16)}.${ext}`;
  await saveImage(name, MIME[ext], buf);
  return json({ path: `/assets/img/content/${name}` });
});

export const config = { path: '/api/upload' };
