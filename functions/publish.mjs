/* POST /api/publish { changes: {type: items}, base: {type: rev} }
   Validate → translate → save in one transaction → rebuild the public pages. */
import { handler, json, readJson, HttpError } from './_lib/http.mjs';
import { requireAdmin } from './_lib/session.mjs';
import { TYPES, saveContent } from './_lib/store.mjs';
import { validateItems } from './_lib/validate.mjs';
import { translateItems } from './_lib/translate.mjs';
import { rebuild } from './_lib/rebuild.mjs';

export default handler(['POST'], async (req) => {
  const admin = await requireAdmin(req);
  const { changes, base } = await readJson(req, 5 * 1024 * 1024);
  const types = Object.keys(changes || {});
  if (!types.length || types.some((t) => !TYPES.includes(t)) || !base || typeof base !== 'object') throw new HttpError(400, 'Permintaan tidak valid.');

  const data = Object.fromEntries(types.map((t) => [t, validateItems(t, changes[t])]));
  let translated = 0, translateError = '';
  await Promise.all(types.map(async (t) => {
    const r = await translateItems(t, data[t].filter((i) => !i.draft));
    translated += r.translated || 0;
    if (r.error) translateError = r.error;
  }));
  if (translated) for (const t of types) data[t] = validateItems(t, data[t]); // machine output is cleaned too

  const revs = await saveContent(data, base, admin.username);
  return json({
    content: Object.fromEntries(types.map((t) => [t, { rev: revs[t], data: data[t] }])),
    translated, translateError, rebuild: await rebuild(),
  });
});

export const config = { path: '/api/publish' };
