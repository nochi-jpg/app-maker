/* ===== 部品を画面に出す =====
   env：{ live, W, media(id), get(refKey), getVar(id), setVar(id,v), rec(id), saveRec(id,day,row), today(), fire(partId,port), setRes(key,v), watch(fn) } */
const RADIUS = { rect: '0px', round: '16px', oval: '999px', circle: '50%' };
const imgEl = (src, cls) => src ? h('img', { src, class: cls || '', draggable: 'false', alt: '' }) : null;
/* 選んだ順が変わっても答えが合うように、番号の列をまぜる */
function mix(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ボタンの中身（もどるボタンも同じものを使う） */
function buttonFace(o, env, w, hh, fsMax) {
  const src = o.mode !== 'text' && o.media ? env.media(o.media) : null;
  const only = o.mode === 'image' && src;
  const el = h('button', { class: 'bt' + (only ? ' only' : '') + (Math.min(w, hh) < 44 ? ' small' : ''), type: 'button', 'aria-label': o.text || 'ボタン' });
  el.style.cssText = `width:${w}px;height:${hh}px;border-radius:${only ? '6px' : RADIUS[o.shape] || '16px'};background:${only ? 'transparent' : okColor(o.color, '#1f5fd0')};color:${fgOn(o.color)};` + (o.line && !only ? `border:3px solid ${okColor(o.line, '#17233a')};` : '');
  if (only) { el.append(imgEl(src, 'bt-only')); return el; }
  const tall = o.shape === 'circle' || hh > w * 0.7;
  el.classList.toggle('col', !!src && tall);
  if (src) { const s = tall ? Math.min(w, hh) * 0.42 : Math.min(hh * 0.72, w * 0.3); const i = imgEl(src, 'bt-pic'); i.style.width = i.style.height = s + 'px'; el.append(i); }
  if (o.text) el.append(h('span', { class: 'bt-t', 'data-fit': `${Math.round(Math.min(fsMax || 26, Math.max(12, hh * 0.36)))},7` }, o.text));
  return el;
}
const BACK_SIZE = [[56, 36], [68, 44], [84, 52]];
function backEl(w, env) {
  const [bw, bh] = w.back.shape === 'circle' ? [44, 44].map(v => v + w.back.size * 6 - 6) : BACK_SIZE[w.back.size] || BACK_SIZE[1];
  const b = buttonFace(w.back, env, bw, bh, 17);
  b.classList.add('backb'); b.setAttribute('aria-label', 'もどる');
  return b;
}

function renderPart(p, env) {
  const box = h('div', { class: 'pt pt-' + p.type, 'data-id': p.id, style: `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px` });
  const live = env.live;
  switch (p.type) {
    case 'text':
      box.append(h('div', { class: 'tx', 'data-fit': `${p.fs},${Math.max(7, p.fs * 0.6)}`, style: `color:${okColor(p.color, '#17233a')};text-align:${p.align};font-weight:${p.bold ? 700 : 400};` + (p.bg ? `background:${okColor(p.bg, '#ffffff')};border-radius:10px;padding:6px 8px;` : '') }, p.text));
      break;
    case 'image': {
      const src = p.media && env.media(p.media);
      const el = src ? imgEl(src, 'im') : h('div', { class: 'im-none' }, live ? '' : '画像を選んでね');
      if (p.tap && live) box.append(h('button', { class: 'im-b', type: 'button', 'aria-label': p.name || '画像', onclick: () => { beep('tap'); env.fire(p.id, 'tap'); } }, el)); else box.append(el);
      break;
    }
    case 'skin': {
      const sp = partOf(env.W, p.shop);
      const draw = () => { const it = sp && sp.type === 'shop' && shopState(sp, live ? env.shop(sp.id) : null).sel, src = it && it.img && env.media(it.img); box.replaceChildren(src ? h('img', { src, class: 'im', draggable: 'false', alt: it.name }) : live ? null : h('div', { class: 'im-none' }, sp ? '品物の絵が出るよ' : 'ショップを選んでね')); };
      draw(); env.watch(draw); break;
    }
    case 'button': {
      const b = buttonFace(p, env, p.w, p.h);
      if (live) b.onclick = () => { beep('tap'); env.fire(p.id, 'tap'); };
      box.append(b); break;
    }
    case 'shape': box.append(h('div', { class: 'sh', style: `background:${okColor(p.color, '#bfe0f5')};border-radius:${RADIUS[p.shape] || 0}` })); break;
    case 'input': {
      const cur = p.v ? env.getVar(p.v) : '';
      let f;
      if (p.kind === 'sel') {
        f = h('select', { class: 'in-f' }, h('option', { value: '' }, 'えらんでね'), p.opts.map(o => h('option', { value: o }, o)));
        f.value = p.opts.includes(cur) ? cur : '';
      } else f = h('input', { class: 'in-f', type: 'text', inputmode: p.kind === 'num' ? 'decimal' : null, maxlength: 40, value: p.kind === 'num' && !cur ? '' : cur == null ? '' : String(cur) });
      if (live) f.addEventListener(p.kind === 'sel' ? 'change' : 'input', () => p.v && env.setVar(p.v, p.kind === 'num' ? num(f.value) : f.value));
      box.append(h('label', { class: 'in' }, p.label ? h('span', { class: 'in-l', 'data-fit': '15,8' }, p.label) : null, h('span', { class: 'in-r' }, f, p.unit ? h('span', { class: 'in-u' }, p.unit) : null)));
      break;
    }
    case 'check': {
      const b = h('button', { class: 'ck', type: 'button' }, h('span', { class: 'ck-b' }), h('span', { class: 'ck-t', 'data-fit': '18,8' }, p.text));
      const c = okColor(p.color, '#0f766e');
      const draw = () => { const on = !!(p.v && env.getVar(p.v)); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.style.setProperty('--c', c); };
      if (live) b.onclick = () => { if (!p.v) return; const on = !env.getVar(p.v); beep('tap'); env.setVar(p.v, on); draw(); if (on) env.fire(p.id, 'on'); };
      draw(); env.watch(draw); box.append(b); break;
    }
    case 'value': {
      const el = h('div', { class: 'vl', 'data-fit': `${Math.round(p.h * 0.45)},8`, style: `background:${p.color ? okColor(p.color, '#ffffff') : 'transparent'};color:${p.color ? fgOn(p.color) : '#17233a'}` });
      const draw = () => { let v = p.ref ? env.get(p.ref) : '？'; if (v === true) v = 'はい'; else if (v === false) v = 'いいえ'; else if (typeof v === 'number') v = round1(v); el.textContent = p.pre + (v == null || v === '' ? '－' : v) + p.suf; if (el.isConnected) fitText(el); };
      draw(); env.watch(draw); box.append(el); break;
    }
    default: { // しくみの部品
      const k = p.w / 320, H = p.h / k;
      const w = h('div', { class: 'wg wg-' + p.type, style: `width:320px;height:${H}px;transform:scale(${k});--c:${okColor(p.color, '#1f5fd0')};--cf:${fgOn(p.color)}` });
      box.append(w); WIDGET[p.type](p, env, w, H);
    }
  }
  return box;
}
const wbtn = (label, fn, cls = '') => h('button', { class: 'wb ' + cls, type: 'button', onclick: fn, 'data-fit': '16,8' }, label);

const WIDGET = {
  /* ---- クイズ ---- */
  quiz(p, env, w) {
    const qs = p.qs.filter(q => q.q || !env.live);
    let i = 0, ok = 0, pick = null, ord = p.shuffle && env.live ? mix(qs.length) : null;
    const draw = () => {
      w.replaceChildren();
      if (!qs.length) { w.append(h('div', { class: 'wg-msg' }, '問題がありません')); return; }
      if (i >= qs.length) {
        const all = ok === qs.length;
        w.append(h('div', { class: 'qz-end' }, h('div', { class: 'qz-s' }, `${qs.length}問中`), h('div', { class: 'qz-n' }, ok + '問'), h('div', { class: 'qz-s' }, all ? '全問正解！' : '正解しました')),
          h('div', { class: 'wg-row' }, wbtn('もう一度', () => { beep('tap'); start(); }, 'sub'), env.linked(p.id, 'end') || (all && env.linked(p.id, 'perfect')) ? wbtn('次へ', () => { beep('tap'); env.fire(p.id, all && env.linked(p.id, 'perfect') ? 'perfect' : 'end'); }) : null));
        return fitAll(w);
      }
      const q = qs[ord ? ord[i] : i], src = q.img && env.media(q.img), chs = q.ch.map((t, n) => [t, n]).filter(c => c[0] || !env.live);
      const good = pick === q.ans;
      w.append(h('div', { class: 'qz-h' }, `${i + 1} / ${qs.length}問`),
        pick == null ? h('div', { class: 'qz-q', 'data-fit': '19,9' }, q.q || '問題を書こう')
          : h('div', { class: 'qz-q fb ' + (good ? 'ok' : 'ng'), 'data-fit': '17,8' }, h('b', null, good ? '正解！' : `ざんねん。正解は「${q.ch[q.ans]}」`), q.ex ? '\n' + q.ex : ''),
        src ? h('div', { class: 'qz-i' }, imgEl(src)) : null,
        h('div', { class: 'qz-c' }, chs.map(([t, n]) => h('button', { type: 'button', 'data-fit': '16,8', class: 'qz-b' + (pick != null && n === q.ans ? ' ok' : pick === n ? ' ng' : ''), onclick: () => { if (pick != null) return; pick = n; if (n === q.ans) { ok++; beep('ok'); } else beep('ng'); draw(); } }, t || 'こたえ' + (n + 1)))),
        h('div', { class: 'wg-row' }, wbtn(i + 1 < qs.length ? '次の問題へ' : '結果を見る', () => { if (pick == null) return; i++; pick = null; if (i >= qs.length) { env.setRes('quiz:' + p.id, ok); beep(ok === qs.length ? 'fan' : 'tap'); } else beep('tap'); draw(); }, pick == null ? 'hide' : '')));
      fitAll(w);
    };
    const start = () => { i = ok = 0; pick = null; if (ord) ord = mix(qs.length); draw(); };
    start();
  },
  /* ---- お話 ---- */
  story(p, env, w) {
    let i = 0;
    const draw = () => {
      const s = p.scenes[i]; w.replaceChildren(); if (!s) { w.append(h('div', { class: 'wg-msg' }, 'お話がありません')); return; }
      const last = i === p.scenes.length - 1, cs = p.choices.filter(Boolean), bg = s.bg && env.media(s.bg), ch = s.ch && env.media(s.ch);
      const next = () => { beep('tap'); if (!last) { i++; draw(); } else if (!cs.length) { if (env.linked(p.id, 'end')) env.fire(p.id, 'end'); else { i = 0; draw(); } } };
      w.append(h('div', { class: 'st-p' }, bg ? imgEl(bg, 'st-bg') : null, ch ? imgEl(ch, 'st-ch') : null),
        h('div', { class: 'st-w' }, s.name ? h('div', { class: 'st-n', 'data-fit': '14,8' }, s.name) : null, h('div', { class: 'st-t', 'data-fit': '16,8' }, s.text)),
        last && cs.length ? h('div', { class: 'st-c' }, cs.map((t, n) => wbtn(t, () => { beep('tap'); env.fire(p.id, 'c' + n); })))
          : h('div', { class: 'wg-row' }, i ? wbtn('前へ', () => { beep('tap'); i--; draw(); }, 'sub') : null, wbtn(!last ? '次へ' : env.linked(p.id, 'end') ? '次へ' : '最初から', next)));
      fitAll(w);
    };
    draw();
  },
  /* ---- タイマー ---- */
  timer(p, env, w) {
    // リアルタイム：開いている間だけ進む。時計と連動：始めた時刻を端末に残すので、閉じていても進む
    const up = p.mode === 'up', K = p.clock && env.live;
    let run = false, base = 0, t0 = 0, iv = 0, done = false, marked = false, first = 0;
    const s = K && env.timer(p.id); if (s) ({ run, base, t0, done, marked, first } = s);
    const keep = () => { if (K) env.setTimer(p.id, { run, base, t0, done, marked, first }); };
    const el = () => Math.max(0, base + (run ? env.now() - t0 : 0)) / 1000;
    const face = h('div', { class: 'tm-t', 'data-fit': '60,20' }), bar = h('div', { class: 'tm-b' }, h('i')), row = h('div', { class: 'wg-row' }), sub = h('div', { class: 'tm-s' });
    const show = () => { const e = el(); face.textContent = fmtSec(up ? Math.floor(e) : Math.ceil(p.sec - e)); bar.firstChild.style.width = up ? '100%' : clamp(1 - e / Math.max(1, p.sec), 0, 1) * 100 + '%'; };
    const note = () => { const d = new Date(first); sub.textContent = !p.clock ? '' : run && first ? `${d.getHours()}:${pad2(d.getMinutes())}に始めました。閉じても計れます` : '閉じても計れます'; };
    const halt = () => { base = el() * 1000; run = false; clearInterval(iv); };
    const end = ev => { env.setRes('timer:' + p.id, round1(el() / 60)); if (up && p.into) env.intoRec(p.into, first, el()); env.fire(p.id, ev); };
    const tick = () => {
      if (!w.isConnected) { clearInterval(iv); return; } // ページを離れたら、画面の動きは止める
      const left = p.sec - el();
      if (!up && p.mark > 0 && !marked && left <= p.mark && left > 0) { marked = true; keep(); if (p.sound) beep('ok'); env.fire(p.id, 'mark'); if (!w.isConnected) return; }
      if (!up && left <= 0) { halt(); base = p.sec * 1000; done = true; keep(); if (p.sound) beep('bell'); show(); btns(); end('zero'); return; }
      show();
    };
    const go = () => { if (done) { base = 0; done = false; marked = false; } if (!base) first = env.now(); run = true; t0 = env.now(); iv = setInterval(tick, 200); keep(); btns(); show(); };
    const btns = () => {
      row.replaceChildren(wbtn(run ? p.off || '止める' : done || (up && base) ? 'もう一度' : base ? '続ける' : p.on || 'スタート', () => {
        beep('tap'); if (run) { halt(); keep(); btns(); show(); if (up) end('zero'); } else { if (up && base) base = 0; go(); }
      }), run && p.clock ? null : wbtn('最初から', () => { beep('tap'); clearInterval(iv); run = done = marked = false; base = first = 0; keep(); btns(); show(); }, 'sub')); note(); fitAll(row);
    };
    w.append(face, p.clock ? sub : null, bar, row); btns(); show();
    if (run) { iv = setInterval(tick, 200); if (!up && p.sec - el() <= 0) setTimeout(tick, 60); } // 閉じている間に0になっていたら、開いたときに知らせる
    else if (p.auto && env.live && !base && !done) setTimeout(() => { if (w.isConnected && !run && !base) go(); }, 50);
  },
  /* ---- 記録 ---- */
  record(p, env, w, H) {
    let day = env.today(), row = {}, pg = 0, msg = '';
    const per = Math.max(1, Math.floor((H - 44 - 60 - 24) / 50)), n = Math.ceil(p.items.length / per) || 1;
    const load = () => { row = Object.assign({}, (env.rec(p.id) || {})[day]); };
    const draw = () => {
      const t = env.today();
      const lab = day === t ? '今日' : day === addDay(t, -1) ? 'きのう' : (d => `${+d[1]}月${+d[2]}日`)(day.split('-'));
      const its = p.items.slice(pg * per, pg * per + per);
      w.replaceChildren(h('div', { class: 'rc-h' }, h('button', { type: 'button', class: 'rc-a', 'aria-label': '前の日', onclick: () => { day = addDay(day, -1); msg = ''; load(); draw(); } }, '‹'), h('b', null, lab), h('button', { type: 'button', class: 'rc-a' + (day >= t ? ' hide' : ''), 'aria-label': '次の日', onclick: () => { if (day < t) { day = addDay(day, 1); msg = ''; load(); draw(); } } }, '›')),
        h('div', { class: 'rc-l' }, its.map(it => h('div', { class: 'rc-r' }, h('span', { class: 'rc-n', 'data-fit': '15,8' }, it.name), field(it)))),
        n > 1 ? h('div', { class: 'rc-p' }, h('button', { type: 'button', class: 'rc-a' + (pg ? '' : ' hide'), 'aria-label': '前の項目', onclick: () => { pg--; draw(); } }, '‹'), `${pg + 1} / ${n}`, h('button', { type: 'button', class: 'rc-a' + (pg < n - 1 ? '' : ' hide'), 'aria-label': '次の項目', onclick: () => { pg++; draw(); } }, '›')) : null,
        h('div', { class: 'wg-row' }, wbtn(msg || p.btn || '記録する', () => {
          if (!Object.values(row).some(v => v !== '' && v != null)) { msg = '先に入力してね'; draw(); return; }
          env.saveRec(p.id, day, row); beep('ok'); msg = '記録しました'; draw(); env.fire(p.id, 'save');
        })));
      fitAll(w);
    };
    const field = it => {
      const set = v => { row[it.id] = v; if (msg) { msg = ''; const b = $('.wb', w); if (b) b.textContent = p.btn || '記録する'; } };
      if (it.type === 'yn') return h('span', { class: 'rc-yn' }, [[true, 'はい'], [false, 'いいえ']].map(([v, t]) => h('button', { type: 'button', class: row[it.id] === v ? 'on' : '', onclick: () => { set(v); draw(); } }, t)));
      if (it.type === 'diff') { const v = itemNum(p, it, row); return h('span', { class: 'rc-d', 'data-id': it.id }, v == null ? '－' : hourText(v)); }
      if (it.type === 'sel') { const s = h('select', { class: 'rc-f' }, h('option', { value: '' }, 'えらぶ'), (it.opts || []).map(o => h('option', { value: o }, o))); s.value = row[it.id] || ''; s.onchange = () => set(s.value); return s; }
      const f = h('input', { class: 'rc-f', type: it.type === 'time' ? 'time' : 'text', inputmode: it.type === 'num' ? 'decimal' : null, maxlength: 10, value: row[it.id] == null ? '' : String(row[it.id]) });
      f.addEventListener('input', () => { set(it.type === 'num' ? (f.value === '' ? '' : num(f.value)) : f.value); if (it.type === 'time') for (const d of p.items) if (d.type === 'diff') { const e = $(`.rc-d[data-id="${d.id}"]`, w), v = itemNum(p, d, row); if (e) e.textContent = v == null ? '－' : hourText(v); } });
      return h('span', { class: 'rc-fu' }, f, it.unit ? h('i', null, it.unit) : null);
    };
    load(); draw();
  },
  /* ---- グラフ（記録の変化） ---- */
  graph(p, env, w, H) {
    const rp = partOf(env.W, p.rec), it = rp && rp.items.find(x => x.id === p.item);
    if (!it) { w.append(h('div', { class: 'wg-msg' }, 'グラフにする記録を選んでね')); return; }
    const recs = env.live ? env.rec(rp.id) || {} : {}, t = env.today(), N = p.days;
    const days = [...Array(N).keys()].map(i => addDay(t, i - N + 1));
    let vs = days.map((d, i) => { if (!env.live) return it.type === 'yn' ? (i % 3 ? 1 : 0) : 6 + ((i * 7) % 5) * 0.6; let v = itemNum(rp, it, recs[d]); if (v != null && it.type === 'time' && v < 12 && /ね|寝|就/.test(it.name)) v += 24; return v; });
    const has = vs.filter(v => v != null);
    w.append(h('div', { class: 'gr-t', 'data-fit': '16,8' }, `${it.name}（${N}日間）` + (env.live ? '' : ' 見本')));
    if (!has.length) { w.append(h('div', { class: 'wg-msg' }, 'まだ記録がありません')); return; }
    let hi = Math.max(...has), lo = p.kind === 'bar' && it.type !== 'time' ? 0 : Math.min(...has);
    if (it.type === 'yn') { hi = 1; lo = 0; }
    lo = Math.min(lo, lo < 0 ? lo * 1.1 : lo); if (hi - lo < 1) { hi += 0.5; if (lo) lo -= 0.5; } if (hi === lo) hi = lo + 1;
    const X0 = 42, X1 = 310, Y0 = 12, Y1 = H - 62, sx = (X1 - X0) / N, y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
    const lb = v => it.type === 'yn' ? (v ? 'はい' : 'いいえ') : it.type === 'time' ? `${Math.floor(v) % 24}:${pad2(Math.floor(v * 60 + 0.01) % 60)}` : String(Math.round(v * 10) / 10);
    let s = '';
    for (const v of it.type === 'yn' ? [0, 1] : [lo, (lo + hi) / 2, hi]) s += `<line x1="${X0}" x2="${X1}" y1="${y(v)}" y2="${y(v)}" stroke="#d3dbe6"/><text x="${X0 - 5}" y="${y(v) + 4}" text-anchor="end">${lb(v)}</text>`;
    const c = okColor(p.color, '#e07a00');
    if (p.kind === 'bar') vs.forEach((v, i) => { if (v != null) s += `<rect x="${X0 + sx * i + sx * 0.16}" width="${sx * 0.68}" y="${Math.min(y(v), Y1 - 2)}" height="${Math.max(2, Y1 - y(v))}" rx="${Math.min(4, sx * 0.2)}" fill="${c}"/>`; });
    else { let seg = []; const flush = () => { if (seg.length > 1) s += `<polyline points="${seg.join(' ')}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`; seg = []; }; vs.forEach((v, i) => { if (v == null) return flush(); const px = X0 + sx * (i + 0.5); seg.push(px + ',' + y(v)); s += `<circle cx="${px}" cy="${y(v)}" r="${N > 14 ? 2.5 : 4.5}" fill="${c}"/>`; }); flush(); }
    const step = Math.ceil(N / 7);
    days.forEach((d, i) => { if ((N - 1 - i) % step === 0) s += `<text x="${X0 + sx * (i + 0.5)}" y="${Y1 + 16}" text-anchor="middle">${i < step || +d.slice(8) <= step ? +d.slice(5, 7) + '/' : ''}${+d.slice(8)}</text>`; });
    w.append(h('div', { class: 'gr-s', html: `<svg width="320" height="${H - 36}" viewBox="0 0 320 ${H - 36}" role="img" aria-label="記録のグラフ">${s}</svg>` }));
  },
  /* ---- くらべる ---- */
  compare(p, env, w) {
    const draw = () => {
      let a = p.v ? num(env.getVar(p.v)) : 0, b = null;
      if (p.mode === 'table') { const r = p.rows.indexOf(p.rv ? env.getVar(p.rv) : ''), c = p.cols.length ? p.cols.indexOf(p.cv ? env.getVar(p.cv) : '') : 0; if (!env.live) { a = num((p.table[0] || [])[0]) || 10; b = a; a = round1(a * 0.95); } else if (r >= 0 && c >= 0) b = num((p.table[r] || [])[c]); }
      else { b = num(p.fixed); if (!env.live) a = round1(b * 1.1) || 1; }
      w.replaceChildren();
      if (env.live && !a) { w.append(h('div', { class: 'wg-msg' }, '先に数字を入力してね')); return; }
      if (!b) { w.append(h('div', { class: 'wg-msg' }, 'くらべる相手をえらんでね')); return; }
      const d = round1(Math.abs(a - b)), mx = Math.max(a, b) * 1.15, good = p.low ? a < b : a > b;
      const head = !d ? `${p.lb}と同じ！` : good ? `${p.lb}より ${d}${p.unit} ${p.low ? (p.unit === '秒' ? '速い！' : '少ない！') : '多い！'}` : `${p.lb}まで あと ${d}${p.unit}`;
      const bar = (l, v, cl) => h('div', { class: 'cp-r' }, h('div', { class: 'cp-l' }, h('span', { 'data-fit': '14,8' }, l), h('b', null, (a % 1 || b % 1 ? v.toFixed(2) : v) + p.unit)), h('div', { class: 'cp-b' }, h('i', { style: `width:${v / mx * 100}%;background:${cl}` })));
      w.append(h('div', { class: 'cp-h', 'data-fit': '20,10' }, head), bar(p.la, a, okColor(p.color, '#e07a00')), bar(p.lb, b, '#58677d'), h('div', { class: 'cp-n', 'data-fit': '12,8' }, (p.low ? '数字が小さいほどよい記録です。' : '') + (p.note || '') + (env.live ? '' : '（表示は見本）')));
      fitAll(w);
    };
    draw(); env.watch(draw);
  },
  /* ---- ショップ：ポイントと交換して、使うものを選ぶ ---- */
  shop(p, env, w, H) {
    let pg = 0, sure = null; const v = varOf(env.W, p.v), row = Math.max(1, Math.floor((H - 24 - 36 - 48) / 150)), per = row * 2;
    const draw = () => {
      const n = Math.max(1, Math.ceil(p.items.length / per)); pg = clamp(pg, 0, n - 1); const raw = env.live ? env.shop(p.id) : null, st = shopState(p, raw), have = v ? num(env.getVar(v.id)) : 0;
      const act = it => {
        if (st.own.includes(it.id)) { if (st.sel === it) return; beep('ok'); sure = null; env.setShop(p.id, { own: (raw && raw.own) || [], sel: it.id }); env.fire(p.id, 'use'); return; }
        if (!v || have < it.price) { beep('ng'); return; }
        if (sure !== it.id) { beep('tap'); sure = it.id; draw(); return; } // まちがえて交換しないように、2回押してもらう
        sure = null; env.setVar(v.id, round1(have - it.price)); env.setShop(p.id, { own: [...((raw && raw.own) || []), it.id], sel: it.id }); beep('fan'); env.fire(p.id, 'buy');
      };
      w.replaceChildren(h('div', { class: 'sp-h', 'data-fit': '17,9' }, v ? `${v.name}：${have}` : 'ポイントを選んでね'),
        h('div', { class: 'sp-g' }, p.items.slice(pg * per, pg * per + per).map(it => {
          const own = st.own.includes(it.id), on = st.sel === it, src = it.img && env.media(it.img), low = !own && have < it.price;
          return h('div', { class: 'sp-c' + (on ? ' on' : '') }, h('div', { class: 'sp-i' }, src ? h('img', { src, alt: '', draggable: 'false', class: own ? '' : 'yet' }) : h('span', null, '？')), h('div', { class: 'sp-n', 'data-fit': '13,8' }, it.name),
            h('button', { type: 'button', class: 'sp-b' + (on ? ' on' : low ? ' low' : own ? ' own' : ''), 'data-fit': '14,8', onclick: () => act(it) }, on ? '使っています' : own ? 'これを使う' : low ? `あと${round1(it.price - have)}` : sure === it.id ? '本当に交換する' : `${it.price}で交換`));
        })),
        n > 1 ? h('div', { class: 'rc-p' }, h('button', { type: 'button', class: 'rc-a' + (pg ? '' : ' hide'), 'aria-label': '前へ', onclick: () => { pg--; sure = null; draw(); } }, '‹'), `${pg + 1} / ${n}`, h('button', { type: 'button', class: 'rc-a' + (pg < n - 1 ? '' : ' hide'), 'aria-label': '次へ', onclick: () => { pg++; sure = null; draw(); } }, '›')) : null);
      if (w.isConnected) fitAll(w);
    };
    draw(); env.watch(draw);
  },
  /* ---- しんだん ---- */
  diag(p, env, w) {
    let i = 0, pt = {};
    const draw = () => {
      w.replaceChildren();
      if (i >= p.qs.length) {
        const r = p.rs.reduce((a, b) => (pt[b.id] || 0) > (pt[a.id] || 0) ? b : a, p.rs[0]); env.setRes('diag:' + p.id, r.name);
        const src = r.img && env.media(r.img);
        w.append(h('div', { class: 'dg-r' }, h('div', { class: 'qz-s' }, 'あなたは…'), h('div', { class: 'dg-n', 'data-fit': '26,12' }, r.name), src ? h('div', { class: 'qz-i' }, imgEl(src)) : null, h('div', { class: 'dg-t', 'data-fit': '16,8' }, r.text)),
          h('div', { class: 'wg-row' }, wbtn('もう一度', () => { beep('tap'); i = 0; pt = {}; draw(); }, 'sub'), env.linked(p.id, 'r' + r.id) ? wbtn('次へ', () => { beep('tap'); env.fire(p.id, 'r' + r.id); }) : null));
        return fitAll(w);
      }
      const q = p.qs[i];
      w.append(h('div', { class: 'qz-h' }, `${i + 1} / ${p.qs.length}`), h('div', { class: 'qz-q', 'data-fit': '20,9' }, q.q),
        h('div', { class: 'qz-c' }, q.ch.filter(c => c.t).map(c => h('button', { type: 'button', class: 'qz-b', 'data-fit': '16,8', onclick: () => { pt[c.r] = (pt[c.r] || 0) + 1; i++; beep(i >= p.qs.length ? 'fan' : 'tap'); draw(); } }, c.t))));
      fitAll(w);
    };
    draw();
  }
};
