/* One place for what is online (`base`) and what is being edited (`draft`).
   Every edit is kept on this device at once, so signing out, a closed tab or
   an expired session never loses work. */
import { api, loadDraft, saveDraft } from './api.js';
import { TYPES, diff, merge, same } from './draft.js';
import { toast } from './ui.js';

export const state = { user: '', base: null, revs: {}, draft: null, conflicts: [], live: null, unread: 0 };
const listeners = new Set();
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => listeners.forEach((fn) => fn());
const map = (fn) => Object.fromEntries(TYPES.map((t) => [t, fn(t)]));

export const changes = () => diff(state.base, state.draft);
export const statusOf = (type, item) => {
  const was = state.base[type].find((i) => i.id === item.id);
  return !was ? 'Baru' : same(was, item) ? '' : 'Diubah';
};

let timer;
async function persist() {
  clearTimeout(timer); timer = 0;
  try {
    await saveDraft(changes().length ? { base: state.base, draft: state.draft, conflicts: state.conflicts } : null);
  } catch (err) { console.error(err); toast('Draf tidak bisa disimpan di perangkat ini. Terbitkan sebelum menutup halaman.', { error: true }); }
}
addEventListener('pagehide', () => { if (timer) persist(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) persist(); });

export function setList(type, items) {
  state.draft = { ...state.draft, [type]: items };
  state.conflicts = state.conflicts.filter((c) => c.type !== type || items.some((i) => i.id === c.id));
  clearTimeout(timer); timer = setTimeout(persist, 400);
  tell();
}
export const setItem = (type, item) => {
  const list = state.draft[type];
  setList(type, list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [item, ...list]);
};

function takeOver(content, from) {
  const conflicts = [], draft = {};
  for (const t of TYPES) {
    const r = merge(from.base[t], from.draft[t], content[t].data);
    draft[t] = r.items;
    conflicts.push(...r.conflicts.map((c) => ({ type: t, ...c })));
  }
  const open = (from.conflicts || []).filter((c) => !conflicts.some((x) => x.type === c.type && x.id === c.id)
    && draft[c.type].some((i) => i.id === c.id) && !same(draft[c.type].find((i) => i.id === c.id), content[c.type].data.find((i) => i.id === c.id) || null));
  state.base = map((t) => content[t].data);
  state.revs = map((t) => content[t].rev);
  state.draft = draft;
  state.conflicts = [...open, ...conflicts];
  persist(); tell();
}

export async function load() {
  const { username, content } = await api('content');
  state.user = username;
  let saved = null;
  try { saved = await loadDraft(); } catch (err) { console.error(err); }
  const online = map((t) => content[t].data);
  takeOver(content, saved?.base && saved?.draft ? saved : { base: online, draft: online });
}
/* Fetch what others published meanwhile and fold it into the draft */
export async function refresh() {
  const { content } = await api('content');
  takeOver(content, state);
}

export async function publish() {
  const types = [...new Set(changes().map((c) => c.type))];
  const res = await api('publish', { method: 'POST', body: {
    changes: Object.fromEntries(types.map((t) => [t, state.draft[t]])),
    base: Object.fromEntries(types.map((t) => [t, state.revs[t]])),
  } });
  for (const t of types) {
    state.base = { ...state.base, [t]: res.content[t].data };
    state.draft = { ...state.draft, [t]: res.content[t].data };
    state.revs[t] = res.content[t].rev;
  }
  state.conflicts = state.conflicts.filter((c) => !types.includes(c.type));
  await persist();
  watchBuild(res.rebuild);
  tell();
  return res;
}

/* live: null | { status: 'building' | 'done' | 'late' | 'failed', error } */
let watching = 0;
const setLive = (v) => { state.live = v; tell(); };
export async function watchBuild(started) {
  const run = ++watching;
  if (!started.ok) { setLive({ status: 'failed', error: started.error }); return; }
  setLive({ status: 'building' });
  const until = Date.now() + 6 * 60_000;
  while (Date.now() < until) {
    const online = await fetch('/build.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({}));
    if (run !== watching) return;
    if (TYPES.every((t) => (online.revs?.[t] ?? -1) >= state.revs[t])) { setLive({ status: 'done' }); return; }
    await new Promise((r) => { setTimeout(r, 5000); });
    if (run !== watching) return;
  }
  setLive({ status: 'late' });
}
/* After signing in: is everything that was published really online? */
export async function checkLive() {
  const online = await fetch('/build.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
  if (online && TYPES.some((t) => (online.revs?.[t] ?? -1) < state.revs[t])) setLive({ status: 'late' });
}
export async function rebuild() {
  setLive({ status: 'building' });
  try { watchBuild((await api('rebuild', { method: 'POST', body: {} })).rebuild); } catch (err) { setLive({ status: 'failed', error: err.message }); }
}
