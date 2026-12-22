/* ===== 右：選んだものの設定 ===== */
const sec = (t, ...k) => h('div', { class: 'sc' }, t ? h('div', { class: 'sc-t' }, t) : null, k);
const segs = (ls, cur, on, cls = '') => h('div', { class: 'segs ' + cls }, ls.map(([v, t]) => h('button', { type: 'button', class: 'sg' + (v === cur ? ' on' : ''), onclick: () => on(v) }, t)));
/* 入力らん：打っている間は右の画面を描き直さない */
function field(val, on, o = {}) { const f = h(o.area ? 'textarea' : 'input', { class: 'f' + (o.area ? ' fa' : ''), type: o.area ? null : 'text', inputmode: o.num ? 'decimal' : null, maxlength: o.max || 40, placeholder: o.ph || null, 'aria-label': o.label || null, value: val == null ? '' : String(val) }); f.addEventListener('input', () => on(o.num ? num(f.value) : f.value)); if (o.done) f.addEventListener('change', o.done); return f; }
const select = (ls, cur, on, label) => { const s = h('select', { class: 'f', 'aria-label': label || null }, ls.map(([v, t]) => h('option', { value: v }, t))); s.value = cur == null ? '' : cur; if (s.selectedIndex < 0) s.selectedIndex = 0; s.onchange = () => on(s.value); return s; };
function colorSec(t, cur, on, none) {
  const c = h('input', { type: 'color', value: okColor(cur, '#1f5fd0'), 'aria-label': '自分で色を作る' }); c.addEventListener('input', () => on(c.value, true)); c.addEventListener('change', () => on(c.value));
  return sec(t, h('div', { class: 'cl' }, COLORS.map(([n, v]) => h('button', { type: 'button', class: 'cb' + ((cur || '').toLowerCase() === v ? ' on' : ''), title: n, 'aria-label': n, style: 'background:' + v, onclick: () => on(v) }))),
    h('div', { class: 'rw' }, h('label', { class: 'cm' }, '自分で色を作る', c), none ? btn('', 'なし', () => on(''), cur ? '' : 'on') : null));
}
const upAll = fn => { mut(fn); drawPhone(); drawProps(); };
function tabsP(ls) { M.ptab = clamp(M.ptab, 0, ls.length - 1); return h('div', { class: 'segs tp' }, ls.map((t, i) => h('button', { type: 'button', class: 'sg' + (i === M.ptab ? ' on' : ''), onclick: () => { M.ptab = i; drawProps(); } }, t))); }
const varOpts = ts => [['', '選んでね'], ...M.W.vars.filter(v => ts.includes(v.type)).map(v => [v.id, v.name])];
const pageOpts = () => M.W.pages.map(g => [g.id, g.name]);

