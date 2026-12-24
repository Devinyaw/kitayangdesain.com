/* POST /api/contact: stores a message from the contact form for the admin
   inbox. With RESEND_API_KEY + CONTACT_TO set, it is e-mailed as well. */
import { handler, json, readBody, HttpError } from './_lib/http.mjs';
import { rows } from './_lib/db.mjs';
import { countAttempt } from './_lib/accounts.mjs';

const PER_NETWORK = 5, PER_HOUR = 60; // a flood of spam must not fill the inbox or the e-mail quota
const LIMITS = { name: 120, email: 200, company: 160, whatsapp: 40, service: 80, message: 5000 };

async function notify(m) {
  const key = (process.env.RESEND_API_KEY || '').trim(), to = (process.env.CONTACT_TO || '').trim();
  if (!key || !to) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: (process.env.CONTACT_FROM || '').trim() || 'Website <onboarding@resend.dev>', to, reply_to: m.email,
      subject: `Pesan baru: ${m.service} (${m.name})`.replace(/[\r\n]+/g, ' '),
      text: `Nama: ${m.name}\nEmail: ${m.email}\nPerusahaan: ${m.company || '-'}\nWhatsApp: ${m.whatsapp || '-'}\nLayanan: ${m.service}\n\n${m.message}`,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

export default handler(['POST'], async (req, context) => {
  const raw = await readBody(req, 32 * 1024);
  const isJson = (req.headers.get('content-type') || '').includes('application/json');
  let body;
  try { body = isJson ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw)); } catch { throw new HttpError(400, 'Permintaan tidak valid.'); }
  const lang = body?.lang === 'en' ? 'en' : 'id';
  const say = (id, en) => (lang === 'en' ? en : id);
  /* Without JavaScript the browser posts the form itself: send it back to the page. */
  const done = () => (isJson ? json({ ok: true })
    : new Response(null, { status: 303, headers: { Location: `${lang === 'en' ? '/en' : ''}/collab.html#form-sent` } }));

  if (body?.website) return done(); // hidden field: only bots fill it in

  const m = Object.fromEntries(Object.keys(LIMITS).map((k) => [k, String(body?.[k] ?? '').trim()]));
  if (!m.name || !m.message || !m.service) throw new HttpError(422, say('Lengkapi nama, jenis layanan, dan pesan Anda.', 'Please fill in your name, the service and your message.'));
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(m.email)) throw new HttpError(422, say('Alamat email tidak valid.', 'That email address is not valid.'));
  if (Object.entries(LIMITS).some(([k, max]) => m[k].length > max)) throw new HttpError(422, say('Pesan terlalu panjang.', 'Your message is too long.'));

  const busy = new HttpError(429, say('Terlalu banyak pesan terkirim. Coba lagi satu jam lagi, atau hubungi kami lewat WhatsApp.', 'Too many messages were sent. Please try again in an hour, or contact us on WhatsApp.'));
  await countAttempt('contact', context.ip, { max: PER_NETWORK, minutes: 60 }).catch((err) => { throw err.status === 429 ? busy : err; });
  const [{ n }] = await rows("select count(*)::int as n from messages where created_at > now() - interval '1 hour'");
  if (n >= PER_HOUR) throw busy;

  await rows('insert into messages (name, email, company, whatsapp, service, message, lang) values ($1, $2, $3, $4, $5, $6, $7)',
    [m.name, m.email, m.company, m.whatsapp, m.service, m.message, lang]);
  try { await notify(m); } catch (err) { console.error('notify:', err.message); } // already stored: not lost
  return done();
});

export const config = { path: '/api/contact', rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
