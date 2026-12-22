/* ===== 完成アプリを動かす ===== */
(() => {
  const D = window.APP_DATA, W = fixWork(D.work, D.version), MED = D.media || {}, TEST = !!D.test;
  const KEY = 'appmaker:' + W.id;
  let S = { vars: {}, recs: {}, limits: {}, timers: {}, shop: {} }, res = {}, vis = {}, hist = [], cur = null, watchers = [], canSave = true, off = 0, opens = 0;
  const now = () => Date.now() + off, today = () => dkey(new Date(now()));
  const log = (kind, name) => { if (TEST) parent.postMessage({ am: 1, t: 'log', kind, name }, '*'); };
  const tell = () => { if (TEST) parent.postMessage({ am: 1, t: 'vars', page: cur && cur.id, day: today(), vars: W.vars.map(v => [v.name, getVar(v.id)]) }, '*'); };
  function load() {
    if (TEST) return;
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.vars) S = Object.assign(S, o); localStorage.setItem(KEY + ':t', '1'); localStorage.removeItem(KEY + ':t'); } catch (e) { canSave = false; }
    try { if (keepsData(W) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  }
  /* 残すと決めたものだけを保存する */
  function snapshot() {
    const o = { vars: {}, recs: {}, limits: S.limits, timers: {} };
    o.shop = {}; for (const g of W.pages) for (const p of g.parts) if (p.type === 'shop' && S.shop[p.id]) o.shop[p.id] = S.shop[p.id];
    for (const g of W.pages) for (const p of g.parts) if (p.type === 'timer' && p.clock && S.timers[p.id]) o.timers[p.id] = S.timers[p.id];
    for (const v of W.vars) if (v.keep && S.vars[v.id] !== undefined) o.vars[v.id] = S.vars[v.id];
    for (const g of W.pages) for (const p of g.parts) if (p.type === 'record' && p.keep && S.recs[p.id]) o.recs[p.id] = S.recs[p.id];
    return o;
  }
  function save() { if (TEST || !keepsData(W)) return; try { localStorage.setItem(KEY, JSON.stringify(snapshot())); } catch (e) { if (canSave) { canSave = false; toast('この端末では記録を残せません'); } } }

  /* ---- 値 ---- */
  const getVar = id => { const v = varOf(W, id); if (!v) return ''; return S.vars[id] === undefined ? (v.type === 'num' ? num(v.init) : v.type === 'bool' ? !!v.init : v.init || '') : S.vars[id]; };
  function setVar(id, x) { if (!varOf(W, id)) return; S.vars[id] = x; save(); changed(); }
  const changed = () => { watchers.forEach(f => f()); tell(); };
  function streak(pid) { const r = S.recs[pid] || {}; let d = today(), n = 0; if (!r[d]) d = addDay(d, -1); while (r[d]) { n++; d = addDay(d, -1); } return n; }
  function get(key) {
    const [k, a, b] = key.split(':'), p = a && partOf(W, a);
    if (k === 'var') return getVar(a);
    if (k === 'streak') return streak(a);
    if (k === 'days') return Object.keys(S.recs[a] || {}).length;
    if (k === 'own') return !!p && shopState(p, S.shop[a]).own.includes(b);
    if (k === 'shop') { const s = p && shopState(p, S.shop[a]).sel; return s ? s.name : ''; }
    if (k === 'hour') return new Date(now()).getHours();
    if (k === 'dow') return '日月火水木金土'[new Date(...today().split('-').map((v, i) => i === 1 ? v - 1 : +v)).getDay()];
    if ((k === 'rec' || k === 'avg') && p) {
      const it = p.items.find(x => x.id === b); if (!it) return null; const R = S.recs[a] || {};
      if (k === 'rec') { const row = R[today()]; return it.type === 'sel' ? (row && row[it.id]) || '' : it.type === 'yn' ? !!(row && row[it.id]) : itemNum(p, it, row); }
      const v = [...Array(7).keys()].map(i => itemNum(p, it, R[addDay(today(), -i)])).filter(x => x != null); return v.length ? v.reduce((x, y) => x + y) / v.length : null;
    }
    if (k === 'timer' && res[key] === undefined) { const t = S.timers[a]; return t && !t.run ? round1(t.base / 60000) : 0; }
    return res[key] === undefined ? (k === 'quiz' ? 0 : '') : res[key];
  }
  /* ---- つながりをたどる ---- */
  function cond(c) {
    const r = refOf(W, c.ref); if (!r) return false; const v = get(c.ref);
    if (r.type === 'bool') return !!v === (c.val !== false);
    if (r.type === 'text') return c.op === 'has' ? !!c.val && String(v).includes(c.val) : c.op === 'ne' ? String(v) !== String(c.val) : String(v) === String(c.val);
    if (v == null || v === '') return false; const x = num(c.val);
    return c.op === 'ge' ? v >= x : c.op === 'le' ? v <= x : c.op === 'ne' ? v !== x : v === x;
  }
  function run(key) {
    for (let i = 0; i < 100; i++) {
      const n = W.links[key] && nodeOf(W, W.links[key]); if (!n) return;
      if (n.parts) { log('page', n.name); go(n.id); return; }
      if (n.type === 'if') { const cs = n.conds.filter(c => c.ref), ok = !!cs.length && (n.join === 'or' ? cs.some(cond) : cs.every(cond)); log('if', (n.name || 'もし') + '：' + (ok ? 'そうなら' : 'ちがったら')); key = n.id + (ok ? '|yes' : '|no'); continue; }
      if (n.type === 'set') doSet(n); else doAct(n);
      key = n.id + '|next';
    }
    toast('ルールがぐるぐる回っています');
  }
  function doSet(n) {
    const v = varOf(W, n.v); if (!v) return;
    if (n.limit === 1) { if (S.limits[n.id] === today()) { log('set', v.name + '：今日はもうふやしました'); return; } S.limits[n.id] = today(); }
    if (v.type === 'num') { const x = num(n.val), c = getVar(v.id); setVar(v.id, round1(n.op === 'sub' ? c - x : n.op === 'set' ? x : n.op === 'rand' ? 1 + Math.floor(Math.random() * Math.max(1, x)) : c + x)); }
    else setVar(v.id, v.type === 'bool' ? n.val !== false : String(n.val == null ? '' : n.val));
    log('set', `${v.name} → ${v.type === 'bool' ? (getVar(v.id) ? 'はい' : 'いいえ') : getVar(v.id)}`);
  }
  function doAct(n) {
    if (n.act === 'msg') { log('act', 'メッセージ'); message(n.text); }
    else if (n.act === 'sound') { log('act', '音'); beep(n.sound); }
    else { vis[n.target] = n.act === 'show'; log('act', n.act === 'show' ? '出す' : 'かくす'); applyVis(); }
  }
  const linked = (pid, port) => !!(cur && W.links[`${cur.id}|${pid}:${port}`]);
  const env = {
    live: true, W, media: id => MED[id], get, getVar, setVar, linked, today, rec: id => S.recs[id],
    saveRec(id, day, row) { (S.recs[id] = S.recs[id] || {})[day] = Object.assign({}, row); save(); changed(); },
    shop: id => S.shop[id], setShop(id, s) { S.shop[id] = s; save(); changed(); },
    now, timer: id => S.timers[id], setTimer(id, t) { S.timers[id] = t; save(); },
    /* 計った時間を、記録の「時間の差」の始まりと終わりに入れる */
    intoRec(key, t, sec) {
      const [rid, iid] = key.split(':'), p = partOf(W, rid), it = p && p.items.find(x => x.id === iid); if (!it || !t) return;
      if (sec >= 86400) return toast('24時間をこえたので、記録には入れませんでした');
      const f = x => { const d = new Date(x); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }, day = today();
      env.saveRec(rid, day, Object.assign({}, (S.recs[rid] || {})[day], { [it.a]: f(t), [it.b]: f(now()) })); toast('記録に入れました：' + hourText(itemNum(p, it, S.recs[rid][day])));
    },
    setRes(k, v) { res[k] = v; changed(); }, watch: f => watchers.push(f),
    fire(pid, port) { if (cur) run(`${cur.id}|${pid}:${port}`); }
  };
  /* ---- 画面 ---- */
  const st = $('#app');
  function applyVis() { if (cur) for (const p of cur.parts) { const el = $(`.pt[data-id="${p.id}"]`, st); if (el) el.style.display = (vis[p.id] === undefined ? !p.hide : vis[p.id]) ? '' : 'none'; } }
  function go(id, back) {
    const g = pageOf(W, id); if (!g) return;
    if (!back) { if (id === W.start) hist = []; else if (cur && cur.id !== id) { hist = hist.filter(x => x !== id); hist.push(cur.id); } }
    cur = g; watchers = [];
    const bg = g.bgImg && MED[g.bgImg], scr = $('#scr', st); scr.replaceChildren(); scr.style.background = document.body.style.background = g.bg;
    if (bg) scr.append(h('img', { class: 'bgi', src: bg, alt: '' }));
    for (const p of g.parts) scr.append(renderPart(p, env));
    if (id !== W.start) { const b = backEl(W, env); b.onclick = () => { beep('tap'); go(hist.pop() || W.start, true); }; scr.append(b); }
    fitAll(scr); applyVis(); tell();
    if (opens > 20) return; opens++; run(g.id + '|open'); opens--;
  }
  const W_open = el => { const m = h('div', { class: 'md' }, el); m.addEventListener('click', e => { if (e.target === m) m.remove(); }); st.append(m); return m; };
  function message(t) { const m = W_open(h('div', { class: 'md-b' }, h('div', { class: 'md-t', 'data-fit': '19,10' }, t || ''), h('button', { class: 'md-k', type: 'button', onclick: () => m.remove() }, 'OK'))); fitAll(m); }
  let tt = 0; function toast(t) { let e = $('#toast'); if (!e) st.append(e = h('div', { id: 'toast' })); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
  /* ---- このアプリについて（個人情報の説明・記録のひかえ） ---- */
  const enc = o => 'AM1.' + btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), b => String.fromCharCode(b)).join(''));
  const dec = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '').replace(/^AM1\./, '')), c => c.charCodeAt(0))));
  function restore(t) {
    let o; try { o = dec(t); } catch (e) { toast('このコードは読みこめません'); return false; }
    if (!o || o.app !== W.id || !o.s || typeof o.s !== 'object') { toast('このアプリのコードではありません'); return false; }
    S = { vars: o.s.vars || {}, recs: o.s.recs || {}, limits: o.s.limits || {}, timers: o.s.timers || {}, shop: o.s.shop || {} }; save(); go(W.start); toast('記録を読みこみました'); return true;
  }
  function about() {
    const keep = keepsData(W), B = (t, f, c = '') => h('button', { class: 'md-k ' + c, type: 'button', onclick: f }, t);
    const ta = h('textarea', { class: 'md-a', placeholder: 'ひかえのコード', 'aria-label': 'ひかえのコード' });
    const code = () => enc({ app: W.id, s: snapshot() });
    const m = W_open(h('div', { class: 'md-b big' }, h('b', { class: 'md-h' }, 'このアプリについて'),
      h('div', { class: 'md-p' }, `「${W.title}」` + (W.author ? `（作：${W.author}）` : '')),
      h('div', { class: 'md-p' }, privacyText(W) + (keep ? 'ブラウザのデータを消すと、記録も消えます。' : '')),
      keep && !canSave ? h('div', { class: 'md-p warn' }, 'この端末では記録を残せません。閉じる前に、ひかえをコピーしてください。') : null,
      keep ? [h('div', { class: 'md-p' }, '記録のひかえ（自分の記録が入っています。人に渡さないでね）'), ta,
        h('div', { class: 'md-r' }, B('コピーする', async () => { ta.value = code(); ta.select(); let ok = false; try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) {} } toast(ok ? 'コピーしました。メモなどに貼ってね' : '上の文字を全部選んでコピーしてね'); }), B('読みこむ', () => { if (!ta.value.trim()) return toast('コードを貼ってね'); if (restore(ta.value)) m.remove(); }, 'sub')),
        h('div', { class: 'md-r' }, B('この端末の記録を消す', e => { const b = e.currentTarget; if (b.dataset.ok) { S = { vars: {}, recs: {}, limits: {}, timers: {}, shop: {} }; try { localStorage.removeItem(KEY); } catch (x) {} m.remove(); go(W.start); toast('記録を消しました'); } else { b.dataset.ok = 1; b.textContent = 'もう一度押すと、全部消えます'; } }, 'del'))] : null,
      B('とじる', () => m.remove(), 'sub')));
  }
  st.append(h('div', { id: 'scr' }), h('button', { id: 'pv', type: 'button', onclick: about }, h('span', { 'data-fit': '11,8' }, privacyText(W)), h('u', null, keepsData(W) ? 'このアプリについて・記録のひかえ' : 'このアプリについて')));
  function fit() {
    const s = Math.min(innerWidth / PW, innerHeight / PH); st.style.transform = `translate(${(innerWidth - PW * s) / 2}px,${(innerHeight - PH * s) / 2}px) scale(${s})`;
  }
  let lw = 0; addEventListener('resize', () => { const f = document.activeElement; if (f && /INPUT|TEXTAREA|SELECT/.test(f.tagName) && innerWidth === lw) return; lw = innerWidth; fit(); }); lw = innerWidth; fit();
  if (TEST) addEventListener('message', e => {
    if (e.source !== parent || !e.data || e.data.am !== 2) return;
    if (e.data.t === 'day') { off += 86400000; log('act', '次の日になりました'); go(W.start); } else if (e.data.t === 'hour') { off += 3600000; log('act', '1時間たちました'); tell(); } else if (e.data.t === 'go') go(e.data.id);
  });
  load(); if (pageOf(W, W.start)) go(W.start);
  const refit = () => fitAll(st); if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  window.__app = { get S() { return S; }, get cur() { return cur; }, go, env, restore, enc, snapshot, W };
})();
