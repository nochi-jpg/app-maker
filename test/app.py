"""書き出し・読みこみ・完成アプリの動きを調べる（python3 test/app.py）"""
import asyncio, json, pathlib, importlib.util, sys, base64
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'test' / 'click.py').read_text().split('async def main')[0]; exec(src)
PH = {'width': 412, 'height': 780}
ok = lambda c, t: (print('OK ' if c else 'NG ', t), c or bad.append((t, ['動きがちがう'])))[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        mk = await b.new_context(viewport={'width': 1366, 'height': 650}, accept_downloads=True, locale='ja-JP'); pg = await mk.new_page(); watch(pg, 'maker'); await pg.goto((ROOT / 'app-maker.html').as_uri())
        async def export(kind, name):
            await btn(pg, '書き出す')
            async with pg.expect_download() as d:
                if kind == 'json': await btn(pg, '作品ファイルを書き出す')
                else:
                    await btn(pg, '完成アプリを書き出す'); fi = pg.locator('.fi')
                    for i in range(4): await fi.nth(i).click()
                    await btn(pg, '書き出す')
            f = OUT / name; await (await d.value).save_as(f)
            if kind == 'html': ok('先生に確認してもらってね' in await pg.locator('.modal').inner_text(), '書き出したあとに「先生に確認」が出る'); await btn(pg, 'わかった')
            return f
        async def new(i, title):
            await btn(pg, '新しく作る'); await pg.locator('.stb').nth(i).click(); await pg.get_by_placeholder('げんき生活アプリ').fill(title); await btn(pg, '作り始める')
        phone = await b.new_context(viewport=PH, has_touch=True, is_mobile=True, device_scale_factor=2, locale='ja-JP', timezone_id='Asia/Tokyo')
        async def openapp(f, ctx=phone): q = await ctx.new_page(); watch(q, f.name); await q.goto(f.as_uri()); return q
        # ---- 交通安全クイズ ----
        await new(2, '交通安全クイズ'); f = await export('html', 'traffic.html'); fj = await export('json', 'traffic.json'); q = await openapp(f); await shot(q, 'a_home', '#app')
        async def quiz(q, right):
            for i in range(5):
                await q.wait_for_timeout(60); a = await q.evaluate("(()=>{const p=__app.cur.parts.find(x=>x.type==='quiz');return p.qs.map(x=>x.ans)})()"); await q.locator('.qz-b').nth(a[i] if i < right else (a[i] + 1) % 3).click()
                if i in (0, 4): await shot(q, f'a_q{i}_{right}', '#app')
                await q.locator('.wg-row .wb').click()
            await shot(q, f'a_res{right}', '#app'); await q.get_by_role('button', name='次へ').click()
        await q.get_by_role('button', name='クイズをはじめる').tap(); await quiz(q, 3); ok(await q.evaluate('__app.cur.name') == 'ふくしゅう', '3問正解 → ふくしゅう'); await shot(q, 'a_story', '#app')
        await q.get_by_role('button', name='次へ').click(); await q.get_by_role('button', name='次へ').click(); await shot(q, 'a_story_end', '#app'); await q.get_by_role('button', name='もう一度ちょう戦').click(); await quiz(q, 5)
        ok(await q.evaluate('__app.cur.name') == '合格', '5問正解 → 合格'); await shot(q, 'a_pass', '#app'); ok('5問中 5問 正解' in await q.locator('.vl').inner_text(), '正解の数が出る')
        await q.get_by_role('button', name='もどる').click(); ok(await q.evaluate('__app.cur.name') == 'クイズ', 'もどるボタンで前のページへ'); await q.locator('#pv').click(); await shot(q, 'a_about', '#app'); await q.close()
        # ---- 50m走 ----
        await btn(pg, 'もどる'); await new(3, '50m走くらべ'); q = await openapp(await export('html', 'run.html')); await shot(q, 'b_home', '#app'); await q.get_by_role('button', name='全国平均とくらべる').tap(); ok(await q.locator('.md').count() == 1, '入れていないとメッセージ'); await shot(q, 'b_msg', '#app'); await q.get_by_role('button', name='OK').click()
        for g, s, v, want in [('小6', '女子', '9.0', '平均より 0.27秒 速い'), ('小1', '男子', '12', '平均まで あと 0.46秒'), ('小3', '男子', '１０．０', '平均と同じ')]:
            await q.locator('select').nth(0).select_option(g); await q.locator('select').nth(1).select_option(s); await q.locator('input').fill(v); await q.get_by_role('button', name='全国平均とくらべる').click(); t = await q.locator('.cp-h').inner_text(); ok(want in t, f'{g}{s}{v} → {t}'); await shot(q, 'b_' + g, '#app'); await q.get_by_role('button', name='もう一度入力する').click()
        ok(await q.evaluate("Object.keys(localStorage).length") == 0, '入力は保存されない'); await q.close()
        # ---- 生活習慣アプリ（記録・ポイント・グラフ・タイマー・PNGボタン） ----
        await btn(pg, 'もどる'); await new(0, 'げんき生活'); 
        await pg.evaluate("""async()=>{const W=M.W,home=W.pages[0];const add=(t,o)=>{const p=Object.assign(newPart(t),o);return p};
          const c=document.createElement('canvas');c.width=1600;c.height=1000;const g=c.getContext('2d');g.fillStyle='#e07a00';g.beginPath();g.arc(800,500,400,0,7);g.fill();const r=await shrinkImage(c.toDataURL());M.media.pic1=r.data;W.media.push({id:'pic1',name:'まる',w:r.w,h:r.h});window.__png=[r.w,r.h,r.data.slice(0,22)];
          const pt=newVar('げんきポイント','num');pt.keep=true;W.vars.push(pt);
          const rec=newPage('記録','record'),gr=newPage('グラフ','graph'),tm=newPage('ねる準備','timer'),pz=newPage('ごほうび');W.pages.push(rec,gr,tm,pz);const rp=rec.parts[1];Object.assign(gr.parts[1],{rec:rp.id,item:rp.items[2].id,kind:'bar'});Object.assign(tm.parts[1],{sec:3,mark:2});
          pz.parts.push(add('text',{text:'ごほうびのお話',x:40,y:120,w:280,h:40}));
          const B=(t,y,o)=>{const p=add('button',Object.assign({text:t,x:40,y,w:280,h:60},o));home.parts.push(p);return p};
          const b1=B('記録する',200,{mode:'both',media:'pic1'}),b2=B('グラフを見る',270),b3=B('ねる準備',340),b4=B('ごほうび',410,{mode:'image',media:'pic1',h:90});home.parts.push(add('value',{ref:'var:'+pt.id,pre:'ポイント ',x:40,y:40,w:280,h:60}),add('value',{ref:'streak:'+rp.id,pre:'連続 ',suf:'日',x:40,y:110,w:280,h:60}));
          W.back.mode='both';W.back.media='pic1';W.back.color='#ffd54a';
          const s={id:uid(),type:'set',v:pt.id,op:'add',val:2,limit:1,nx:700,ny:0},i={id:uid()+'i',type:'if',conds:[{ref:'var:'+pt.id,op:'ge',val:4},{ref:'streak:'+rp.id,op:'ge',val:2}],join:'and',nx:300,ny:500},m={id:uid()+'m',type:'act',act:'msg',text:'あと少し！',nx:600,ny:600};W.nodes.push(s,i,m);
          const L=(a,p,k,t)=>W.links[`${a.id}|${p.id}:${k}`]=t.id;L(home,b1,'tap',rec);L(home,b2,'tap',gr);L(home,b3,'tap',tm);L(home,b4,'tap',i);L(rec,rp,'save',s);L(tm,tm.parts[1],'zero',home);W.links[i.id+'|yes']=pz.id;W.links[i.id+'|no']=m.id;arrange();M.dirty=true;drawTab();return checkWork(W).map(c=>c.t)}""")
        ok((await pg.evaluate('__png'))[:2] == [800, 500], '大きい絵は800に縮む ' + str(await pg.evaluate('__png'))); await shot(pg, 'c_home_edit'); await btn(pg, 'つなげる'); await pg.evaluate('flowFit();drawFlow()'); await shot(pg, 'c_flow'); r = await pg.evaluate('checkWork(M.W).map(c=>c.t)'); ok(not r, 'まちがい発見：なし ' + str(r))
        f = await export('html', 'life.html'); fj2 = await export('json', 'life.json'); q = await openapp(f); await shot(q, 'c_home', '#app'); await q.get_by_role('button', name='ごほうび').click(); ok('あと少し' in await q.locator('.md').inner_text(), '条件に足りないとメッセージ'); await q.get_by_role('button', name='OK').click()
        async def rec(q, back, bed, up):
            await q.get_by_role('button', name='記録する').click()
            for _ in range(back): await q.get_by_role('button', name='前の日').click()
            await q.locator('input[type=time]').nth(0).fill(bed); await q.locator('input[type=time]').nth(1).fill(up); await q.get_by_role('button', name='はい').click(); await q.locator('.wg-row .wb').click()
        await rec(q, 1, '23:30', '06:30'); ok('7時間' in await q.locator('.rc-d').inner_text(), 'すいみん時間が計算される'); await shot(q, 'c_rec', '#app'); await q.get_by_role('button', name='もどる').click(); await rec(q, 0, '21:45', '06:15'); await q.get_by_role('button', name='もどる').click(); t = await q.locator('.vl').all_inner_texts(); ok(t == ['ポイント 2', '連続 2日'], f'1日1回だけポイントがふえる・連続日数 {t}')
        await q.reload(); ok(await q.locator('.vl').all_inner_texts() == t, '開き直しても記録とポイントが残る'); await q.get_by_role('button', name='グラフを見る').click(); await shot(q, 'c_graph', '#app'); await q.get_by_role('button', name='もどる').click()
        code = await q.evaluate("__app.enc({app:__app.W.id,s:__app.snapshot()})"); await q.locator('#pv').click(); await shot(q, 'c_about', '#app'); await q.get_by_role('button', name='この端末の記録を消す').click(); await q.get_by_role('button', name='もう一度押すと、全部消えます').click(); ok(await q.locator('.vl').all_inner_texts() == ['ポイント 0', '連続 0日'], '記録を消せる'); await q.locator('#pv').click(); await q.locator('.md-a').fill(code); await q.get_by_role('button', name='読みこむ').click(); ok(await q.locator('.vl').all_inner_texts() == t, 'ひかえのコードで元にもどる')
        await q.get_by_role('button', name='ねる準備').click(); await q.get_by_role('button', name='スタート').click(); await q.wait_for_timeout(1300); await shot(q, 'c_timer', '#app'); await q.wait_for_timeout(2300); ok(await q.evaluate('__app.cur.name') == 'ホーム', 'タイマーが0になるとホームへ')
        # 時計と連動するタイマー：閉じても計れる・記録に入る
        await btn(pg, 'ページを作る'); await pg.evaluate("mut(()=>{const W=M.W,g=newPage('すいみん','timer'),r=W.pages[1].parts[1];Object.assign(g.parts[1],{clock:true,mode:'up',on:'おやすみ',off:'おはよう',into:r.id+':'+r.items[2].id});W.pages.push(g);const h2=newPage('昼ね','timer');Object.assign(h2.parts[1],{clock:true,sec:1200});W.pages.push(h2)});drawTab()"); await pg.locator('#ed-left .li').nth(5).click(); await pg.mouse.click(*await center(pg.locator('#ph .pt-timer'))); await shot(pg, 'c_clock_edit')
        c3 = await b.new_context(viewport=PH, locale='ja-JP', timezone_id='Asia/Tokyo'); fz = await export('html', 'sleep.html'); q3 = await c3.new_page(); watch(q3, 'sleep'); await q3.clock.install(time='2026-12-22T21:30:00+09:00'); await q3.goto(fz.as_uri())
        await q3.evaluate("__app.go(__app.W.pages[5].id)"); await q3.get_by_role('button', name='おやすみ').click(); await q3.clock.run_for(5000); ok(await q3.locator('.tm-t').inner_text() == '0:05', '連動タイマーが進む'); await shot(q3, 'c_sleep', '#app'); await q3.close()
        q3 = await c3.new_page(); watch(q3, 'sleep2'); await q3.clock.install(time='2026-12-23T06:15:00+09:00'); await q3.goto(fz.as_uri()); await q3.evaluate("__app.go(__app.W.pages[5].id)"); ok(await q3.locator('.tm-t').inner_text() in ('8:45:00', '8:44:59'), '閉じて次の朝に開いても計れている：' + await q3.locator('.tm-t').inner_text()); await shot(q3, 'c_sleep2', '#app'); await q3.get_by_role('button', name='おはよう').click()
        r = await q3.evaluate("(()=>{const r=__app.W.pages[1].parts[1];return [__app.S.recs[r.id]['2026-12-23'][r.items[0].id],__app.S.recs[r.id]['2026-12-23'][r.items[1].id],__app.env.get('rec:'+r.id+':'+r.items[2].id),__app.env.get('timer:'+__app.W.pages[5].parts[1].id)]})()"); ok(r == ['21:30', '06:15', 8.75, 525], '止めると、ねた時刻・起きた時刻が記録に入る ' + str(r)); await shot(q3, 'c_sleep3', '#app')
        await q3.evaluate("__app.go(__app.W.pages[6].id)"); await q3.get_by_role('button', name='スタート').click(); await q3.close(); q3 = await c3.new_page(); await q3.clock.install(time='2026-12-23T07:00:00+09:00'); await q3.goto(fz.as_uri()); await q3.evaluate("__app.go(__app.W.pages[6].id)"); await q3.clock.run_for(500); ok(await q3.locator('.tm-t').inner_text() == '0:00', '閉じている間に0になったら、開いたときに0になる'); await c3.close(); await btn(pg, '元にもどす'); await btn(pg, 'ページを作る')
        # 第2版：項目名を変えて書き出し直しても、記録が残る（同じ置き場所を想定）
        await btn(pg, 'ページを作る'); await pg.evaluate("mut(()=>{M.W.pages[1].parts[1].items[0].name='ベッドに入った時刻'})"); f2 = await export('html', 'life.html'); await q.reload(); ok(await q.locator('.vl').all_inner_texts() == t, 'アプリの第2版でも記録が引きつがれる'); await q.get_by_role('button', name='記録する').click(); ok('ベッドに入った' in await q.locator('.rc-n').first.inner_text() and await q.locator('input[type=time]').first.input_value() == '21:45', '項目名を変えても値が残る')
        html = f2.read_text(); ok('21:45' not in html and '設計カード' not in html, '完成HTMLに記録が入っていない'); ok('21:45' not in fj2.read_text(), '作品JSONに記録が入っていない'); await q.close()
        # 保存できないブラウザ・枠の中（Canvaと同じ入れ方）
        (OUT / 'frame.html').write_text('<body style="margin:0"><iframe sandbox="allow-scripts" src="life.html" style="width:100vw;height:100vh;border:0"></iframe>'); q = await phone.new_page(); watch(q, 'frame'); await q.goto((OUT / 'frame.html').as_uri()); fr = q.frame_locator('iframe'); await fr.get_by_role('button', name='記録する').click(); await fr.locator('input[type=time]').first.fill('21:00'); await fr.locator('.wg-row .wb').click(); await fr.locator('#pv').click(); ok('記録を残せません' in await fr.locator('.md').inner_text(), '残せないブラウザでは、そう知らせる'); await q.close()
        for w, hh in [(360, 640), (390, 664), (884, 1100), (1366, 650)]:
            cx = await b.new_context(viewport={'width': w, 'height': hh}); q = await openapp(f2, cx); await shot(q, f'd_{w}', '#app'); r = await q.evaluate("(()=>{const r=document.querySelector('#app').getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})()"); ok(r, f'{w}x{hh} で画面に入る'); await cx.close()
        # ---- 読書きろく（ショップと着せかえ） ----
        await btn(pg, 'もどる'); await new(1, '読書'); await pg.evaluate("mut(()=>{M.W.vars[0].init=7})"); fr1 = await export('html', 'reading.html'); await export('json', 'reading.json'); cs = await b.new_context(viewport=PH, has_touch=True, is_mobile=True, device_scale_factor=2, locale='ja-JP', timezone_id='Asia/Tokyo'); q = await cs.new_page(); watch(q, 'reading'); await q.goto(fr1.as_uri()); await shot(q, 'f_home', '#app')
        face = "document.querySelector('.pt-skin img').alt"; ok(await q.evaluate(face) == 'フクロウ', '最初の絵が出る'); await q.get_by_role('button', name='着せかえ').tap(); await shot(q, 'f_shop', '#app'); await q.get_by_role('button', name='あと1').click(); ok(await q.evaluate("__app.S.shop[__app.cur.parts[1].id]===undefined"), 'ポイントが足りないと交換できない')
        await q.get_by_role('button', name='5で交換').click(); await shot(q, 'f_sure', '#app'); await q.get_by_role('button', name='本当に交換する').click(); await shot(q, 'f_got', '#app'); ok('：2' in await q.locator('.sp-h').inner_text(), 'ポイントがへる'); await q.get_by_role('button', name='もどる').click(); ok(await q.evaluate(face) == '冬のフクロウ', 'ホームの絵が変わる'); await shot(q, 'f_home2', '#app')
        await q.reload(); ok(await q.evaluate(face) == '冬のフクロウ' and '2 ポイント' in await q.locator('.vl').first.inner_text(), '開き直しても、持ち物と選んだ絵が残る'); await q.get_by_role('button', name='着せかえ').click(); await q.get_by_role('button', name='これを使う').click(); await q.get_by_role('button', name='もどる').click(); ok(await q.evaluate(face) == 'フクロウ' and '2 ポイント' in await q.locator('.vl').first.inner_text(), '持っている絵には、いつでもただで切りかえられる')
        await q.get_by_role('button', name='本を読む').click(); await q.get_by_role('button', name='読み始める').click(); await q.wait_for_timeout(300); await q.get_by_role('button', name='読み終わった').click(); ok(await q.evaluate('__app.cur.name') == '記録', '読み終わると記録のページへ'); await shot(q, 'f_rec', '#app'); await cs.close()
        # ---- JSONの読みこみ ----
        cx = await b.new_context(viewport={'width': 1366, 'height': 650}, accept_downloads=True); p2 = await cx.new_page(); watch(p2, 'maker2'); await p2.goto((ROOT / 'app-maker.html').as_uri())
        async def imp(path, label=None):
            async with p2.expect_file_chooser() as fc: await btn(p2, '作品ファイルを読みこむ')
            await (await fc.value).set_files(path); await p2.wait_for_timeout(250)
            if label: await btn(p2, label); await p2.wait_for_timeout(200)
        await imp(fj2, '読みこむ'); a = json.loads(fj2.read_text())['work']; c = await p2.evaluate('M.W'); ok(a['pages'] == c['pages'] and a['links'] == c['links'] and a['nodes'] == c['nodes'] and a['vars'] == c['vars'], '別の端末で読みこむと同じ作品になる'); await btn(p2, 'もどる'); await imp(fj2, '別の作品として入れる'); await btn(p2, 'もどる'); ok(await p2.locator('.wk').count() == 3, '別の作品として入れられる'); await shot(p2, 'e_title', '#stage')
        for name, o, want in [('new', {**json.loads(fj.read_text()), 'version': 99}, '新しい版'), ('bad', {'app': 'quiz-maker'}, '作品ファイルではありません')]:
            x = OUT / f'{name}.json'; x.write_text(json.dumps(o)); await imp(x); ok(want in await p2.locator('#toast').inner_text(), f'{name}.json はこわれずに知らせる')
        for x in sorted((ROOT / 'samples').glob('*.json')): await imp(x, '読みこむ' if True else None); ok(await p2.evaluate('!!M.W'), f'前の版のサンプル {x.name} が開ける'); await btn(p2, 'もどる')
        ev = json.loads(fj.read_text()); ev['work']['title'] = '</script><img src=x onerror=window.__x=1>'; ev['work']['links']['"><img src=x onerror=window.__x=1>|a'] = 'z'; x = OUT / 'evil.json'; x.write_text(json.dumps(ev)); await imp(x, '読みこむ'); await btn(p2, 'つなげる'); await btn(p2, 'おためし'); await p2.wait_for_timeout(400); ok(not await p2.evaluate('window.__x') and not await p2.evaluate("TS.win.__x"), 'あやしい文字を入れても動かない')
        await b.close()
    print('撮った画面', shots[0], 'エラー', len(errs)); [print('  ', e) for e in errs[:20]]; print('表示の問題', len(bad)); [print('  ', n, *('\n      ' + x for x in r[:8])) for n, r in bad]
asyncio.run(main())