function drawProps() {
  const R = $('#ed-right'); if (M.tab !== 'page') return; const p = selPart(), out = [];
  if (M.sel === 'back') backProps(out); else if (!p) pageProps(out); else partProps(p, out);
  R.replaceChildren(...out.flat(9).filter(Boolean)); fitAll(R);
}
function pageProps(o) {
  const g = curPage(), W = M.W;
  o.push(h('div', { class: 'rt' }, 'ページの設定'), sec('ページの名前', field(g.name, v => { mut(() => { g.name = v || 'ページ'; }, g.id + 'n'); drawLeft(); }, { max: 14 })),
    colorSec('背景の色', g.bg, (v, live) => { mut(() => { g.bg = v; }, g.id + 'bg'); $('#ph').style.background = v; if (!live) drawProps(); }),
    sec('背景の絵', h('div', { class: 'rw' }, btn('image', g.bgImg ? '絵を変える' : '絵を選ぶ', async () => { const m = await pickImage(); if (m) upAll(() => { g.bgImg = m.id; }); }), g.bgImg ? btn('x', 'なくす', () => upAll(() => { g.bgImg = null; })) : null)),
    sec('このページ', h('div', { class: 'g2' }, btn('up', '前へ', () => movePage(-1)), btn('down', '後ろへ', () => movePage(1)), btn('copy', 'コピー', () => dupPage(g)), btn('trash', '消す', () => delPage(g), 'del')),
      g.id === W.start ? h('div', { class: 'nt' }, 'アプリを開くと、このページが最初に出ます。') : btn('home', '最初に開くページにする', () => { mut(() => { W.start = g.id; }); drawTab(); })),
    g.id !== W.start ? h('div', { class: 'nt' }, '左上の「もどる」を押すと、もどるボタンの見た目を変えられます。') : null);
}
function movePage(d) { const a = M.W.pages, g = curPage(), i = a.indexOf(g), j = clamp(i + d, 0, a.length - 1); mut(() => { a.splice(i, 1); a.splice(j, 0, g); }); M.pgI = Math.floor(j / 7); drawLeft(); }
function dupPage(g) { const c = clone(g); c.id = uid(); c.name = (g.name + '2').slice(0, 14); c.parts = c.parts.map(dupPart); c.ny += nodeH(g) + 40; mut(() => { M.W.pages.push(c); g.parts.forEach((p, i) => { for (const [k] of portsOf(p)) { const t = M.W.links[`${g.id}|${p.id}:${k}`]; if (t && !k.startsWith('r')) M.W.links[`${c.id}|${c.parts[i].id}:${k}`] = t; } }); }); M.page = c.id; M.sel = null; M.pgI = 99; drawTab(); }
async function delPage(g) { if (M.W.pages.length < 2) return toast('最後の1ページは消せません'); if (!await okAsk(`「${g.name}」を消しますか？`, '「元にもどす」でもどせます。', '消す')) return; mut(() => { delNode(g.id); if (M.W.start === g.id) M.W.start = M.W.pages[0].id; }); M.page = M.W.start; M.sel = null; F.sel = null; drawTab(); }

