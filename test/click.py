"""画面を本物の操作で回り、エラー・はみだし・画面切れを調べる（python3 test/click.py）"""
import asyncio, json, os, pathlib, sys, tempfile
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(os.environ.get('AM_OUT') or tempfile.mkdtemp(prefix='app-maker-')); OUT.mkdir(parents=True, exist_ok=True)  # 画面写真の場所
FONT = ROOT / 'test' / 'fonts.css'
CHECK = r"""(root)=>{const R=document.querySelector(root);if(!R)return ['なし:'+root];const b=R.getBoundingClientRect(),out=[];
const top=[...document.querySelectorAll('.modal,.md')].pop()||R;
for(const e of top.querySelectorAll('button,input,select,textarea,[data-fit],.nt,.sc-t,.rt,.dlg,.nd-h')){if(e.closest('.fl-w')||e.closest('.th')||(e.closest('#ph')&&!e.dataset.fit))continue;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);if(!r.width||cs.visibility==='hidden')continue;
const n=(e.className||e.tagName)+'「'+(e.textContent||e.value||'').slice(0,18)+'」';
if(r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1)out.push('画面切れ '+n);
if(!/INPUT|TEXTAREA|SELECT/.test(e.tagName)&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3)&&e.clientWidth&&!e.matches('.dlg')&&cs.textOverflow!=='ellipsis')out.push('はみだし '+n+' '+e.scrollWidth+'x'+e.scrollHeight+'>'+e.clientWidth+'x'+e.clientHeight);
let p=e.parentElement;while(p&&p!==top){const o=getComputedStyle(p).overflow;if(o==='hidden'&&!p.matches('.fl')){const q=p.getBoundingClientRect();if(r.bottom>q.bottom+2||r.right>q.right+2){out.push('かくれ '+n+' in '+(p.id||p.className));break}}p=p.parentElement}}
const bs=[...top.querySelectorAll('button')].filter(e=>e.offsetWidth&&!e.closest('#ph,.th,.fl-w')&&getComputedStyle(e).visibility!=='hidden').map(e=>[e,e.getBoundingClientRect()]);
for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const[a,p]=bs[i],[c,q]=bs[j];if(a.contains(c)||c.contains(a))continue;const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>2&&h>2)out.push('かぶり '+a.textContent.slice(0,10)+' / '+c.textContent.slice(0,10))}
return [...new Set(out)]}"""
bad, errs, shots = [], [], [0]
async def shot(pg, name, root='#stage'):
    await pg.wait_for_timeout(120); shots[0] += 1
    r = await pg.evaluate(CHECK, root)
    if r: bad.append((name, r))
    await pg.screenshot(path=str(OUT / f'{shots[0]:02d}_{name}.png'))
def watch(pg, tag):
    pg.on('pageerror', lambda e: errs.append(tag + ': ' + str(e)[:80] + ' ' + str(e.stack)[:420])); pg.on('console', lambda m: errs.append(tag + ': ' + m.text[:300]) if m.type == 'error' else None)
async def btn(pg, name, n=0, scope=''):
    m = pg.locator('.modal'); base = m.last if await m.count() else pg.locator(scope or '#stage')
    await base.get_by_role('button', name=name, exact=True).nth(n).click(); await pg.wait_for_timeout(80)
async def drag(pg, a, b, steps=8):
    await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move((a[0]+b[0])/2, (a[1]+b[1])/2, steps=steps); await pg.mouse.move(*b, steps=steps); await pg.mouse.up(); await pg.wait_for_timeout(80)
