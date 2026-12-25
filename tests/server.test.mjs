import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

/* Netlify's servers run Node with require() of ES modules switched off */
test('every function loads the way Netlify runs it', () => {
  const dir = new URL('../functions/', import.meta.url);
  const names = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  const code = `for (const f of ${JSON.stringify(names)}) await import(new URL(f, ${JSON.stringify(dir.href)}));
    const { cleanHtml } = await import(new URL('_lib/validate.mjs', ${JSON.stringify(dir.href)}));
    process.stdout.write(cleanHtml('<p onclick="x()">Halo<script>x()</script></p>'));`;
  const out = execFileSync(process.execPath, ['--no-experimental-require-module', '--input-type=module', '-e', code], { encoding: 'utf8' });
  assert.equal(out, '<p>Halo</p>');
});
