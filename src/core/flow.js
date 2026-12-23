// 「のってる度」0-1 と打鍵速度。
import { CONFIG } from '../config.js';

export class Flow {
  level = 0;
  hits = [];

  hit(now) {
    this.level = Math.min(1, this.level + CONFIG.flow.perKey);
    this.hits.push(now);
  }
  update(now, dt) {
    const last = this.hits.at(-1) ?? -Infinity;
    if (now - last > CONFIG.flow.holdSeconds) {
      this.level = Math.max(0, this.level - CONFIG.flow.decayPerSecond * dt);
    }
    while (this.hits.length > 1 && now - this.hits[0] > 3) this.hits.shift();
  }
  /** 直近3秒の打鍵/秒 */
  speed(now) {
    const recent = this.hits.filter((t) => now - t <= 3);
    if (recent.length < 2) return 0;
    return recent.length / Math.max(1, now - recent[0]);
  }
}
