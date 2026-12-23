// 連鎖: 同じ色の玉がくっつくと、光ってからはじける。崩れた山がまたくっつけば連鎖が伸びる。
// DOM には触らない。消す・鳴らす・見せるのは stage.js 側。
import { CONFIG } from '../config.js';

/** need 個以上つながっている同じ色の玉を1組返す。なければ null */
export function findGroup(balls, colorOf, need) {
  const { reach, minAge } = CONFIG.chain;
  const rest = new Set(balls.filter((b) => b.age >= minAge));
  for (const start of rest) {
    rest.delete(start);
    const color = colorOf(start);
    const group = [start];
    for (const a of group) { // 見つけた玉を足しながら、つながりをたどる
      for (const b of rest) {
        if (colorOf(b) !== color || Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * reach) continue;
        rest.delete(b);
        group.push(b);
      }
    }
    if (group.length >= need) return group;
  }
  return null;
}

/** 色が少ないほどくっつきやすいので、必要な数を増やす。1色だけなら連鎖なし */
export const needFor = (colorCount) => CONFIG.chain.need[Math.min(colorCount, CONFIG.chain.need.length - 1)];

export class Chain {
  combo = 0;
  group = null; // 光っていて、もうすぐはじける玉
  #timer = 0;   // 次にはじける、または次に探すまで
  #quiet = 0;   // 最後にはじけてからの時間

  /** はじける瞬間だけ { balls, combo } を返す */
  update(dt, balls, colors) {
    this.#quiet += dt;
    this.#timer -= dt;
    if (this.#timer > 0) return null;
    const { charge, interval, keep } = CONFIG.chain;
    if (this.group) {
      const group = this.group;
      this.group = null;
      this.#quiet = 0;
      this.#timer = interval;
      return { balls: group, combo: ++this.combo };
    }
    if (this.#quiet > keep) this.combo = 0;
    const colorOf = (b) => colors[b.colorSeed % colors.length];
    this.group = findGroup(balls, colorOf, needFor(new Set(colors).size));
    this.#timer = this.group ? charge : interval;
    return null;
  }
  reset() {
    this.combo = 0;
    this.group = null;
  }
}
