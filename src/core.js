/* ===== 共通：メーカーと完成アプリの両方で使う ===== */
const APP_ID = 'app-maker', FILE_VER = 2;
const PW = 360, PH = 640, PB = 604; // 画面の広さ（下の36は「個人情報」の表示。部品は置けない）
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  addKids(el, kids);
  return el;
}
function addKids(el, kids) {
  for (const c of kids) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) addKids(el, c);
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
}
/* append などに null・false・配列をそのまま渡せるようにする */
for (const k of ['append', 'prepend', 'replaceChildren']) { const f = Element.prototype[k]; Element.prototype[k] = function (...a) { return f.apply(this, a.flat(Infinity).filter(x => x != null && x !== false)); }; }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = v => { const n = parseFloat(String(v == null ? '' : v).normalize('NFKC')); return isFinite(n) ? n : 0; };
const okColor = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
const pad2 = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const addDay = (k, n) => { const [y, m, d] = k.split('-').map(Number); return dkey(new Date(y, m - 1, d + n)); };
const fmtSec = s => { s = Math.max(0, Math.round(s)); const H = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (H ? H + ':' + pad2(m) : m) + ':' + pad2(s % 60); };
const round1 = n => Math.round(n * 100) / 100;
/* 背景の色に合わせて、読みやすい文字の色（白か黒）を選ぶ */
function fgOn(c) {
  const n = parseInt(okColor(c, '#ffffff').slice(1), 16);
  const L = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2] > 0.3 ? '#17233a' : '#ffffff';
}
/* 文字を箱に入れる：はみ出したら小さくする（data-fit="最大,最小"） */
function fitText(el) {
  const [mx, mn] = el.dataset.fit.split(',').map(Number);
  let fs = mx; el.style.fontSize = fs + 'px';
  if (!el.clientHeight && !el.clientWidth) return;
  while (fs > mn && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
}
function fitAll(root) { $$('[data-fit]', root).forEach(fitText); }

/* ---- 記録の項目 ---- */
const isNumItem = it => ['num', 'time', 'diff', 'yn'].includes(it.type);
const hm = v => { const m = /^(\d+):(\d+)$/.exec(v || ''); return m ? +m[1] + m[2] / 60 : null; };
/* 記録の値を数字にする（時刻は「時」：21:30 → 21.5）。ないときは null */
function itemNum(p, it, row) {
  if (!row) return null;
  if (it.type === 'diff') { const a = hm(row[it.a]), b = hm(row[it.b]); return a == null || b == null ? null : round1((b - a + 24) % 24); }
  const v = row[it.id];
  if (v == null || v === '') return null;
  if (it.type === 'time') return hm(v);
  if (it.type === 'yn') return v ? 1 : 0;
  return it.type === 'num' ? num(v) : null;
}
const hourText = n => { const m = Math.round(n * 60); const H = Math.floor(m / 60); return (H ? H + '時間' : '') + (m % 60 || !H ? m % 60 + '分' : ''); };

/* ---- 作品の中のものを探す ---- */
const pageOf = (w, id) => w.pages.find(p => p.id === id);
const nodeOf = (w, id) => pageOf(w, id) || w.nodes.find(n => n.id === id);
function partOf(w, id) { for (const g of w.pages) for (const p of g.parts) if (p.id === id) return p; return null; }
const varOf = (w, id) => w.vars.find(v => v.id === id);
/* 条件や表示に使える値の一覧 */
function listRefs(w) {
  const out = w.vars.map(v => ({ key: 'var:' + v.id, label: v.name, type: v.type }));
  for (const g of w.pages) for (const p of g.parts) {
    if (p.type === 'record') {
      out.push({ key: 'streak:' + p.id, label: `${g.name}：続いた日数`, type: 'num' }, { key: 'days:' + p.id, label: `${g.name}：記録した日数`, type: 'num' });
      for (const it of p.items) {
        out.push({ key: `rec:${p.id}:${it.id}`, label: `今日の${it.name}` + (it.type === 'time' ? '（時）' : it.type === 'diff' ? '（時間）' : ''), type: it.type === 'yn' ? 'bool' : it.type === 'sel' ? 'text' : 'num' });
        if (it.type === 'num' || it.type === 'diff') out.push({ key: `avg:${p.id}:${it.id}`, label: `${it.name}の7日の平均`, type: 'num' });
      }
    }
    if (p.type === 'shop') { out.push({ key: 'shop:' + p.id, label: `${g.name}：選んでいるもの`, type: 'text' }); for (const it of p.items) out.push({ key: `own:${p.id}:${it.id}`, label: `「${it.name}」を持っている`, type: 'bool' }); }
    if (p.type === 'timer') out.push({ key: 'timer:' + p.id, label: `${g.name}：計った時間（分）`, type: 'num' });
    if (p.type === 'quiz') out.push({ key: 'quiz:' + p.id, label: `${g.name}：正解の数`, type: 'num' });
    if (p.type === 'diag') out.push({ key: 'diag:' + p.id, label: `${g.name}：しんだん結果`, type: 'text' });
  }
  out.push({ key: 'hour', label: '今の時刻（時）', type: 'num' }, { key: 'dow', label: '今日の曜日', type: 'text' });
  return out;
}
const refOf = (w, key) => listRefs(w).find(r => r.key === key);
/* 部品から出る「できごと」（つなげる画面の丸） */
function portsOf(p) {
  switch (p.type) {
    case 'button': return [['tap', (p.text || '絵のボタン') + ' を押す']];
    case 'image': return p.tap ? [['tap', (p.name || '画像') + ' を押す']] : [];
    case 'check': return [['on', (p.text || 'チェック') + ' をつける']];
    case 'quiz': return [['end', 'クイズが終わる'], ['perfect', '全問正解する']];
    case 'story': { const c = (p.choices || []).filter(Boolean); return c.length ? c.map((t, i) => ['c' + i, '「' + t + '」を選ぶ']) : [['end', 'お話が終わる']]; }
    case 'timer': return [['zero', p.mode === 'up' ? '止める' : '0になる'], ...(p.mode !== 'up' && p.mark > 0 ? [['mark', '残り' + fmtSec(p.mark) + 'になる']] : [])];
    case 'shop': return [['buy', '交換する'], ['use', '絵を選ぶ']];
    case 'record': return [['save', '記録する']];
    case 'diag': return p.rs.map((r, i) => ['r' + r.id, '結果が「' + (r.name || i + 1) + '」']);
  }
  return [];
}
/* 記録やポイントを端末に残すアプリか */
const keepsData = w => w.vars.some(v => v.keep) || w.pages.some(g => g.parts.some(p => (p.type === 'record' && p.keep) || (p.type === 'timer' && p.clock) || p.type === 'shop'));
const privacyText = w => '個人情報は収集されません。' + (keepsData(w) ? '記録はこのブラウザにだけ残ります。' : '入力した内容は保存されません。');

/* ---- 古いファイルを今の形に直す（形を変えたら、ここに変換を足して FILE_VER を上げる） ---- */
const MIGRATE = { 1: () => {} /* 2：ショップと着せかえの部品がふえた（1の作品はそのまま使える） */ };
function fixWork(w, ver) {
  for (let v = ver || 1; v < FILE_VER; v++) if (MIGRATE[v]) MIGRATE[v](w);
  const arr = (o, k) => { if (!Array.isArray(o[k])) o[k] = []; };
  arr(w, 'pages'); arr(w, 'nodes'); arr(w, 'vars'); arr(w, 'groups'); arr(w, 'media');
  w.links = w.links || {}; w.plan = Object.assign({ who: '', what: '', how: '' }, w.plan);
  w.back = Object.assign({ text: 'もどる', color: '#17233a', shape: 'round', size: 1, mode: 'text', media: null }, w.back);
  w.title = w.title || 'むだい'; w.author = w.author || '';
  for (const g of w.pages) {
    arr(g, 'parts'); g.bg = okColor(g.bg, '#fff9e8'); g.name = g.name || 'ページ';
    g.nx = +g.nx || 0; g.ny = +g.ny || 0;
    g.parts = g.parts.filter(p => p && PART_DEF[p.type]).map(p => Object.assign(newPart(p.type), p));
  }
  w.nodes = w.nodes.filter(n => n && ['if', 'set', 'act'].includes(n.type));
  const okId = /^[\w-]{1,60}$/; w.pages = w.pages.filter(g => okId.test(g.id)); w.nodes = w.nodes.filter(n => okId.test(n.id)); w.groups = w.groups.filter(g => okId.test(g.id));
  for (const n of w.nodes) if (n.type === 'if' && !Array.isArray(n.conds)) n.conds = [];
  for (const k in w.links) if (!/^[\w-]+\|[\w:-]+$/.test(k) || !okId.test(w.links[k])) delete w.links[k];
  if (!pageOf(w, w.start) && w.pages[0]) w.start = w.pages[0].id;
  return w;
}

/* ---- 部品のはじめの形 ---- */
const PART_DEF = {
  text: { w: 240, h: 40, text: '文字を入れてね', fs: 22, color: '#17233a', align: 'center', bold: true, bg: '' },
  image: { w: 180, h: 180, media: null, name: '', tap: false },
  button: { w: 220, h: 60, text: 'ボタン', color: '#1f5fd0', shape: 'round', mode: 'text', media: null, line: '' },
  shape: { w: 120, h: 120, shape: 'round', color: '#bfe0f5' },
  input: { w: 240, h: 72, label: '入力してね', kind: 'num', unit: '', opts: ['えらぶ1', 'えらぶ2'], v: null },
  check: { w: 260, h: 48, text: 'できた！', v: null, color: '#0f766e' },
  value: { w: 200, h: 60, pre: '', suf: '', ref: '', color: '#ffffff' },
  quiz: { w: 328, h: 450, color: '#1f5fd0', shuffle: false, qs: [] },
  story: { w: 328, h: 450, color: '#17233a', scenes: [], choices: [] },
  timer: { w: 300, h: 230, color: '#1f5fd0', mode: 'down', sec: 180, mark: 0, sound: true, auto: false, clock: false, on: '', off: '', into: '' },
  record: { w: 328, h: 380, color: '#0f766e', keep: true, items: [], btn: '記録する' },
  graph: { w: 328, h: 260, color: '#e07a00', rec: '', item: '', days: 7, kind: 'bar' },
  compare: { w: 328, h: 270, color: '#e07a00', v: null, la: 'あなた', lb: '平均', unit: '', low: false, mode: 'fixed', fixed: 10, rv: null, cv: null, rows: [], cols: [], table: [], note: '' },
  shop: { w: 328, h: 480, color: '#6d4bc3', v: null, items: [] },
  skin: { w: 180, h: 180, shop: '' },
  diag: { w: 328, h: 430, color: '#6d4bc3', qs: [], rs: [] }
};
/* しくみの部品：中身は横320で作り、部品の大きさに合わせて拡大・縮小する。低くできる限界（横320のとき） */
const WIDGET_MIN = { quiz: 380, story: 300, timer: 200, record: 210, graph: 190, compare: 230, shop: 290, diag: 370 };
function newPart(type) {
  const p = Object.assign({ id: uid(), type, x: 0, y: 0 }, clone(PART_DEF[type]));
  if (type === 'quiz') p.qs = [newQ()];
  if (type === 'story') p.scenes = [{ id: uid(), bg: null, ch: null, name: '', text: 'ここにお話を書こう。' }];
  if (type === 'record') { const a = uid() + 'a', b = uid() + 'b'; p.items = [{ id: a, name: 'ねた時刻', type: 'time' }, { id: b, name: '起きた時刻', type: 'time' }, { id: uid() + 'c', name: 'すいみん時間', type: 'diff', a, b }, { id: uid() + 'd', name: '朝ごはんを食べた', type: 'yn' }]; }
  if (type === 'shop') p.items = [{ id: uid() + 'a', name: 'はじめの絵', img: null, price: 0 }, { id: uid() + 'b', name: '新しい絵', img: null, price: 5 }];
  if (type === 'diag') { p.rs = [{ id: uid() + 'a', name: 'タイプA', text: 'せつめいを書こう' }, { id: uid() + 'b', name: 'タイプB', text: 'せつめいを書こう' }]; p.qs = [{ q: 'しつもんを書こう', ch: [{ t: 'こたえ1', r: p.rs[0].id }, { t: 'こたえ2', r: p.rs[1].id }] }]; }
  return p;
}
const newQ = () => ({ q: '', img: null, ch: ['', '', ''], ans: 0, ex: '' });
/* ショップの持ち物：0ポイントのものは最初から持っている。選んでいないときは、最初に持っているもの */
function shopState(p, s) { const own = p.items.filter(i => !(i.price > 0) || (s && s.own || []).includes(i.id)), sel = own.find(i => s && i.id === s.sel) || own[0] || null; return { own: own.map(i => i.id), sel }; }
/* 完成アプリの効果音（その場で合成。素材ファイルなし） */
const SND = { c: null };
function beep(kind) {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = SND.c = SND.c || new C(); if (c.state === 'suspended') c.resume();
    const t0 = c.currentTime + 0.01;
    const N = (f, t, d, type = 'sine', v = 0.18) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t0 + t); g.gain.exponentialRampToValueAtTime(0.001, t0 + t + d); o.connect(g).connect(c.destination); o.start(t0 + t); o.stop(t0 + t + d); };
    if (kind === 'ok') { N(1319, 0, 0.35); N(1047, 0.3, 0.7); }
    else if (kind === 'ng') { N(150, 0, 0.22, 'square', 0.08); N(150, 0.28, 0.42, 'square', 0.08); }
    else if (kind === 'fan') [523, 659, 784, 1047].forEach((f, i) => N(f, i * 0.12, i === 3 ? 0.8 : 0.2, 'triangle', 0.22));
    else if (kind === 'bell') for (let i = 0; i < 3; i++) { N(880, i * 0.7, 0.6, 'sine', 0.25); N(1320, i * 0.7, 0.5, 'sine', 0.1); }
    else N(740, 0, 0.09, 'triangle', 0.12);
  } catch (e) {}
}
const SOUNDS = [['ok', 'ピンポーン'], ['ng', 'ブブー'], ['fan', 'ファンファーレ'], ['bell', 'ベル'], ['tap', 'ポン']];