/* 見た目（ボタンともどるボタンで共通） */
function faceProps(o, out, change, isBack) {
  out.push(sec('文字', field(o.text, v => change(() => { o.text = v; }, 't', true), { max: isBack ? 6 : 20 })), colorSec('色', o.color, (v, live) => change(() => { o.color = v; }, 'c', live)),
    sec('形', segs([['rect', '四角'], ['round', '角丸'], ['oval', 'だ円'], ['circle', '円']], o.shape, v => change(() => { o.shape = v; if (!isBack && v === 'circle') { const s = Math.min(Math.max(o.w, o.h), 140); o.w = o.h = s; } }))));
}
function picProps(o, out, change) {
  out.push(sec('絵の使い方', segs([['text', '文字だけ'], ['both', '絵と文字'], ['image', '絵だけ']], o.mode, async v => { if (v !== 'text' && !o.media) { const m = await pickImage(); if (!m) return; change(() => { o.media = m.id; o.mode = v; }); } else change(() => { o.mode = v; }); }, 'v')),
    btn('image', o.media ? '絵を変える' : '自分でかいた絵を選ぶ', async () => { const m = await pickImage(); if (m) change(() => { o.media = m.id; if (o.mode === 'text') o.mode = 'both'; }); }, 'dash'), h('div', { class: 'nt' }, '「絵だけ」にすると、背景がすきとおったPNGは、かいた形のままボタンになります。'));
}
function backProps(o) {
  const b = M.W.back, ch = (fn, key, live) => { mut(fn, key && 'back' + key); drawPhone(); if (!live) drawProps(); };
  o.push(h('div', { class: 'rt' }, 'もどるボタン'), tabsP(['見た目', '絵']));
  if (M.ptab === 0) { faceProps(b, o, ch, true); o.push(sec('大きさ', segs([[0, '小'], [1, '中'], [2, '大']], b.size, v => ch(() => { b.size = v; })))); } else picProps(b, o, ch);
  o.push(h('div', { class: 'nt' }, '全部のページのもどるボタンが変わります。場所は左上で決まっています。'));
}
/* 押したとき：ページへ行くだけなら、ここで決められる */
function moveProps(p, o, port, label) {
  const g = curPage(), key = `${g.id}|${p.id}:${port}`, t = M.W.links[key], n = t && nodeOf(M.W, t);
  o.push(h('div', { class: 'bx' }, h('div', { class: 'sc-t' }, label), n && !n.parts ? h('div', { class: 'nt' }, `「${nodeTitle(n)}」のブロックにつながっています`) : select([['', '何もしない'], ...pageOpts().filter(x => x[0] !== g.id).map(([v, t]) => [v, `「${t}」へ行く`])], t || '', v => { mut(() => { if (v) M.W.links[key] = v; else delete M.W.links[key]; }); }, label),
    btn('branch', '「もし」やポイントをつける', () => { M.tab = 'flow'; F.sel = g.id; drawTab(); showNode(g.id); })));
}
function varSec(t, p, k, types, mk) { // 入れ先の「はこ」を選ぶ＋名前を変える
  const v = varOf(M.W, p[k]); return sec(t, select(varOpts(types), p[k] || '', x => upAll(() => { p[k] = x || null; })), h('div', { class: 'rw' }, v ? field(v.name, x => mut(() => { v.name = x || 'はこ'; }, v.id + 'n'), { max: 12, label: 'はこの名前', done: () => drawProps() }) : null, btn('plus', '新しいはこ', () => upAll(() => { const n = newVar(mk[0], mk[1]); M.W.vars.push(n); p[k] = n.id; }))));
}
function posProps(p) {
  const f = (t, k) => h('label', { class: 'ps' }, t, field(Math.round(p[k]), v => { mut(() => { p[k] = v; if (p.type === 'text') autoH(p); keepIn(p); }, p.id + k); redrawPart(p); drawOverlay(); }, { num: 1, max: 4, done: () => drawProps() }));
  return h('div', { class: 'pos' }, f('左', 'x'), f('上', 'y'), f('横', 'w'), f('高さ', 'h'));
}
function partProps(p, o) {
  const ch = (fn, key, live) => { mut(fn, key && p.id + key); keepIn(p); redrawPart(p); drawOverlay(); if (!live) drawProps(); };
  o.push(h('div', { class: 'rt', 'data-fit': '16,10' }, partName(p)));
  const lookC = t => colorSec(t || '色', p.color, (v, live) => ch(() => { p.color = v; }, 'c', live));
  switch (p.type) {
    case 'text': {
      const t = field(p.text, v => { mut(() => { p.text = v; autoH(p); keepIn(p); }, p.id + 't'); redrawPart(p); drawOverlay(); }, { area: 1, max: 400 });
      o.push(sec('文字', t), sec('大きさ', h('div', { class: 'rw' }, btn('minus', '', () => ch(() => { p.fs = clamp(p.fs - 2, 8, 120); autoH(p); }), 'sq', '小さく'), h('b', { class: 'mid' }, String(p.fs)), btn('plus', '', () => ch(() => { p.fs = clamp(p.fs + 2, 8, 120); autoH(p); }), 'sq', '大きく'), segs([[true, '太い'], [false, '細い']], p.bold, v => ch(() => { p.bold = v; autoH(p); })))),
        sec('そろえ方', segs([['left', '左'], ['center', '真ん中'], ['right', '右']], p.align, v => ch(() => { p.align = v; }))), colorSec('文字の色', p.color, (v, l) => ch(() => { p.color = v; }, 'c', l)),
        sec('ふきだしの色', h('div', { class: 'cl' }, [['なし', ''], ...COLORS.slice(0, 4), ['白', '#ffffff']].slice(0, 6).map(([n, v]) => h('button', { type: 'button', class: 'cb' + (p.bg === v ? ' on' : '') + (v ? '' : ' no'), title: n, 'aria-label': n, style: v ? 'background:' + v : '', onclick: () => ch(() => { p.bg = v; autoH(p); }) })))));
      break;
    }
    case 'button':
      o.push(tabsP(['見た目', '絵', '動き'])); if (M.ptab === 0) { faceProps(p, o, ch); o.push(sec('ふち', segs([['', 'なし'], ['#17233a', '黒'], ['#ffffff', '白'], ['#ffd54a', '黄']], p.line, v => ch(() => { p.line = v; })))); } else if (M.ptab === 1) picProps(p, o, (fn, k, l) => ch(() => { const was = p.mode; fn(); const m = M.W.media.find(x => x.id === p.media); if (p.mode === 'image' && was !== 'image' && m) p.h = p.w * m.h / m.w; }, k, l)); else moveProps(p, o, 'tap', '押したとき');
      break;
    case 'image':
      o.push(sec('名前', field(p.name, v => ch(() => { p.name = v; }, 'n', true), { max: 14 })), btn('image', p.media ? '絵を変える' : '絵を選ぶ', async () => { const m = await pickImage(); if (m) ch(() => { p.media = m.id; p.h = p.w * m.h / m.w; if (!p.name) p.name = m.name; }); }, 'dash'),
        sec('押せるようにする', segs([[false, '押せない'], [true, '押せる']], p.tap, v => ch(() => { p.tap = v; if (!v) delete M.W.links[`${curPage().id}|${p.id}:tap`]; }))));
      if (p.tap) moveProps(p, o, 'tap', '押したとき'); break;
    case 'skin': { const ss = M.W.pages.flatMap(g => g.parts.filter(x => x.type === 'shop').map(x => [x.id, g.name])); o.push(sec('どのショップの絵を出す', select([['', '選んでね'], ...ss], p.shop, v => ch(() => { p.shop = v; }))), h('div', { class: 'nt' }, ss.length ? 'ショップで「これを使う」にした絵が、ここに出ます。0ポイントの品物が、最初の絵になります。' : '先に「ショップ」のページを足してね。')); break; }
    case 'shape': o.push(sec('形', segs([['rect', '四角'], ['round', '角丸'], ['oval', 'だ円'], ['circle', '円']], p.shape, v => ch(() => { p.shape = v; if (v === 'circle') p.w = p.h = Math.min(p.w, p.h, PW); }))), lookC()); break;
    case 'input':
      o.push(sec('せつめい', field(p.label, v => ch(() => { p.label = v; }, 'l', true), { max: 20 })), sec('入力するもの', segs([['num', '数字'], ['text', '言葉'], ['sel', '選ぶ']], p.kind, v => ch(() => { p.kind = v; const x = varOf(M.W, p.v), ty = v === 'num' ? 'num' : 'text'; if (!x || x.type !== ty) { const n = newVar(p.label.slice(0, 10) || '入力', ty); M.W.vars.push(n); p.v = n.id; } }))),
        p.kind === 'num' ? sec('単位', field(p.unit, v => ch(() => { p.unit = v; }, 'u', true), { max: 6, ph: '秒・時間など' })) : p.kind === 'sel' ? sec('選ぶもの（1行に1つ・10こまで）', field(p.opts.join('\n'), v => ch(() => { p.opts = v.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10); }, 'o', true), { area: 1, max: 200 })) : null,
        varSec('入れる「はこ」', p, 'v', [p.kind === 'num' ? 'num' : 'text'], ['入力', p.kind === 'num' ? 'num' : 'text'])); break;
    case 'check': o.push(tabsP(['中身', '動き'])); if (M.ptab === 0) o.push(sec('文字', field(p.text, v => ch(() => { p.text = v; }, 't', true), { max: 30 })), lookC(), varSec('入れる「はこ」', p, 'v', ['bool'], ['チェック', 'bool'])); else moveProps(p, o, 'on', 'チェックをつけたとき'); break;
    case 'value': o.push(sec('表示するもの', select([['', '選んでね'], ...listRefs(M.W).map(r => [r.key, r.label])], p.ref, v => ch(() => { p.ref = v; }))), sec('前につける文字', field(p.pre, v => ch(() => { p.pre = v; }, 'a', true), { max: 12, ph: '今のポイント：' })), sec('後ろにつける文字', field(p.suf, v => ch(() => { p.suf = v; }, 'b', true), { max: 12, ph: 'ポイント' })), colorSec('背景の色', p.color, (v, l) => ch(() => { p.color = v; }, 'c', l), true)); break;
    case 'timer': o.push(tabsP(['中身', '見た目', '動き'])); if (M.ptab === 0) {
      const mm = (t, k) => sec(t, h('div', { class: 'rw' }, field(Math.floor(p[k] / 60), v => ch(() => { p[k] = clamp(Math.floor(v), 0, 600) * 60 + p[k] % 60; }, k, true), { num: 1, max: 3 }), h('b', null, '分'), field(p[k] % 60, v => ch(() => { p[k] = Math.floor(p[k] / 60) * 60 + clamp(Math.floor(v), 0, 59); }, k, true), { num: 1, max: 2 }), h('b', null, '秒')));
      const ds = M.W.pages.flatMap(g => g.parts.filter(x => x.type === 'record').flatMap(x => x.items.filter(i => i.type === 'diff').map(i => [x.id + ':' + i.id, `${g.name}：${i.name}`])));
      o.push(sec('タイマーの種類', segs([[false, 'リアルタイム'], [true, '時計と連動']], p.clock, v => { ch(() => { p.clock = v; if (v) p.auto = false; }); $('.ph-p').textContent = privacyText(M.W); })),
        h('div', { class: 'nt' }, p.clock ? '始めた時刻をおぼえておくので、アプリを閉じても計れます。すいみんなど、長い時間に向いています。閉じている間は音が鳴りません。' : 'アプリを開いている間だけ計ります。閉じたり、別のページへ行ったりすると止まります。歯みがきなど、短い時間に向いています。'),
        sec('はかり方', segs([['down', 'へっていく'], ['up', 'ふえていく']], p.mode, v => ch(() => { p.mode = v; }))),
        p.mode === 'down' ? [mm('時間', 'sec'), mm('とちゅうで知らせる（残り）', 'mark')] : [sec('止めたら、記録に入れる', select([['', '入れない'], ...ds], p.into, v => ch(() => { p.into = v; }))), h('div', { class: 'nt' }, ds.length ? '始めた時刻と止めた時刻が、その日の記録に入ります。' : '「記録」に「時間の差」の項目があると、選べます。')]);
    } else if (M.ptab === 1) o.push(sec('始めるボタンの文字', field(p.on, v => ch(() => { p.on = v; }, 'on', true), { max: 8, ph: 'スタート' })), p.mode === 'up' || !p.clock ? sec('止めるボタンの文字', field(p.off, v => ch(() => { p.off = v; }, 'off', true), { max: 8, ph: '止める' })) : null, sec('音', segs([[true, '鳴らす'], [false, '鳴らさない']], p.sound, v => ch(() => { p.sound = v; }))), p.clock ? null : sec('始まり方', segs([[false, '押したら'], [true, '開いたらすぐ']], p.auto, v => ch(() => { p.auto = v; }))), lookC());
    else { moveProps(p, o, 'zero', p.mode === 'up' ? '止めたとき' : '0になったとき'); if (p.mode === 'down' && p.mark > 0) moveProps(p, o, 'mark', `残り${fmtSec(p.mark)}になったとき`); if (p.clock && p.mode === 'down') o.push(h('div', { class: 'nt' }, '閉じている間に0になったときは、次にこのページを開いたときに動きます。')); } break;
    case 'graph': {
      const rs = M.W.pages.flatMap(g => g.parts.filter(x => x.type === 'record').flatMap(x => x.items.filter(isNumItem).map(i => [x.id + ':' + i.id, `${g.name}：${i.name}`])));
      o.push(sec('グラフにする記録', select([['', '選んでね'], ...rs], p.rec + ':' + p.item, v => ch(() => { [p.rec, p.item] = v ? v.split(':') : ['', '']; }))), rs.length ? null : h('div', { class: 'nt' }, '先に「しくみ」から「記録」を置いてね。'), sec('日数', segs([[7, '7日'], [14, '14日'], [30, '30日']], p.days, v => ch(() => { p.days = v; }))), sec('形', segs([['bar', 'ぼう'], ['line', '折れ線']], p.kind, v => ch(() => { p.kind = v; }))), lookC()); break;
    }
    default: { // 中身を大きな画面で作る部品
      const has = portsOf(p); o.push(tabsP(['中身', '見た目', ...(p.type === 'compare' ? [] : ['動き'])]));
      if (M.ptab === 0) o.push(btn('pencil', { quiz: '問題を作る', story: 'お話を作る', record: '項目を決める', compare: '中身を決める', diag: 'しんだんを作る', shop: '品物を決める' }[p.type], () => contentDialog(p), 'big'), h('div', { class: 'nt' }, { quiz: () => `問題は${p.qs.length}問あります。`, story: () => `場面は${p.scenes.length}つあります。`, record: () => `項目は${p.items.length}こあります。`, compare: () => '入力した「はこ」の数字を、平均などとくらべます。', diag: () => `質問が${p.qs.length}つ、結果が${p.rs.length}つあります。`, shop: () => `品物は${p.items.length}こあります。選んだ絵は、「しくみ」の「着せかえの絵」を置いた所に出ます。` }[p.type]()),
        p.type === 'quiz' ? sec('出す順番', segs([[false, '作った順'], [true, 'ばらばら']], p.shuffle, v => ch(() => { p.shuffle = v; }))) : null,
        p.type === 'shop' ? varSec('使うポイント', p, 'v', ['num'], ['ポイント', 'num']) : null,
        p.type === 'record' ? [sec('アプリを閉じたら', segs([[true, '残す'], [false, '残さない']], p.keep, v => { ch(() => { p.keep = v; }); $('.ph-p').textContent = privacyText(M.W); })), sec('ボタンの文字', field(p.btn, v => ch(() => { p.btn = v; }, 'b', true), { max: 10 }))] : null);
      else if (M.ptab === 1) o.push(lookC());
      else if (p.type === 'diag' && has.length > 3) o.push(h('div', { class: 'nt' }, '結果ごとの行き先は、つなげる画面で決めます。'), btn('branch', 'つなげる画面を開く', () => { M.tab = 'flow'; drawTab(); showNode(curPage().id); }, 'big'));
      else has.forEach(([k, t]) => moveProps(p, o, k, t + 'とき'));
    }
  }
  o.push(h('div', { class: 'sp' }), posProps(p), h('div', { class: 'g4' }, btn('', '前へ', () => moveZ(p, 1)), btn('', '後ろへ', () => moveZ(p, -1)), btn('', 'コピー', () => { const c = dupPart(p); c.x = clamp(p.x + 14, 0, PW - p.w); c.y = clamp(p.y + 14, 0, PB - p.h); addPart(c, 1); }), btn('', '消す', () => delPart(p), 'del')));
}

