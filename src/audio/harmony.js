// 打鍵音と BGM が共有するコード進行。何を打っても和音から外れない。
export const CHORDS = [
  { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
  { bass: 43, notes: [55, 59, 62, 64] }, // G6
  { bass: 40, notes: [55, 59, 62, 67] }, // Em7
  { bass: 45, notes: [55, 60, 64, 67] }, // Am7
];
export const harmony = { chord: CHORDS[0] };

export const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** 現在のコードの構成音を下から i 番目 (オクターブをまたいで伸びる) */
export function chordTone(i) {
  const n = harmony.chord.notes;
  return n[i % n.length] + 12 * Math.floor(i / n.length);
}
