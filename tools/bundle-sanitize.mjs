/* Runs after npm install. Netlify's servers refuse require() of an ES module,
   which sanitize-html needs, so it is packed into one file together with its
   dependencies. The result is not committed: it always follows package-lock.json. */
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
await build({
  stdin: { contents: "export { default } from 'sanitize-html';", resolveDir: root },
  outfile: join(root, 'functions/_lib/sanitize-html.gen.mjs'),
  bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'warning',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
