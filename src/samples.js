/* ===== サンプル ===== */
const svgU = s => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
const ART = {
  cross: [300, 210, '<rect width="300" height="210" rx="20" fill="#bfe0f5"/><rect y="128" width="300" height="62" fill="#58677d"/><path d="M0 190h300v0a20 20 0 0 1-20 20H20a20 20 0 0 1-20-20z" fill="#9cc58b"/><g fill="#fff"><path d="M30 136h26v46H30zM76 136h26v46H76zM122 136h26v46h-26zM168 136h26v46h-26zM214 136h26v46h-26z"/></g><path d="M252 70h8v62h-8z" fill="#17233a"/><rect x="230" y="14" width="52" height="66" rx="10" fill="#17233a"/><circle cx="256" cy="32" r="11" fill="#7a3b3b"/><circle cx="256" cy="62" r="11" fill="#4fd1a5"/><g stroke="#17233a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="70" cy="104" r="24" fill="#fff"/><circle cx="152" cy="104" r="24" fill="#fff"/><path d="M70 104l22-36h42l-26 36zM92 68l16 36M152 104l-20-48h16M84 58h18"/></g>'],
  medal: [200, 200, '<path d="M58 8h30l22 60H82zM142 8h-30L90 68h28z" fill="#1f5fd0"/><circle cx="100" cy="124" r="62" fill="#ffd54a" stroke="#17233a" stroke-width="6"/><path d="M72 126l20 20 38-42" fill="none" stroke="#17233a" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'],
  street: [400, 300, '<rect width="400" height="300" fill="#bfe0f5"/><rect y="170" width="400" height="130" fill="#9aa7b8"/><path d="M0 214h400v52H0z" fill="#58677d"/><g fill="#fff"><path d="M20 236h50v7H20zM110 236h50v7h-50zM200 236h50v7h-50zM290 236h50v7h-50z"/></g><path d="M20 80h100v90H20z" fill="#f6ddb8"/><path d="M10 80l60-46 60 46z" fill="#c2624a"/><path d="M250 60h120v110H250z" fill="#dfe7f1"/><g fill="#7fa8cf"><path d="M266 76h26v24h-26zM328 76h26v24h-26zM266 118h26v24h-26zM328 118h26v24h-26zM40 104h24v24H40zM78 104h24v24H78z"/></g><circle cx="190" cy="112" r="34" fill="#7bb274"/><path d="M185 130h10v40h-10z" fill="#7a5a3c"/>'],
  bear: [200, 240, '<circle cx="54" cy="44" r="24" fill="#a8744a"/><circle cx="146" cy="44" r="24" fill="#a8744a"/><ellipse cx="100" cy="206" rx="62" ry="52" fill="#1f5fd0"/><circle cx="100" cy="92" r="70" fill="#a8744a"/><ellipse cx="100" cy="116" rx="32" ry="24" fill="#f2dcc2"/><circle cx="74" cy="84" r="8" fill="#17233a"/><circle cx="126" cy="84" r="8" fill="#17233a"/><ellipse cx="100" cy="106" rx="10" ry="7" fill="#17233a"/><path d="M84 124q16 14 32 0" fill="none" stroke="#17233a" stroke-width="5" stroke-linecap="round"/><path d="M34 40q66-52 132 0l-4 14q-62-26-124 0z" fill="#ffd54a"/>'],
  run: [300, 170, '<rect width="300" height="170" rx="20" fill="#d6efe9"/><path d="M0 116h300v34a20 20 0 0 1-20 20H20a20 20 0 0 1-20-20z" fill="#d98a5f"/><path d="M0 134h300M0 152h300" stroke="#fff" stroke-width="4"/><path d="M262 28v92" stroke="#17233a" stroke-width="5"/><path d="M260 28h-52l12 15-12 15h52z" fill="#c2333a"/><g stroke="#17233a" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M118 62L100 92l22 14-8 26M100 92l-24 12-22-8M116 64l24 18 18-10M114 62L88 60 74 78"/></g><circle cx="128" cy="38" r="17" fill="#f2c79c" stroke="#17233a" stroke-width="5"/>']
};
function sampleBase(title, arts) {
  const media = {}, ms = {}; const w = { id: uid(), title, author: '', created: Date.now(), updated: Date.now(), pages: [], nodes: [], vars: [], links: {}, groups: [], media: [], start: '' };
  for (const a of arts) { const [W, H, s] = ART[a], id = uid() + a; ms[a] = id; media[id] = svgU(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}">${s}</svg>`); w.media.push({ id, name: { cross: '自転車と横断歩道', medal: 'メダル', street: '町', bear: 'くまの先生', run: '走る人' }[a], w: W, h: H }); }
  return { w, media, ms, P: (t, o) => Object.assign(newPart(t), o), G: (name, bg, nx, ny, parts) => { const g = { id: uid(), name, bg, bgImg: null, parts, nx, ny }; w.pages.push(g); return g; } };
}
function sampleTraffic() {
  const { w, media, ms, P, G } = sampleBase('交通安全クイズ', ['cross', 'medal', 'street', 'bear']), Q = (q, ch, ans, ex) => ({ q, img: null, ch, ans, ex });
  const go = P('button', { text: 'クイズをはじめる', x: 50, y: 470, w: 260, h: 68 });
  const home = G('ホーム', '#fff9e8', 0, 60, [P('text', { text: '交通安全\nクイズ', x: 40, y: 52, w: 280, h: 116, fs: 40 }), P('image', { media: ms.cross, name: '自転車', x: 30, y: 186, w: 300, h: 210 }), P('text', { text: '全部で5問。4問正解で合格です。', x: 30, y: 416, w: 300, h: 30, fs: 17, bold: false }), go]);
  const quiz = P('quiz', { x: 16, y: 74, w: 328, h: 510, qs: [
    Q('自転車で車道を走るとき、どちら側を通りますか？', ['左側', '右側', 'どちらでもよい'], 0, '自転車は車のなかまです。車道では左側に寄って通ります。'),
    Q('歩行者用の信号が、青の点滅になりました。まだわたり始めていません。どうしますか？', ['走ってわたる', '次の青まで待つ', '左右を見てわたる'], 1, '青の点滅では、わたり始めてはいけません。次の青を待ちましょう。'),
    Q('自転車のヘルメットについて、正しいのはどれですか？', ['小さい子だけがかぶる', '坂道だけでかぶる', 'だれもがかぶるようにする'], 2, '年れいに関係なく、自転車に乗る人みんながかぶるようにつとめる決まりです。'),
    Q('暗くなってから自転車に乗るとき、必ずすることは？', ['ライトをつける', 'ベルを鳴らし続ける', '歩道の真ん中を走る'], 0, 'ライトをつけると、前が見えるだけでなく、まわりの人にも気づいてもらえます。'),
    Q('「止まれ」の標識がある所を、自転車で通ります。どうしますか？', ['車が来なければ止まらない', '必ず止まって左右を見る', '少しだけゆっくり走る'], 1, '自転車も「止まれ」では止まります。左右の安全をたしかめてから進みましょう。')] });
  const qp = G('クイズ', '#eaf6f4', 310, 60, [P('text', { text: 'クイズ', x: 96, y: 14, w: 248, h: 36, fs: 21, align: 'left' }), quiz]);
  const pass = G('合格', '#e3f6f1', 930, 0, [P('text', { text: '合格！', x: 60, y: 84, w: 240, h: 64, fs: 44, color: '#0f766e' }), P('image', { media: ms.medal, name: 'メダル', x: 90, y: 160, w: 180, h: 180 }), P('value', { ref: 'quiz:' + quiz.id, pre: '5問中 ', suf: '問 正解', x: 60, y: 362, w: 240, h: 56 }), P('text', { text: '安全な乗り方を、家の人にも教えてあげよう。', x: 40, y: 436, w: 280, h: 56, fs: 17, bold: false }), P('button', { text: 'ホームへ', x: 70, y: 512, w: 220, h: 60 })]);
  const st = P('story', { x: 16, y: 74, w: 328, h: 510, scenes: [{ t: 'おしい！ もう一度、大事なことをいっしょに見てみよう。' }, { t: '自転車は、車道の左側。「止まれ」では必ず止まって、左右を見るよ。' }, { t: '暗くなったらライト、いつでもヘルメット。これで、もうだいじょうぶ！' }].map(s => ({ id: uid() + Math.random().toString(36).slice(2, 5), bg: ms.street, ch: ms.bear, name: 'くま先生', text: s.t })), choices: ['もう一度ちょう戦', 'ホームへ'] });
  const fk = G('ふくしゅう', '#fff1dc', 930, 300, [P('text', { text: 'ふくしゅう', x: 96, y: 14, w: 248, h: 36, fs: 21, align: 'left' }), st]);
  const f = { id: uid(), type: 'if', nx: 620, ny: 72, conds: [{ ref: 'quiz:' + quiz.id, op: 'ge', val: 4 }], join: 'and' }; w.nodes.push(f); w.start = home.id;
  Object.assign(w.links, { [`${home.id}|${go.id}:tap`]: qp.id, [`${qp.id}|${quiz.id}:end`]: f.id, [f.id + '|yes']: pass.id, [f.id + '|no']: fk.id, [`${pass.id}|${pass.parts[4].id}:tap`]: home.id, [`${fk.id}|${st.id}:c0`]: qp.id, [`${fk.id}|${st.id}:c1`]: home.id });
  w.plan = { who: '自転車に乗る小学生', what: '交通ルールをまちがえて、あぶない思いをする', how: 'クイズで楽しくルールをおぼえられるようにする' };
  return { id: w.id, work: fixWork(w), media };
}
/* スポーツ庁「令和7年度 体力・運動能力調査」年齢別テストの結果 表1-3（6〜11歳） */
const RUN50 = [[11.54, 12.01], [10.66, 11.03], [10.00, 10.45], [9.62, 10.05], [9.27, 9.67], [8.91, 9.27]];
function sampleRun() {
  const { w, media, ms, P, G } = sampleBase('50m走くらべ', ['run']), V = (name, type) => { const v = { id: uid() + name.length + type, name, type, init: type === 'num' ? 0 : '', keep: false }; w.vars.push(v); return v.id; };
  const g = V('学年', 'text'), s = V('男女', 'text'), t = V('50m走の記録', 'num'), rows = ['小1', '小2', '小3', '小4', '小5', '小6'], cols = ['男子', '女子'], go = P('button', { text: '全国平均とくらべる', x: 40, y: 508, w: 280, h: 64, color: '#0f766e' });
  const home = G('入力', '#eaf6f4', 0, 60, [P('text', { text: '50m走くらべ', x: 30, y: 30, w: 300, h: 50, fs: 34 }), P('image', { media: ms.run, name: '走る人', x: 45, y: 92, w: 270, h: 153 }), P('input', { label: '学年', kind: 'sel', opts: rows, v: g, x: 40, y: 262, w: 280, h: 74 }), P('input', { label: '男女', kind: 'sel', opts: cols, v: s, x: 40, y: 344, w: 280, h: 74 }), P('input', { label: '50m走の記録', kind: 'num', unit: '秒', v: t, x: 40, y: 426, w: 280, h: 74 }), go]);
  const res = G('結果', '#ffffff', 630, 0, [P('text', { text: '結果', x: 96, y: 14, w: 248, h: 36, fs: 21, align: 'left' }), P('compare', { x: 16, y: 84, w: 328, h: 270, v: t, la: 'あなた', lb: '全国平均', unit: '秒', low: true, mode: 'table', rv: g, cv: s, rows, cols, table: RUN50.map(r => r.slice()), note: '全国平均：スポーツ庁「令和7年度 体力・運動能力調査」（6〜11歳）' }), P('text', { text: '記録は、日によっても変わります。前の自分とくらべて、のびた所を見つけよう。', x: 30, y: 380, w: 300, h: 78, fs: 17, bold: false }), P('button', { text: 'もう一度入力する', x: 60, y: 490, w: 240, h: 60 })]);
  const f = { id: uid(), type: 'if', name: '全部入れた？', nx: 310, ny: 60, join: 'and', conds: [{ ref: 'var:' + t, op: 'ge', val: 5 }, { ref: 'var:' + g, op: 'has', val: '小' }, { ref: 'var:' + s, op: 'has', val: '子' }] }, m = { id: uid() + 'm', type: 'act', act: 'msg', text: '学年と男女をえらんで、記録を入れてね。', sound: 'ok', target: null, nx: 630, ny: 180 };
  w.nodes.push(f, m); w.start = home.id; Object.assign(w.links, { [`${home.id}|${go.id}:tap`]: f.id, [f.id + '|yes']: res.id, [f.id + '|no']: m.id, [`${res.id}|${res.parts[3].id}:tap`]: home.id });
  w.plan = { who: '小学生', what: '自分の50m走の記録が、どのくらいなのかわからない', how: '全国平均とグラフでくらべられるようにする' };
  return { id: w.id, work: fixWork(w), media };
}
