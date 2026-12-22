/* ===== メーカー：保存・ファイル・ダイアログ ===== */
const APP_VER = 'ver1.1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmtDate = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
function btn(icon, label, onclick, cls = '', tip) { return h('button', { class: 'btn ' + cls, type: 'button', title: tip || null, 'aria-label': label || tip, onclick }, icon ? ic(icon) : null, label ? h('span', null, label) : null); }
let toastTimer = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms); }
function openModal(dlg, onClose) { const m = h('div', { class: 'modal' }, dlg); m._close = onClose; $('#stage').append(m); fitAll(m); return m; }
function closeModal(m) { if (m && m.parentNode) { m.remove(); if (m._close) m._close(); } }
function ask(msg, buttons, sub) {
  return new Promise(res => { let m; m = openModal(h('div', { class: 'dlg ask' }, h('div', { class: 'dlg-t' }, msg), sub ? h('div', { class: 'dlg-s' }, sub) : null,
    h('div', { class: 'dlg-b' }, buttons.map(b => btn(b.icon, b.label, () => { closeModal(m); res(b.value); }, b.cls || ''))))); });
}
const okAsk = (msg, sub, yes = 'はい') => ask(msg, [{ label: yes, value: true, icon: 'check', cls: 'pri' }, { label: 'やめる', value: false, icon: 'x' }], sub);
function pickFiles(accept, multiple) {
  return new Promise(res => { const i = h('input', { type: 'file', accept, style: 'display:none' }); if (multiple) i.multiple = true; i.onchange = () => { res([...i.files]); i.remove(); }; document.body.append(i); i.click(); });
}
const readFile = (f, how) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r[how](f); });
function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'application/json' })), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const safeName = s => (s || 'app').replace(/[\\/:*?"<>|\s]/g, '_').slice(0, 40);
const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
/* 画像：小さくして保存し直す（すきとおりは残る。撮影場所などの情報は消える） */
function shrinkImage(url, max = 800) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const iw = img.width || 300, ih = img.height || 300, s = Math.min(1, max / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * s)), hh = Math.max(1, Math.round(ih * s));
      const c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(img, 0, 0, w, hh);
      let d = c.toDataURL('image/webp', 0.88); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
      res({ data: d, w, h: hh });
    };
    img.onerror = rej; img.src = url;
  });
}
/* ---- IndexedDB：作品1つ＝1件（画像もいっしょ） ---- */
let _db = null;
function dbOpen() {
  if (_db) return Promise.resolve(_db);
  return new Promise((res, rej) => { const r = indexedDB.open('appmaker', 1); r.onupgradeneeded = () => { r.result.createObjectStore('works', { keyPath: 'id' }); }; r.onsuccess = () => res(_db = r.result); r.onerror = () => rej(r.error); });
}
async function dbReq(mode, fn) { const d = await dbOpen(); return new Promise((res, rej) => { const tx = d.transaction('works', mode), r = fn(tx.objectStore('works')); tx.oncomplete = () => res(r.result); tx.onerror = () => rej(tx.error); }); }
const dbAll = () => dbReq('readonly', s => s.getAll()), dbGet = id => dbReq('readonly', s => s.get(id)), dbPut = o => dbReq('readwrite', s => s.put(Object.assign(o, { ver: FILE_VER }))), dbDel = id => dbReq('readwrite', s => s.delete(id));

/* ---- 作品 ---- */
const PAGE_BG = ['#fff9e8', '#ffffff', '#eaf6f4', '#e8f0fe', '#fdeef0', '#f0eafb', '#fff1dc', '#17233a'];
function newPage(name, type) {
  const g = { id: uid(), name, bg: '#fff9e8', bgImg: null, parts: [], nx: 0, ny: 0 };
  if (type && type !== 'free') { const p = newPart(type), t = newPart('text'); Object.assign(t, { text: name, x: 96, y: 14, w: 248, h: 36, fs: 21, align: 'left' }); p.x = (PW - p.w) / 2; p.y = 74; g.parts.push(t, p); }
  return g;
}
function newWork(title) { const g = newPage('ホーム'); return fixWork({ id: uid(), title: title || 'むだい', created: Date.now(), updated: Date.now(), pages: [g], start: g.id }); }
/* 使っている画像だけを集める */
function usedMedia(w, media) { const s = JSON.stringify(w), out = {}; for (const id in media) if (s.includes('"' + id + '"')) out[id] = media[id]; return out; }
function exportJson(w, media) {
  const c = clone(w), used = usedMedia({ ...c, media: null }, media); c.media = c.media.filter(m => used[m.id]);
  return JSON.stringify({ app: APP_ID, kind: 'work', version: FILE_VER, maker: APP_VER, saved: Date.now(), work: c, media: used });
}
/* 完成アプリのHTML：動かす部分＋作品＋画像を1つにまとめる */
function exportHtml(w, media, test) {
  const c = clone(w), used = usedMedia({ ...c, media: null }, media); c.media = []; if (!test) delete c.plan;
  const js = JSON.stringify({ version: FILE_VER, work: c, media: used, test: !!test }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const esc = s => s.replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  return PLAYER_HTML.split('/*TITLE*/').join(esc(w.title)).split('/*DATA*/').join(js);
}
/* 読みこんだファイルを調べて、作品にする */
function parseWork(text) {
  let o; try { o = JSON.parse(text); } catch (e) { throw 'このファイルは読みこめません（作品ファイルではありません）'; }
  if (!o || o.app !== APP_ID || o.kind !== 'work' || !o.work || !Array.isArray(o.work.pages) || !o.work.pages.length) throw 'アプリメーカーの作品ファイルではありません';
  if ((o.version || 1) > FILE_VER) throw 'このファイルは新しい版のアプリメーカーで作られています。新しい版で開いてください';
  const media = {}; for (const k in o.media || {}) if (/^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/.test(o.media[k])) media[k] = o.media[k];
  return { work: fixWork(o.work, o.version), media, saved: o.saved };
}
async function importWork() {
  const [f] = await pickFiles('.json,application/json'); if (!f) return null;
  let r; try { r = parseWork(await readFile(f, 'readAsText')); } catch (e) { toast(typeof e === 'string' ? e : '読みこめませんでした', 4500); return null; }
  const old = await dbGet(r.work.id);
  const v = await ask(`「${r.work.title}」を読みこみますか？`, [...(old ? [{ label: '前のものと入れかえる', value: 'over', icon: 'refresh', cls: 'pri' }, { label: '別の作品として入れる', value: 'new', icon: 'copy' }] : [{ label: '読みこむ', value: 'over', icon: 'load', cls: 'pri' }]), { label: 'やめる', value: null, icon: 'x' }],
    `ファイルの保存：${fmtDate(r.saved) || '不明'}` + (old ? `\nこの端末の作品：${fmtDate(old.work.updated)}` : ''));
  if (!v) return null;
  if (v === 'new') { r.work.id = uid(); r.work.title = (r.work.title + 'のコピー').slice(0, 20); }
  const rec = { id: r.work.id, work: r.work, media: r.media }; await dbPut(rec); toast('読みこみました'); return rec;
}
