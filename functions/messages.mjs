/* Admin inbox: GET → list · PATCH { id, read } · DELETE { id } */
import { handler, json, readJson, HttpError } from './_lib/http.mjs';
import { rows } from './_lib/db.mjs';
import { requireAdmin } from './_lib/session.mjs';

export default handler(['GET', 'PATCH', 'DELETE'], async (req) => {
  await requireAdmin(req);
  if (req.method === 'GET') {
    return json({ messages: await rows('select id::int as id, name, email, company, whatsapp, service, message, lang, read, created_at as at from messages order by id desc limit 300') });
  }
  const { id, read } = await readJson(req, 4096);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Permintaan tidak valid.');
  if (req.method === 'DELETE') await rows('delete from messages where id = $1', [id]);
  else await rows('update messages set read = $2 where id = $1', [id, !!read]);
  return json({ ok: true });
});

export const config = { path: '/api/messages' };
