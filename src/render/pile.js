// 玉の山の物理 (Verlet 法の円どうしの衝突)。DOM には触らない。
import { CONFIG } from '../config.js';

export class Pile {
  balls = [];
  width = 1;
  height = 1;
  #acc = 0;

  /** 玉が burstAt 個で画面の一定割合を埋める大きさにする。size はそこからの倍率 */
  resize(width, height, burstAt, size) {
    this.width = width;
    this.height = height;
    this.radius = size * Math.sqrt((width * height * CONFIG.pile.screenFill * 0.82) / (Math.PI * burstAt));
    for (const b of this.balls) b.r = this.radius * b.scale * (1 + b.extra);
  }

  /** vx, vy は px/s。startRadius を渡すと、その大きさから普通の大きさへ縮んでいく */
  add(ball, vx, vy, startRadius) {
    const { step } = CONFIG.physics;
    const scale = 0.85 + Math.random() * 0.3;
    this.balls.push({
      ...ball,
      px: ball.x - vx * step,
      py: ball.y - vy * step,
      scale,
      r: startRadius ?? this.radius * scale,
      extra: startRadius ? startRadius / (this.radius * scale) - 1 : 0, // 普通の大きさからのずれ
      fromWord: !!startRadius,
      angle: 0,
      age: 0,
    });
  }

  /** 山全体を下から突き上げる */
  shock(speed) {
    const { step } = CONFIG.physics;
    for (const b of this.balls) {
      if (b.fromWord && b.age < 0.3) continue; // 今まさに落ち始めるお題の玉は飛ばさない
      b.py += speed * (0.5 + Math.random() * 0.6) * step;
      b.px += (Math.random() - 0.5) * speed * 0.5 * step;
    }
  }

  /** (x, y) のまわりの玉だけを外へ押しのける */
  blast(x, y, range, speed) {
    const { step } = CONFIG.physics;
    for (const b of this.balls) {
      const dx = b.x - x;
      const dy = b.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d >= range) continue;
      const v = speed * (1 - d / range) * step;
      b.px -= (dx / d) * v;
      b.py -= (dy / d) * v;
    }
  }

  update(dt) {
    const { step } = CONFIG.physics;
    this.#acc = Math.min(this.#acc + dt, 0.05);
    while (this.#acc >= step) {
      this.#acc -= step;
      this.#step(step);
    }
  }

  #step(dt) {
    const { gravity, drag, iterations } = CONFIG.physics;
    for (const b of this.balls) {
      const vx = (b.x - b.px) * drag;
      const vy = (b.y - b.py) * drag;
      b.px = b.x;
      b.py = b.y;
      b.x += vx;
      b.y += vy + gravity * dt * dt;
      b.angle += vx / b.r;
      b.age += dt;
      if (b.extra) {
        b.extra = Math.abs(b.extra) < 0.01 ? 0 : b.extra * Math.exp(-CONFIG.letters.shrink * dt);
        b.r = this.radius * b.scale * (1 + b.extra);
      }
    }
    for (let k = 0; k < iterations; k++) {
      this.#separate();
      for (const b of this.balls) this.#contain(b);
    }
  }

  #separate() {
    const { balls } = this;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01;
        const push = ((min - d) / d) * 0.4;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    }
  }

  #contain(b) {
    const { bounce } = CONFIG.physics;
    const floor = this.height - b.r;
    if (b.y > floor) {
      const vy = b.y - b.py;
      b.y = floor;
      b.py = floor + (vy > 1.2 ? vy * bounce : 0);
      b.px += (b.x - b.px) * 0.04; // 床の摩擦
    }
    const right = this.width - b.r;
    if (b.x < b.r || b.x > right) {
      const vx = b.x - b.px;
      b.x = b.x < b.r ? b.r : right;
      b.px = b.x + vx * bounce;
    }
  }
}
