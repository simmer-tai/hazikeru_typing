// 自動生成 BGM。flow (0-1) が上がるほど楽器が重なる。
import { CONFIG } from '../config.js';
import { CHORDS, harmony, midiToHz } from './harmony.js';

const LOOKAHEAD = 0.15;
const LAYERS = { kick: 0.12, hat: 0.3, bass: 0.45, clap: 0.65 }; // 各楽器が入る flow。アルペジオは voices.js

export class Music {
  flow = 0;
  step = 0;
  nextAt = 0;
  constructor(engine) { this.e = engine; }

  start() {
    if (this.timer) return;
    this.nextAt = this.e.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.#schedule(), 30);
  }
  #schedule() {
    const now = this.e.ctx.currentTime;
    const sixteenth = 60 / CONFIG.music.bpm / 4;
    if (this.nextAt < now - 0.2) this.nextAt = now + 0.02; // タブが裏にいた間の遅れは捨てる
    while (this.nextAt < now + LOOKAHEAD) {
      this.#playStep(this.step, this.nextAt, sixteenth);
      this.step = (this.step + 1) % (16 * CHORDS.length);
      this.nextAt += sixteenth;
    }
  }
  #playStep(step, at, len) {
    const { e, flow } = this;
    const { pad, bass: low, arp } = e.voice;
    const s = step % 16;
    if (s === 0) harmony.chord = CHORDS[Math.floor(step / 16)];
    const { bass, notes } = harmony.chord;

    if (s === 0 && flow > 0.02) {
      for (const n of notes) {
        e.tone(e.bgm, { hz: midiToHz(n), type: pad.type, at, gain: 0.035 * pad.gain, attack: 0.35, decay: len * 18, cutoff: (500 + flow * 1100) * pad.cutoff });
      }
    }
    if (flow > LAYERS.kick && s % 4 === 0) e.tone(e.bgm, { hz: 130, slideTo: 42, at, gain: 0.6, decay: 0.22 });
    if (flow > LAYERS.hat && s % 2 === 0) {
      e.hiss(e.bgm, { at, gain: s % 4 === 2 ? 0.16 : 0.06, decay: 0.04, type: 'highpass', frequency: 8000 });
    }
    if (flow > LAYERS.bass && low.steps.includes(s)) {
      e.tone(e.bgm, { hz: midiToHz(bass), type: low.type, at, gain: low.gain, decay: len * 2.4, cutoff: low.cutoff });
    }
    if (flow > LAYERS.clap && s % 8 === 4) e.hiss(e.bgm, { at, gain: 0.32, decay: 0.12, frequency: 1700, Q: 0.7 });
    if (flow > arp.from) {
      e.tone(e.bgm, { hz: midiToHz(notes[(s * 3) % 4] + 12), type: arp.type, at, gain: arp.gain, decay: 0.12, cutoff: arp.cutoff });
    }
  }
}
