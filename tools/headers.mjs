/* HTTP headers for the whole site. The build writes them to dist/_headers
   for Netlify; tools/dev.mjs sends the same ones, so problems show up locally. */
import { VIDEO_HOSTS } from '../functions/_lib/video.mjs';

const csp = (rules) => Object.entries(rules).map(([k, v]) => `${k} ${v}`.trim()).join('; ');

const BASE = {
  'default-src': "'none'", 'script-src': "'self'", 'style-src': "'self' 'unsafe-inline'", 'img-src': "'self' data:",
  'font-src': "'self'", 'media-src': "'self'", 'connect-src': "'self'", 'frame-src': VIDEO_HOSTS.join(' '), 'manifest-src': "'self'", 'form-action': "'self'", 'base-uri': "'none'",
  'frame-ancestors': "'none'",
};
/* The admin sign-in shows Cloudflare's captcha; the public pages load nothing from elsewhere */
const CAPTCHA = 'https://challenges.cloudflare.com';
const ADMIN = { ...BASE, 'script-src': `'self' ${CAPTCHA}`, 'frame-src': `${BASE['frame-src']} ${CAPTCHA}` };
const NO_STORE = 'no-store';
const FOREVER = 'public, max-age=31536000, immutable';

export const HEADERS = {
  '/*': {
    'Content-Security-Policy': csp(BASE),
    'Strict-Transport-Security': 'max-age=63072000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  },
  '/admin/*': { 'Content-Security-Policy': csp(ADMIN), 'Cache-Control': NO_STORE, 'X-Robots-Tag': 'noindex, nofollow' },
  '/build.json': { 'Cache-Control': NO_STORE, 'X-Robots-Tag': 'noindex' },
  '/assets/css/*': { 'Cache-Control': FOREVER },  // versioned with ?v=hash
  '/assets/js/*': { 'Cache-Control': FOREVER },   // versioned with ?v=hash
  '/assets/video/*': { 'Cache-Control': FOREVER },  // file name = title + content hash
  '/assets/fonts/*': { 'Cache-Control': FOREVER },
  '/assets/img/content/*': { 'Cache-Control': FOREVER }, // file name = content hash
};

export const headersFor = (path) => Object.entries(HEADERS)
  .filter(([p]) => (p.endsWith('*') ? path.startsWith(p.slice(0, -1)) : p === path))
  .reduce((all, [, h]) => ({ ...all, ...h }), {});

export const headersFile = () => Object.entries(HEADERS)
  .map(([p, h]) => `${p}\n${Object.entries(h).map(([k, v]) => `  ${k}: ${v}`).join('\n')}`).join('\n\n') + '\n';
