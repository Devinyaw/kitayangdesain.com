/* GET /api/history?type=blog → versions · GET /api/history?rev=12 → one version */
import { handler, json, HttpError } from './_lib/http.mjs';
import { requireAdmin } from './_lib/session.mjs';
import { TYPES, listRevisions, readRevision } from './_lib/store.mjs';

export default handler(['GET'], async (req) => {
  await requireAdmin(req);
  const q = new URL(req.url).searchParams;
  if (/^\d{1,9}$/.test(q.get('rev') || '')) return json(await readRevision(Number(q.get('rev'))));
  if (!TYPES.includes(q.get('type'))) throw new HttpError(400, 'Permintaan tidak valid.');
  return json({ versions: await listRevisions(q.get('type')) });
});

export const config = { path: '/api/history' };
