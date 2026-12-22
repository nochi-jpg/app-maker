"""src/ をまとめて、配る用の1ファイル app-maker.html を作る"""
import json, pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
rd = lambda f: (src / f).read_text(encoding='utf-8')
core = rd('core.js') + '\n' + rd('parts.js')
# 完成アプリのひな形（TITLE と DATA は書き出すときに入れる）
player = rd('player.html').replace('/*CSS*/', rd('player.css') + rd('parts.css')).replace('/*JS*/', "'use strict';\n" + core + '\n' + rd('player.js'))
tpl = 'const PLAYER_HTML=' + json.dumps(player, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\!--') + ';\n'
js = "'use strict';\n" + core + '\n' + tpl + '\n'.join(rd(f) for f in ['icons.js', 'store.js', 'flow.js', 'editor.js', 'props.js', 'content.js', 'samples.js', 'reading.js', 'tut.js', 'app.js'])
html = rd('index.html').replace('/*CSS*/', rd('parts.css') + rd('maker.css')).replace('/*JS*/', js)
for f in ('app-maker.html', 'index.html'): (root / f).write_text(html, encoding='utf-8')
print('built', len(html.encode('utf-8')), 'bytes / player', len(player.encode('utf-8')), 'bytes')
