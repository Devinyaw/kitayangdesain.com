/* POST /api/rebuild: try again when the rebuild after a publish did not start */
import { handler, json } from './_lib/http.mjs';
import { requireAdmin } from './_lib/session.mjs';
import { rebuild } from './_lib/rebuild.mjs';

export default handler(['POST'], async (req) => { await requireAdmin(req); return json({ rebuild: await rebuild() }); });

export const config = { path: '/api/rebuild' };
