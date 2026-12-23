# はじけるタイピング

終わりもゲームオーバーもない、ただ打ち続けるためのタイピングゲーム。

**ブラウザで遊ぶ: https://simmer-tai.github.io/hazikeru_typing/**

- 打った文字が玉になって積もり、単語を打ち切ると山が跳ねる
- 打ち終わったお題も、1文字ずつ玉になって落ちる
- 同じ色の玉がくっつくとはじけて、崩れた山がまたくっつけば連鎖になる
- 一定の数を打つと全部はじけて、画面の色が変わる
- 打つほど BGM の楽器が増える。間違えても減点なし
- 「設定」ボタンで全体の雰囲気 (ポップ / ネオン / ドット / ブループリント / 墨と和紙 / ガラス / 宇宙 / 深海 / 活版印刷 / さざなみ / トンネル / 草原) を選び、それぞれの配色・玉の形・書体・動きと、キースイッチの音を変えられる (ブラウザに保存)
- モード: 日本語 (ローマ字) / English / ゆるく (もちもち、ころころ など、考えずに打てる短い言葉だけ) / なんでも (どのキーでも正解)

### 3D の雰囲気

- **さざなみ**: 壁一面のタイルに、打鍵の波が広がる
- **トンネル**: 打つたびに加速して進む。光が壁を伝って奥へ走る
- **草原**: 打つと風が草をなびかせ、花が咲いていく。全部はじけるころに満開になり、次の季節へ移る
- [Three.js](https://threejs.org/) (MIT) で描く。`vendor/three/` に同梱しているのでインストールは不要で、3D の雰囲気を選んだときだけ読み込む
- 景色は `src/render/three/` の `wall.js` / `tunnel.js` / `meadow.js`。玉は `balls.js`、カメラと光は `view.js`
- 足すときは、景色のファイルを作って `view.js` の `SETS` と `stage.js` の `STYLES` に並べる。`moods.js` で `dim: 3` にすると、設定メニューの 3D のタブに出る
- 3D が使えない環境では、ポップと同じ平らな描き方になる

## 起動

`start.bat` をダブルクリック (要 Node.js)。または `npm start` して http://localhost:5178 を開く。
`npm install` は不要。コードを変えたらブラウザを再読み込みするだけ。

テスト: `npm test`

## どこを触るか

| やりたいこと | ファイル |
| --- | --- |
| 手触り・音量・テンポの調整 | `src/config.js` |
| お題の追加 (種類ごとに並んでいる。書き方はファイルの先頭) | `src/data/words-ja.js`, `src/data/words-en.js`, `src/data/words-easy.js` (ゆるく) |
| 最初の配色 / 玉の形 / 書体 | `src/theme/palettes.js` / `shapes.js` / `fonts.js` |
| 雰囲気の追加 | `src/theme/moods.js` と、同じ id で `src/render/styles/`・`src/audio/voices.js`・`styles/moods.css` |
| テーマの項目とスライダーの範囲 | `src/theme/theme.js` |
| 設定メニューの中身 / 操作 / 見た目 | `src/ui/panel-sections.js` / `src/ui/theme-panel.js` / `styles/theme-panel.css` |
| キースイッチの音の追加・調整 | `src/audio/switches.js` (スライダーの範囲は `sound-settings.js`) |
| そのほかの効果音 / BGM / コード進行 | `src/audio/sfx.js` / `music.js` / `harmony.js` |
| 演出の進行 / エフェクトの量と色 / 描き方 | `src/render/stage.js` / `src/render/effects.js` / `src/render/styles/` |
| 連鎖の起きやすさ | `src/config.js` の `chain` (判定は `src/render/chain.js`) |
| 玉の物理 | `src/render/pile.js` |
| お題の表示 / ボタンと打鍵数 | `src/render/word-view.js` / `src/ui/hud.js` |
| モードの追加 | `src/core/session.js` の `MODES` と `index.html` のボタン |
| ローマ字の打ち方 | `src/core/romaji.js` |
| 全体の流れ | `src/main.js` |

`src/core` と `src/theme` は画面と音に依存しないので、そのままテストできる。
