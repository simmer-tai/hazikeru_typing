// 選べるキースイッチの音。press は押し込み、release は戻り。どちらも短い音の重ね合わせ。
//   ノイズの層 { hz: 中心の高さ, q: 鋭さ, gain, ms: 長さ, at: 遅れ(ms), type: フィルターの種類 }
//   音程の層   { tone: 始まりの高さ, to: 終わりの高さ, gain, ms, at }
export const SWITCHES = {
  silver: { // 軽く速いリニア
    label: '銀軸', note: '軽く速い',
    press: [{ hz: 2300, q: 1.1, gain: 1.1, ms: 16 }, { hz: 950, q: 2, gain: 0.9, ms: 30 }, { tone: 310, to: 190, gain: 0.2, ms: 35 }],
    release: [{ hz: 3000, q: 1.2, gain: 0.6, ms: 12 }, { hz: 1400, q: 2, gain: 0.3, ms: 18 }],
  },
  red: { // 底打ちがやや低く、丸いリニア
    label: '赤軸', note: 'なめらか',
    press: [{ hz: 1500, q: 1, gain: 0.9, ms: 20 }, { hz: 620, q: 1.8, gain: 1.1, ms: 40 }, { tone: 240, to: 140, gain: 0.26, ms: 45 }],
    release: [{ hz: 2000, q: 1.2, gain: 0.45, ms: 15 }, { hz: 900, q: 2, gain: 0.3, ms: 22 }],
  },
  brown: { // 途中の小さな引っかかり → 底打ち
    label: '茶軸', note: 'コトッ',
    press: [{ hz: 3400, q: 3, gain: 0.55, ms: 7 }, { hz: 1300, q: 1.2, gain: 1, ms: 22, at: 11 }, { hz: 560, q: 2, gain: 1, ms: 38, at: 11 }, { tone: 260, to: 150, gain: 0.22, ms: 42, at: 11 }],
    release: [{ hz: 2500, q: 2, gain: 0.45, ms: 12 }, { hz: 1000, q: 2, gain: 0.3, ms: 20 }],
  },
  blue: { // 鋭いクリック → 底打ち。戻りでも鳴る
    label: '青軸', note: 'カチカチ',
    press: [{ hz: 5200, q: 5, gain: 2.6, ms: 9 }, { hz: 7800, q: 4, gain: 1.2, ms: 5 }, { hz: 1900, q: 1.3, gain: 0.8, ms: 20, at: 14 }, { hz: 800, q: 2, gain: 0.6, ms: 30, at: 14 }],
    release: [{ hz: 4600, q: 5, gain: 1.7, ms: 8 }, { hz: 1700, q: 2, gain: 0.3, ms: 16, at: 6 }],
  },
  topre: { // ゴムの上に落ちる、低くこもった音
    label: '静電容量', note: 'スコスコ',
    press: [{ hz: 900, type: 'lowpass', q: 0.7, gain: 0.75, ms: 34 }, { hz: 420, q: 2.2, gain: 1.4, ms: 55 }, { tone: 175, to: 95, gain: 0.4, ms: 60 }],
    release: [{ hz: 1200, q: 1.4, gain: 0.5, ms: 22 }, { hz: 520, q: 2, gain: 0.5, ms: 30 }],
  },
  typewriter: { // 活字が紙を叩き、金属が少し鳴る
    label: 'タイプライター', note: 'バチッ',
    press: [{ hz: 2800, q: 0.8, gain: 1.2, ms: 20 }, { hz: 700, q: 1.2, gain: 1.1, ms: 45 }, { tone: 1870, to: 1840, gain: 0.05, ms: 90 }, { tone: 3130, to: 3100, gain: 0.03, ms: 70 }, { tone: 200, to: 90, gain: 0.35, ms: 50 }],
    release: [{ hz: 3600, q: 2, gain: 0.5, ms: 10 }, { hz: 1500, q: 2, gain: 0.45, ms: 24, at: 9 }],
  },
};
