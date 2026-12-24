/* GET → who is signed in + all admins
   POST { action: 'password' | 'add' | 'remove', current, … }: every change asks
   for the current password again. */
import { handler, json, readJson, HttpError } from './_lib/http.mjs';
import { rows } from './_lib/db.mjs';
import { requireAdmin, endOtherSessions } from './_lib/session.mjs';
import { assertNewPassword, assertUsername, checkPassword, countAttempt, hashPassword } from './_lib/accounts.mjs';

export default handler(['GET', 'POST'], async (req) => {
  const me = await requireAdmin(req);
  if (req.method === 'POST') {
    const { action, current, password, username } = await readJson(req, 4096);
    const succeeded = await countAttempt('account', me.id);
    if (!await checkPassword(current, me.password_hash)) throw new HttpError(422, 'Password Anda saat ini salah.');
    await succeeded();
    if (action === 'password') {
      assertNewPassword(password);
      await rows('update admins set password_hash = $1 where id = $2', [await hashPassword(password), me.id]);
      await endOtherSessions(req, me.id);
    } else if (action === 'add') {
      assertUsername(username);
      assertNewPassword(password);
      const added = await rows('insert into admins (username, password_hash) values ($1, $2) on conflict (username) do nothing returning id', [username, await hashPassword(password)]);
      if (!added.length) throw new HttpError(422, 'Nama pengguna ini sudah dipakai.');
    } else if (action === 'remove') {
      if (username === me.username) throw new HttpError(422, 'Anda tidak bisa menghapus akun sendiri.');
      await rows('delete from admins where username = $1', [String(username || '')]);
    } else throw new HttpError(400, 'Permintaan tidak valid.');
  }
  const admins = await rows('select username, created_at as at from admins order by id');
  return json({ username: me.username, admins });
});

export const config = { path: '/api/account' };
