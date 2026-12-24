/* Admin sessions live in the database: the browser only holds a random token
   in an HttpOnly cookie, the database only its hash. Signing out, changing the
   password or removing an admin ends a session at once. */
import { createHash, randomBytes } from 'node:crypto';
import { rows } from './db.mjs';
import { HttpError } from './http.mjs';

export const SESSION_HOURS = 8;
const COOKIE = '__Host-kyd_session', DEVICE = '__Host-kyd_device';
const TOKEN = /^[\w-]{43}$/; // anything else is refused without asking the database
const FLAGS = 'Path=/; HttpOnly; Secure; SameSite=Strict';
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function tokenOf(req, name = COOKIE) {
  const pair = (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  const token = pair ? pair.slice(name.length + 1) : '';
  return TOKEN.test(token) ? token : '';
}

/* A browser that signed in before keeps a device cookie. It does not sign
   anyone in: it only lets the owner try a password while guesses from
   elsewhere have locked the account. */
export async function knownDevice(req, username) {
  const token = tokenOf(req, DEVICE);
  return !!token && (await rows('select 1 from devices d join admins a on a.id = d.admin_id where d.token_hash = $1 and a.username = $2', [sha256(token), username])).length > 0;
}
export async function rememberDevice(adminId) {
  const token = randomBytes(32).toString('base64url');
  await rows("delete from devices where created_at < now() - interval '1 year'");
  await rows('insert into devices (token_hash, admin_id) values ($1, $2)', [sha256(token), adminId]);
  return `${DEVICE}=${token}; Max-Age=${365 * 86400}; ${FLAGS}`;
}

export async function startSession(adminId) {
  const token = randomBytes(32).toString('base64url');
  await rows('delete from sessions where expires_at < now()');
  await rows("delete from login_attempts where last_at < now() - interval '1 day'");
  await rows("insert into sessions (token_hash, admin_id, expires_at) values ($1, $2, now() + $3 * interval '1 hour')", [sha256(token), adminId, SESSION_HOURS]);
  return `${COOKIE}=${token}; Max-Age=${SESSION_HOURS * 3600}; ${FLAGS}`;
}

export async function endSession(req) {
  const token = tokenOf(req);
  if (token) await rows('delete from sessions where token_hash = $1', [sha256(token)]);
  return `${COOKIE}=; Max-Age=0; ${FLAGS}`;
}

export async function endOtherSessions(req, adminId) {
  await rows('delete from sessions where admin_id = $1 and token_hash <> $2', [adminId, sha256(tokenOf(req))]);
  await rows('delete from devices where admin_id = $1 and token_hash <> $2', [adminId, sha256(tokenOf(req, DEVICE))]);
}

export async function requireAdmin(req) {
  const token = tokenOf(req);
  const [admin] = token ? await rows(`select a.id::int as id, a.username, a.password_hash from sessions s
    join admins a on a.id = s.admin_id where s.token_hash = $1 and s.expires_at > now()`, [sha256(token)]) : [];
  if (!admin) throw new HttpError(401, 'Sesi habis. Silakan masuk lagi.');
  return admin;
}
