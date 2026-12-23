// WebAudio の土台。音源ファイルは使わず、すべて合成する。
import { CONFIG } from '../config.js';
import { VOICES } from './voices.js';

/** 大きすぎる波の頭を、割れないように滑らかに丸める。KNEE まではそのまま通す */
const KNEE = 0.7;
const RANGE = 16; // 受け付ける大きさの上限
const softClip = Float32Array.from({ length: 8193 }, (_, i) => {
  const x = (i / 4096 - 1) * RANGE;
  const over = Math.abs(x) - KNEE;
  return over <= 0 ? x : Math.sign(x) * (KNEE + (1 - KNEE) * Math.tanh(over / (1 - KNEE)));
});

export class AudioEngine {
  ctx = null;
  voice = VOICES.pop; // 雰囲気ごとの音色
  enabled = { sfx: true, bgm: true };

  /** ブラウザの制限で、最初の操作の中から呼ぶ必要がある。 */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 8, attack: 0.002, release: 0.15 });
    const out = new GainNode(ctx, { gain: 1 / RANGE });
    out.connect(new WaveShaperNode(ctx, { curve: softClip })).connect(ctx.destination);
    limiter.connect(out);
    this.sfx = new GainNode(ctx, { gain: 0 });
    this.bgm = new GainNode(ctx, { gain: 0 });
    // キーの音は limiter を通さない。大きくしても抑えられず、BGM も引っ込まない
    this.keys = new GainNode(ctx, { gain: 0 });
    this.keys.connect(out);
    this.sfx.connect(limiter);
    this.bgm.connect(limiter);

    // 響き: フィードバックディレイ
    this.echo = new GainNode(ctx, { gain: 0.28 });
    const delay = new DelayNode(ctx, { delayTime: 60 / CONFIG.music.bpm * 0.75 });
    const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 2200 });
    const feedback = new GainNode(ctx, { gain: 0.35 });
    this.echo.connect(delay).connect(tone).connect(this.sfx);
    tone.connect(feedback).connect(delay);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // 部屋の響き: 減っていくノイズを畳み込む
    const length = Math.round(ctx.sampleRate * 0.7);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const wave = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
    }
    this.room = new GainNode(ctx, { gain: 0 });
    this.room.connect(new ConvolverNode(ctx, { buffer: impulse })).connect(this.keys);
    this.applyEnabled();
  }
  /** 部屋の響きの量 (0-1) */
  setRoom(amount) { this.room.gain.value = amount * 2.5; }

  setEnabled(kind, on) {
    this.enabled[kind] = on;
    this.applyEnabled();
  }
  applyEnabled() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(this.enabled.sfx ? CONFIG.sfx.volume : 0, t, 0.03);
    this.keys.gain.setTargetAtTime(this.enabled.sfx ? CONFIG.sfx.keys : 0, t, 0.03);
    this.bgm.gain.setTargetAtTime(this.enabled.bgm ? CONFIG.music.volume : 0, t, 0.1);
  }

  /** 減衰する1音 */
  tone(out, { hz, type = 'sine', at = this.ctx.currentTime, gain = 0.2, attack = 0.002, decay = 0.3, slideTo, cutoff }) {
    const osc = new OscillatorNode(this.ctx, { type, frequency: hz });
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + decay * 0.6);
    this.#play(osc, out, at, gain, attack, decay, cutoff && { type: 'lowpass', frequency: cutoff });
  }
  /** 減衰するノイズ */
  hiss(out, { at = this.ctx.currentTime, gain = 0.2, decay = 0.03, type = 'bandpass', frequency = 3000, Q = 1 }) {
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise });
    this.#play(src, out, at, gain, 0.001, decay, { type, frequency, Q }, Math.random() * 0.5);
  }
  #play(src, out, at, gain, attack, decay, filter, offset) {
    const g = new GainNode(this.ctx, { gain: 0 });
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    (filter ? src.connect(new BiquadFilterNode(this.ctx, filter)) : src).connect(g);
    for (const o of [out].flat()) g.connect(o);
    if (offset === undefined) src.start(at); else src.start(at, offset);
    src.stop(at + attack + decay + 0.02);
  }
}
