/* ===== サンプル：読書きろくアプリ（作品リストに最初から入れる・チュートリアルでも使う） ===== */
Object.assign(ART, {
  book: [200, 160, '<path d="M100 38C76 20 42 16 14 22v106c28-6 62-2 86 16 24-18 58-22 86-16V22c-28-6-62-2-86 16z" fill="#fff" stroke="#17233a" stroke-width="7" stroke-linejoin="round"/><path d="M100 38v106" stroke="#17233a" stroke-width="7"/><path d="M34 50c16-2 32 1 46 8M34 76c16-2 32 1 46 8M34 102c16-2 32 1 46 8M166 50c-16-2-32 1-46 8M166 76c-16-2-32 1-46 8" stroke="#7fa8cf" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M146 18v44l10-10 10 10V18z" fill="#c2333a"/>'],
  owl: [200, 230, '<path d="M44 44l8-32 30 20zM156 44l-8-32-30 20z" fill="#7a5a3c"/><ellipse cx="100" cy="128" rx="74" ry="92" fill="#9a744e"/><ellipse cx="100" cy="158" rx="46" ry="56" fill="#f2dcc2"/><path d="M78 140l8 9 8-9M104 140l8 9 8-9M90 164l8 9 8-9M70 164l8 9 8-9M112 164l8 9 8-9" fill="none" stroke="#c89f74" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="84" r="30" fill="#fff" stroke="#17233a" stroke-width="6"/><circle cx="132" cy="84" r="30" fill="#fff" stroke="#17233a" stroke-width="6"/><circle cx="72" cy="86" r="12" fill="#17233a"/><circle cx="128" cy="86" r="12" fill="#17233a"/><path d="M98 80h4" stroke="#17233a" stroke-width="6"/><path d="M90 104h20l-10 18z" fill="#e07a00"/><path d="M72 218v8M84 220v8M116 220v8M128 218v8" stroke="#e07a00" stroke-width="7" stroke-linecap="round"/>'],
  forest: [400, 300, '<rect width="400" height="300" fill="#253a5e"/><circle cx="318" cy="62" r="34" fill="#ffe9a8"/><g fill="#fff"><circle cx="60" cy="40" r="3"/><circle cx="130" cy="70" r="2.5"/><circle cx="200" cy="34" r="3"/><circle cx="250" cy="90" r="2.5"/><circle cx="370" cy="120" r="3"/></g><path d="M0 230h400v70H0z" fill="#2f5d4a"/><g fill="#3d7a5f"><path d="M50 90l44 150H6zM140 120l36 120h-72zM350 100l46 140h-92z"/></g><path d="M196 206h96v40h-96z" fill="#7a5a3c"/><g><path d="M204 170h12v36h-12z" fill="#c2333a"/><path d="M219 164h14v42h-14z" fill="#ffd54a"/><path d="M236 172h11v34h-11z" fill="#4f8fe0"/><path d="M250 166h14v40h-14z" fill="#0f9a88"/><path d="M267 174h13v32h-13z" fill="#e07a00"/></g>'],
  star: [200, 190, '<path d="M100 12l26 56 62 8-45 42 12 61-55-30-55 30 12-61L12 76l62-8z" fill="#ffd54a" stroke="#17233a" stroke-width="7" stroke-linejoin="round"/>']
});
ART.owl2 = [200, 230, ART.owl[2] + '<path d="M46 44q54-44 108 0l-6 12q-48-22-96 0z" fill="#c2333a" stroke="#17233a" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="16" r="11" fill="#fff" stroke="#17233a" stroke-width="5"/><path d="M40 118q60 28 120 0v20q-60 28-120 0z" fill="#c2333a"/>'];
ART.owl3 = [200, 230, ART.owl[2].replace(/#9a744e/g, '#3f5f9e').replace(/#7a5a3c/g, '#2b4377').replace(/#f2dcc2/g, '#dbe6fb').replace(/#c89f74/g, '#8aa6da') + '<path d="M160 20l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd54a"/>'];
ART.owl4 = [200, 230, ART.owl[2] + '<path d="M58 46l-6-38 26 18 22-24 22 24 26-18-6 38z" fill="#ffd54a" stroke="#17233a" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="32" r="6" fill="#c2333a"/>'];
const READ_TITLE = '読書きろくアプリ(サンプル)', READ_VER = 1;
function sampleReading() {
  const { w, media, ms, P, G } = sampleBase('読書きろくアプリ', ['book', 'owl', 'forest', 'star', 'owl2', 'owl3', 'owl4']), nm = { book: '本', owl: 'フクロウ', forest: '本の森', star: '星', owl2: '冬のフクロウ', owl3: '夜のフクロウ', owl4: '王様フクロウ' };
  w.media.forEach(m => { for (const k in ms) if (ms[k] === m.id) m.name = nm[k]; });
  const pt = { id: uid() + 'pt', name: '読書ポイント', type: 'num', init: 0, keep: true }; w.vars.push(pt);
  const T = (text, y, o) => P('text', Object.assign({ text, x: 30, y, w: 300, h: 36 }, o)), H = t => P('text', { text: t, x: 96, y: 14, w: 248, h: 36, fs: 21, align: 'left' });
  // ページ
  const it = k => uid() + k, a = it('a'), b = it('b'), c = it('c');
  const recP = P('record', { x: 16, y: 74, w: 328, h: 480, btn: '記録する', items: [{ id: a, name: '読み始め', type: 'time' }, { id: b, name: '読み終わり', type: 'time' }, { id: c, name: '読んだ時間', type: 'diff', a, b }, { id: it('d'), name: '読んだページ', type: 'num', unit: 'P' }, { id: it('e'), name: '声に出して読んだ', type: 'yn' }, { id: it('f'), name: 'おもしろさ', type: 'sel', opts: ['とても', 'まあまあ', 'いまいち'] }] });
  const B = (text, x, y, color, o) => P('button', Object.assign({ text, x, y, w: 146, h: 74, color }, o));
  const b1 = B('本を読む', 30, 370, '#1f5fd0', { w: 300, h: 80, mode: 'both', media: ms.book }), b2 = B('記録をつける', 30, 458, '#0f766e', { h: 66 }), b3 = B('グラフ', 184, 458, '#e07a00', { h: 66 }), b4 = B('ごほうびを見る', 30, 532, '#6d4bc3', { h: 62 }), b5 = B('着せかえ', 184, 532, '#c2333a', { h: 62 });
  const shop = P('shop', { x: 16, y: 74, w: 328, h: 510, v: pt.id, items: [['owl', 0], ['owl2', 5], ['owl3', 8], ['owl4', 12]].map(([k, price]) => ({ id: it(k), name: nm[k], img: ms[k], price })) });
  const home = G('ホーム', '#fff9e8', 0, 200, [T('読書きろく', 36, { h: 56, fs: 38 }), P('skin', { shop: shop.id, x: 114, y: 98, w: 132, h: 152 }), P('value', { ref: 'var:' + pt.id, pre: '', suf: ' ポイント', x: 30, y: 264, w: 300, h: 50 }), P('value', { ref: 'streak:' + recP.id, pre: '続けて ', suf: ' 日', x: 80, y: 320, w: 200, h: 40, color: '' }), b1, b2, b3, b4, b5]);
  const tm = P('timer', { x: 30, y: 210, w: 300, h: 240, mode: 'up', clock: true, on: '読み始める', off: '読み終わった', into: recP.id + ':' + c });
  const read = G('本を読む', '#eaf6f4', 320, 0, [H('本を読む'), P('image', { media: ms.book, name: '本', x: 105, y: 78, w: 150, h: 120 }), tm, T('アプリを閉じても、時間は計れます。\n読み終わったら、もどってきてね。', 470, { h: 60, fs: 16, bold: false })]);
  const rec = G('記録', '#eaf6f4', 320, 220, [H('今日の記録'), recP]);
  const gr = G('グラフ', '#ffffff', 320, 420, [H('読んだ時間'), P('graph', { x: 16, y: 84, w: 328, h: 300, rec: recP.id, item: c, days: 7, kind: 'bar' }), P('value', { ref: 'avg:' + recP.id + ':' + c, pre: '7日の平均 ', suf: ' 時間', x: 40, y: 410, w: 280, h: 60, color: '#fff1dc' })]);
  const sh = G('着せかえ', '#fdeef0', 320, 780, [H('着せかえ'), shop]);
  const S = (ts, choices) => P('story', { x: 16, y: 74, w: 328, h: 510, color: '#17233a', choices, scenes: ts.map((text, i) => ({ id: uid() + 's' + i, bg: ms.forest, ch: ms.owl, name: 'フクロウ', text })) });
  const s1 = S(['ようこそ、本の森へ。ここは、読んだ人だけが来られる図書館だよ。', 'きみが本を読むたびに、森の本だなに新しい本がふえるんだ。', 'もっと読むと、だれも開いたことのない本が見つかるらしいよ。'], ['続きを読む', 'ホームへ']), s2 = S(['見つけたね。これが、だれも開いたことのない本。', '中は、まっ白なページばかり。ここには、きみのお話を書くんだ。', '読んだ人は、書く人にもなれる。次は、どんなお話にしようか？'], []);
  const r1 = G('第1話', '#e9eefb', 960, 420, [H('ごほうび 第1話'), s1]), r2 = G('第2話', '#e9eefb', 1580, 420, [H('ごほうび 第2話'), s2]);
  // ブロック
  const N = (type, nx, ny, o) => { const n = Object.assign({ id: uid() + type + w.nodes.length, type, nx, ny }, o); w.nodes.push(n); return n; }, cd = (ref, val) => ({ ref, op: 'ge', val });
  const p1 = N('set', 640, 0, { v: pt.id, op: 'add', val: 1, limit: 1 }), p2 = N('set', 640, 180, { v: pt.id, op: 'add', val: 2, limit: 1 }), m0 = N('act', 960, 180, { act: 'msg', text: '記録したよ！ 明日も読もう。', sound: 'ok', target: null });
  const f1 = N('if', 640, 420, { name: 'ごほうび？', conds: [cd('var:' + pt.id, 10)], join: 'and' }), m1 = N('act', 960, 600, { act: 'msg', text: '10ポイントたまると、お話が読めるよ。', sound: 'ok', target: null });
  const f2 = N('if', 1270, 420, { name: '続きが読める？', conds: [cd('var:' + pt.id, 20), cd('streak:' + recP.id, 3)], join: 'and' }), m2 = N('act', 1580, 600, { act: 'msg', text: '20ポイントためて、3日続けて記録すると読めるよ。', sound: 'ok', target: null });
  w.groups.push({ id: uid() + 'g', name: 'お話の続き', ids: [f2.id, r2.id, m2.id], open: false, x: 1270, y: 420 });
  const L = (k, t) => { w.links[k] = t.id; }; w.start = home.id;
  L(`${home.id}|${b1.id}:tap`, read); L(`${home.id}|${b2.id}:tap`, rec); L(`${home.id}|${b3.id}:tap`, gr); L(`${home.id}|${b4.id}:tap`, f1); L(`${home.id}|${b5.id}:tap`, sh);
  L(`${read.id}|${tm.id}:zero`, p1); L(p1.id + '|next', rec); L(`${rec.id}|${recP.id}:save`, p2); L(p2.id + '|next', m0);
  L(f1.id + '|yes', r1); L(f1.id + '|no', m1); L(`${r1.id}|${s1.id}:c0`, f2); L(`${r1.id}|${s1.id}:c1`, home); L(f2.id + '|yes', r2); L(f2.id + '|no', m2); L(`${r2.id}|${s2.id}:end`, home);
  w.plan = { who: '読書を続けたい小学生', what: '本を読む習慣が、なかなか続かない', how: '読んだ時間を記録して、ポイントでお話が読めるようにする' };
  return { id: w.id, work: fixWork(w), media, key: { b1: b1.id, read: read.id, p2: p2.id, m0: m0.id, f1: f1.id, pt: pt.id, g: w.groups[0].id, rec: recP.id, shop: shop.id, sh: sh.id } };
}
/* 作品リストに入れる：版ごとに1回だけ。消したものは、版が上がるまで入れない。直したものは入れかえない */
async function installSample() {
  let had = 0; try { had = +localStorage.getItem('am_sample') || 0; } catch (e) {}
  if (had >= READ_VER) return;
  const old = (await dbAll()).find(r => r.work.sample === 'reading');
  if (!old || old.work.updated === old.work.sampleAt) { const r = sampleReading(); if (old) { r.id = r.work.id = old.id; } Object.assign(r.work, { title: READ_TITLE, sample: 'reading', sampleAt: r.work.updated }); await dbPut({ id: r.id, work: r.work, media: r.media }); }
  try { localStorage.setItem('am_sample', READ_VER); } catch (e) {}
}
