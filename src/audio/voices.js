// 雰囲気ごとの音色。キースイッチの音は共通で、重なる音階と BGM だけが変わる。
const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];

export const VOICES = {
  pop: {
    lead: { type: 'triangle', gain: 1 },
    pad: { type: 'sawtooth', gain: 1, cutoff: 1 },
    bass: { type: 'triangle', gain: 0.32, steps: [0, 3, 6, 10, 14] },
    arp: { type: 'square', gain: 0.03, from: 0.85, cutoff: 2600 },
  },
  neon: { // シンセウェーブ
    lead: { type: 'sawtooth', gain: 0.6, cutoff: 3200 },
    pad: { type: 'sawtooth', gain: 1.2, cutoff: 1.7 },
    bass: { type: 'sawtooth', gain: 0.26, steps: EIGHTHS, cutoff: 480 },
    arp: { type: 'sawtooth', gain: 0.035, from: 0.35, cutoff: 3000 },
  },
  dot: { // チップチューン
    lead: { type: 'square', gain: 0.4 },
    pad: { type: 'triangle', gain: 0.9, cutoff: 3 },
    bass: { type: 'square', gain: 0.13, steps: EIGHTHS, cutoff: 1400 },
    arp: { type: 'square', gain: 0.035, from: 0.15 },
  },
  blueprint: { // 乾いた機械音
    lead: { type: 'square', gain: 0.42, cutoff: 1500 },
    pad: { type: 'triangle', gain: 1.2, cutoff: 1.4 },
    bass: { type: 'triangle', gain: 0.3, steps: [0, 4, 8, 12] },
    arp: { type: 'square', gain: 0.03, from: 0.4, cutoff: 1300 },
  },
  sumi: { // 琴のような、丸く減っていく音
    lead: { type: 'sawtooth', gain: 0.6, cutoff: 1500 },
    pad: { type: 'triangle', gain: 0.9, cutoff: 0.8 },
    bass: { type: 'sine', gain: 0.38, steps: [0, 10] },
    arp: { type: 'triangle', gain: 0.06, from: 0.55, cutoff: 1800 },
  },
  space: { // 遠くまで広がる音
    lead: { type: 'triangle', gain: 0.9, cutoff: 1800 },
    pad: { type: 'sawtooth', gain: 0.75, cutoff: 0.7 },
    bass: { type: 'sine', gain: 0.42, steps: [0, 8] },
    arp: { type: 'sine', gain: 0.055, from: 0.4 },
  },
  deep: { // 水の中のような、こもった音
    lead: { type: 'sine', gain: 1.3, cutoff: 900 },
    pad: { type: 'triangle', gain: 1.5, cutoff: 0.45 },
    bass: { type: 'sine', gain: 0.45, steps: [0, 7] },
    arp: { type: 'sine', gain: 0.07, from: 0.35, cutoff: 900 },
  },
  press: { // 印刷機のような、重く短い音
    lead: { type: 'square', gain: 0.5, cutoff: 900 },
    pad: { type: 'triangle', gain: 1, cutoff: 0.6 },
    bass: { type: 'triangle', gain: 0.4, steps: [0, 3, 8, 11] },
    arp: { type: 'square', gain: 0.03, from: 0.5, cutoff: 1000 },
  },
  tunnel: { // 走り抜ける、張りのある電子音
    lead: { type: 'sawtooth', gain: 0.5, cutoff: 2400 },
    pad: { type: 'sawtooth', gain: 0.95, cutoff: 1.1 },
    bass: { type: 'sawtooth', gain: 0.24, steps: EIGHTHS, cutoff: 380 },
    arp: { type: 'triangle', gain: 0.06, from: 0.2, cutoff: 3200 },
  },
  meadow: { // 木笛とハープのような、やわらかい音
    lead: { type: 'triangle', gain: 1, cutoff: 1700 },
    pad: { type: 'triangle', gain: 1.3, cutoff: 0.8 },
    bass: { type: 'sine', gain: 0.4, steps: [0, 8] },
    arp: { type: 'sine', gain: 0.065, from: 0.25, cutoff: 2200 },
  },
  ripple: { // 木琴とオルゴールのような、まるい音
    lead: { type: 'triangle', gain: 1.05, cutoff: 2400 },
    pad: { type: 'triangle', gain: 1.2, cutoff: 1.1 },
    bass: { type: 'sine', gain: 0.4, steps: [0, 6, 8, 14] },
    arp: { type: 'triangle', gain: 0.06, from: 0.2, cutoff: 2600 },
  },
  glass: { // 澄んだ音
    lead: { type: 'sine', gain: 1.25 },
    pad: { type: 'sine', gain: 1.6, cutoff: 3 },
    bass: { type: 'sine', gain: 0.36, steps: [0, 6, 12] },
    arp: { type: 'sine', gain: 0.06, from: 0.3 },
  },
};
