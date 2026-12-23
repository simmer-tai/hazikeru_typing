// 操作に反応する音。
import { chordTone, midiToHz } from './harmony.js';
import { SWITCHES } from './switches.js';

export class Sfx {
  /** @param sound キーの音の設定 (sound-settings.js)。メニューが同じものを書き換える */
  constructor(engine, sound) {
    this.e = engine;
    this.sound = sound;
  }

  /** 雰囲気の音色で1音鳴らす */
  #lead(options) {
    const { type, gain, cutoff } = this.e.voice.lead;
    this.e.tone([this.e.sfx, this.e.echo], { ...options, type, cutoff, gain: options.gain * gain });
  }

  /** 正しい打鍵: 底打ち音 + 和音の1音。単語が進むほど高くなる */
  key(progress) {
    const { e } = this;
    const { note } = this.sound;
    this.press();
    if (!note) return;
    const hz = midiToHz(chordTone(3 + Math.round(progress * 5) + Math.floor(Math.random() * 2)));
    this.#lead({ hz, gain: 0.2 * note, decay: 0.22 });
    e.tone([e.sfx, e.echo], { hz: hz * 2, gain: 0.06 * note, decay: 0.12 });
  }
  press() { this.#strike('press'); }
  /** キーが上まで戻る音 */
  release() { this.#strike('release'); }
  /** 選んだスイッチの音の層を重ねて鳴らす */
  #strike(part) {
    const { e } = this;
    if (!e.ctx) return;
    const { click, pitch, room } = this.sound;
    if (!click) return;
    const v = pitch * (0.93 + Math.random() * 0.14); // 毎回わずかに変えて機械的な単調さを避ける
    const out = room ? [e.keys, e.room] : e.keys;
    e.setRoom(room);
    for (const { hz, type, q, tone, to, gain, ms, at = 0 } of SWITCHES[this.sound.switch][part]) {
      const common = { at: e.ctx.currentTime + at / 1000, gain: gain * click, decay: ms / 1000 };
      if (tone) e.tone(out, { ...common, hz: tone * v, slideTo: to * v, attack: 0.001 });
      else e.hiss(out, { ...common, type, frequency: hz * v, Q: q });
    }
  }
  /** 違うキー: 責めない、こもった小さな音 */
  miss() {
    const { e } = this;
    e.tone(e.sfx, { hz: 130, slideTo: 95, gain: 0.16, decay: 0.07 });
  }
  /** 単語を打ち切った */
  word() {
    const { e } = this;
    const t = e.ctx.currentTime;
    e.tone(e.sfx, { hz: 150, slideTo: 42, gain: 0.6, decay: 0.28 });
    for (let i = 0; i < 4; i++) {
      this.#lead({ hz: midiToHz(chordTone(4 + i)), at: t + i * 0.035, gain: 0.13, decay: 0.6 });
    }
  }
  /** 玉がはじける。ratio 0→1 で音が上がっていく */
  pop(ratio) {
    const { e } = this;
    const hz = midiToHz(chordTone(2 + Math.floor(ratio * 12)));
    e.tone([e.sfx, e.echo], { hz, slideTo: hz * 1.5, gain: 0.13, decay: 0.09 });
    e.hiss(e.sfx, { gain: 0.14, decay: 0.025, frequency: 1800 + ratio * 4000 });
  }
  /** 同じ色がくっついてはじける。連鎖が伸びるほど高く、音数も増える */
  chain(combo) {
    const { e } = this;
    if (!e.ctx) return;
    const t = e.ctx.currentTime;
    const step = Math.min(combo, 10);
    e.tone(e.sfx, { hz: 210, slideTo: 70, gain: 0.35, decay: 0.14 });
    e.hiss(e.sfx, { gain: 0.2, decay: 0.05, frequency: 1500 + step * 350 });
    for (let i = 0; i < Math.min(2 + combo, 5); i++) {
      this.#lead({ hz: midiToHz(chordTone(2 + step + i)), at: t + i * 0.03, gain: 0.13, decay: 0.4 });
    }
  }
  /** 全部はじけ切って色が変わる */
  finale() {
    const { e } = this;
    const t = e.ctx.currentTime;
    e.tone(e.sfx, { hz: 120, slideTo: 32, gain: 0.8, decay: 0.7 });
    e.hiss([e.sfx, e.echo], { gain: 0.25, decay: 0.9, type: 'highpass', frequency: 5000 });
    for (let i = 0; i < 6; i++) {
      this.#lead({ hz: midiToHz(chordTone(2 + i)), at: t + i * 0.02, gain: 0.11, decay: 1.6 });
    }
  }
}
