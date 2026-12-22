/* ===== つなげる画面：ブロックと線 ===== */
const NW = 210, NH = 34, NR = 30;
const F = { x: 40, y: 80, z: 1, sel: null, pick: null, drag: null };
const NODE_COL = { page: '#17233a', if: '#a64b08', set: '#6d4bc3', act: '#0b6b8a', group: '#0f766e' };
const nodesAll = () => [...M.W.pages, ...M.W.nodes];
const kindOf = n => n.parts ? 'page' : n.type;
const groupOf = id => M.W.groups.find(g => g.ids.includes(id));
const foldedIn = id => { const g = groupOf(id); return g && !g.open ? g : null; };
function nodeTitle(n) { return n.parts ? n.name : n.type === 'if' ? n.name || 'もし' : n.type === 'set' ? 'ポイント' : 'しかけ'; }
function condText(c) {
  const r = refOf(M.W, c.ref); if (!r) return '条件を決めてね';
  if (r.type === 'bool') return `${r.label}が${c.val === false ? 'いいえ' : 'はい'}`;
  if (r.type === 'text') return `${r.label}${c.op === 'has' ? 'に「' : 'が「'}${c.val || ''}」${c.op === 'has' ? 'をふくむ' : c.op === 'ne' ? 'ではない' : ''}`;
  return `${r.label} ${c.val === '' || c.val == null ? 0 : c.val}${{ ge: '以上', le: '以下', eq: 'ちょうど', ne: 'ではない' }[c.op] || '以上'}`;
}
function setText(n) {
  const v = varOf(M.W, n.v); if (!v) return 'はこを選んでね';
  if (v.type === 'bool') return `${v.name}を${n.val === false ? 'いいえ' : 'はい'}にする`;
  if (v.type === 'text') return `${v.name}を「${n.val || ''}」にする`;
  return n.op === 'set' ? `${v.name}を${num(n.val)}にする` : n.op === 'rand' ? `${v.name}を1〜${num(n.val)}のくじに` : `${v.name} ${n.op === 'sub' ? '－' : '＋'}${num(n.val)}`;
}
function actText(n) { const p = n.target && partOf(M.W, n.target); return n.act === 'msg' ? `「${n.text || 'メッセージ'}」` : n.act === 'sound' ? '音：' + (SOUNDS.find(s => s[0] === n.sound) || SOUNDS[0])[1] : `${p ? partName(p) : '部品'}を${n.act === 'show' ? '出す' : 'かくす'}`; }
/* 行：{t:文字, port:出口の名前} */
function rowsOf(n) {
  if (n.parts) return [...n.parts.flatMap(p => portsOf(p).map(([k, t]) => ({ t, port: `${p.id}:${k}` }))), { t: 'ページが開く', port: 'open' }];
  if (n.type === 'if') return [...(n.conds.length ? n.conds : [{}]).map((c, i) => ({ t: (i ? (n.join === 'or' ? 'または ' : 'かつ ') : '') + condText(c), info: 1 })), { t: 'そうなら', port: 'yes' }, { t: 'ちがったら', port: 'no' }];
  return [{ t: n.type === 'set' ? setText(n) : actText(n), info: 1 }, { t: 'つぎに', port: 'next' }];
}
const nodeH = n => NH + rowsOf(n).length * NR + 6;
function groupBox(g) {
  if (!g.open) return { x: g.x, y: g.y, w: NW, h: NH + NR + 6 };
  const ns = g.ids.map(id => nodeOf(M.W, id)).filter(Boolean); if (!ns.length) return { x: g.x, y: g.y, w: NW, h: 60 };
  const x = Math.min(...ns.map(n => n.nx)) - 18, y = Math.min(...ns.map(n => n.ny)) - 50;
  return { x, y, w: Math.max(...ns.map(n => n.nx + NW)) + 18 - x, h: Math.max(...ns.map(n => n.ny + nodeH(n))) + 18 - y };
}
function outPos(key) {
  const [id, port] = [key.slice(0, key.indexOf('|')), key.slice(key.indexOf('|') + 1)], n = nodeOf(M.W, id); if (!n) return null;
  const g = foldedIn(id); if (g) return { x: g.x + NW, y: g.y + NH + NR / 2, g };
  const i = rowsOf(n).findIndex(r => r.port === port); return i < 0 ? null : { x: n.nx + NW, y: n.ny + NH + NR * i + NR / 2 };
}
function inPos(id) { const n = nodeOf(M.W, id); if (!n) return null; const g = foldedIn(id); return g ? { x: g.x, y: g.y + NH / 2, g } : { x: n.nx, y: n.ny + NH / 2 }; }
function curve(a, b) {
  if (b.x < a.x + 10 && b.x > a.x - 5000) { const L = Math.abs(a.x - b.x), up = b.y <= a.y ? -1 : 1, k = 60 + L * 0.22; return `M${a.x} ${a.y} C${a.x + 90 + L * 0.1} ${a.y + up * k} ${b.x - 90 - L * 0.1} ${b.y + up * k} ${b.x} ${b.y}`; } // もどる線は、ブロックをよけて大きく回す
  const d = Math.max(50, Math.min(180, Math.abs(b.x - a.x) * 0.5 + (b.x < a.x ? 70 : 0))); return `M${a.x} ${a.y} C${a.x + d} ${a.y} ${b.x - d} ${b.y} ${b.x} ${b.y}`; }
