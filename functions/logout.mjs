import { handler, json } from './_lib/http.mjs';
import { endSession } from './_lib/session.mjs';

export default handler(['POST'], async (req) => json({ ok: true }, 200, { 'Set-Cookie': await endSession(req) }));

export const config = { path: '/api/logout' };
