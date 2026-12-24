/* Article editor: visual or HTML. Pasted text loses its styling, keeps its
   structure. An article that was only opened is never rewritten. */
import { h, button, toast } from './ui.js';
import { uploadImage } from './api.js';

const KEEP = new Set('P H2 H3 H4 STRONG B EM I U S A UL OL LI BLOCKQUOTE PRE CODE HR BR FIGURE FIGCAPTION IMG TABLE THEAD TBODY TR TH TD DIV SPAN SUP SUB KBD MARK'.split(' '));
const DROP = new Set('SCRIPT STYLE TEMPLATE IFRAME OBJECT EMBED SVG MATH FORM INPUT BUTTON SELECT TEXTAREA LINK META TITLE HEAD NOSCRIPT VIDEO AUDIO'.split(' '));
const ATTRS = { A: ['href', 'target', 'rel'], IMG: ['src', 'alt', 'width', 'height', 'loading'], TH: ['colspan', 'rowspan', 'scope'], TD: ['colspan', 'rowspan'] };

export function clean(html, { pasted = false } = {}) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: nothing runs or loads
  const walk = (node) => {
    for (const el of [...node.childNodes]) {
      if (el.nodeType === 3) continue;
      if (el.nodeType !== 1 || DROP.has(el.tagName.toUpperCase())) { el.remove(); continue; }
      walk(el);
      if (el.tagName === 'H1') { const x = doc.createElement('h2'); x.append(...el.childNodes); el.replaceWith(x); continue; }
      if (!KEEP.has(el.tagName) || (pasted && ['SPAN', 'DIV', 'FIGURE'].includes(el.tagName)) || (pasted && el.tagName === 'B' && el.style.fontWeight === 'normal')) { el.replaceWith(...el.childNodes); continue; }
      for (const a of [...el.attributes]) {
        const ok = (ATTRS[el.tagName] || []).includes(a.name) || (!pasted && a.name === 'class' && /^(language-|table-wrap|blog-img-)/.test(a.value));
        if (!ok || (['href', 'src'].includes(a.name) && !/^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(a.value.trim()))) el.removeAttribute(a.name);
      }
      if (el.tagName === 'IMG' && !/^\/(?!\/)/.test(el.getAttribute('src') || '')) el.remove(); // the server keeps only uploaded pictures
      if (pasted && el.tagName === 'P' && !el.textContent.trim() && !el.children.length) el.remove();
    }
  };
  walk(doc.body);
  return doc.body.innerHTML.trim();
}

export function richEditor({ value, label, onchange }) {
  let html = value || '', source = false;
  const area = h('div', { class: 'rich', contentEditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label });
  const code = h('textarea', { class: 'rich-source', hidden: true, spellcheck: false, 'aria-label': `${label} (HTML)` });
  const count = h('span', { class: 'rich-count' });
  const recount = () => { count.textContent = `${(area.textContent.match(/\S+/g) || []).length} kata`; };
  const read = () => { html = source ? clean(code.value) : clean(area.innerHTML); recount(); onchange(html); };
  area.innerHTML = clean(html); recount();
  area.addEventListener('input', read);
  code.addEventListener('input', read);
  area.addEventListener('focus', () => document.execCommand('defaultParagraphSeparator', false, 'p'), { once: true });
  area.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });

  const run = (cmd, arg) => { area.focus(); document.execCommand(cmd, false, arg); read(); };
  const insertImages = async (files) => {
    const sel = getSelection(), range = sel.rangeCount && area.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    for (const f of files) {
      try {
        const src = await uploadImage(f);
        area.focus();
        if (range) { sel.removeAllRanges(); sel.addRange(range); }
        const alt = f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ');
        run('insertHTML', `<figure><img src="${src}" alt=""><figcaption>Keterangan gambar</figcaption></figure><p><br></p>`);
        const img = [...area.querySelectorAll('img')].find((i) => i.getAttribute('src') === src);
        if (img) { img.alt = alt; read(); }
      } catch (err) { toast(err.message, { error: true }); }
    }
  };
  area.addEventListener('paste', (e) => {
    const d = e.clipboardData, files = [...d.files].filter((f) => f.type.startsWith('image/'));
    e.preventDefault();
    if (files.length && !d.getData('text/html')) { insertImages(files); return; }
    const rich = d.getData('text/html');
    if (rich) run('insertHTML', clean(rich, { pasted: true }));
    else run('insertText', d.getData('text/plain'));
  });
  area.addEventListener('drop', (e) => {
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); insertImages(files); }
  });

  const link = () => {
    const sel = getSelection(), a = sel.anchorNode?.parentElement?.closest('a');
    if (a && area.contains(a)) { const r = document.createRange(); r.selectNodeContents(a); sel.removeAllRanges(); sel.addRange(r); }
    if (sel.isCollapsed) { toast('Pilih dulu teks yang ingin dijadikan tautan.'); return; }
    let to = prompt('Alamat tautan (kosongkan untuk menghapus):', a?.getAttribute('href') || 'https://');
    if (to === null) return;
    to = to.trim();
    if (!to || to === 'https://') { run('unlink'); return; }
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(to)) to = `https://${to}`;
    run('createLink', to);
  };
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { insertImages([...file.files]); file.value = ''; } });
  const tool = (text, title, fn) => h('button', { type: 'button', class: 'tool', title, 'aria-label': title, onmousedown: (e) => e.preventDefault(), onclick: fn }, text);
  const style = h('select', { class: 'tool-select', 'aria-label': 'Gaya paragraf', onchange: () => { run('formatBlock', style.value); } },
    [['p', 'Paragraf'], ['h2', 'Judul bagian'], ['h3', 'Subjudul'], ['blockquote', 'Kutipan'], ['pre', 'Kode']].map(([v, t]) => h('option', { value: v }, t)));
  document.addEventListener('selectionchange', function sync() {
    if (!area.isConnected && area.dataset.seen) { document.removeEventListener('selectionchange', sync); return; }
    area.dataset.seen = '1';
    const n = getSelection().anchorNode;
    if (!n || !area.contains(n)) return;
    const block = (n.nodeType === 1 ? n : n.parentElement).closest('h2,h3,blockquote,pre,p');
    style.value = block && area.contains(block) ? block.tagName.toLowerCase() : 'p';
  });
  const tools = h('div', { class: 'tools-visual' }, style,
    tool(h('b', {}, 'B'), 'Tebal', () => run('bold')), tool(h('i', {}, 'I'), 'Miring', () => run('italic')),
    tool('Tautan', 'Tambah atau ubah tautan', link), tool('Daftar', 'Daftar berbutir', () => run('insertUnorderedList')),
    tool('1. 2. 3.', 'Daftar bernomor', () => run('insertOrderedList')), tool('Gambar', 'Sisipkan gambar', () => file.click()),
    tool('Hapus format', 'Hapus format teks', () => run('removeFormat')));
  const toggle = button('Lihat HTML', () => {
    source = !source;
    if (source) code.value = html; else { area.innerHTML = clean(code.value); recount(); }
    area.hidden = source; code.hidden = !source; tools.hidden = source;
    toggle.textContent = source ? 'Kembali ke visual' : 'Lihat HTML';
  }, { kind: 'btn-link' });
  return h('div', { class: 'rich-wrap' }, h('div', { class: 'tools', role: 'toolbar', 'aria-label': 'Format artikel' }, tools, file, h('span', { class: 'spacer' }), count, toggle), area, code);
}
