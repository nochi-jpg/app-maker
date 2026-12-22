/* ===== チュートリアル：光っている所だけ押せる。サンプルの写しで動かし、何も保存しない ===== */
const TUT = { ch: null, i: 0, step: null, el: null, clicked: false, down: false, wait: false, snap: null, base: null, k: {}, raf: 0, sig: '' };
const tBtn = (t, root) => () => $$('button', typeof root === 'string' ? $(root) || document : document.body).find(b => b.textContent.trim() === t && b.offsetWidth && !b.closest('#tut'));
const tPart = f => () => { const p = curPage() && curPage().parts.find(f); return p && $(`#ph .pt[data-id="${p.id}"]`); };
const tNode = k => () => $(`.nd[data-n="${TUT.k[k]}"],.nd[data-g="${TUT.k[k]}"]`), tOut = k => () => $(`[data-k="${TUT.k[k]}|next"]`);
const tSec = t => () => { const s = $$('#ed-right .sc').find(x => x.firstChild.textContent === t); return s && $('.f', s); };
const tFrame = f => () => { try { const d = TS.fr && TS.fr.isConnected && TS.fr.contentDocument; return d && d.querySelector('#scr') ? f(d) : null; } catch (e) { return null; } };
const inBtn = t => tFrame(d => [...d.querySelectorAll('button')].filter(b => b.textContent.trim() === t && b.offsetWidth).pop());
const fitF = () => { flowFit(); drawTab(); }, B1 = () => partOf(M.W, TUT.k.b1);
/* sel：光らせる所　next：説明だけ　done：できたかどうか（ないときは「押したら次へ」）　phone：スマホの画面の部品　typ：文字や数字を入れる　to：引っぱる先 */
const TUT_CH = [
  { t: '部品をさわる', d: '動かす・大きさを変える・色や形を変える', ic: 'pencil', steps: [
    { sel: '.ph', next: 1, m: '「読書きろくアプリ」のホームだよ。真ん中は、スマホの画面。ここで自由に改造してみよう' },
    { sel: tPart(p => p.id === TUT.k.b1), phone: 1, done: () => M.sel === TUT.k.b1, m: '「本を読む」のボタンを押して、選ぼう' },
    { sel: tPart(p => p.id === TUT.k.b1), phone: 1, by: [0, -40], done: () => { const a = TUT.base.p, b = B1(); return Math.hypot(a.x - b.x, a.y - b.y) >= 15; }, m: 'そのまま引っぱって、好きな所へ動かそう' },
    { sel: '.sb .hd-se', by: [-60, -20], done: () => { const a = TUT.base.p, b = B1(); return Math.abs(a.w - b.w) + Math.abs(a.h - b.h) >= 10; }, m: '角の丸を引っぱると、大きさが変わるよ' },
    { sel: '#ed-right .cb[title="オレンジ"]', m: '右で見た目を変えられるよ。オレンジ色にしてみよう' },
    { sel: tBtn('だ円', '#ed-right'), m: '形も変えられるよ。「だ円」を押そう' },
    { sel: tBtn('絵', '#ed-right'), m: '「絵」を押そう' },
    { sel: tBtn('絵だけ', '#ed-right'), m: '「絵だけ」にすると、かいた絵がそのままボタンになるよ' },
    { sel: '#ed-head .btn[title="元にもどす"]', m: 'まちがえてもだいじょうぶ。「元にもどす」で1つ前にもどるよ' },
    { sel: tBtn('重なり', '#ed-left'), m: '左の「重なり」を押そう' },
    { sel: '#ed-left .ll', next: 1, m: '上にある部品ほど、手前に見えるよ。目のボタンは「最初はかくす」、カギのボタンは「動かないようにする」だよ' },
    { sel: tBtn('ページ', '#ed-left'), m: '「ページ」にもどろう' },
    { sel: () => $$('#ed-left .li')[1], m: '2つ目のページ「本を読む」を開こう' },
    { sel: '#ph .backb', phone: 1, done: () => M.sel === 'back', m: '「もどる」は最初からついているよ。押してみよう' },
    { sel: '#ed-right .cb[title="緑"]', m: '緑にしてみよう。全部のページの「もどる」が変わるよ' }] },
  { t: 'つなげる', d: 'ブロックを線でつないで、行き先を決める', ic: 'branch', steps: [
    { sel: tBtn('つなげる', '#ed-head'), m: '上の「つなげる」を押そう' },
    { sel: '#fl', next: 1, before: fitF, m: 'これがアプリの中身。黒がページ、茶色が「もし」、紫がポイント、青緑がしかけだよ' },
    { sel: '#fl', hit: '.fl-t.b', wheel: 1, done: () => Math.abs(F.z / TUT.base.z - 1) > 0.12, m: 'ホイールか、2本指を上下に動かして、大きさを変えよう。左下の＋と－でもできるよ' },
    { sel: tBtn('全体を見る', '#fl'), m: '「全体を見る」を押すと、全部が見えるよ' },
    { sel: tNode('g'), before: fitF, done: () => F.sel === TUT.k.g, m: '緑のブロックは「まとまり」。いくつかのブロックを1つにたたんであるよ。押してみよう' },
    { sel: tBtn('開く', '#ed-right'), m: '「開く」を押そう' },
    { sel: () => $('.gb.open'), next: 1, before: fitF, m: '中から3つのブロックが出てきたよ。ごちゃごちゃしてきたら、まとめると見やすいよ' },
    { sel: tBtn('たたむ', '#ed-right'), m: '「たたむ」を押そう' },
    { sel: tBtn('ページ', '#ed-main'), m: '改造しよう。「＋ページ」を押して、新しいページを足すよ' },
    { sel: () => $('.modal .cd'), done: () => M.W.pages.length > TUT.base.pages, m: '「自由ページ」を選ぼう' },
    { sel: tOut('m0'), to: tNode('neu'), before() { TUT.k.neu = M.W.pages[M.W.pages.length - 1].id; fitF(); }, done: () => M.W.links[TUT.k.m0 + '|next'] === TUT.k.neu, m: '「記録したよ！」のブロックの丸を引っぱって、新しいページの上で放そう' },
    { sel: '#ed-right', next: 1, m: 'つながった！ 記録をすると、新しいページが開くようになったよ。線を押すと、ここで消せるよ' },
    { sel: '#fl-chk', next: 1, m: 'ここは「まちがい発見」。新しいページがまだ空っぽなのを、教えてくれているよ' }] },
  { t: '改造ミッション', d: 'ポイントと「もし」を変えて、ためす', ic: 'star', steps: [
    { next: 1, m: '3つのミッションにちょう戦しよう。このアプリでは、読書を記録するとポイントがたまって、ごほうびのお話が読めるよ' },
    { sel: tBtn('つなげる', '#ed-head'), m: 'まず「つなげる」を押そう' },
    { sel: tNode('p2'), before: fitF, done: () => F.sel === TUT.k.p2, m: 'ミッション1　紫の「読書ポイント ＋2」のブロックを押そう' },
    { sel: tSec('はこの名前'), typ: '本の星', done: () => { const v = varOf(M.W, TUT.k.pt).name; return v !== TUT.base.vn && v !== 'ポイント'; }, m: 'ポイントの名前を、好きな名前に変えよう。書けたら「次へ」' },
    { sel: () => $('#ed-right .ln .f'), typ: '5', done: () => { const v = nodeOf(M.W, TUT.k.p2).val; return v > 2 && v <= 100; }, m: 'ミッション2　もらえる数を、2より大きくしよう。書けたら「次へ」' },
    { sel: tNode('f1'), done: () => F.sel === TUT.k.f1, m: 'ミッション3　茶色の「ごほうび？」のブロックを押そう' },
    { sel: () => $('#ed-right .f[aria-label="くらべる値"]'), typ: '5', done: () => { const v = nodeOf(M.W, TUT.k.f1).conds[0].val; return v >= 1 && v <= nodeOf(M.W, TUT.k.p2).val; }, m: () => `ごほうびに必要なポイントを、${nodeOf(M.W, TUT.k.p2).val}以下にしよう。1回の記録で読めるようになるよ` },
    { sel: tBtn('おためし', '#ed-head'), m: '「おためし」で動かしてみよう' },
    { sel: inBtn('記録をつける'), m: '「記録をつける」を押そう' },
    { sel: inBtn('はい'), m: '「声に出して読んだ」の「はい」を押そう' },
    { sel: inBtn('記録する'), m: '「記録する」を押そう' },
    { sel: inBtn('OK'), m: 'メッセージが出たね。「OK」を押そう' },
    { sel: '#ts-var', next: 1, m: 'はこの中身がふえたよ。名前も、さっき変えたものになっているね' },
    { sel: '#ts-log', next: 1, m: '右には、動いたルールが順番に出るよ。うまく動かないときは、ここを見よう' },
    { sel: tFrame(d => d.querySelector('.backb')), m: '「もどる」を押そう' },
    { sel: inBtn('ごほうびを見る'), m: '「ごほうびを見る」を押そう' },
    { sel: () => TS.fr, next: 1, m: 'お話が読めた！ ミッション成功だよ' }] },
  { t: 'ショップと着せかえ', d: 'ポイントと交換して、キャラクターを変える', ic: 'tag', steps: [
    { sel: tPart(p => p.type === 'skin'), next: 1, m: 'このフクロウは「着せかえの絵」。ショップで選んだ絵に変わるよ' },
    { sel: () => $$('#ed-left .li')[4], m: '「着せかえ」のページを開こう' },
    { sel: tPart(p => p.type === 'shop'), phone: 1, done: () => M.sel === TUT.k.shop, m: '真ん中のショップを押そう' },
    { sel: tBtn('品物を決める', '#ed-right'), m: '「品物を決める」を押そう' },
    { sel: () => $$('.modal .nb')[1], m: 'ここで品物を作るよ。2番目の品物を押そう' },
    { sel: '.modal .pb', next: 1, m: '班の人がかいた絵は、ここから入れられるよ' },
    { sel: '.modal .f[aria-label="必要なポイント"]', typ: '3', done: () => { const v = partOf(M.W, TUT.k.shop).items[1].price; return v !== 5 && v >= 1 && v <= 10; }, m: '交換に必要なポイントを、1から10の好きな数に変えよう。書けたら「次へ」' },
    { sel: tBtn('できた', '.modal'), m: '「できた」を押そう' },
    { sel: tBtn('おためし', '#ed-head'), before() { varOf(M.W, TUT.k.pt).init = 10; }, m: '練習用に、ポイントを10入れておいたよ。「おためし」を押そう' },
    { sel: inBtn('着せかえ'), m: '「着せかえ」を押そう' },
    { sel: tFrame(d => d.querySelectorAll('.sp-b')[1]), m: 'さっき決めたポイントになっているね。押して交換しよう' },
    { sel: inBtn('本当に交換する'), m: 'まちがい防止に、もう一度押すと交換できるよ' },
    { sel: tFrame(d => d.querySelector('.backb')), m: '「もどる」を押そう' },
    { sel: tFrame(d => d.querySelector('.pt-skin')), next: 1, m: 'ホームのキャラクターが変わった！ ポイントもへっているね' }] },
  { t: 'ためして書き出す', d: '時間を進めてためし、アプリを完成させる', ic: 'down', steps: [
    { sel: tBtn('おためし', '#ed-head'), m: '「おためし」を押そう' },
    { sel: inBtn('本を読む'), m: '「本を読む」を押そう' },
    { sel: inBtn('読み始める'), m: '「読み始める」を押そう' },
    { sel: tBtn('1時間すすめる', '#ed-left'), m: '待たなくてもだいじょうぶ。「1時間すすめる」を押そう' },
    { sel: inBtn('読み終わった'), m: '「読み終わった」を押そう' },
    { sel: () => TS.fr, next: 1, m: '読み始めと読み終わりの時刻が、自動で記録に入ったよ' },
    { sel: tBtn('書き出す', '#ed-head'), m: '「書き出す」を押そう' },
    { sel: () => $$('.ot-c')[0], next: 1, m: '「作品ファイル」は、続きを作るためのもの。グループの人に渡すときに使うよ' },
    { sel: () => $$('.ot-c')[2], next: 1, m: '直すとよい所があると、ここに出るよ。押すと、その場所へ行けるよ' },
    { sel: tBtn('完成アプリを書き出す', '#ed-main'), m: '「完成アプリを書き出す」を押そう' },
    ...[0, 1, 2, 3].map(i => ({ sel: () => $$('.modal .fi')[i], m: ['1つずつたしかめるよ。名前や住所を書いていないかな？', '写真や、人の顔は入っていないかな？', 'おためしで、最後まで動いたかな？', '使う人がいやな気持ちになる言葉はないかな？'][i] })),
    { sel: '.modal .tch', next: 1, m: '書き出したアプリは、使ってもらう前に、必ず先生に確認してもらおう' },
    { sel: tBtn('やめる', '.modal'), m: '今回は練習なので「やめる」を押そう' }] }
];
function tutMenu() {
  let m; m = openModal(h('div', { class: 'dlg wide' }, h('div', { class: 'dlg-t' }, 'チュートリアル'), h('div', { class: 'dlg-s' }, '光っている所を押しながら、サンプルの「読書きろくアプリ」を改造します。ここで変えたことは残りません。'),
    h('div', { class: 'cds' }, TUT_CH.map((c, i) => h('button', { type: 'button', class: 'cd', onclick: () => tutStart(i) }, ic(c.ic, 34), h('b', null, `${i + 1}　${c.t}`), h('span', { 'data-fit': '13,9' }, c.d)))), h('div', { class: 'dlg-b' }, btn('x', 'とじる', () => closeModal(m)))));
}
function tutStart(i) {
  const r = sampleReading(); $$('.modal').forEach(x => x.remove()); M.tut = true; openWork(r); drawHead();
  Object.assign(TUT, { ch: TUT_CH[i], no: i, i: -1, k: r.key, down: false, sig: '' });
  if (!$('#tut')) $('#stage').append(h('div', { id: 'tut' }));
  $('#tut').replaceChildren(h('div', { class: 'tdim' }), h('div', { class: 'tarr' }), h('div', { class: 'tbal', role: 'dialog', 'aria-live': 'polite' }), btn('x', 'チュートリアルをやめる', tutEnd, 'tq'));
  $('#stage').classList.add('tutting'); tutNext(); cancelAnimationFrame(TUT.raf); tutLoop();
}
function tutEnd() { cancelAnimationFrame(TUT.raf); TUT.ch = TUT.step = null; const t = $('#tut'); if (t) t.remove(); $('#stage').classList.remove('tutting'); clearTimeout(saveT); M.dirty = false; M.tut = false; M.clip = null; return gotoTitle(); }
const tutState = () => ({ W: JSON.stringify(M.W), m: { page: M.page, sel: M.sel, left: M.left, ptab: M.ptab, tab: M.tab, pgI: M.pgI }, f: { x: F.x, y: F.y, z: F.z, sel: F.sel } });
function tutNext() {
  $('#toast').classList.remove('show');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const s = TUT.ch.steps[++TUT.i]; if (!s) return tutClear();
  Object.assign(TUT, { step: s, clicked: false, wait: true, lost: 0 }); if (s.before) s.before();
  const p = B1(); TUT.base = { p: p && clone(p), z: F.z, pages: M.W.pages.length, vn: varOf(M.W, TUT.k.pt).name }; TUT.snap = tutState();
  const n = TUT.ch.steps.length, nx = s.next || s.typ;
  $('#tut .tbal').replaceChildren(h('div', { class: 'tb-n' }, `${TUT.ch.t}　${TUT.i + 1} / ${n}`), h('div', { class: 'tb-m' }, typeof s.m === 'function' ? s.m() : s.m), nx ? btn('next', '次へ', () => { if (s.typ && !s.done()) return toast('まだ変わっていないよ。光っている所を直してね'); if (!TUT.wait) tutNext(); }, 'pri tb-k') : null);
  TUT.sig = ''; setTimeout(() => { TUT.wait = false; if (TUT.step === s && s.typ) { const e = tutEl(s.sel); if (e) { e.focus(); e.select && e.select(); } } }, 160);
}
function tutClear() {
  TUT.step = { free: 1 }; const i = TUT.no, last = i === TUT_CH.length - 1;
  $('#tut .tbal').replaceChildren(h('div', { class: 'tb-c' }, 'クリア！'), h('div', { class: 'tb-m' }, last ? '全部できたね。作品リストのサンプルや「新しく作る」で、自分のアプリに改造してみよう' : `「${TUT_CH[i].t}」ができるようになったよ`), h('div', { class: 'dlg-b' }, last ? null : btn('next', '次のチュートリアル', () => tutStart(i + 1), 'pri tb-k'), btn('home', 'タイトルへ', tutEnd, last ? 'pri tb-k' : ''))); TUT.sig = ''; beep('fan');
}
const tutEl = s => !s ? null : typeof s === 'function' ? s() : $(s);
/* ステージの中での場所。おためしの枠の中の部品も、同じ座標に直す */
function tutRect(el, pad = 6) {
  if (!el || !el.isConnected) return null; let r = el.getBoundingClientRect(), x = r.left, y = r.top, w = r.width, hh = r.height;
  if (el.ownerDocument !== document) { const f = TS.fr.getBoundingClientRect(), k = f.width / TS.fr.offsetWidth; x = f.left + (x + TS.fr.clientLeft) * k; y = f.top + (y + TS.fr.clientTop) * k; w *= k; hh *= k; }
  if (!w || !hh) return null; const s = $('#stage').getBoundingClientRect(), z = STAGE.s, W = $('#stage').clientWidth;
  const a = clamp((x - s.left) / z - pad, 3, W - 3), b = clamp((y - s.top) / z - pad, 3, 717); return { x: a, y: b, w: clamp((x - s.left + w) / z + pad, 3, W - 3) - a, h: clamp((y - s.top + hh) / z + pad, 3, 717) - b };
}
function tutLoop() {
  if (!TUT.ch) return; TUT.raf = requestAnimationFrame(tutLoop); const s = TUT.step; if (!s) return;
  if (TS.fr && TS.fr.contentWindow && TS.fr.contentWindow !== TUT.fw) { try { if (TS.fr.contentDocument && TS.fr.contentDocument.querySelector('#scr')) { TUT.fw = TS.fr.contentWindow; tutGuard(TUT.fw); } } catch (e) {} }
  const el = TUT.el = tutEl(s.sel), hs = [tutRect(el), s.to && tutRect(tutEl(s.to))].filter(Boolean);
  if (s.sel && !el && !TUT.wait && TUT.snap && !s.typ) { if (++TUT.lost > 240) { TUT.lost = 0; tutHeal(); } } else TUT.lost = 0; // 光らせる所が見つからないときは、手順の始めにもどす
  tutDraw(hs, s);
  if (!s.free && !s.next && !s.typ && !TUT.wait && !TUT.down && (s.done ? s.done() : TUT.clicked)) tutNext();
}
function tutDraw(hs, s) {
  const W = $('#stage').clientWidth, tb = $('#tut .tbal'), sig = JSON.stringify([hs.map(r => [r.x, r.y, r.w, r.h].map(Math.round)), W, TUT.i, tb.offsetHeight]); if (sig === TUT.sig) return; TUT.sig = sig;
  const q = hs.map(r => `x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="12"`);
  $('#tut .tdim').innerHTML = `<svg width="${W}" height="720"><defs><mask id="tm"><rect width="${W}" height="720" fill="#fff"/>${q.map(a => `<rect ${a} fill="#000"/>`).join('')}</mask></defs><rect width="${W}" height="720" fill="#0a1228" fill-opacity=".62" mask="url(#tm)"/>${q.map(a => `<rect ${a} class="tg${s.next ? ' look' : ''}"/>`).join('')}${hs.length > 1 ? (() => { const a = hs[0], b = hs[1], x1 = a.x + a.w / 2, y1 = a.y + a.h / 2, x2 = b.x + b.w / 2, y2 = b.y + b.h / 2; return `<path d="M${x1} ${y1}L${x2} ${y2}" class="tline"/>`; })() : ''}</svg>`;
  // ふきだし：光っている所と「やめる」に、なるべく重ならない場所へ
  const bw = tb.offsetWidth, bh = tb.offsetHeight, lim = [...hs, { x: 8, y: 660, w: 250, h: 56 }], pos = [];
  for (const r of hs.slice(0, 1)) pos.push([r.x + r.w + 16, r.y + r.h / 2 - bh / 2], [r.x - bw - 16, r.y + r.h / 2 - bh / 2], [r.x + r.w / 2 - bw / 2, r.y + r.h + 16], [r.x + r.w / 2 - bw / 2, r.y - bh - 16]);
  pos.push([(W - bw) / 2, (720 - bh) / 2], [W - bw - 16, 80], [W - bw - 16, 700 - bh], [16, 80], [(W - bw) / 2, 700 - bh]);
  let best = null; pos.forEach(([x, y], i) => { x = clamp(x, 10, W - bw - 10); y = clamp(y, 10, 710 - bh); const c = lim.reduce((a, r) => a + Math.max(0, Math.min(x + bw, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + bh, r.y + r.h) - Math.max(y, r.y)), 0) + i; if (!best || c < best.c) best = { c, x, y }; });
  tb.style.left = best.x + 'px'; tb.style.top = best.y + 'px';
}
/* うまくいかなかったとき：手順を始めたときの形にもどす */
function tutHeal(msg) { const s = TUT.snap; if (!s || !TUT.ch) return; if (!(TUT.step.sel && TUT.i && M.tab === 'test')) { $$('.modal').forEach(m => { if (s.m.tab === 'page' || s.m.tab === 'flow') m.remove(); }); M.W = JSON.parse(s.W); Object.assign(M, s.m); Object.assign(F, s.f, { pick: null }); drawTab(); } if (msg) toast(msg); }
/* 光っている所だけ通す */
function tutAllow(e) {
  const t = e.target, s = TUT.step; if (!s || !t || !t.closest) return false; if (t.closest('#tut .tbal,#tut .tq')) return e.type !== 'keydown' || e.key === 'Enter' || e.key === ' ';
  if (s.free || TUT.wait) return false; const el = TUT.el;
  if (e.type === 'wheel') return !!s.wheel && $('#fl').contains(t);
  if (e.type === 'keydown') return !!s.typ && t === el && !['Tab', 'Escape'].includes(e.key) && (e.key !== 'Enter' || e.isComposing || e.keyCode === 229);
  if (s.next || e.type === 'contextmenu' || e.type === 'dblclick' || !el) return false;
  if (s.hit) return !!t.closest(s.hit);
  if (s.phone) { const p = $('.ph'), r = el.getBoundingClientRect(); return p.contains(t) && e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2; }
  return el === t || el.contains(t);
}
function tutGuard(win) {
  for (const k of ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown', 'dragstart', 'drop']) win.addEventListener(k, e => {
    if (!TUT.ch) return;
    if (!tutAllow(e)) { e.stopImmediatePropagation(); if (e.cancelable && (k !== 'touchstart' || !e.target.closest || !e.target.closest('#tut'))) e.preventDefault(); return; }
    if (e.target.closest('#tut')) return;
    if (k === 'pointerdown') TUT.down = true;
    if (k === 'click') { const s = TUT.step; setTimeout(() => { if (TUT.step === s) TUT.clicked = true; }, 0); }
  }, { capture: true, passive: false });
  for (const k of ['pointerup', 'pointercancel']) win.addEventListener(k, () => { if (!TUT.ch || !TUT.down) return; const s = TUT.step; setTimeout(() => { TUT.down = false; if (TUT.step === s && s && s.done && !s.typ && !s.wheel && !s.done()) tutHeal(s.by || s.to ? 'もう一度やってみよう' : ''); }, 60); }, true);
}
tutGuard(window);
