"""チュートリアル全部を本物の操作で進め、光っていない所が押せないこと、何も保存されないことを調べる（python3 test/tut.py）"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
exec((ROOT / 'test' / 'click.py').read_text().split('async def main')[0])
async def main():
    W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 650)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = await b.new_page(viewport={'width': W, 'height': H}); watch(pg, 'tut'); await pg.goto((ROOT / 'app-maker.html').as_uri()); await pg.wait_for_selector('.wk')
        db = "dbAll().then(a=>JSON.stringify(a)+JSON.stringify(Object.entries(localStorage)))"; before = await pg.evaluate(db); await shot(pg, 't_title'); await btn(pg, 'チュートリアル'); await shot(pg, 't_menu')
        await pg.locator('.cd').first.click(); st = 'JSON.stringify([M.W,M.tab,M.page,M.sel,M.left,M.ptab,F.sel,F.z,TUT.i,document.querySelectorAll(".modal").length,TS.log.length])'
        N = await pg.evaluate('TUT_CH.length')
        for c in range(N):
            n = await pg.evaluate(f'TUT_CH[{c}].steps.length')
            for i in range(n):
                try: await pg.wait_for_function(f'TUT.no==={c}&&TUT.i==={i}&&!TUT.wait&&(!TUT.step.sel||tutRect(TUT.el))', timeout=6000)
                except Exception: print('止まった', c, i, await pg.evaluate('[TUT.no,TUT.i,TUT.wait]')); await pg.screenshot(path=str(OUT / 'stuck.png')); bad.append((f'{c}-{i}', ['止まった'])); print(errs); await b.close(); return
                await pg.wait_for_timeout(120); await pg.screenshot(path=str(OUT / f't{c}_{i:02d}.png'))
                s = await pg.evaluate("""(()=>{const s=TUT.step,z=STAGE.s,g=document.querySelector('#stage').getBoundingClientRect(),R=e=>{const r=tutRect(e,0);return r&&[r.x*z+g.left,r.y*z+g.top,r.w*z,r.h*z]};const tb=document.querySelector('#tut .tbal').getBoundingClientRect();
                  const h=R(TUT.el),o=h?Math.max(0,Math.min(tb.right,h[0]+h[2])-Math.max(tb.left,h[0]))*Math.max(0,Math.min(tb.bottom,h[1]+h[3])-Math.max(tb.top,h[1])):0;return {next:!!s.next,typ:s.typ||0,wheel:!!s.wheel,by:s.by||0,h,to:s.to?R(tutEl(s.to)):0,o,out:tb.left<0||tb.top<0||tb.right>innerWidth||tb.bottom>innerHeight}})()""")
                if s['out'] or (s['o'] > 40 and not s['next'] and not s['wheel']): bad.append((f't{c}_{i}', [f"ふきだしが重なる {s['o']:.0f} {s['out']}"]))
                # 光っていない所を、あちこち押す・キーを押す・回す
                q = await pg.evaluate(st); hs = [r for r in (None if s['next'] else s['h'], s['to']) if r]
                if s['typ'] or s['wheel']: hs = [s['h']]
                tb = await pg.locator('#tut .tbal').bounding_box(); tq = await pg.locator('.tq').bounding_box(); hs += [[r['x'], r['y'], r['width'], r['height']] for r in (tb, tq)]
                pts = [(x, y) for x in range(20, W, W // 9) for y in range(14, H, H // 7)] + ([(s['h'][0] + s['h'][2] / 2, s['h'][1] + s['h'][3] / 2)] if s['next'] and s['h'] else [])
                for x, y in pts:
                    if any(r[0] - 12 <= x <= r[0] + r[2] + 12 and r[1] - 12 <= y <= r[1] + r[3] + 12 for r in hs): continue
                    await pg.mouse.click(x, y)
                for k in ['Tab', 'Escape', 'Control+z', 'Delete']: 
                    if not s['typ']: await pg.keyboard.press(k)
                if not s['wheel']: await pg.mouse.move(W / 2, H / 2); await pg.mouse.wheel(0, 200)
                await pg.wait_for_timeout(90); a = await pg.evaluate(st)
                if a != q: bad.append((f't{c}_{i}', ['光っていない所で動いた']))
                if s['next']: await pg.locator('.tb-k').click(); continue
                x, y = s['h'][0] + s['h'][2] / 2, s['h'][1] + s['h'][3] / 2
                if s['by'] or s['to']: # まず失敗してみる → 元にもどるか
                    e = (x + 3, y + 2) if s['by'] else (x + 30, y + 50); await drag(pg, (x, y), e); await pg.wait_for_timeout(200)
                    j = lambda t: json.loads(t)[:3]
                    if j(await pg.evaluate(st)) != j(q) or await pg.locator('.modal').count(): bad.append((f't{c}_{i}', ['失敗したあと元にもどらない']))
                    e = (x + s['by'][0], y + s['by'][1]) if s['by'] else (s['to'][0] + s['to'][2] / 2, s['to'][1] + 14); await drag(pg, (x, y), e)
                elif s['wheel']: await pg.mouse.move(x, y); await pg.mouse.wheel(0, -240)
                elif s['typ']:
                    await pg.locator('.tb-k').click(); assert await pg.evaluate('TUT.i') == i, '変えていないのに進んだ'
                    await pg.mouse.click(x, y); await pg.keyboard.press('Control+a'); await pg.keyboard.type(s['typ']); await pg.locator('.tb-k').click()
                else: await pg.mouse.click(x, y)
            await pg.wait_for_selector('.tb-c'); await pg.wait_for_timeout(150); await pg.screenshot(path=str(OUT / f't{c}_zz.png'))
            if c < N - 1: await pg.locator('.tb-k').click()
        await pg.locator('.tb-k').click(); await pg.wait_for_selector('.wk'); print('保存されていない', before == await pg.evaluate(db)); before == await pg.evaluate(db) or bad.append(('保存', ['変わった']))
        for c in (0, 2): # とちゅうでやめる
            await btn(pg, 'チュートリアル'); await pg.locator('.cd').nth(c).click(); await pg.wait_for_timeout(400); await pg.locator('.tq').click(); await pg.wait_for_selector('.wk'); assert not await pg.evaluate('M.tut||!!TUT.ch') and before == await pg.evaluate(db)
        # サンプルを開いて中を見る・直すと保存される・消すともどらない
        await pg.locator('.wk-m').first.click(); await shot(pg, 's_home'); r = await pg.evaluate('checkWork(M.W).map(c=>c.t)'); print('サンプルのまちがい', r); r and bad.append(('sample', r))
        for i in range(1, 7): await pg.locator('#ed-left .li').nth(i).click(); await shot(pg, f's_p{i}')
        await btn(pg, 'つなげる'); await shot(pg, 's_flow'); await btn(pg, 'もどる'); await pg.wait_for_timeout(200); await btn(pg, '消す'); await btn(pg, '消す'); await pg.wait_for_timeout(200); await pg.reload(); await pg.wait_for_timeout(500); print('消したら入らない', await pg.locator('.wk').count() == 0)
        await b.close()
    print('エラー', len(errs)); [print('  ', e) for e in errs[:10]]; print('問題', len(bad)); [print('  ', n, *r[:5]) for n, r in bad]
asyncio.run(main())
