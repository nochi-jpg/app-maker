/* ===== タイトル・作品一覧・起動 ===== */
const STAGE = { s: 1 };
function fitStage() { const vh = innerHeight, vw = innerWidth, W = clamp(720 * vw / vh, 1240, 1600), s = Math.min(vw / W, vh / 720); STAGE.s = s; const st = $('#stage'); st.style.width = W + 'px'; st.style.transform = `translate(${(vw - W * s) / 2}px,${(vh - 720 * s) / 2}px) scale(${s})`; }
function showScreen(n) { $$('.screen').forEach(s => s.classList.toggle('show', s.id === 'scr-' + n)); $$('.modal').forEach(m => m.remove()); }
let ttI = 0;
async function gotoTitle() {
  M.W = null; TS.fr = null; $('#ed-body').replaceChildren(); let all = []; try { all = await dbAll(); } catch (e) { toast('この端末では自動保存が使えません。作ったら「書き出す」で残してください', 6000); }
  all.sort((a, b) => b.work.updated - a.work.updated); const per = 4, n = Math.max(1, Math.ceil(all.length / per)); ttI = clamp(ttI, 0, n - 1); const s = $('#scr-title');
  s.replaceChildren(h('div', { class: 'tt-l' }, h('div', { class: 'logo', html: '<svg viewBox="0 0 120 120" width="112" height="112"><rect x="30" y="6" width="60" height="108" rx="12" fill="#17233a"/><rect x="36" y="16" width="48" height="84" rx="4" fill="#fff"/><rect x="42" y="24" width="36" height="20" rx="4" fill="#bfe0f5"/><rect x="42" y="50" width="16" height="16" rx="4" fill="#ffd54a"/><rect x="62" y="50" width="16" height="16" rx="4" fill="#6d4bc3"/><rect x="42" y="74" width="36" height="16" rx="8" fill="#1f5fd0"/><circle cx="60" cy="107" r="3" fill="#fff"/></svg>' }), h('div', { class: 'lg-e' }, 'App Maker'), h('h1', null, 'アプリメーカー'), h('p', null, 'だれかの困りごとを、アプリで解決しよう'),
    btn('plus', '新しく作る', newDialog, 'big pri'), btn('cap', 'チュートリアル', tutMenu, 'big'), btn('load', '作品ファイルを読みこむ', async () => { const r = await importWork(); if (r) openWork(r); }, 'big'), h('div', { class: 'vr-t' }, `作者 K.nom　${APP_VER}`)),
    h('div', { class: 'tt-r' }, h('div', { class: 'tt-h' }, 'つづきから'), h('div', { class: 'wks' }, all.slice(ttI * per, ttI * per + per).map(r => h('div', { class: 'wk' }, h('button', { type: 'button', class: 'wk-m', onclick: () => { r.work = fixWork(r.work, r.ver || 1); openWork(r); } }, thumb(r), h('span', { class: 'wk-t' }, h('b', { 'data-fit': '18,10' }, r.work.title), r.work.sample ? h('em', null, 'サンプル：つなげる画面で、しくみを見てみよう') : null, r.work.sample ? null : h('i', null, r.work.author || 'グループ名なし'), h('i', null, `${fmtDate(r.work.updated)}・${r.work.pages.length}ページ`))),
      h('div', { class: 'wk-b' }, btn('copy', 'コピー', async () => { const c = { id: uid(), work: clone(r.work), media: r.media }; c.work.id = c.id; c.work.title = (c.work.title + 'のコピー').slice(0, 20); c.work.updated = Date.now(); delete c.work.sample; delete c.work.sampleAt; await dbPut(c); gotoTitle(); }, 'sm'), btn('trash', '消す', async () => { if (await okAsk(`「${r.work.title}」を消しますか？`, 'もとにはもどせません。必要なら、先に作品ファイルを書き出してください。', '消す')) { await dbDel(r.id); gotoTitle(); } }, 'sm del')))), all.length ? null : h('div', { class: 'll-c big' }, 'まだ作品がありません。「新しく作る」から始めよう')), pager(ttI, n, i => { ttI = i; gotoTitle(); })));
  showScreen('title'); fitAll(s);
}
function thumb(r) { const w = r.work, g = pageOf(w, w.start) || w.pages[0], old = [M.W, M.media]; M.W = w; M.media = r.media; const t = h('span', { class: 'th', style: 'background:' + g.bg }), c = h('span', { class: 'th-c' }); try { const e = edEnv(); if (g.bgImg && r.media[g.bgImg]) c.append(h('img', { class: 'bgi', src: r.media[g.bgImg], alt: '' })); g.parts.filter(p => !p.hide).forEach(p => c.append(renderPart(p, e))); } catch (e) {} [M.W, M.media] = old; $$('button,input,select', c).forEach(e => { const d = h('span', { class: e.className, style: e.style.cssText }, ...e.childNodes); e.replaceWith(d); }); t.append(c); return t; }
const planFields = w => [['who', 'だれのためのアプリ？'], ['what', 'どんな困りごとがある？'], ['how', 'アプリでどう解決する？']].map(([k, t]) => sec(t, field(w.plan[k], v => { w.plan[k] = v; }, { area: 1, max: 100 })));
function newDialog() {
  let kind = 'blank', m; const d = { title: '', author: '', plan: { who: '', what: '', how: '' } }, box = h('div', { class: 'dlg big' });
  const draw = () => {
    box.replaceChildren(h('div', { class: 'dlg-t' }, '新しく作る'), h('div', { class: 'cx' }, h('div', { class: 'cx-h' }, sec('アプリの名前', field(d.title, v => { d.title = v; }, { max: 20, ph: 'げんき生活アプリ' })), sec('グループの名前（本名は書かない）', field(d.author, v => { d.author = v; }, { max: 16, ph: '生活チーム' })),
      sec('始め方', h('div', { class: 'st3' }, [['blank', '白紙から', '自由に作る'], ['reading', '読書きろくアプリ', 'タイマー・記録・ポイントの見本'], ['traffic', '交通安全クイズ', 'クイズと「もし」の見本'], ['run', '50m走くらべ', '入力とグラフの見本']].map(([k, t, s]) => h('button', { type: 'button', class: 'stb' + (kind === k ? ' on' : ''), onclick: () => { kind = k; draw(); } }, h('b', null, t), h('span', null, s)))))),
      h('div', { class: 'cx-h' }, h('div', { class: 'sc-t lg' }, '設計カード（あとからでも書けます）'), planFields(d))),
      h('div', { class: 'dlg-b' }, btn('x', 'やめる', () => closeModal(m)), btn('check', '作り始める', async () => {
        const r = kind === 'reading' ? (x => ({ id: x.id, work: x.work, media: x.media }))(sampleReading()) : kind === 'traffic' ? sampleTraffic() : kind === 'run' ? sampleRun() : (w => ({ id: w.id, work: w, media: {} }))(newWork(d.title)); if (d.title.trim()) r.work.title = d.title.trim(); r.work.author = d.author.trim();
        for (const k in d.plan) if (d.plan[k].trim()) r.work.plan[k] = d.plan[k].trim();
        try { await dbPut(r); } catch (e) {} closeModal(m); openWork(r);
      }, 'pri')));
  }; draw(); m = openModal(box);
}
function workDialog() {
  const W = M.W, before = JSON.stringify(W); let m; m = openModal(h('div', { class: 'dlg big' }, h('div', { class: 'dlg-t' }, '作品の設定'), h('div', { class: 'cx' }, h('div', { class: 'cx-h' }, sec('アプリの名前', field(W.title, v => { W.title = v || 'むだい'; }, { max: 20 })), sec('グループの名前（本名は書かない）', field(W.author, v => { W.author = v; }, { max: 16 })), h('div', { class: 'nt lg' }, 'アプリの名前とグループの名前は、完成アプリの「このアプリについて」に出ます。設計カードは出ません。')), h('div', { class: 'cx-h' }, h('div', { class: 'sc-t lg' }, '設計カード'), planFields(W))), h('div', { class: 'dlg-b' }, btn('check', 'できた', () => closeModal(m), 'pri'))), () => { if (before !== JSON.stringify(W)) { pushUndo(before); drawTab(); } });
}
/* ---- キーボード ---- */
addEventListener('keydown', e => {
  if (!M.W || !$('#scr-ed.show')) return; if ($('.modal')) { return; }
  if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, p = M.tab === 'page' && selPart();
  if (c && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (c && k === 'y') { e.preventDefault(); redo(); } else if (c && k === 's') { e.preventDefault(); saveNow(true); }
  else if (c && k === 'c' && p) { M.clip = clone(p); toast('コピーしました'); } else if (c && k === 'v' && M.clip && M.tab === 'page') { const d = dupPart(M.clip); d.x += 14; d.y += 14; if (d.v && !varOf(M.W, d.v)) d.v = null; addPart(d, 1); }
  else if (k === 'delete' || k === 'backspace') { if (p) { e.preventDefault(); delPart(p); } else if (M.tab === 'flow' && F.sel) { e.preventDefault(); if (F.sel[0] === 'L' && M.W.links[F.sel.slice(1)]) { const l = F.sel.slice(1); F.sel = null; mut(() => { delete M.W.links[l]; }); drawTab(); } else if (M.W.nodes.some(n => n.id === F.sel)) { const id = F.sel; F.sel = null; mut(() => delNode(id)); drawTab(); } } }
  else if (p && !p.lock && k.startsWith('arrow')) { e.preventDefault(); const d = e.shiftKey ? 10 : 1; mut(() => { p.x += k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0; p.y += k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0; keepIn(p); }, p.id + 'ar'); redrawPart(p); drawOverlay(); drawProps(); }
  else if (k === 'escape') { M.sel = null; F.sel = null; F.pick = null; drawTab(); }
});
addEventListener('resize', fitStage); addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); }); addEventListener('beforeunload', e => { if (M.W && M.dirty) { saveNow(); e.preventDefault(); } });
fitStage(); installSample().catch(() => {}).then(gotoTitle);