function flowBounds() {
  const bs = [...nodesAll().filter(n => !foldedIn(n.id)).map(n => ({ x: n.nx, y: n.ny, w: NW, h: nodeH(n) })), ...M.W.groups.map(groupBox)];
  const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y)); return { x, y, w: Math.max(...bs.map(b => b.x + b.w)) - x, h: Math.max(...bs.map(b => b.y + b.h)) - y, bs };
}
function linkColor(key) { const id = key.split('|')[0], port = key.slice(key.indexOf('|') + 1), n = nodeOf(M.W, id); return port === 'yes' ? '#0f766e' : port === 'no' ? '#b4540a' : n && n.type === 'set' ? '#6d4bc3' : n && n.type === 'act' ? '#0b6b8a' : '#1f5fd0'; }

function drawFlowTab() {
  const area = h('div', { class: 'fl', id: 'fl' }, h('div', { class: 'fl-w', id: 'fl-w' }));
  const tool = h('div', { class: 'fl-t' },
    btn('plus', 'ページ', () => addPageDialog(true), 'nk-page'), btn('plus', 'もし', () => addNode('if'), 'nk-if'), btn('plus', 'ポイント', () => addNode('set'), 'nk-set'), btn('plus', 'しかけ', () => addNode('act'), 'nk-act'));
  const tool2 = h('div', { class: 'fl-t r' }, F.pick ? [h('b', { class: 'fl-m' }, `まとめるブロックを押す（${F.pick.length}）`), btn('check', '決める', makeGroup, 'pri'), btn('x', 'やめる', () => { F.pick = null; drawTab(); })]
    : [btn('box', 'はこ一覧', varsDialog), btn('folder', 'まとめる', () => { F.pick = []; F.sel = null; drawTab(); }), btn('sort', '整列する', () => { mut(arrange); flowFit(); drawTab(); })]);
  const zoom = h('div', { class: 'fl-t b' }, btn('minus', '', () => zoomAt(1 / 1.2), 'sq', '小さく見る'), h('b', { id: 'fl-z' }, ''), btn('plus', '', () => zoomAt(1.2), 'sq', '大きく見る'), btn('expand', '全体を見る', () => { flowFit(); drawFlow(); }));
  const mini = h('div', { class: 'fl-mini', id: 'fl-mini' });
  area.append(tool, tool2, zoom, mini, h('div', { class: 'fl-chk', id: 'fl-chk' }));
  $('#ed-main').replaceChildren(area);
  if (!M.flowSeen) { M.flowSeen = true; flowFit(); }
  area.addEventListener('wheel', e => { if (e.target.closest('.fl-t,.fl-mini,.fl-chk')) return; e.preventDefault(); const p = stagePt(e), r = areaRect(); zoomAt(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0022), p.x - r.x, p.y - r.y); }, { passive: false });
  area.addEventListener('pointerdown', flowDown);
  drawFlow(); drawChecks();
}
const areaRect = () => { const a = $('#fl'), r = a.getBoundingClientRect(), s = $('#stage').getBoundingClientRect(); return { x: (r.left - s.left) / STAGE.s, y: (r.top - s.top) / STAGE.s, w: a.clientWidth, h: a.clientHeight }; };
const stagePt = e => { const s = $('#stage').getBoundingClientRect(); return { x: (e.clientX - s.left) / STAGE.s, y: (e.clientY - s.top) / STAGE.s }; };
const flowPt = e => { const p = stagePt(e), r = areaRect(); return { x: (p.x - r.x - F.x) / F.z, y: (p.y - r.y - F.y) / F.z }; };
function zoomAt(k, px, py) { const r = areaRect(); if (px == null) { px = r.w / 2; py = r.h / 2; } const z = clamp(F.z * k, 0.25, 2); F.x = px - (px - F.x) * z / F.z; F.y = py - (py - F.y) * z / F.z; F.z = z; flowView(); }
function flowFit() { const b = flowBounds(), r = $('#fl') ? areaRect() : { w: 940, h: 660 }; F.z = clamp(Math.min((r.w - 80) / b.w, (r.h - 200) / b.h), 0.25, 1.1); F.x = (r.w - b.w * F.z) / 2 - b.x * F.z; F.y = 72 + (r.h - 200 - b.h * F.z) / 2 - b.y * F.z; }
function flowView() {
  const w = $('#fl-w'); if (!w) return; w.style.transform = `translate(${F.x}px,${F.y}px) scale(${F.z})`; const a = $('#fl'); a.style.backgroundSize = 24 * F.z + 'px ' + 24 * F.z + 'px'; a.style.backgroundPosition = F.x + 'px ' + F.y + 'px'; $('#fl-z').textContent = Math.round(F.z * 100) + '%';
  drawMini();
}
function drawMini() {
  const b = flowBounds(), r = areaRect(), v = { x: -F.x / F.z, y: -F.y / F.z, w: r.w / F.z, h: r.h / F.z };
  const x = Math.min(b.x, v.x), y = Math.min(b.y, v.y), W = Math.max(b.x + b.w, v.x + v.w) - x, H = Math.max(b.y + b.h, v.y + v.h) - y, k = Math.min(168 / W, 92 / H);
  const R = (o, c, s) => `<rect x="${(o.x - x) * k + 6}" y="${(o.y - y) * k + 6}" width="${Math.max(3, o.w * k)}" height="${Math.max(2, o.h * k)}" rx="2" fill="${c}" ${s || ''}/>`;
  const m = $('#fl-mini'); m.innerHTML = `<svg width="180" height="104">${nodesAll().filter(n => !foldedIn(n.id)).map(n => R({ x: n.nx, y: n.ny, w: NW, h: nodeH(n) }, NODE_COL[kindOf(n)])).join('')}${M.W.groups.filter(g => !g.open).map(g => R(groupBox(g), NODE_COL.group)).join('')}${R(v, 'none', 'stroke="#e07a00" stroke-width="2"')}</svg>`;
  m.onpointerdown = e => { e.stopPropagation(); const q = m.getBoundingClientRect(), cx = ((e.clientX - q.left) / STAGE.s - 6) / k + x, cy = ((e.clientY - q.top) / STAGE.s - 6) / k + y; F.x = r.w / 2 - cx * F.z; F.y = r.h / 2 - cy * F.z; flowView(); };
}
function drawFlow() {
  const w = $('#fl-w'); if (!w) return; const W = M.W;
  w.replaceChildren();
  for (const g of W.groups) { const b = groupBox(g); if (g.open) w.append(h('div', { class: 'gb open' + (F.sel === g.id ? ' sel' : ''), 'data-g': g.id, style: `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px` }, h('div', { class: 'gb-h' }, 'まとまり：' + g.name))); }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'fl-s'); svg.id = 'fl-svg'; w.append(svg); drawLinks();
  for (const g of W.groups) if (!g.open) w.append(h('div', { class: 'nd' + (F.sel === g.id ? ' sel' : ''), 'data-g': g.id, style: `left:${g.x}px;top:${g.y}px;width:${NW}px;height:${NH + NR + 6}px;border:3px solid ${NODE_COL.group}` }, h('div', { class: 'nd-h', style: `background:${NODE_COL.group}` }, 'まとまり：' + g.name), h('div', { class: 'nd-r info' }, `${g.ids.length}こ入り`)));
  for (const n of nodesAll()) {
    if (foldedIn(n.id)) continue; const k = kindOf(n);
    const el = h('div', { class: 'nd' + (F.sel === n.id ? ' sel' : '') + (F.pick && F.pick.includes(n.id) ? ' pk' : ''), 'data-n': n.id, style: `left:${n.nx}px;top:${n.ny}px;width:${NW}px;height:${nodeH(n)}px` },
      h('div', { class: 'nd-h', style: `background:${NODE_COL[k]}` }, h('span', null, nodeTitle(n)), n.id === W.start ? h('i', null, '最初') : null),
      rowsOf(n).map(r => h('div', { class: 'nd-r' + (r.info ? ' info' : ''), style: r.info ? `background:${{ if: '#fff1dc', set: '#efeafb', act: '#e0f2f7' }[k]}` : '' }, h('span', null, r.t))),
      h('div', { class: 'pin', style: `top:${NH / 2 - 9}px` }),
      rowsOf(n).map((r, i) => r.port ? h('div', { class: 'pout' + (W.links[n.id + '|' + r.port] ? ' on' : ''), 'data-k': n.id + '|' + r.port, style: `top:${NH + NR * i + NR / 2 - 9}px;--pc:${linkColor(n.id + '|' + r.port)}` }) : null));
    w.append(el);
  }
  flowView();
}
function drawLinks(tmp) {
  const svg = $('#fl-svg'); if (!svg) return; let s = '';
  for (const k in M.W.links) {
    const a = outPos(k), b = inPos(M.W.links[k]); if (!a || !b || (a.g && a.g === b.g)) continue;
    if (tmp && tmp.key === k) continue;
    const d = curve(a, b), on = F.sel === 'L' + k; s += `<path class="hit" data-l="${k}" d="${d}"/><path d="${d}" ${b.x < a.x && !on ? 'stroke-dasharray="10 7" opacity=".6"' : ''} stroke="${on ? '#e07a00' : linkColor(k)}" stroke-width="${on ? 7 : 4}"/>`;
  }
  if (tmp) s += `<path d="${curve(tmp.a, tmp.b)}" stroke="#e07a00" stroke-width="4" stroke-dasharray="8 6"/>`;
  svg.innerHTML = s;
}
function flowDown(e) {
  if (e.button || e.target.closest('.fl-t,.fl-mini,.fl-chk')) return;
  const area = $('#fl'), W = M.W, p0 = flowPt(e), s0 = stagePt(e), out = e.target.closest('.pout'), nd = e.target.closest('[data-n]'), gb = e.target.closest('[data-g]'), ln = e.target.closest('[data-l]');
  let moved = false; if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const track = (mv, up) => { const a = ev => { const s = stagePt(ev); if (!moved && Math.hypot(s.x - s0.x, s.y - s0.y) < 4) return; moved = true; mv(ev); }, b = ev => { removeEventListener('pointermove', a); removeEventListener('pointerup', b); removeEventListener('pointercancel', b); up(ev); }; addEventListener('pointermove', a); addEventListener('pointerup', b); addEventListener('pointercancel', b); };
  e.preventDefault();
  if (F.pick) { if (nd) { const id = nd.dataset.n; if (groupOf(id)) return toast('もう、まとまりに入っています'); if (id === W.start) return toast('最初のページは、まとめられません'); F.pick = F.pick.includes(id) ? F.pick.filter(x => x !== id) : [...F.pick, id]; drawTab(); return; } }
  if (out) {
    const key = out.dataset.k, a = outPos(key);
    track(ev => drawLinks({ key, a, b: flowPt(ev) }), async ev => {
      if (!moved) { drawLinks(); return toast('丸を引っぱって、別のブロックにつないでね'); }
      const t = document.elementFromPoint(ev.clientX, ev.clientY), tn = t && t.closest('[data-n]'), tg = t && t.closest('.nd[data-g]'), id = key.split('|')[0];
      if (tn) { if (tn.dataset.n === id) { drawLinks(); return toast('自分にはつなげません'); } mut(() => { W.links[key] = tn.dataset.n; }); F.sel = 'L' + key; drawTab(); return; }
      if (tg) { const g = W.groups.find(x => x.id === tg.dataset.g); mut(() => { g.open = true; unfold(g); }); toast('まとまりを開きました。中のブロックにつないでね'); drawTab(); return; }
      if (t && t.closest('#fl') && !t.closest('.fl-t,.fl-mini,.fl-chk')) { const q = flowPt(ev), v = await ask('ここに何をつなぎますか？', [{ label: '新しいページ', value: 'page', icon: 'plus' }, { label: 'もし', value: 'if', icon: 'branch' }, { label: 'ポイント', value: 'set', icon: 'plus' }, { label: 'しかけ', value: 'act', icon: 'bell' }, { label: 'やめる', value: null, icon: 'x' }]); if (v === 'page') return addPageDialog(true, key, q); if (v) return addNode(v, key, q); }
      drawLinks();
    }); return;
  }
  if (nd || gb) {
    const isG = !nd, id = isG ? gb.dataset.g : nd.dataset.n, g = isG && W.groups.find(x => x.id === id), mvs = isG ? g.ids.map(i => nodeOf(W, i)).filter(Boolean) : [nodeOf(W, id)], o = mvs.map(n => [n.nx, n.ny]), go = g && [g.x, g.y];
    const before = JSON.stringify(W);
    track(ev => { const p = flowPt(ev), dx = p.x - p0.x, dy = p.y - p0.y, r = v => Math.round(v / 12) * 12; mvs.forEach((n, i) => { n.nx = r(o[i][0] + dx); n.ny = r(o[i][1] + dy); }); if (g) { g.x = r(go[0] + dx); g.y = r(go[1] + dy); } drawFlow(); },
      () => { if (moved) pushUndo(before); F.sel = id; drawTab(); }); return;
  }
  if (ln) { F.sel = 'L' + ln.dataset.l; drawTab(); return; }
  const fx = F.x, fy = F.y; area.classList.add('grab');
  track(ev => { const s = stagePt(ev); F.x = fx + s.x - s0.x; F.y = fy + s.y - s0.y; flowView(); }, () => { area.classList.remove('grab'); if (!moved && F.sel) { F.sel = null; drawTab(); } });
}
/* 新しいページの場所：最初のページの右に、4つずつ縦にならべる */
function pageSpot() { const s = pageOf(M.W, M.W.start); for (let c = 1; c < 20; c++) for (const r of [0, 1, -1, 2]) { const x = s.nx + c * 310, y = s.ny + r * 200; if (!nodesAll().some(n => Math.abs(n.nx - x) < NW + 30 && y < n.ny + nodeH(n) + 16 && y + 160 > n.ny)) return [x, y]; } return freeSpot(); }
function freeSpot(q) { const r = areaRect(); let x = q ? q.x : (r.w / 2 - F.x) / F.z - NW / 2, y = q ? q.y - NH / 2 : (r.h / 2 - F.y) / F.z - 40; for (let i = 0; i < 40 && !q && nodesAll().some(n => Math.abs(n.nx - x) < NW + 20 && y < n.ny + nodeH(n) + 12 && y + 110 > n.ny); i++) y += 60; return [Math.round(x / 12) * 12, Math.round(y / 12) * 12]; }
function addNode(type, key, q) {
  const [x, y] = freeSpot(q), n = Object.assign({ id: uid(), type, nx: x, ny: y }, type === 'if' ? { conds: [{ ref: '', op: 'ge', val: 1 }], join: 'and' } : type === 'set' ? { v: null, op: 'add', val: 1, limit: 0 } : { act: 'msg', text: 'やったね！', sound: 'ok', target: null });
  mut(() => { if (type === 'set') { let v = M.W.vars.find(a => a.type === 'num'); if (!v) { v = newVar('ポイント', 'num'); M.W.vars.push(v); } n.v = v.id; } M.W.nodes.push(n); if (key) M.W.links[key] = n.id; });
  F.sel = n.id; drawTab();
}
function newVar(name, type) { const used = M.W.vars.map(v => v.name); let nm = name, i = 2; while (used.includes(nm)) nm = name + i++; return { id: uid(), name: nm, type, init: type === 'num' ? 0 : type === 'bool' ? false : '', keep: false }; }
function delNode(id) { const W = M.W; for (const k in W.links) if (W.links[k] === id || k.startsWith(id + '|')) delete W.links[k]; W.nodes = W.nodes.filter(n => n.id !== id); W.pages = W.pages.filter(n => n.id !== id); for (const g of W.groups) g.ids = g.ids.filter(x => x !== id); W.groups = W.groups.filter(g => g.ids.length); }
function makeGroup() {
  const ids = F.pick || []; if (ids.length < 2) return toast('2つ以上えらんでね');
  const ns = ids.map(id => nodeOf(M.W, id)), g = { id: uid(), name: 'まとまり' + (M.W.groups.length + 1), ids, open: false, x: Math.min(...ns.map(n => n.nx)), y: Math.min(...ns.map(n => n.ny)) };
  mut(() => M.W.groups.push(g)); F.pick = null; F.sel = g.id; drawTab();
}
/* たたんだまとまりを動かしてから開いたとき：中のブロックをその場所へ動かす */
function unfold(g) { const ns = g.ids.map(id => nodeOf(M.W, id)).filter(Boolean), dx = g.x - Math.min(...ns.map(n => n.nx)), dy = g.y - Math.min(...ns.map(n => n.ny)); if (dx || dy) ns.forEach(n => { n.nx += dx; n.ny += dy; }); }
/* 自動でならべる：最初のページから何回でたどり着くかで列を決める */
function arrange() {
  const W = M.W, dep = {}, q = [W.start]; dep[W.start] = 0;
  while (q.length) { const id = q.shift(), n = nodeOf(W, id); for (const r of rowsOf(n)) { const t = r.port && W.links[id + '|' + r.port]; if (t && nodeOf(W, t) && dep[t] == null) { dep[t] = dep[id] + 1; q.push(t); } } }
  const mx = Math.max(...Object.values(dep)), cols = {}; for (const id of [...Object.keys(dep), ...nodesAll().map(n => n.id).filter(id => dep[id] == null)]) (cols[dep[id] == null ? mx + 1 : dep[id]] = cols[dep[id] == null ? mx + 1 : dep[id]] || []).push(id);
  for (const c in cols) { const ns = cols[c].map(id => nodeOf(W, id)), H = ns.reduce((a, n) => a + nodeH(n) + 30, -30); let y = -H / 2; for (const n of ns) { n.nx = c * (NW + 96); n.ny = Math.round(y / 12) * 12; y += nodeH(n) + 30; } }
  for (const g of W.groups) { const ns = g.ids.map(id => nodeOf(W, id)); g.x = Math.min(...ns.map(n => n.nx)); g.y = Math.min(...ns.map(n => n.ny)); }
}
/* ---- まちがい発見 ---- */
function checkWork(w) {
  const out = [], seen = new Set([w.start]), q = [w.start];
  while (q.length) { const id = q.shift(); for (const k in w.links) if (k.startsWith(id + '|') && !seen.has(w.links[k])) { const n = nodeOf(w, id); if (n && rowsOf(n).some(r => id + '|' + r.port === k)) { seen.add(w.links[k]); q.push(w.links[k]); } } }
  for (const g of w.pages) {
    if (!seen.has(g.id)) out.push({ t: `「${g.name}」へ行く線がありません`, n: g.id });
    if (!g.parts.length) out.push({ t: `「${g.name}」に部品がありません`, n: g.id });
    for (const p of g.parts) {
      const at = `「${g.name}」の`, add = t => out.push({ t: at + t, n: g.id, p: p.id });
      if (p.type === 'button' && !w.links[`${g.id}|${p.id}:tap`]) add(`ボタン「${p.text || '絵'}」を押しても何も起きません`);
      if (p.type === 'image' && !p.media) add('画像が選ばれていません');
      if ((p.type === 'input' || p.type === 'check') && !varOf(w, p.v)) add(`${partName(p)}を入れる「はこ」がありません`);
      if (p.type === 'value' && !refOf(w, p.ref)) add('「値を表示」に出すものが決まっていません');
      if (p.type === 'quiz') { if (!p.qs.some(a => a.q)) add('クイズに問題がありません'); else if (p.qs.some(a => a.q && (a.ch.filter(Boolean).length < 2 || !a.ch[a.ans]))) add('クイズに、答えが足りない問題があります'); }
      if (p.type === 'shop') { if (!varOf(w, p.v)) add('ショップで使うポイントが決まっていません'); if (p.items.some(i => !i.img)) add('ショップに、絵のない品物があります'); }
      if (p.type === 'skin' && !(partOf(w, p.shop) || {}).items) add('「着せかえの絵」に使うショップが決まっていません');
      if (p.type === 'timer' && p.mode === 'up' && p.into) { const [a, b] = p.into.split(':'), r = partOf(w, a); if (!(r && r.items.some(i => i.id === b && i.type === 'diff'))) add('タイマーの記録を入れる所がありません'); }
      if (p.type === 'graph' && !(partOf(w, p.rec) && partOf(w, p.rec).items.some(i => i.id === p.item))) add('グラフにする記録が決まっていません');
      if (p.type === 'compare' && (!varOf(w, p.v) || (p.mode === 'table' && !varOf(w, p.rv)))) add('「くらべる」に使う「はこ」が決まっていません');
    }
  }
  for (const n of w.nodes) {
    if (!seen.has(n.id)) out.push({ t: `「${nodeTitle(n)}」のブロックに、線がつながっていません`, n: n.id });
    if (n.type === 'if' && !n.conds.some(c => refOf(w, c.ref))) out.push({ t: '「もし」の条件が決まっていません', n: n.id });
    if (n.type === 'set' && !varOf(w, n.v)) out.push({ t: '「ポイント」に使うはこがありません', n: n.id });
    if (n.type === 'act' && (n.act === 'show' || n.act === 'hide') && !partOf(w, n.target)) out.push({ t: '「しかけ」で動かす部品が決まっていません', n: n.id });
  }
  return out;
}
let chkI = 0;
function drawChecks() {
  const box = $('#fl-chk'); if (!box) return; const cs = checkWork(M.W); chkI = clamp(chkI, 0, Math.max(0, cs.length - 1)); box.classList.toggle('ok', !cs.length);
  if (!cs.length) { box.replaceChildren(ic('check'), h('span', null, 'まちがいは見つかりません')); return; }
  const c = cs[chkI];
  box.replaceChildren(ic('warn'), h('span', { 'data-fit': '14,9' }, c.t), h('b', null, `${chkI + 1}/${cs.length}`), btn('next', '', () => { chkI = (chkI + 1) % cs.length; drawChecks(); }, 'sq sm', '次のまちがい'), btn('', 'ここを見る', () => showNode(c.n), 'sm')); fitAll(box);
}
function showNode(id) { const g = foldedIn(id); if (g) { g.open = true; unfold(g); } const n = nodeOf(M.W, id), r = areaRect(); F.z = Math.max(F.z, 0.8); F.x = r.w / 2 - (n.nx + NW / 2) * F.z; F.y = r.h / 2 - (n.ny + 60) * F.z; F.sel = id; drawTab(); }
