/* GET /api/content → everything the admin panel edits, from the database */
import { handler, json } from './_lib/http.mjs';
import { requireAdmin } from './_lib/session.mjs';
import { readContent } from './_lib/store.mjs';

export default handler(['GET'], async (req) => {
  const { username } = await requireAdmin(req);
  return json({ username, content: await readContent() });
});

export const config = { path: '/api/content' };
