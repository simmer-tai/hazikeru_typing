// 手触りに関わる数値。遊びながら調整する用。
// 玉の大きさ・数・勢い・ゆれはゲーム内の設定メニューでも変えられる (src/theme/theme.js)。
export const CONFIG = {
  pile: {
    screenFill: 0.3,     // はじける直前に玉が占める画面の割合
    burstSeconds: 1.5,   // 全部はじけ切るまでの時間
  },
  chain: {
    need: [Infinity, Infinity, 8, 5, 4, 4, 4], // 配色の玉の色数ごとの、はじけるのに必要な数 (先頭は0色)
    reach: 1.06,         // 半径の和の何倍まで「くっついている」とみなすか
    minAge: 0.5,         // 飛び出してから判定に入るまでの時間
    charge: 0.22,        // くっついてからはじけるまで光る時間
    interval: 0.08,      // 次のくっつきを探す間隔
    keep: 1.1,           // この時間内に次がはじければ連鎖が続く
    shock: 420,          // はじけたとき近くの玉を押しのける速さ
  },
  letters: {             // 打ち終わったお題の文字が、玉になって落ちる
    hop: 320,            // 最初に跳ね上がる速さ (px/s)
    spread: 1.2,         // 左右への散らばり
    shrink: 5,           // お題の大きさから、ふつうの玉の大きさに縮む速さ
  },
  effects: {
    maxBits: 700,        // 同時に飛ぶ粒の上限。重いときは減らす
    trailSpeed: 420,     // これより速い玉が尾を引く (px/s)
  },
  physics: {
    gravity: 2600,       // px/s^2
    bounce: 0.45,        // 床と壁での跳ね返り (0-1)
    drag: 0.999,
    step: 1 / 120,
    iterations: 3,
  },
  feel: {
    launch: 620,         // 打った文字が飛び出す速さ
    shock: 900,          // 単語を打ち切ったときに玉の山を突き上げる速さ
    shake: 7,            // 画面の揺れ (px)
  },
  flow: {                // 打つほど上がり、BGM の楽器が増えていく。下がっても罰はない
    perKey: 0.018,
    holdSeconds: 3,      // 手を止めても維持される時間
    decayPerSecond: 0.05,
  },
  music: { bpm: 100, volume: 0.5 },
  sfx: { volume: 0.7, keys: 0.76 }, // keys はキースイッチの音。種類や大きさは設定メニュー (src/audio/sound-settings.js)
  freeWordLength: 8,     // 「なんでも」モードで何打ごとに区切り演出を出すか
};
