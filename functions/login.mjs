import { handler, json, readJson, HttpError } from './_lib/http.mjs';
import { rows } from './_lib/db.mjs';
import { knownDevice, rememberDevice, startSession, SESSION_HOURS } from './_lib/session.mjs';
import { countAttempt, checkPassword, isLeaked } from './_lib/accounts.mjs';
import { assertHuman, captchaKey } from './_lib/captcha.mjs';

/* First sign-in on an empty database: user "admin" with the password behind
   ADMIN_PASS_HASH. After that the account lives in the database only. */
async function findAdmin(username) {
  const [admin] = await rows('select id::int as id, username, password_hash from admins where username = $1', [username]);
  if (admin) return admin;
  const hash = (process.env.ADMIN_PASS_HASH || '').trim();
  const [{ n }] = await rows('select count(*)::int as n from admins');
  return n === 0 && username === 'admin' && hash ? { username, password_hash: hash, first: true } : null;
}

export default handler(['GET', 'POST'], async (req, context) => {
  if (req.method === 'GET') return json({ captcha: captchaKey() });
  const body = await readJson(req, 4096);
  const username = String(body.username || '').trim().toLowerCase().slice(0, 60);
  /* Before anything is counted: a bot can then not lock the owner out either */
  await assertHuman(req, body.captcha, context.ip);
  const succeeded = await countAttempt('ip', context.ip);
  /* Stolen password lists are tried from thousands of addresses at once: the
     account itself has a limit too, except on a device its owner used before. */
  const known = await knownDevice(req, username);
  const cleared = known ? null : await countAttempt('user', username, { max: 25 });
  let admin = await findAdmin(username);
  if (!await checkPassword(body.password, admin?.password_hash)) throw new HttpError(401, 'Nama pengguna atau password salah.');
  if (isLeaked(body.password)) throw new HttpError(403, 'Password ini pernah bocor di kode situs, jadi tidak bisa dipakai lagi. Buat yang baru dengan "npm run password".');
  if (admin.first) {
    await rows('insert into admins (username, password_hash) values ($1, $2) on conflict (username) do nothing', [admin.username, admin.password_hash]);
    [admin] = await rows('select id::int as id, username from admins where username = $1', [admin.username]);
  }
  await succeeded();
  await cleared?.();
  const cookies = [await startSession(admin.id), ...(known ? [] : [await rememberDevice(admin.id)])];
  return json({ username: admin.username, hours: SESSION_HOURS }, 200, cookies.map((c) => ['Set-Cookie', c]));
});

export const config = { path: '/api/login', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
