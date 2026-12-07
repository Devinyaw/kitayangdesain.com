import jwt from 'jsonwebtoken';
import { translateItems } from './_lib/translate.mjs';

/* Error from a GitHub API call, carrying a message the admin can act on. */
class GhError extends Error {
  constructor(step, status, ghMessage) {
    const hint = {
      401: 'GITHUB_TOKEN tidak valid atau sudah kedaluwarsa',
      403: 'GITHUB_TOKEN tidak punya izin menulis ke repo (butuh akses Contents: Read and write)',
      404: 'repo/branch tidak ditemukan, atau GITHUB_TOKEN tidak punya akses ke repo ini',
      409: 'repo kosong atau sedang konflik',
      422: 'branch berubah saat deploy, coba lagi',
    }[status] || 'GitHub error';
    super(`${step}: ${hint} (${status}${ghMessage ? `, ${ghMessage}` : ''})`);
    this.status = status;
  }
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  const secret = process.env.JWT_SECRET;

  if (!secret || !token) return json({ error: 'Unauthorized' }, 401);

  try { jwt.verify(token, secret); }
  catch { return json({ error: 'Token expired or invalid' }, 401); }

  const { type, data } = await req.json();
  if (!type || !data || !['portfolio', 'blog', 'gallery', 'websites'].includes(type))
    return json({ error: 'Invalid request' }, 400);

  const ghToken = (process.env.GITHUB_TOKEN || '').trim();
  const repoEnv = (process.env.GITHUB_REPO || '').trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
  const branchEnv = (process.env.GITHUB_BRANCH || '').trim();

  if (!ghToken || !repoEnv) return json({ error: 'Server belum dikonfigurasi: GITHUB_TOKEN / GITHUB_REPO kosong' }, 500);

  const gh = async (step, url, opts = {}) => {
    const res = await fetch('https://api.github.com' + url, {
      ...opts,
      redirect: 'follow',
      headers: {
        'Authorization': 'Bearer ' + ghToken,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'kitayangdesain-admin',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers
      }
    });
    if (!res.ok) {
      let msg = '';
      try { msg = (await res.json()).message || ''; } catch {}
      throw new GhError(step, res.status, msg);
    }
    return res.json();
  };

  try {
    // 0. Resolve the repo: follows a rename/transfer (old owner/name in GITHUB_REPO)
    //    and gives the default branch when GITHUB_BRANCH is empty or wrong.
    const info = await gh('Membaca repo', `/repos/${repoEnv}`);
    const repo = info.full_name;
    let branch = branchEnv || info.default_branch;
    let ref;
    try {
      ref = await gh('Membaca branch', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
    } catch (err) {
      if (err.status !== 404 || branch === info.default_branch) throw err;
      branch = info.default_branch; // GITHUB_BRANCH points to a branch that does not exist
      ref = await gh('Membaca branch', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`);
    }

    // Translate only once the repo is known to be reachable, so a GitHub
    // problem does not spend DeepL quota. A failed translation never blocks the deploy.
    const i18n = Array.isArray(data) ? await translateItems(type, data) : { translated: 0, skipped: 0 };

    // 1. Blob with the new JSON (made once, reused if the commit has to be retried)
    const blob = await gh('Membuat file', `/repos/${repo}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify({ content: JSON.stringify(data, null, 2) + '\n', encoding: 'utf-8' })
    });

    // 2–4. Tree → commit → move the branch. If the branch moved meanwhile
    //      (someone pushed), rebuild on top of the new head once.
    let parentSha = ref.object.sha;
    for (let attempt = 0; ; attempt++) {
      const parent = await gh('Membaca commit', `/repos/${repo}/git/commits/${parentSha}`);
      const tree = await gh('Membuat tree', `/repos/${repo}/git/trees`, {
        method: 'POST',
        body: JSON.stringify({
          base_tree: parent.tree.sha,
          tree: [{ path: `data/${type}.json`, mode: '100644', type: 'blob', sha: blob.sha }]
        })
      });
      const commit = await gh('Membuat commit', `/repos/${repo}/git/commits`, {
        method: 'POST',
        body: JSON.stringify({ message: `Update ${type} via admin panel`, tree: tree.sha, parents: [parentSha] })
      });
      try {
        await gh('Memperbarui branch', `/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
          method: 'PATCH',
          body: JSON.stringify({ sha: commit.sha, force: false })
        });
      } catch (err) {
        if (err.status !== 422 || attempt >= 1) throw err;
        parentSha = (await gh('Membaca branch', `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`)).object.sha;
        continue;
      }

      return json({
        success: true,
        commit: `https://github.com/${repo}/commit/${commit.sha}`,
        branch,
        message: `${type}.json updated`,
        i18n,
        data
      }, 200);
    }
  } catch (err) {
    return json({ error: err instanceof GhError ? err.message : 'Deploy gagal: ' + err.message }, 502);
  }
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}
