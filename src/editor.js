/* ===== ページを作る画面 ===== */
const M = { W: null, media: {}, tab: 'page', page: null, sel: null, left: 'pages', pgI: 0, lyI: 0, ptab: 0, undo: [], redo: [], clip: null, dirty: false };
const PART_NAME = { text: '文字', image: '画像', button: 'ボタン', shape: '図形', input: '入力らん', check: 'チェック', value: '値の表示', quiz: 'クイズ', story: 'お話', timer: 'タイマー', record: '記録', graph: 'グラフ', compare: 'くらべる', diag: 'しんだん', shop: 'ショップ', skin: '着せかえの絵' };
const partName = p => { const t = { text: p.text, button: p.text, check: p.text, input: p.label, image: p.name }[p.type]; return PART_NAME[p.type] + (t ? '：' + t.replace(/\n/g, ' ').slice(0, 8) : ''); };
const WIDGETS = [['quiz', 'クイズ', '問題を出して、正解の数をかぞえる', 'ox'], ['story', 'お話', '絵と文でお話を進める。最後に選べる', 'book'], ['timer', 'タイマー', '時間をはかる。0になったら動かせる', 'clock'], ['record', '記録', '毎日の記録をつける。日ごとに残る', 'pencil'], ['graph', 'グラフ', '記録の変化をグラフで見せる', 'up'], ['compare', 'くらべる', '入力した数字を平均などとくらべる', 'sliders'], ['diag', 'しんだん', '質問に答えると結果が出る', 'star'], ['shop', 'ショップ', 'ポイントと交換して、絵を手に入れる', 'tag']];
const COLORS = [['青', '#1f5fd0'], ['緑', '#0f766e'], ['黄', '#ffd54a'], ['赤', '#c2333a'], ['紫', '#6d4bc3'], ['オレンジ', '#e07a00'], ['黒', '#17233a'], ['白', '#ffffff']];

/* ---- 変更・元にもどす・自動保存 ---- */
let mutKey = '', mutT = 0, saveT = 0;
function pushUndo(before) { M.undo.push(before); if (M.undo.length > 60) M.undo.shift(); M.redo = []; mutKey = ''; later(); }
function mut(fn, key) {
  const before = JSON.stringify(M.W); fn(); const now = Date.now();
  if (!(key && key === mutKey && now - mutT < 1500)) { M.undo.push(before); if (M.undo.length > 60) M.undo.shift(); }
  M.redo = []; mutKey = key || ''; mutT = now; later();
}
function later() { if (M.tut) return drawHead(); M.dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 700); drawHead(); }
async function saveNow(tell) {
  clearTimeout(saveT); if (M.tut) { M.dirty = false; return true; } if (!M.W || !M.dirty && !tell) return true;
  M.W.updated = Date.now(); M.W.media = M.W.media.filter(m => M.media[m.id]);
  try { await dbPut({ id: M.W.id, work: clone(M.W), media: Object.assign({}, M.media) }); M.dirty = false; if (tell) toast('保存しました'); drawHead(); return true; }
  catch (e) { toast('保存できませんでした。「書き出す」でファイルに残してください', 5000); return false; }
}
function step(a, b) { if (!M[a].length) return; M[b].push(JSON.stringify(M.W)); M.W = JSON.parse(M[a].pop()); mutKey = ''; if (!pageOf(M.W, M.page)) M.page = M.W.start; if (!selPart() && M.sel !== 'back') M.sel = null; F.sel = null; F.pick = null; later(); drawTab(); }
const undo = () => step('undo', 'redo'), redo = () => step('redo', 'undo');
const curPage = () => pageOf(M.W, M.page);
const selPart = () => { const g = curPage(); return g && g.parts.find(p => p.id === M.sel); };
const edEnv = () => ({ live: false, W: M.W, media: id => M.media[id], get: k => { const r = refOf(M.W, k); return !r ? '？' : k.startsWith('var:') ? varOf(M.W, k.slice(4)).init : r.type === 'num' ? 3 : r.type === 'bool' ? true : r.label; }, getVar: id => { const v = varOf(M.W, id); return v ? v.init : ''; }, setVar() {}, rec: () => null, today: () => dkey(new Date()), shop: () => null, setShop() {}, now: () => Date.now(), timer: () => null, setTimer() {}, intoRec() {}, fire() {}, linked: () => false, setRes() {}, watch() {} });

