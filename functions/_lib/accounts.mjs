/* Password rules and the limits on repeated attempts. */
import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { rows } from './db.mjs';
import { HttpError } from './http.mjs';

export const MAX_FAILS = 5;
export const LOCK_MINUTES = 15;
/* Hash of a random text nobody has. It must cost as much as a real one (see
   hashPassword), or the time a sign-in takes tells which usernames exist. */
export const DUMMY = '$2b$12$o1V5aLlrVdP1NBGARmciIOu7TW2NG6/sa.6cLvTMlrKNVbKAUWg3.';
/* Passwords that were once published in the source code (sha256) */
const LEAKED = new Set(['bf4ed3091277eff4215a601da36cbc2809e88fd5d01dcc40e3b6b7c831c0c2fd']);
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

export const isLeaked = (password) => LEAKED.has(sha256(password));
export const hashPassword = (password) => bcrypt.hash(password, 12);
/* Takes equally long whether or not the account exists */
export async function checkPassword(password, hash) {
  const ok = await bcrypt.compare(typeof password === 'string' ? password.slice(0, 200) : '', hash || DUMMY);
  return ok && !!hash;
}

export function assertNewPassword(password) {
  if (typeof password !== 'string' || password.length < 12) throw new HttpError(422, 'Password baru minimal 12 karakter.');
  if (Buffer.byteLength(password) > 72) throw new HttpError(422, 'Password baru terlalu panjang.');
  if (isLeaked(password)) throw new HttpError(422, 'Password ini pernah bocor. Pilih yang lain.');
}

export function assertUsername(username) {
  if (typeof username !== 'string' || !/^[a-z0-9._-]{3,30}$/.test(username)) throw new HttpError(422, 'Nama pengguna: 3–30 karakter, huruf kecil, angka, titik, atau strip.');
}

/* One household or server gets a whole IPv6 /64: count it as one address */
function network(ip) {
  const s = String(ip || 'unknown');
  if (!s.includes(':') || s.includes('.')) return s.replace(/^::ffff:/i, '');
  const [head, tail] = s.toLowerCase().split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  const groups = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

/* Counts the attempt first, so parallel guesses cannot slip past the limit.
   Returns a function to call when the password turned out to be right. */
export async function countAttempt(kind, who, { max = MAX_FAILS, minutes = LOCK_MINUTES } = {}) {
  const key = `${kind}:${sha256(network(who)).slice(0, 32)}`;
  const [r] = await rows(`insert into login_attempts as l (key, fails) values ($1, 1)
    on conflict (key) do update set
      fails = case when l.last_at < now() - $2 * interval '1 minute' then 1 else l.fails + 1 end,
      last_at = case when l.fails >= $3 and l.last_at >= now() - $2 * interval '1 minute' then l.last_at else now() end
    returning fails`, [key, minutes, max]);
  if (r.fails > max) throw new HttpError(429, `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`);
  return () => rows('delete from login_attempts where key = $1', [key]);
}