async def center(loc): r = await loc.bounding_box(); return (r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1366, 650)
        cx = await b.new_context(viewport={'width': W, 'height': H}, accept_downloads=True); pg = await cx.new_page(); watch(pg, 'maker')
        await pg.goto((ROOT / 'app-maker.html').as_uri()); await shot(pg, 'title')
        # サンプル2つを作る
        await btn(pg, '新しく作る'); await shot(pg, 'new'); await pg.locator('.stb').nth(2).click(); await btn(pg, '作り始める'); await shot(pg, 'traffic_home')
        for i in range(1, 4): await pg.locator('#ed-left .li').nth(i).click(); await shot(pg, f'traffic_p{i}')
        # 部品を選んで、設定の画面を全部見る
        await pg.locator('#ed-left .li').nth(0).click()
        await pg.mouse.click(*await center(pg.locator('#ph .pt-button').first))
        for t in ['見た目', '絵', '動き']: await btn(pg, t, scope='#ed-right'); await shot(pg, 'button_' + t)
        await btn(pg, '重なり'); await shot(pg, 'layers'); await btn(pg, 'ページ')
        await pg.locator('#ed-left .li').nth(1).click(); await pg.mouse.click(*await center(pg.locator('#ph .backb'))); await shot(pg, 'back_look'); await btn(pg, '絵', scope='#ed-right'); await shot(pg, 'back_pic')
        # ドラッグで動かす・大きさを変える・元にもどす
        await pg.locator('#ed-left .li').nth(0).click()
        el = pg.locator('#ph .pt-button').first; c = await center(el); q = lambda: pg.evaluate("(()=>{const p=curPage().parts.find(p=>p.type==='button');return [p.x,p.y,p.w,p.h]})()")
        o = await q(); await drag(pg, c, (c[0] + 22, c[1] - 60)); n = await q(); assert n[1] < o[1] - 40 and n[2:] == o[2:], (o, n)
        await drag(pg, await center(pg.locator('.sb .hd-se')), tuple(v + 25 for v in await center(pg.locator('.sb .hd-se')))); n2 = await q(); assert n2[3] > n[3] + 10, (n, n2)
        await pg.keyboard.press('ArrowLeft'); n3 = await q(); assert n3[0] == n2[0] - 1
        for _ in range(3): await pg.keyboard.press('Control+z')
        assert await q() == o, (o, await q())
        await drag(pg, await center(pg.locator('#ph .pt-image').first), (200 + (await center(pg.locator('#ph')))[0], 700)); await shot(pg, 'drag_edge'); await pg.keyboard.press('Control+z')
        # つなげる画面
        await btn(pg, 'つなげる'); await shot(pg, 'flow'); z = await pg.evaluate('F.z'); m = await center(pg.locator('#fl')); await pg.mouse.move(*m); await pg.mouse.wheel(0, -300); assert await pg.evaluate('F.z') > z; await shot(pg, 'flow_zoom')
        await pg.evaluate("flowFit();F.sel=M.W.nodes[0].id;drawTab()"); await shot(pg, 'flow_if')
        await btn(pg, '条件を足す'); await btn(pg, '条件を足す'); await shot(pg, 'flow_if3')
        for t in ['ポイント', 'しかけ']: await btn(pg, t, scope='#ed-main'); await shot(pg, 'flow_' + t)
        await pg.evaluate("F.sel='L'+Object.keys(M.W.links)[0];drawTab()"); await shot(pg, 'flow_link')
        # 線を引く：しかけの出口 → ホーム
        await pg.evaluate("flowFit();drawFlow()"); k = await pg.evaluate("M.W.nodes[2].id+'|next'"); await drag(pg, await center(pg.locator(f'[data-k="{k}"]')), await center(pg.locator('.nd[data-n]').first.locator('.nd-h'))); assert await pg.evaluate(f"M.W.links['{k}']===M.W.pages[0].id")
        a = await center(pg.locator(f'[data-k="{await pg.evaluate("M.W.nodes[1].id")}|next"]')); await drag(pg, a, (a[0] + 60, a[1] + 60)); await shot(pg, 'flow_drop'); await btn(pg, 'やめる')
        await btn(pg, 'まとめる'); await pg.locator('.nd[data-n]').nth(3).locator('.nd-h').click(); await pg.locator('.nd[data-n]').nth(4).locator('.nd-h').click(); await shot(pg, 'flow_pick'); await btn(pg, '決める'); await shot(pg, 'flow_group'); await btn(pg, '開く'); await shot(pg, 'flow_group_open'); await btn(pg, '整列する'); await shot(pg, 'flow_arrange')
        await btn(pg, 'はこ一覧'); await shot(pg, 'vars'); await btn(pg, '言葉'); await btn(pg, 'はい・いいえ'); await shot(pg, 'vars2'); await btn(pg, 'とじる')
        await btn(pg, 'おためし'); await pg.wait_for_timeout(500); await shot(pg, 'test'); fr = pg.frame_locator('.tf'); await fr.get_by_role('button', name='クイズをはじめる').click(); await pg.wait_for_timeout(200); await shot(pg, 'test2')
        await btn(pg, '書き出す'); await shot(pg, 'out'); await btn(pg, '完成アプリを書き出す'); await shot(pg, 'finish')
        await btn(pg, 'やめる'); await btn(pg, 'もどる'); await shot(pg, 'title2')
        # しくみを全部のせる
        await btn(pg, '新しく作る'); await btn(pg, '作り始める'); await shot(pg, 'blank'); await btn(pg, 'ページを足す'); await shot(pg, 'addpage'); await btn(pg, 'やめる')
        for t in ['文字', '入力らん', 'チェック', '図形', '値を表示']: await btn(pg, t, scope='.tb'); await shot(pg, 'prop_' + t)
        for i, t in enumerate(['quiz', 'story', 'timer', 'record', 'graph', 'compare', 'diag', 'shop']):
            await btn(pg, 'ページを足す'); await pg.locator('.cd').nth(i + 1).click(); await pg.mouse.click(*await center(pg.locator(f'#ph .pt-{t}'))); await shot(pg, f'w_{t}')
            for j in range(await pg.locator('#ed-right .tp .sg').count()): await pg.locator('#ed-right .tp .sg').nth(j).click(); await shot(pg, f'w_{t}_{j}')
            if t in ('quiz', 'story', 'record', 'compare', 'diag', 'shop'):
                await pg.evaluate("contentDialog(selPart())"); await shot(pg, f'c_{t}')
                if t == 'compare': await btn(pg, '表からさがす'); await pg.locator('.cx textarea').nth(1).fill('小1\n小2\n小3\n小4\n小5\n小6\n中1\n中2'); await pg.locator('.cx textarea').nth(2).fill('男子\n女子\nほか\n平均'); await pg.keyboard.press('Tab'); await shot(pg, 'c_compare_table')
                if t == 'diag': await btn(pg, '結果'); await shot(pg, 'c_diag_r')
                if t == 'record':
                    for ty in ['数字', '選ぶ', '時間の差']: await btn(pg, ty); await shot(pg, 'c_record_' + ty)
                await btn(pg, 'できた')
        await btn(pg, 'しくみ'); await shot(pg, 'widgets'); await pg.locator('.cd').nth(8).click(); await shot(pg, 'w_skin')
        await btn(pg, 'つなげる'); await shot(pg, 'flow_all'); await btn(pg, '整列する'); await shot(pg, 'flow_all2')
        await btn(pg, '書き出す'); await shot(pg, 'out_bad')
        await b.close()
    print('撮った画面', shots[0]); print('エラー', len(errs)); [print('  ', e) for e in errs[:20]]
    print('表示の問題', len(bad)); [print('  ', n, *('\n      ' + x for x in r[:8])) for n, r in bad]
asyncio.run(main())
