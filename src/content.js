/* ===== 大きな画面で中身を作る（クイズ・お話・記録・くらべる・しんだん） ===== */
function contentDialog(p) {
  const S = { i: 0, pg: 0 }, box = h('div', { class: 'dlg big' }), body = h('div', { class: 'cx' }); let m;
  const E = (fn, key) => mut(fn, key && p.id + 'd' + key), D = () => { body.replaceChildren(...CONTENT[p.type](p, S, E, D).flat(9).filter(Boolean)); fitAll(box); };
  box.append(h('div', { class: 'dlg-t' }, { quiz: 'クイズの問題を作る', story: 'お話を作る', record: '記録の項目を決める', compare: 'くらべる中身を決める', diag: 'しんだんを作る', shop: 'ショップの品物を決める' }[p.type]), body, h('div', { class: 'dlg-b' }, btn('check', 'できた', () => closeModal(m), 'pri')));
  D(); m = openModal(box, () => { if (M.tab === 'page') { drawPhone(); drawProps(); drawLeft(); } }); return m;
}
/* 左の番号ボタン（1〜20）と、足す・消す・順番 */
function numbers(ls, S, E, D, make, max, word) {
  S.i = clamp(S.i, 0, ls.length - 1);
  return h('div', { class: 'cx-l' }, h('div', { class: 'nm' }, ls.map((_, i) => h('button', { type: 'button', class: 'nb' + (i === S.i ? ' on' : ''), onclick: () => { S.i = i; D(); } }, String(i + 1)))),
    h('div', { class: 'g2' }, btn('up', '前へ', () => { if (S.i) { E(() => ls.splice(S.i - 1, 0, ls.splice(S.i, 1)[0])); S.i--; D(); } }), btn('down', '後ろへ', () => { if (S.i < ls.length - 1) { E(() => ls.splice(S.i + 1, 0, ls.splice(S.i, 1)[0])); S.i++; D(); } })),
    btn('plus', word + 'を足す', () => { if (ls.length >= max) return toast(`${max}こまでです`); E(() => ls.splice(S.i + 1, 0, make())); S.i++; D(); }, 'dash'), btn('trash', 'これを消す', () => { if (ls.length < 2) return toast('最後の1つは消せません'); E(() => ls.splice(S.i, 1)); D(); }, 'del'));
}
const picBtn = (o, k, E, D, t) => h('div', { class: 'pb' }, o[k] && M.media[o[k]] ? h('img', { src: M.media[o[k]], alt: '' }) : h('span', null, t + 'なし'), h('div', { class: 'pb-b' }, btn('image', o[k] ? '変える' : t + 'を選ぶ', async () => { const m = await pickImage(); if (m) { E(() => { o[k] = m.id; }); D(); } }, 'sm'), o[k] ? btn('x', 'なくす', () => { E(() => { o[k] = null; }); D(); }, 'sm') : null));
const CONTENT = {
  quiz(p, S, E, D) {
    const l = numbers(p.qs, S, E, D, newQ, 20, '問題'), q = p.qs[S.i];
    return [l, h('div', { class: 'cx-r' }, h('div', { class: 'two' }, sec('問題', field(q.q, v => E(() => { q.q = v; }, 'q' + S.i), { area: 1, max: 120, ph: 'ここに問題を書こう' })), picBtn(q, 'img', E, D, '絵')),
      sec('答え（正解の丸を押す・使わないらんは空のまま）', h('div', { class: 'an' }, [0, 1, 2, 3].map(i => h('div', { class: 'rw' }, h('button', { type: 'button', class: 'rd' + (q.ans === i ? ' on' : ''), 'aria-label': `${i + 1}番を正解にする`, onclick: () => { E(() => { q.ans = i; }); D(); } }), field(q.ch[i] || '', v => E(() => { while (q.ch.length <= i) q.ch.push(''); q.ch[i] = v; }, 'a' + S.i + i), { max: 40, ph: '答え' + (i + 1), label: '答え' + (i + 1) }))))),
      sec('説明（答えたあとに出る）', field(q.ex, v => E(() => { q.ex = v; }, 'e' + S.i), { area: 1, max: 120 })))];
  },
  story(p, S, E, D) {
    const l = numbers(p.scenes, S, E, D, () => ({ id: uid(), bg: (p.scenes[S.i] || {}).bg || null, ch: null, name: '', text: '' }), 30, '場面'), s = p.scenes[S.i];
    return [l, h('div', { class: 'cx-r' }, h('div', { class: 'two eq' }, picBtn(s, 'bg', E, D, '背景'), picBtn(s, 'ch', E, D, '人物')), sec('話す人の名前（なくてもよい）', field(s.name, v => E(() => { s.name = v; }, 'n' + S.i), { max: 12 })), sec('文章', field(s.text, v => E(() => { s.text = v; }, 't' + S.i), { area: 1, max: 160 })),
      sec('最後の場面で選ばせる（なくてもよい）', h('div', { class: 'three' }, [0, 1, 2].map(i => field(p.choices[i] || '', v => E(() => { while (p.choices.length <= i) p.choices.push(''); p.choices[i] = v; }, 'c' + i), { max: 16, ph: '選ぶ言葉' + (i + 1) })))))];
  },
  record(p, S, E, D) {
    const mk = () => ({ id: uid() + 'i', name: 'こうもく', type: 'num', unit: '' }), l = numbers(p.items, S, E, D, mk, 12, '項目'), it = p.items[S.i], times = p.items.filter(x => x.type === 'time').map(x => [x.id, x.name]);
    return [l, h('div', { class: 'cx-r' }, sec('項目の名前', field(it.name, v => E(() => { it.name = v || 'こうもく'; }, 'n' + S.i), { max: 14 })), h('div', { class: 'nt' }, '名前・体重・病気のことは、記録しないようにしよう。'),
      sec('種類', segs([['time', '時刻'], ['num', '数字'], ['yn', 'はい・いいえ'], ['sel', '選ぶ'], ['diff', '時間の差']], it.type, v => { E(() => { it.type = v; if (v === 'sel' && !it.opts) it.opts = ['よい', 'ふつう', 'よくない']; if (v === 'diff') { const t = p.items.filter(x => x.type === 'time'); it.a = (t[0] || {}).id; it.b = (t[1] || {}).id; } }); D(); })),
      it.type === 'num' ? sec('単位', field(it.unit, v => E(() => { it.unit = v; }, 'u' + S.i), { max: 4, ph: '分・回など' })) : it.type === 'sel' ? sec('選ぶもの（1行に1つ・8こまで）', field((it.opts || []).join('\n'), v => E(() => { it.opts = v.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8); }, 'o' + S.i), { area: 1, max: 160 }))
        : it.type === 'diff' ? (times.length < 2 ? h('div', { class: 'nt' }, '先に「時刻」の項目を2つ作ってね。') : h('div', { class: 'two eq' }, sec('始まり', select(times, it.a, v => E(() => { it.a = v; }))), sec('終わり', select(times, it.b, v => E(() => { it.b = v; }))))) : null,
      it.type === 'diff' ? h('div', { class: 'nt' }, '自動で計算します。ねた時刻と起きた時刻から、すいみん時間が出せます。') : null)];
  },
  shop(p, S, E, D) {
    const l = numbers(p.items, S, E, D, () => ({ id: uid() + 'i', name: '新しい絵', img: null, price: 5 }), 20, '品物'), it = p.items[S.i];
    return [l, h('div', { class: 'cx-r' }, h('div', { class: 'two' }, sec('品物の名前', field(it.name, v => E(() => { it.name = v || '品物'; }, 'n' + S.i), { max: 12 })), picBtn(it, 'img', E, D, '絵')), sec('交換に必要なポイント（0にすると、最初から持っている）', field(it.price, v => E(() => { it.price = Math.max(0, v); }, 'p' + S.i), { num: 1, max: 6, label: '必要なポイント' })),
      it.img && M.media[it.img] ? h('div', { class: 'sp-big' }, h('img', { src: M.media[it.img], alt: '' })) : h('div', { class: 'nt lg' }, '班の人がかいた絵を選ぼう。同じ大きさでかくと、着せかえたときにきれいにそろうよ。'))];
  },
  compare(p, S, E, D) {
    const vs = t => varOpts(t), ls = (a, ph, n) => field(a.join('\n'), v => E(() => { a.splice(0, 99, ...v.split('\n').map(s => s.trim()).filter(Boolean).slice(0, n)); }, ph), { area: 1, max: 120, done: D });
    const tb = p.mode === 'table' && p.rows.length ? h('div', { class: 'tbl', style: `grid-template-columns:1.2fr repeat(${Math.max(1, p.cols.length)},1fr)` }, h('b', null, ''), (p.cols.length ? p.cols : ['数字']).map(c => h('b', null, c)), p.rows.map((r, i) => [h('b', null, r), (p.cols.length ? p.cols : ['']).map((_, j) => field((p.table[i] || [])[j], v => E(() => { while (p.table.length <= i) p.table.push([]); p.table[i][j] = v; }, 't' + i + j), { num: 1, max: 8, label: r }))])) : null;
    return [h('div', { class: 'cx-h' }, sec('くらべる「はこ」（数字）', select(vs(['num']), p.v, v => E(() => { p.v = v || null; }))), h('div', { class: 'two eq' }, sec('自分の名前', field(p.la, v => E(() => { p.la = v; }, 'la'), { max: 10 })), sec('相手の名前', field(p.lb, v => E(() => { p.lb = v; }, 'lb'), { max: 10 }))),
      h('div', { class: 'two eq' }, sec('単位', field(p.unit, v => E(() => { p.unit = v; }, 'un'), { max: 4 })), sec('よい記録は', segs([[false, '大きい'], [true, '小さい']], p.low, v => { E(() => { p.low = v; }); D(); }))),
      sec('出典など', field(p.note, v => E(() => { p.note = v; }, 'no'), { area: 1, max: 90 }))),
    h('div', { class: 'cx-h' }, sec('くらべる相手', segs([['fixed', 'いつも同じ数字'], ['table', '表からさがす']], p.mode, v => { E(() => { p.mode = v; }); D(); })),
      p.mode === 'fixed' ? sec('数字', field(p.fixed, v => E(() => { p.fixed = v; }, 'fx'), { num: 1, max: 8 })) : [h('div', { class: 'two eq' }, sec('たて（はこ）', select(vs(['text']), p.rv, v => E(() => { p.rv = v || null; }))), sec('横（はこ）', select(vs(['text']), p.cv, v => E(() => { p.cv = v || null; })))), h('div', { class: 'two eq lo' }, sec('たての言葉（8まで）', ls(p.rows, 'rw', 8)), sec('横の言葉（4まで）', ls(p.cols, 'cl', 4))), tb])];
  },
  diag(p, S, E, D) {
    S.m = S.m || 'q'; const top = segs([['q', '質問'], ['r', '結果']], S.m, v => { S.m = v; S.i = 0; D(); });
    if (S.m === 'r') {
      const l = numbers(p.rs, S, E, D, () => ({ id: uid() + 'r', name: 'タイプ' + (p.rs.length + 1), text: '' }), 6, '結果'), r = p.rs[S.i]; l.prepend(top);
      return [l, h('div', { class: 'cx-r' }, h('div', { class: 'two' }, sec('結果の名前', field(r.name, v => E(() => { r.name = v; }, 'rn' + S.i), { max: 16 })), picBtn(r, 'img', E, D, '絵')), sec('説明', field(r.text, v => E(() => { r.text = v; }, 'rt' + S.i), { area: 1, max: 160 })), h('div', { class: 'nt' }, '一番多く選ばれた結果が出ます。'))];
    }
    const l = numbers(p.qs, S, E, D, () => ({ q: '', ch: p.rs.slice(0, 4).map(r => ({ t: '', r: r.id })) }), 12, '質問'), q = p.qs[S.i]; l.prepend(top); const rs = p.rs.map(r => [r.id, r.name || '結果']);
    return [l, h('div', { class: 'cx-r' }, sec('質問', field(q.q, v => E(() => { q.q = v; }, 'q' + S.i), { area: 1, max: 100 })), sec('答えと、近づく結果', h('div', { class: 'an' }, [0, 1, 2, 3].map(i => h('div', { class: 'rw dg' }, field((q.ch[i] || {}).t || '', v => E(() => { while (q.ch.length <= i) q.ch.push({ t: '', r: p.rs[0].id }); q.ch[i].t = v; }, 'a' + S.i + i), { max: 30, ph: '答え' + (i + 1) }), select(rs, (q.ch[i] || {}).r, v => E(() => { while (q.ch.length <= i) q.ch.push({ t: '', r: p.rs[0].id }); q.ch[i].r = v; }), '近づく結果'))))))];
  }
};