/* ---- 画面の外わく ---- */
function drawHead() {
  const hd = $('#ed-head'); if (!hd || !M.W) return;
  const tabs = [['page', 'ページを作る'], ['flow', 'つなげる'], ['test', 'おためし'], ['out', '書き出す']];
  hd.replaceChildren(btn('back', 'もどる', async () => { if (await saveNow()) gotoTitle(); }, 'w104 dk'), h('button', { class: 'wt', type: 'button', title: '作品の設定を開く', onclick: workDialog }, h('span', { 'data-fit': '17,10' }, M.W.title), ic('gear')),
    h('div', { class: 'hd-t' }, tabs.map(([k, t]) => h('button', { type: 'button', class: 'tab' + (M.tab === k ? ' on' : ''), onclick: () => { M.tab = k; F.pick = null; drawTab(); } }, t))),
    btn('undo', '', undo, 'dk sq' + (M.undo.length ? '' : ' off'), '元にもどす'), btn('undo', '', redo, 'dk sq flip' + (M.redo.length ? '' : ' off'), 'やり直す'), btn('save', M.dirty ? '保存する' : '保存ずみ', () => saveNow(true), 'w120 sv'));
  fitAll(hd);
}
function drawTab() {
  drawHead(); const b = $('#ed-body'); b.className = 'tab-' + M.tab;
  if (!$('#ed-main')) b.append(h('div', { id: 'ed-left' }), h('div', { id: 'ed-main' }), h('div', { id: 'ed-right' }));
  if (M.tab === 'page') { drawLeft(); drawCanvas(); drawProps(); } else if (M.tab === 'flow') { drawFlowTab(); drawFlowProps(); } else if (M.tab === 'test') drawTest(); else drawOut();
}
function openWork(rec) {
  M.W = rec.work; M.media = rec.media || {}; Object.assign(M, { tab: 'page', page: rec.work.start, sel: null, left: 'pages', pgI: 0, lyI: 0, ptab: 0, undo: [], redo: [], dirty: false, flowSeen: false }); F.sel = F.pick = null; chkI = 0;
  showScreen('ed'); drawTab();
}
/* ---- 左：ページと重なり ---- */
const pager = (i, n, go) => h('div', { class: 'pg' }, btn('prev', '', () => i > 0 && go(i - 1), 'sq' + (i > 0 ? '' : ' off'), '前へ'), h('b', null, `${i + 1} / ${Math.max(1, n)}`), btn('next', '', () => i < n - 1 && go(i + 1), 'sq' + (i < n - 1 ? '' : ' off'), '次へ'));
function drawLeft() {
  const L = $('#ed-left'), W = M.W, g = curPage(), seg = h('div', { class: 'segs' }, [['pages', 'ページ'], ['layer', '重なり']].map(([k, t]) => h('button', { type: 'button', class: 'sg' + (M.left === k ? ' on' : ''), onclick: () => { M.left = k; drawLeft(); } }, t)));
  if (M.left === 'pages') {
    const per = 7, n = Math.ceil(W.pages.length / per); M.pgI = clamp(M.pgI, 0, n - 1);
    L.replaceChildren(seg, h('div', { class: 'll' }, W.pages.slice(M.pgI * per, M.pgI * per + per).map(p => h('button', { type: 'button', class: 'li' + (p.id === M.page ? ' on' : ''), onclick: () => { M.page = p.id; M.sel = null; drawTab(); } }, h('b', { 'data-fit': '15,9' }, p.name), h('span', null, p.id === W.start ? '最初に開く' : `部品 ${p.parts.length}こ`)))),
      btn('plus', 'ページを足す', () => addPageDialog(), 'dash'), pager(M.pgI, n, i => { M.pgI = i; drawLeft(); }));
  } else {
    const ps = g.parts.slice().reverse(), per = 9, n = Math.max(1, Math.ceil(ps.length / per)); M.lyI = clamp(M.lyI, 0, n - 1);
    L.replaceChildren(seg, h('div', { class: 'll' }, h('div', { class: 'll-c' }, '上にあるほど手前に見えます'), ps.slice(M.lyI * per, M.lyI * per + per).map(p => h('div', { class: 'ly' + (p.id === M.sel ? ' on' : '') }, h('button', { type: 'button', class: 'ly-n', onclick: () => { M.sel = p.id; M.ptab = 0; drawLeft(); drawOverlay(); drawProps(); } }, partName(p)),
      btn(p.hide ? 'eyeoff' : 'eye', '', () => { mut(() => { p.hide = !p.hide; }); drawTab(); }, 'xs' + (p.hide ? ' act' : ''), '最初はかくしておく'), btn('lock', '', () => { mut(() => { p.lock = !p.lock; }); drawTab(); }, 'xs' + (p.lock ? ' act' : ''), '動かないようにする'))),
      ps.length ? null : h('div', { class: 'll-c' }, 'まだ部品がありません')), pager(M.lyI, n, i => { M.lyI = i; drawLeft(); }));
  }
  fitAll(L);
}
/* ---- 中央：スマホの画面 ---- */
const VIEW_K = 0.88;
function drawCanvas() {
  const main = $('#ed-main'), g = curPage();
  const tool = h('div', { class: 'tb' }, [['text', '文字'], ['image', '画像'], ['button', 'ボタン'], ['input', '入力らん'], ['check', 'チェック'], ['shape', '図形'], ['value', '値を表示']].map(([k, t]) => btn('', t, () => k === 'image' ? addImage() : addPart(newPart(k)))), btn('box', 'しくみ', widgetDialog, 'pri'));
  const clip = h('div', { class: 'ph-c', id: 'ph', style: `background:${g.bg}` });
  main.replaceChildren(tool, h('div', { class: 'ph-w' }, h('div', { class: 'ph', style: `transform:scale(${VIEW_K})` }, clip, h('div', { id: 'ov' }), h('div', { class: 'ph-p' }, privacyText(M.W)))), h('div', { class: 'hint' }, 'ドラッグで動かす・丸を引っぱって大きさを変える・矢印キーで少しずつ動かす'));
  drawPhone();
  $('.ph', main).addEventListener('pointerdown', phoneDown);
  $('.ph', main).addEventListener('dblclick', e => { const p = selPart(); if (!p) return; if (WIDGET_MIN[p.type] && p.type !== 'timer' && p.type !== 'graph') contentDialog(p); else { M.ptab = 0; drawProps(); const f = $('#ed-right textarea,#ed-right input[type=text]'); if (f) { f.focus(); f.select(); } } });
}
function drawPhone() {
  const c = $('#ph'), g = curPage(); if (!c) return; const env = edEnv(), bg = g.bgImg && M.media[g.bgImg];
  c.style.background = g.bg; c.replaceChildren(); if (bg) c.append(h('img', { class: 'bgi', src: bg, alt: '', draggable: 'false' }));
  for (const p of g.parts) { const el = renderPart(p, env); if (p.hide) el.style.opacity = 0.35; c.append(el); }
  if (g.id !== M.W.start) c.append(backEl(M.W, env));
  $$('button,input,select', c).forEach(e => { e.tabIndex = -1; });
  fitAll(c); drawOverlay();
}
/* 1つの部品だけ描き直す（動かしている間を軽くする） */
function redrawPart(p) { const old = $(`#ph .pt[data-id="${p.id}"]`); if (!old) return; const el = renderPart(p, edEnv()); if (p.hide) el.style.opacity = 0.35; old.replaceWith(el); fitAll(el); }
function drawOverlay(guides) {
  const ov = $('#ov'); if (!ov) return; ov.replaceChildren(); const p = selPart();
  if (M.sel === 'back') { const b = $('#ph .backb'); if (b) ov.append(h('div', { class: 'sb', style: `left:10px;top:10px;width:${b.offsetWidth}px;height:${b.offsetHeight}px` })); }
  if (p) {
    const hs = p.lock ? [] : ['nw', 'ne', 'sw', 'se', ...(p.w > 70 ? ['n', 's'] : []), ...(p.h > 70 || p.type === 'text' ? ['e', 'w'] : [])].filter(d => !(p.type === 'text' && (d === 'n' || d === 's')));
    ov.append(h('div', { class: 'sb' + (p.lock ? ' lk' : ''), style: `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px` }, hs.map(d => h('div', { class: 'hd hd-' + d, 'data-d': d }))));
  }
  for (const [ax, v] of guides || []) ov.append(h('div', { class: 'gd', style: ax === 'x' ? `left:${v}px;top:0;width:1px;height:${PB}px` : `top:${v}px;left:0;height:1px;width:${PW}px` }));
}
const phonePt = e => { const r = $('#ph').getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * PW, y: (e.clientY - r.top) / r.height * PB }; };
/* 部品どうしの端・真ん中と、画面の真ん中に吸いつく */
function snapper(p) {
  const X = [[0], [PW / 2], [PW], [16], [PW - 16]].flat(), Y = [0, PB / 2, PB];
  for (const o of curPage().parts) if (o.id !== p.id) { X.push(o.x, o.x + o.w / 2, o.x + o.w); Y.push(o.y, o.y + o.h / 2, o.y + o.h); }
  return (vals, ax) => { let best = null; for (const v of vals) for (const t of ax === 'x' ? X : Y) { const d = t - v; if (Math.abs(d) < 5 && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t }; } return best; };
}
const textH = p => { const el = h('div', { class: 'tx', style: `position:absolute;visibility:hidden;width:${p.w}px;height:auto;font-size:${p.fs}px;font-weight:${p.bold ? 700 : 400};box-sizing:border-box;${p.bg ? 'padding:6px 8px' : ''}` }, p.text || ' '); $('#ph').append(el); const v = Math.ceil(el.offsetHeight) + 2; el.remove(); return v; };
const autoH = p => { if (p.type === 'text' && $('#ph')) p.h = clamp(textH(p), 14, PB); };
const minSize = p => p.type === 'text' ? [30, 14] : WIDGET_MIN[p.type] ? [150, 60] : p.type === 'shape' ? [4, 4] : p.type === 'input' ? [90, 46] : [24, 24];
function keepIn(p) { const [mw, mh] = minSize(p); p.w = clamp(Math.round(p.w), mw, PW); if (WIDGET_MIN[p.type]) p.h = Math.max(p.h, Math.ceil(WIDGET_MIN[p.type] * p.w / 320)); p.h = clamp(Math.round(p.h), mh, PB); p.x = clamp(Math.round(p.x), 0, PW - p.w); p.y = clamp(Math.round(p.y), 0, PB - p.h); }
function phoneDown(e) {
  if (e.button) return; const hd = e.target.closest('.hd'), a = phonePt(e);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  e.preventDefault(); const g = curPage(); let pickAfter = null;
  if (!hd) {
    const inside = p => a.x >= p.x && a.x <= p.x + p.w && a.y >= p.y && a.y <= p.y + p.h;
    const bk = $('#ph .backb'), onB = bk && a.x >= 10 && a.x <= 10 + bk.offsetWidth && a.y >= 10 && a.y <= 10 + bk.offsetHeight;
    const cur = selPart(), top = onB ? null : g.parts.slice().reverse().find(p => inside(p)), under = !onB && cur && inside(cur) && cur !== top ? top : null, id = onB ? 'back' : under ? cur.id : top ? top.id : null;
    pickAfter = under ? under.id : null; // 選んでいる部品が下にかくれていても動かせる。押しただけなら上の部品を選ぶ
    if (id !== M.sel) { M.sel = id; M.ptab = 0; if (M.left === 'layer') drawLeft(); drawOverlay(); drawProps(); }
    if (onB || !id) return;
  }
  const p = selPart(); if (!p) return; if (p.lock) { if (pickAfter) { M.sel = pickAfter; drawTab(); } return; }
  const o = clone(p), before = JSON.stringify(M.W), d = hd && hd.dataset.d, snap = snapper(p); let moved = false;
  const mv = ev => {
    const b = phonePt(ev), dx = b.x - a.x, dy = b.y - a.y; if (!moved && Math.hypot(dx, dy) < 3) return; moved = true; const gs = [], free = ev.ctrlKey;
    if (!d) {
      p.x = clamp(o.x + dx, 0, PW - p.w); p.y = clamp(o.y + dy, 0, PB - p.h);
      if (!free) { const sx = snap([p.x, p.x + p.w / 2, p.x + p.w], 'x'), sy = snap([p.y, p.y + p.h / 2, p.y + p.h], 'y'); if (sx) { p.x += sx.d; gs.push(['x', sx.t]); } if (sy) { p.y += sy.d; gs.push(['y', sy.t]); } }
      p.x = clamp(Math.round(p.x), 0, PW - p.w); p.y = clamp(Math.round(p.y), 0, PB - p.h);
      const el = $(`#ph .pt[data-id="${p.id}"]`); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; drawOverlay(gs); return;
    }
    const E = d.includes('e'), Wt = d.includes('w'), S = d.includes('s'), N = d.includes('n'), corner = d.length === 2, [mw, mh] = minSize(p);
    const R = o.x + o.w, B = o.y + o.h; let l = o.x, r = R, t = o.y, bt = B;
    if (E) r = clamp(R + dx, l + mw, PW); if (Wt) l = clamp(o.x + dx, 0, R - mw); if (S) bt = clamp(B + dy, t + mh, PB); if (N) t = clamp(o.y + dy, 0, B - mh);
    if (!free) { if (E || Wt) { const s = snap([E ? r : l], 'x'); if (s) { E ? r += s.d : l += s.d; gs.push(['x', s.t]); } } if ((S || N) && !(corner && ratio(p))) { const s = snap([S ? bt : t], 'y'); if (s) { S ? bt += s.d : t += s.d; gs.push(['y', s.t]); } } }
    if (corner && ratio(p)) { // 形をくずさずに大きさを変える
      let k = Math.max((r - l) / o.w, (bt - t) / o.h, mw / o.w, mh / o.h); k = Math.min(k, (E ? PW - o.x : R) / o.w, (S ? PB - o.y : B) / o.h);
      p.w = o.w * k; p.h = o.h * k; p.x = E ? o.x : R - p.w; p.y = S ? o.y : B - p.h;
      if (p.type === 'text') { p.fs = clamp(Math.round(o.fs * k), 8, 120); p.w = Math.round(p.w); }
    } else { p.x = l; p.w = r - l; p.y = t; p.h = bt - t; if (p.type === 'text') autoH(p); }
    if (WIDGET_MIN[p.type]) { const mn = Math.ceil(WIDGET_MIN[p.type] * p.w / 320); if (p.h < mn) { p.h = Math.min(mn, PB); if (N) p.y = B - p.h; } }
    keepIn(p); redrawPart(p); drawOverlay(gs);
  };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (moved) { if (p.type === 'text') { autoH(p); keepIn(p); redrawPart(p); } pushUndo(before); drawOverlay(); drawProps(); } else if (pickAfter) { M.sel = pickAfter; M.ptab = 0; if (M.left === 'layer') drawLeft(); drawOverlay(); drawProps(); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
const ratio = p => p.type === 'text' || p.type === 'image' || p.type === 'skin' || (p.type === 'button' && p.mode === 'image') || (p.type === 'shape' && p.shape === 'circle') || !!WIDGET_MIN[p.type];
function addPart(p, at) {
  const g = curPage(); if (g.parts.length >= 40) return toast('1ページに置ける部品は40こまでです');
  if (!at) { p.x = (PW - p.w) / 2; const hit = y => g.parts.some(o => p.x < o.x + o.w && o.x < p.x + p.w && y < o.y + o.h && o.y < y + p.h); p.y = Math.min(80, PB - p.h); for (let y = 80; y <= PB - p.h; y += 6) if (!hit(y)) { p.y = y; break; } for (let i = 0; i < 12 && g.parts.some(o => Math.abs(o.x - p.x) < 6 && Math.abs(o.y - p.y) < 6); i++) { p.x += 12; p.y += 16; } }
  mut(() => { if (p.type === 'text') autoH(p); keepIn(p); if ((p.type === 'input' || p.type === 'check') && !p.v) { const v = newVar(p.type === 'check' ? 'チェック' : '入力', p.type === 'check' ? 'bool' : 'num'); if (p.type === 'check') v.keep = true; M.W.vars.push(v); p.v = v.id; } g.parts.push(p); });
  if (p.type === 'skin' && !p.shop) { const s = M.W.pages.flatMap(x => x.parts).find(x => x.type === 'shop'); if (s) p.shop = s.id; }
  M.sel = p.id; M.ptab = 0; drawTab();
}
function delPart(p) { mut(() => { const g = curPage(); g.parts = g.parts.filter(x => x !== p); for (const k in M.W.links) if (k.startsWith(`${g.id}|${p.id}:`)) delete M.W.links[k]; }); M.sel = null; drawTab(); }
/* コピー：中の番号（記録の項目・しんだんの結果）も新しくする */
function dupPart(p) { const c = clone(p); c.id = uid(); const m = {}; const re = x => (m[x.id] = uid() + Math.random().toString(36).slice(2, 4), { ...x, id: m[x.id] }); if (c.items) c.items = c.items.map(re).map(i => i.type === 'diff' ? { ...i, a: m[i.a] || i.a, b: m[i.b] || i.b } : i); if (c.rs) { c.rs = c.rs.map(re); c.qs.forEach(q => q.ch.forEach(a => { a.r = m[a.r] || a.r; })); } if (c.scenes) c.scenes = c.scenes.map(re); return c; }
function moveZ(p, d) { mut(() => { const a = curPage().parts, i = a.indexOf(p), j = clamp(i + d, 0, a.length - 1); a.splice(i, 1); a.splice(j, 0, p); }); drawPhone(); if (M.left === 'layer') drawLeft(); }
/* ---- 画像 ---- */
async function newImage() {
  if (!await okAsk('画像を取りこみます', '写真は使えません。自分でかいた絵や図だけにしてね。\n名前・顔・住所が入っていないか、たしかめよう。', '絵を選ぶ')) return null;
  const [f] = await pickFiles('image/png,image/jpeg,image/webp,image/gif,image/svg+xml'); if (!f) return null;
  try { const r = await shrinkImage(await readFile(f, 'readAsDataURL')); const id = uid(); M.media[id] = r.data; const m = { id, name: f.name.replace(/\.[^.]+$/, '').slice(0, 20), w: r.w, h: r.h }; M.W.media.push(m); M.dirty = true; return m; } catch (e) { toast('この画像は読みこめませんでした'); return null; }
}
/* 取りこみずみの絵から選ぶ（なければすぐ取りこむ） */
function pickImage() {
  return new Promise(res => {
    let pg = 0, m, ended = false; const end = v => { if (ended) return; ended = true; closeModal(m); res(v); };
    const box = h('div', { class: 'dlg wide' }); const draw = () => {
      const ls = M.W.media.filter(x => M.media[x.id]), n = Math.max(1, Math.ceil(ls.length / 10)); pg = clamp(pg, 0, n - 1);
      box.replaceChildren(h('div', { class: 'dlg-t' }, '絵を選ぶ'), h('div', { class: 'mg' }, ls.slice(pg * 10, pg * 10 + 10).map(x => h('button', { type: 'button', class: 'mc', title: x.name, onclick: () => end(x) }, h('img', { src: M.media[x.id], alt: x.name }))), ls.length ? null : h('div', { class: 'll-c' }, 'まだ絵がありません。「新しい絵を取りこむ」を押してね')),
        h('div', { class: 'dlg-b' }, btn('image', '新しい絵を取りこむ', async () => { const x = await newImage(); if (x) end(x); }, 'pri'), pager(pg, n, i => { pg = i; draw(); }), btn('x', 'やめる', () => end(null))));
    }; draw(); m = openModal(box, () => end(null));
  });
}
async function addImage() { const m = await pickImage(); if (!m) return; const p = newPart('image'), k = Math.min(220 / m.w, 220 / m.h, 1); p.media = m.id; p.name = m.name; p.w = Math.max(24, m.w * k); p.h = Math.max(24, m.h * k); addPart(p); }

/* ---- ページを足す・しくみを足す ---- */
function cards(list, on) { return h('div', { class: 'cds' }, list.map(([k, t, d, i]) => h('button', { type: 'button', class: 'cd', onclick: () => on(k) }, ic(i, 34), h('b', null, t), h('span', { 'data-fit': '13,9' }, d)))); }
function addPageDialog(flow, key, q) {
  if (M.W.pages.length >= 40) return toast('ページは40枚までです');
  let m; m = openModal(h('div', { class: 'dlg wide' }, h('div', { class: 'dlg-t' }, 'どんなページを足しますか？'), cards([['free', '自由ページ', '文字や絵やボタンを好きに置く', 'plus'], ...WIDGETS], k => {
    closeModal(m); const w = WIDGETS.find(x => x[0] === k); let nm = w ? w[1] : 'ページ', b = nm, i = 2; while (M.W.pages.some(p => p.name === nm)) nm = b + i++;
    const g = newPage(nm, k); [g.nx, g.ny] = flow ? freeSpot(q) : pageSpot();
    mut(() => { M.W.pages.push(g); if (key) M.W.links[key] = g.id; }); M.page = g.id; M.sel = null; M.pgI = 99; if (flow) F.sel = g.id; drawTab();
  }), h('div', { class: 'dlg-b' }, btn('x', 'やめる', () => closeModal(m)))));
}
function widgetDialog() { let m; m = openModal(h('div', { class: 'dlg wide' }, h('div', { class: 'dlg-t' }, 'このページに置くしくみ'), cards([...WIDGETS, ['skin', '着せかえの絵', 'ショップで選んだ絵を、ここに出す', 'user']], k => { closeModal(m); addPart(newPart(k)); }), h('div', { class: 'dlg-b' }, btn('x', 'やめる', () => closeModal(m))))); }
