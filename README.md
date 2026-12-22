# アプリメーカー

小学6年生が、画面・部品・「もし〜なら」を組み合わせて、スマホで使えるアプリ（HTML）を作る道具です。

- 配る用：`app-maker.html`（このファイル1つをそのまま配る。`index.html` は同じ中身）
- 仕様書：`SPEC.md`
- 開発：`src/` を直して `python3 build.py` → `app-maker.html` ができる
- テスト：`python3 test/click.py`（全画面を本物の操作で回り、はみだし・かぶり・画面切れを調べる。`python3 test/click.py 1920 1080` で画面の大きさを変えられる）、`python3 test/tut.py`（チュートリアル全部を進め、光っていない所が押せないこと、何も保存されないことを調べる）、`python3 test/app.py`（書き出し・読みこみ・完成アプリの動き・記録の引きつぎ）
- 前の版のファイルが開けるかの確認用：`samples/*.json`。**ファイルの形を変えたら、`src/core.js` の `MIGRATE` に変換を足して `FILE_VER` を上げ、新しい版のサンプルも足す**

## ファイル
| 場所 | 中身 |
|---|---|
| `src/core.js` `src/parts.js` | メーカーと完成アプリの共通（部品の表示、値の一覧） |
| `src/player.*` | 完成アプリを動かす部分 |
| `src/flow.js` | つなげる画面とまちがい発見 |
| `src/editor.js` `src/props.js` `src/content.js` | ページを作る画面、右の設定、中身を作る画面、おためし、書き出す |
| `src/store.js` | 保存、JSON・HTMLの書き出しと読みこみ |
| `src/tut.js` | チュートリアル（手順は `TUT_CH`） |
| `src/samples.js` `src/reading.js` | サンプル3つ（絵はこのアプリのために描いたもの） |

50m走の平均値：スポーツ庁「令和7年度 体力・運動能力調査」年齢別テストの結果 表1-3（6〜11歳）
https://www.mext.go.jp/sports/content/20261009-spt_kensport01-000052423_06.pdf