/* ===== おためし ===== */
const TS = { log: [], win: null };
function drawTest() {
  TS.log = []; const fr = h('iframe', { class: 'tf', title: 'おためし' }), logB = h('div', { class: 'lgb', id: 'ts-log' }), varB = h('div', { class: 'll', id: 'ts-var' });
  $('#ed-left').replaceChildren(h('div', { class: 'rt' }, 'はこの中身'), varB, h('div', { class: 'sp' }), btn('refresh', '最初から', () => drawTest()), btn('clock', '次の日にする', () => TS.win && TS.win.postMessage({ am: 2, t: 'day' }, '*')), btn('clock', '1時間すすめる', () => TS.win && TS.win.postMessage({ am: 2, t: 'hour' }, '*')), h('div', { class: 'nt' }, 'おためしの記録は残りません。'));
  $('#ed-main').replaceChildren(h('div', { class: 'tf-w' }, fr)); fr.srcdoc = exportHtml(M.W, M.media, true); TS.win = null; fr.onload = () => { TS.win = fr.contentWindow; };
  $('#ed-right').replaceChildren(h('div', { class: 'rt' }, '動いたルール'), logB, h('div', { class: 'nt' }, '新しいものが上に出ます。'));
  TS.fr = fr; drawTestInfo([], '');
}
function drawTestInfo(vars) { const v = $('#ts-var'); if (!v) return; v.replaceChildren(...(vars.length ? vars.slice(0, 8).map(([n, x]) => h('div', { class: 'tv' }, h('span', { 'data-fit': '14,8' }, n), h('b', { 'data-fit': '14,8' }, x === true ? 'はい' : x === false ? 'いいえ' : x === '' ? '（空）' : String(x)))) : [h('div', { class: 'll-c' }, 'はこはありません')])); fitAll(v); }
addEventListener('message', e => {
  if (!TS.fr || !TS.fr.isConnected || e.source !== TS.fr.contentWindow || !e.data || e.data.am !== 1) return;
  if (e.data.t === 'vars') drawTestInfo(e.data.vars);
  if (e.data.t === 'log') { TS.log.unshift(e.data); TS.log.length = Math.min(TS.log.length, 11); const l = $('#ts-log'); if (l) { l.replaceChildren(...TS.log.map((x, i) => h('div', { class: 'lr' + (i ? '' : ' new'), style: `border-color:${NODE_COL[x.kind] || '#17233a'}` }, h('span', { 'data-fit': '14,8' }, (x.kind === 'page' ? 'ページ：' : '') + x.name)))); fitAll(l); } }
});
/* ===== 書き出す ===== */
let outI = 0;
function drawOut() {
  const W = M.W, cs = checkWork(W), html = exportHtml(W, M.media), size = new Blob([html]).size, big = size > 9.5 * 1048576, per = 6, n = Math.max(1, Math.ceil(cs.length / per)); outI = clamp(outI, 0, n - 1);
  $('#ed-left').replaceChildren(); $('#ed-right').replaceChildren();
  const row = (t, v) => h('div', { class: 'ot-r' }, h('span', null, t), h('b', { 'data-fit': '15,9' }, v));
  $('#ed-main').replaceChildren(h('div', { class: 'ot' },
    h('div', { class: 'ot-c' }, h('div', { class: 'ot-h' }, ic('save', 30), '続きを作るためのファイル'), h('div', { class: 'nt lg' }, 'グループの人に渡したり、別の端末で続きを作ったりするときに使います。アプリを使った人の記録は入りません。'), h('div', { class: 'ot-x' }, row('形', 'JSONファイル'), row('最後に直した時刻', fmtDate(W.updated)), h('div', { class: 'nt' }, '2人が別々に直すと、あとで1つに合わせられません。直す人を1人に決めよう。')), btn('down', '作品ファイルを書き出す', async () => { await saveNow(); const t = new Date(); download(`${safeName(W.title)}_${dkey(t).replace(/-/g, '')}-${pad2(t.getHours())}${pad2(t.getMinutes())}.json`, exportJson(W, M.media)); toast('書き出しました'); }, 'big')),
    h('div', { class: 'ot-c' }, h('div', { class: 'ot-h' }, ic('star', 30), '完成したアプリ'), h('div', { class: 'nt lg' }, 'スマホで使えるHTMLファイルです。先生に確認してもらってから、使ってもらおう。'), h('div', { class: 'ot-x' }, row('大きさ', fmtSize(size) + (big ? '（大きすぎます）' : '')), row('ページ', W.pages.length + '枚'), row('個人情報の表示', keepsData(W) ? '記録はブラウザにだけ残る' : '入力は保存されない'), big ? h('div', { class: 'nt bad' }, 'Canvaにのせられるのは10MBまでです。絵をへらしてください。') : null), btn('down', '完成アプリを書き出す', finishDialog, 'big pri')),
    h('div', { class: 'ot-c' }, h('div', { class: 'ot-h' }, ic(cs.length ? 'warn' : 'check', 30), cs.length ? `直すとよい所（${cs.length}）` : 'まちがいは見つかりません'), h('div', { class: 'ot-x' }, cs.slice(outI * per, outI * per + per).map(c => h('button', { type: 'button', class: 'ot-e', 'data-fit': '13,8', onclick: () => { const g = pageOf(W, c.n); if (g && c.p) { M.tab = 'page'; M.page = g.id; M.sel = c.p; M.ptab = 0; M.pgI = Math.floor(W.pages.indexOf(g) / 7); drawTab(); } else { M.tab = 'flow'; drawTab(); showNode(c.n); } } }, c.t))), cs.length ? pager(outI, n, i => { outI = i; drawOut(); }) : null)));
  fitAll($('#ed-main'));
}
function finishDialog() {
  const items = ['名前や学校名、住所を書いていない', '写真や、人の顔・名札が入っていない', 'おためしで、最後まで動いた', '使う人がいやな気持ちになる言葉がない'], on = items.map(() => false); let m;
  const box = h('div', { class: 'dlg mid' }), draw = () => {
    box.replaceChildren(h('div', { class: 'dlg-t' }, '書き出す前にたしかめよう'), h('div', { class: 'fc' }, items.map((t, i) => h('button', { type: 'button', class: 'fi' + (on[i] ? ' on' : ''), 'aria-pressed': String(on[i]), onclick: () => { on[i] = !on[i]; draw(); } }, h('i', null, on[i] ? ic('check') : null), t))), h('div', { class: 'tch' }, '先生に確認してもらってね'),
      h('div', { class: 'dlg-b' }, btn('x', 'やめる', () => closeModal(m)), btn('down', '書き出す', async () => {
        if (!on.every(Boolean)) return toast('4つとも、たしかめてから押してね'); await saveNow(); closeModal(m); download(safeName(M.W.title) + '.html', exportHtml(M.W, M.media), 'text/html');
        ask('完成アプリを書き出しました', [{ label: 'わかった', value: 1, icon: 'check', cls: 'pri' }], '使ってもらう前に、先生に確認してもらってね。');
      }, 'pri' + (on.every(Boolean) ? '' : ' off'))));
  }; draw(); m = openModal(box);
}
