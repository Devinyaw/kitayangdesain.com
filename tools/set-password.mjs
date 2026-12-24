#!/usr/bin/env node
/* npm run password → prints ADMIN_PASS_HASH for Netlify: the password of the
   first admin account ("admin"). Later changes: admin panel → Akun.
   Nothing is saved or sent anywhere. */
import { createInterface } from 'node:readline';
import { assertNewPassword, hashPassword } from '../functions/_lib/accounts.mjs';

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const ask = (q) => new Promise((resolve) => {
  rl.question(q, (a) => { rl._writeToOutput = write; process.stdout.write('\n'); resolve(a); });
  rl._writeToOutput = () => {}; // do not show what is typed
});
const write = rl._writeToOutput;

const password = await ask('Password baru (min. 12 karakter, tidak terlihat saat diketik): ');
const again = await ask('Ulangi: ');
rl.close();
if (password !== again) { console.error('✗ Keduanya tidak sama. Jalankan lagi.'); process.exit(1); }
try { assertNewPassword(password); } catch (err) { console.error(`✗ ${err.message}`); process.exit(1); }
console.log(`
Isi di Netlify → Project configuration → Environment variables, lalu deploy ulang:

ADMIN_PASS_HASH=${await hashPassword(password)}

Setelah itu masuk ke /admin/ dengan nama pengguna "admin".
`);
