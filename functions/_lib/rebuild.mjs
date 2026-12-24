/* Asks Netlify to rebuild the public pages from the database. */
let local;
export const useRebuild = (fn) => { local = fn; }; // tools/dev.mjs builds on this computer

export async function rebuild() {
  if (local) return local();
  const hook = (process.env.BUILD_HOOK_URL || '').trim();
  if (!hook) return { ok: false, error: 'BUILD_HOOK_URL belum diisi di Netlify.' };
  if (!/^https:\/\/api\.netlify\.com\/build_hooks\/[\w-]+(\?[\w=&%-]*)?$/.test(hook)) return { ok: false, error: 'BUILD_HOOK_URL tidak valid.' };
  try {
    const res = await fetch(hook, { method: 'POST', body: '{}', signal: AbortSignal.timeout(8000) });
    return res.ok ? { ok: true } : { ok: false, error: `Netlify menjawab ${res.status}.` };
  } catch { return { ok: false, error: 'Netlify tidak bisa dihubungi.' }; }
}
