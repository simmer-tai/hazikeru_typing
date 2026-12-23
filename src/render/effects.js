// エフェクトの中身: 何がいくつ、どの色で飛ぶか。描き方は雰囲気ごとに styles/ が受け持つ。
//   rings  広がる輪 (delay で遅らせて重ねられる)
//   blasts トゲのある爆発の形
//   bits   粒。kind は drop (しずく) / spark (光の筋) / confetti (紙吹雪)
import { CONFIG } from '../config.js';

const TAU = Math.PI * 2;
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** 粒の動き: 落ちる強さ・空気抵抗・寿命 */
const KINDS = {
  drop: { gravity: 1300, drag: 0.6, life: [0.4, 0.8] },
  spark: { gravity: 500, drag: 3.2, life: [0.25, 0.6] },
  confetti: { gravity: 420, drag: 2.2, life: [0.9, 1.9] },
};

export class Effects {
  rings = [];
  blasts = [];
  bits = [];
  #hold = 0;   // 大きな一撃のあと、時間がほぼ止まる残り秒数

  /** calm: 動きを減らす設定。輪と少しのしずくだけにする */
  constructor(calm) { this.calm = calm; }

  ring(x, y, size, life, width, color, { delay = 0, quiet = false } = {}) {
    this.rings.push({ x, y, size, life, width, color, quiet, t: -delay / life });
  }
  blast(x, y, size, colors, life = 0.4) {
    if (!this.calm) this.blasts.push({ x, y, size, colors, life, turn: Math.random() * TAU, t: 0 });
  }
  /** angle を中心に spread の範囲へ粒を飛ばす */
  spray(kind, count, x, y, { speed, size, colors, angle = 0, spread = TAU }) {
    if (this.calm && kind !== 'drop') return;
    const { life } = KINDS[kind];
    for (let i = 0; i < count && this.bits.length < CONFIG.effects.maxBits; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * between(0.3, 1);
      this.bits.push({
        kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * between(0.5, 1), color: pick(colors),
        angle: Math.random() * TAU, spin: between(-9, 9), t: 0, life: between(...life),
      });
    }
  }

  /** 1打 */
  key(x, y, r, color) {
    this.ring(x, y, r * 2.4, 0.3, 4);
    this.spray('spark', 5, x, y, { speed: 750, size: r * 0.16, colors: [color], angle: -Math.PI / 2, spread: 2.4 });
  }
  /** 単語を打ち切った */
  word(x, y, reach, r, colors) {
    this.ring(x, y, reach, 0.6, 14);
    this.ring(x, y, reach * 0.7, 0.6, 6, undefined, { delay: 0.08, quiet: true });
    this.spray('spark', 26, x, y, { speed: 1700, size: r * 0.22, colors });
  }
  /** 玉が1つはじける。quiet なら光の筋なし */
  pop({ x, y, r }, color, quiet = false) {
    this.ring(x, y, r * 2.2, 0.28, 5, color, { quiet: true });
    this.spray('drop', 5, x, y, { speed: 560, size: r * 0.3, colors: [color], angle: -Math.PI / 2, spread: 4.6 });
    if (!quiet) this.spray('spark', 3, x, y, { speed: 1100, size: r * 0.14, colors: [color] });
  }
  /** 同じ色の組がはじける。power (1-8) は連鎖の伸び */
  group(x, y, r, color, power) {
    this.blast(x, y, r * (3 + power * 0.7), [color], 0.35);
    this.ring(x, y, r * (5 + power * 1.8), 0.45, 5 + power, color);
    for (let i = 1; i < Math.min(power, 4); i++) this.ring(x, y, r * (4 + power * 1.8), 0.45, 4, undefined, { delay: i * 0.07, quiet: true });
    this.spray('spark', 6 + power * 3, x, y, { speed: 1100 + power * 130, size: r * 0.2, colors: [color] });
    if (power >= 3) this.spray('confetti', power * 4, x, y, { speed: 700 + power * 80, size: r * 0.28, colors: [color], angle: -Math.PI / 2, spread: 2.6 });
    if (power >= 4 && !this.calm) this.#hold = 0.05;
  }

  /** 実際に進めてよい時間を返す。大きな一撃の直後はほぼ止まる */
  slow(dt) {
    if (this.#hold <= 0) return dt;
    this.#hold -= dt;
    return dt * 0.08;
  }
  /** motion: 雰囲気ごとの粒の動き (styles/ の motion)。落ちる強さの倍率 (負なら昇る) と、残る長さの倍率 */
  update(dt, motion = { gravity: 1, life: 1 }) {
    for (const list of ['rings', 'blasts', 'bits']) {
      const life = list === 'bits' ? motion.life : 1;
      for (const p of this[list]) p.t += dt / (p.life * life);
      this[list] = this[list].filter((p) => p.t < 1);
    }
    for (const p of this.bits) {
      const { gravity, drag } = KINDS[p.kind];
      const keep = Math.exp(-drag * dt);
      p.vx *= keep;
      p.vy = p.vy * keep + gravity * motion.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
  }
}

/** つながった玉どうしを結ぶ線 */
export function linksOf(group) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // group はつながりをたどった順なので、それまでの玉のうち一番近いものと結べばよい
  return group.slice(1).map((b, i) => [group.slice(0, i + 1).reduce((near, a) => (distance(a, b) < distance(near, b) ? a : near)), b]);
}
