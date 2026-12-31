#!/usr/bin/env node
/* Local preview: npm run dev → http://localhost:8888  (admin: /admin/)
   Runs the real functions with the real security headers on a database of its
   own in .dev-data/: nothing here touches the website that is online.
   Sign in as "admin" with DEV_PASSWORD, or the random password printed below. */
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { rows } from '../functions/_lib/db.mjs';
import { readContent } from '../functions/_lib/store.mjs';
import { useRebuild } from '../functions/_lib/rebuild.mjs';
import { openLocalDb } from './local-db.mjs';
import { prepareDatabase } from './content-source.mjs';
import { headersFor } from './headers.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = process.env.DEV_DATA_DIR || join(ROOT, '.dev-data');
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 8888);
const LAN = process.argv.includes('--lan');
delete process.env.RESEND_API_KEY; // never e-mail from a test
delete process.env.TURNSTILE_SITEKEY; delete process.env.TURNSTILE_SECRET; // the captcha only knows the online addresses

mkdirSync(DATA, { recursive: true });
await openLocalDb(join(DATA, 'db'));
await prepareDatabase();
const password = process.env.DEV_PASSWORD || randomBytes(9).toString('base64url');
await rows(`insert into admins (username, password_hash) values ('admin', $1)
  on conflict (username) do update set password_hash = excluded.password_hash`, [bcrypt.hashSync(password, 8)]);
await rows('delete from login_attempts');

async function build() {
  const file = join(DATA, 'content.json');
  writeFileSync(file, JSON.stringify(await readContent()));
  return new Promise((resolve) => {
    execFile(process.execPath, [join(ROOT, 'tools/build.mjs')], { env: { ...process.env, CONTENT_FILE: file } }, (err, out, errOut) => {
      console.log((out + errOut).trim());
      resolve(err ? { ok: false, error: 'Build lokal gagal, lihat terminal.' } : { ok: true });
    });
  });
}
useRebuild(build);

const api = {};
for (const n of ['account', 'contact', 'content', 'history', 'login', 'logout', 'messages', 'publish', 'rebuild', 'upload']) {
  const m = await import(`../functions/${n}.mjs`);
  api[m.config.path] = m.default;
}
const { default: imageFn } = await import('../functions/image.mjs');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };

async function answer(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const send = async (r) => { const set = r.headers.getSetCookie(); res.writeHead(r.status, { ...Object.fromEntries(r.headers), ...(set.length ? { 'set-cookie': set } : {}) }); res.end(Buffer.from(await r.arrayBuffer())); };
  /* Other devices see the website only: without HTTPS the admin password would be readable on the network */
  const here = /^(::1|(::ffff:)?127\.)/.test(req.socket.remoteAddress || '');
  const refuse = () => { res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Panel admin hanya bisa dibuka dari komputer yang menjalankan server.'); };
  if (!here && url.pathname !== '/api/contact' && api[url.pathname]) return refuse();
  if (api[url.pathname]) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    return send(await api[url.pathname](new Request(url, {
      method: req.method, headers: Object.fromEntries(Object.entries(req.headers).filter(([, v]) => typeof v === 'string')),
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
    }), { ip: req.socket.remoteAddress }));
  }
  let path = decodeURIComponent(url.pathname);
  if (here && path === '/admin') { res.writeHead(302, { Location: '/admin/' }); return res.end(); }
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(DIST, path));
  if (!here && `${file}${sep}`.toLowerCase().startsWith(join(DIST, 'admin').toLowerCase() + sep)) return refuse();
  let body = file.startsWith(DIST + sep) && path !== '/_headers' ? await readFile(file).catch(() => null) : null;
  if (!body && path.startsWith('/assets/img/content/')) return send(await imageFn(new Request(url)));
  /* Browsers ask for a video in pieces, as Netlify serves it */
  const range = body && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (range && Number(range[1]) < body.length) {
    const from = Number(range[1]), to = Math.min(range[2] ? Number(range[2]) : Infinity, body.length - 1);
    res.writeHead(206, { ...headersFor(path), 'Content-Type': MIME[extname(file)], 'Content-Range': `bytes ${from}-${to}/${body.length}`, 'Accept-Ranges': 'bytes' });
    return res.end(body.subarray(from, to + 1));
  }
  const status = body ? 200 : 404;
  body ||= await readFile(join(DIST, '404.html'));
  res.writeHead(status, { ...headersFor(path), 'Cache-Control': 'no-store', 'Content-Type': status === 404 ? MIME['.html'] : MIME[extname(file)] || 'application/octet-stream' });
  res.end(body);
}

if (!(await build()).ok) process.exit(1);
const serve = (req, res) => answer(req, res).catch((err) => { console.error(err); res.writeHead(500); res.end('error'); });
/* This computer only, unless started with --lan. Windows tries "localhost" over IPv6 first, so answer there as well */
createServer(serve).on('error', () => {}).listen(PORT, '::1');
createServer(serve).listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', () => {
  const others = LAN ? Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => `  Perangkat lain di jaringan ini: http://${n.address}:${PORT}/\n`).join('') : '';
  console.log(`\n  Situs : http://localhost:${PORT}/\n  Admin : http://localhost:${PORT}/admin/  (admin / ${process.env.DEV_PASSWORD ? 'DEV_PASSWORD' : password})\n${others}`);
});