/* ===== つなげる画面の右 ===== */
function drawFlowProps() {
  const R = $('#ed-right'), W = M.W, o = []; if (M.tab !== 'flow') return; const re = () => { drawFlow(); drawChecks(); }, all = fn => { mut(fn); drawTab(); };
  const n = F.sel && nodeOf(W, F.sel), g = F.sel && W.groups.find(x => x.id === F.sel);
  if (F.sel && F.sel[0] === 'L' && W.links[F.sel.slice(1)]) {
    const k = F.sel.slice(1), a = nodeOf(W, k.split('|')[0]), b = nodeOf(W, W.links[k]), r = a && rowsOf(a).find(x => x.port === k.slice(k.indexOf('|') + 1));
    o.push(h('div', { class: 'rt' }, '選んだ線'), h('div', { class: 'bx' }, h('b', null, `「${a ? nodeTitle(a) : ''}」で`), h('div', null, (r ? r.t : '') + '　→'), h('b', null, `「${b ? nodeTitle(b) : ''}」へ`)), h('div', { class: 'sp' }), btn('trash', '線を消す', () => { F.sel = null; all(() => { delete W.links[k]; }); }, 'del'));
  } else if (g) {
    o.push(h('div', { class: 'rt' }, 'まとまり'), sec('名前', field(g.name, v => { mut(() => { g.name = v || 'まとまり'; }, g.id); re(); }, { max: 10 })), btn(g.open ? 'shrink' : 'expand', g.open ? 'たたむ' : '開く', () => all(() => { if (g.open) { const b = groupBox(g); g.x = Math.round(b.x + 18); g.y = Math.round(b.y + 50); g.open = false; } else { g.open = true; unfold(g); } }), 'big'), h('div', { class: 'nt' }, '開くと、中のブロックや線を直せます。'), h('div', { class: 'sp' }), btn('x', 'まとまりをやめる', () => { F.sel = null; all(() => { if (!g.open) unfold(g); W.groups = W.groups.filter(x => x !== g); }); }));
  } else if (n && n.parts) {
    o.push(h('div', { class: 'rt' }, 'ページ'), sec('名前', field(n.name, v => { mut(() => { n.name = v || 'ページ'; }, n.id + 'n'); re(); }, { max: 14 })), btn('pencil', 'このページを作る', () => { M.page = n.id; M.sel = null; M.tab = 'page'; M.pgI = Math.floor(W.pages.indexOf(n) / 7); drawTab(); }, 'big'), n.id === W.start ? h('div', { class: 'nt' }, 'アプリを開くと最初に出るページです。') : btn('home', '最初に開くページにする', () => all(() => { W.start = n.id; })), h('div', { class: 'sp' }), btn('trash', 'ページを消す', () => { M.page = n.id; delPage(n); }, 'del'));
  } else if (n && n.type === 'if') {
    o.push(h('div', { class: 'rt' }, 'もし'), sec('ブロックの名前', field(n.name || '', v => { mut(() => { n.name = v; }, n.id + 'n'); re(); }, { max: 12, ph: 'もし' })));
    if (n.conds.length > 1) o.push(segs([['and', '全部あてはまる'], ['or', 'どれかあてはまる']], n.join, v => all(() => { n.join = v; }), 'v2'));
    n.conds.forEach((c, i) => {
      const r = refOf(W, c.ref), kill = n.conds.length > 1 ? btn('x', '', () => all(() => n.conds.splice(i, 1)), 'sq', 'この条件を消す') : null;
      o.push(h('div', { class: 'bx or' }, h('div', { class: 'rw' }, select([['', '何を見る？'], ...listRefs(W).map(x => [x.key, x.label])], c.ref, v => all(() => { c.ref = v; const t = refOf(W, v); c.op = t && t.type === 'text' ? 'eq' : 'ge'; c.val = t && t.type === 'bool' ? true : t && t.type === 'text' ? '' : 1; }), '何を見る'), kill),
        !r ? null : r.type === 'bool' ? segs([[true, 'はい'], [false, 'いいえ']], c.val !== false, v => all(() => { c.val = v; })) : h('div', { class: 'rw' }, field(c.val, v => { mut(() => { c.val = v; }, n.id + 'v' + i); re(); }, { num: r.type === 'num', max: 20, label: 'くらべる値' }), select(r.type === 'num' ? [['ge', '以上'], ['le', '以下'], ['eq', 'ちょうど'], ['ne', 'ではない']] : [['eq', 'と同じ'], ['has', 'をふくむ'], ['ne', 'ではない']], c.op, v => all(() => { c.op = v; }), 'くらべ方'))));
    });
    if (n.conds.length < 3) o.push(btn('plus', '条件を足す', () => all(() => n.conds.push({ ref: '', op: 'ge', val: 1 })), 'dash'));
  } else if (n && n.type === 'set') {
    const v = varOf(W, n.v);
    o.push(h('div', { class: 'rt' }, 'ポイント（はこ）'), sec('変えるはこ', h('div', { class: 'rw' }, select([['', '選んでね'], ...W.vars.map(x => [x.id, x.name])], n.v, x => all(() => { n.v = x || null; const t = varOf(W, x); n.op = 'add'; n.val = !t || t.type === 'num' ? 1 : t.type === 'bool' ? true : ''; })), btn('plus', '新しい', () => all(() => { const x = newVar('ポイント', 'num'); W.vars.push(x); n.v = x.id; n.op = 'add'; n.val = 1; })))));
    if (v) o.push(sec('はこの名前', field(v.name, x => { mut(() => { v.name = x || 'ポイント'; }, v.id + 'n'); re(); }, { max: 12, done: () => drawFlowProps() })), h('div', { class: 'bx pu' }, h('div', { class: 'sc-t' }, 'ここに来たら'), v.type === 'num' ? [segs([['add', 'ふやす'], ['sub', 'へらす'], ['set', 'にする'], ['rand', 'くじ']], n.op, x => all(() => { n.op = x; })), h('label', { class: 'ln' }, n.op === 'rand' ? '1から いくつまで' : 'いくつ', field(n.val, x => { mut(() => { n.val = x; }, n.id + 'v'); re(); }, { num: 1, max: 8 }))] : v.type === 'bool' ? segs([[true, 'はいにする'], [false, 'いいえにする']], n.val !== false, x => all(() => { n.val = x; })) : field(n.val, x => { mut(() => { n.val = x; }, n.id + 'v'); re(); }, { max: 20, ph: '入れる言葉' })),
      v.type === 'num' ? sec('1日に何回まで', segs([[1, '1回だけ'], [0, '何回でも']], n.limit ? 1 : 0, x => all(() => { n.limit = x; }))) : null, sec('アプリを閉じたら', segs([[true, '残す'], [false, 'はじめにもどす']], !!v.keep, x => all(() => { v.keep = x; }))));
  } else if (n && n.type === 'act') {
    const ps = W.pages.flatMap(p => p.parts.map(x => [x.id, `${p.name}：${partName(x)}`]));
    o.push(h('div', { class: 'rt' }, 'しかけ'), sec('すること', select([['msg', 'メッセージを出す'], ['sound', '音を鳴らす'], ['show', '部品を出す'], ['hide', '部品をかくす']], n.act, v => all(() => { n.act = v; }))),
      n.act === 'msg' ? sec('メッセージ', field(n.text, v => { mut(() => { n.text = v; }, n.id + 't'); re(); }, { area: 1, max: 120 })) : n.act === 'sound' ? [sec('音', select(SOUNDS, n.sound, v => all(() => { n.sound = v; }))), btn('sound', '聞いてみる', () => beep(n.sound))] : [sec('どの部品', select([['', '選んでね'], ...ps], n.target, v => all(() => { n.target = v || null; }))), h('div', { class: 'nt' }, '最初はかくしておきたい部品は、「重なり」の目のボタンでかくせます。')]);
  } else o.push(h('div', { class: 'rt' }, 'つなげ方'), h('div', { class: 'nt lg' }, 'ブロックの右にある丸を引っぱって、別のブロックにつなぎます。'), h('div', { class: 'nt lg' }, '何もない所で放すと、新しいブロックを足せます。'), h('div', { class: 'nt lg' }, '線やブロックを押すと、ここで直せます。'), h('div', { class: 'nt lg' }, 'ホイールで大きく・小さく。何もない所を引っぱると動きます。'), h('div', { class: 'nt lg' }, 'もどるボタンの線は出しません。'));
  if (n && !n.parts) o.push(h('div', { class: 'sp' }), btn('trash', 'ブロックを消す', () => { F.sel = null; all(() => delNode(n.id)); }, 'del'));
  R.replaceChildren(...o.flat(9).filter(Boolean)); fitAll(R);
}
/* はこ一覧 */
function varsDialog() {
  let pg = 0, m; const box = h('div', { class: 'dlg wide' }), T = { num: '数字', text: '言葉', bool: 'はい・いいえ' };
  const draw = () => {
    const vs = M.W.vars, n = Math.max(1, Math.ceil(vs.length / 6)); pg = clamp(pg, 0, n - 1);
    box.replaceChildren(h('div', { class: 'dlg-t' }, 'はこ（ポイントや入力した内容をためておく所）'), h('div', { class: 'vl-h' }, h('span', null, '名前'), h('span', null, '種類'), h('span', null, 'はじめの中身'), h('span', null, 'アプリを閉じたら'), h('span', null, '')),
      h('div', { class: 'vls' }, vs.slice(pg * 6, pg * 6 + 6).map(v => h('div', { class: 'vr' }, field(v.name, x => mut(() => { v.name = x || 'はこ'; }, v.id + 'n'), { max: 12, label: '名前' }), h('b', null, T[v.type]), v.type === 'bool' ? segs([[true, 'はい'], [false, 'いいえ']], !!v.init, x => { mut(() => { v.init = x; }); draw(); }) : field(v.init, x => mut(() => { v.init = x; }, v.id + 'i'), { num: v.type === 'num', max: 20, label: 'はじめの中身' }), segs([[true, '残す'], [false, '残さない']], !!v.keep, x => { mut(() => { v.keep = x; }); draw(); }),
        btn('trash', '', async () => { const used = JSON.stringify([M.W.pages, M.W.nodes]).split(v.id).length - 1; if (used && !await okAsk(`「${v.name}」を消しますか？`, `${used}か所で使われています。`, '消す')) return; mut(() => { M.W.vars = M.W.vars.filter(x => x !== v); }); draw(); }, 'sq del', '消す'))), vs.length ? null : h('div', { class: 'll-c' }, 'まだ、はこがありません')),
      h('div', { class: 'dlg-b' }, Object.entries(T).map(([k, t]) => btn('plus', t, () => { mut(() => M.W.vars.push(newVar(k === 'num' ? 'ポイント' : 'はこ', k))); pg = 99; draw(); })), pager(pg, n, i => { pg = i; draw(); }), btn('check', 'とじる', () => closeModal(m), 'pri'))); fitAll(box);
  }; draw(); m = openModal(box, () => drawTab());
}
