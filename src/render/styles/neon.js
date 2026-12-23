// ネオン: 黒い背景のグリッドに、光る輪郭の玉。打鍵の波紋に合わせてグリッドが光る。
import { alpha, mix } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { disc, pop, spikes } from './pop.js';
import { drawChar } from './lettering.js';

const SPRITE = 224; // 光を含む画像の一辺
const UNIT = 56;    // その中での玉の半径
const sprites = new Map();

/** ぼかしは重いので、形と色ごとに1度だけ描いて使い回す */
function glow(shape, color, bg) {
  const key = shape + color + bg;
  let c = sprites.get(key);
  if (c) return c;
  if (sprites.size > 80) sprites.clear();
  c = document.createElement('canvas');
  c.width = c.height = SPRITE;
  const g = c.getContext('2d');
  const path = new Path2D();
  path.addPath(new Path2D(SHAPES[shape].path), new DOMMatrix([UNIT, 0, 0, UNIT, SPRITE / 2, SPRITE / 2]));
  g.fillStyle = mix(bg, color, 0.07);
  g.fill(path);
  g.lineJoin = 'round';
  g.strokeStyle = g.shadowColor = color;
  g.lineWidth = 7;
  for (const blur of [44, 18]) {
    g.shadowBlur = blur;
    g.stroke(path);
  }
  g.shadowBlur = 0;
  g.strokeStyle = mix(color, '#ffffff', 0.75);
  g.lineWidth = 2.5;
  g.stroke(path);
  sprites.set(key, c);
  return c;
}

const CELL = 48; // グリッドの1マス (px)
let gridKey = '';
let grid = null;
function gridPath(w, h) {
  if (gridKey !== `${w}x${h}`) {
    gridKey = `${w}x${h}`;
    grid = new Path2D();
    for (let x = (w / 2) % CELL; x < w; x += CELL) {
      grid.moveTo(Math.round(x) + 0.5, 0);
      grid.lineTo(Math.round(x) + 0.5, h);
    }
    for (let y = (h / 2) % CELL; y < h; y += CELL) {
      grid.moveTo(0, Math.round(y) + 0.5);
      grid.lineTo(w, Math.round(y) + 0.5);
    }
  }
  return grid;
}

/** 重なるほど明るくなる描き方 */
function additive(g, draw) {
  g.globalCompositeOperation = 'lighter';
  draw();
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/** 波紋が通っている場所だけグリッドを光らせる */
function lightGrid({ g, w, h }, x, y, radius, strength, color) {
  const band = 30 + radius * 0.35;
  const outer = radius + band;
  const light = g.createRadialGradient(x, y, 0, x, y, outer);
  light.addColorStop(0, alpha(color, 0));
  light.addColorStop(Math.max(0, (radius - band) / outer), alpha(color, 0));
  light.addColorStop(radius / outer, alpha(color, strength));
  light.addColorStop(1, alpha(color, 0));
  g.strokeStyle = light;
  g.stroke(gridPath(w, h));
}

/** グリッドの線の上を走る光。打つほど速くなる */
function runners({ g, w, h, palette, phase }) {
  g.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const across = i % 2 === 0;
    const [length, breadth] = across ? [w, h] : [h, w];
    const lines = Math.floor(breadth / CELL);
    const trip = phase * (0.1 + (i % 3) * 0.035) + i * 0.37;
    const line = (i * 7 + Math.floor(trip) * 5) % lines; // 1周ごとに別の線へ移る
    const at = Math.round((breadth / 2) % CELL + line * CELL) + 0.5;
    const tail = 150;
    const head = (trip % 1) * (length + tail);
    const color = palette.balls[i % palette.balls.length];
    const from = across ? [head - tail, at] : [at, head - tail];
    const to = across ? [head, at] : [at, head];
    const light = g.createLinearGradient(...from, ...to);
    light.addColorStop(0, alpha(color, 0));
    light.addColorStop(1, alpha(color, 0.85));
    g.strokeStyle = light;
    g.beginPath();
    g.moveTo(...from);
    g.lineTo(...to);
    g.stroke();
  }
}

export const neon = {
  ...pop,
  /** 黒から黒への塗り替えでも分かるよう、縁を光らせる */
  wipe(scene, { x, y, color, t }, outer) {
    disc(scene.g, x, y, outer, color);
    neon.ring(scene, { x, y, t: t * 0.8, width: 6 }, outer);
  },
  decor(scene) {
    const { g, w, h, palette, rings } = scene;
    g.lineWidth = 1;
    g.strokeStyle = alpha(palette.ink, 0.085);
    g.stroke(gridPath(w, h));
    for (const r of rings) {
      if (r.quiet) continue; // グリッド全体を描き直すので、主役の輪だけ
      lightGrid(scene, r.x, r.y, r.size * (1 - (1 - r.t) ** 3), (1 - r.t) * 0.8, r.color ?? palette.balls[0]);
    }
    runners(scene);
  },
  ring({ g, palette }, { x, y, t, width, color = palette.balls[0] }, radius) {
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = color;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    for (const [size, opacity] of [[4, 0.12], [2, 0.25], [0.6, 0.9]]) {
      g.globalAlpha = (1 - t) * opacity;
      g.lineWidth = width * (1 - t) * size + 1;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  },
  ball({ g, palette }, { x, y, angle, char }, { r, color, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(glow(shape, color, palette.bg), -size / 2, -size / 2, size, size);
    g.translate(0, r * 0.08);
    drawChar(g, char, r * 1.1, mix(color, '#ffffff', 0.65), font);
    g.restore();
  },
  trail({ g }, { x, y }, { dx, dy, r, color }) {
    const light = g.createLinearGradient(x - dx, y - dy, x, y);
    light.addColorStop(0, alpha(color, 0));
    light.addColorStop(1, alpha(color, 0.55));
    additive(g, () => {
      g.strokeStyle = light;
      g.lineCap = 'butt';
      for (const width of [r * 1.5, r * 0.4]) {
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(x - dx, y - dy);
        g.lineTo(x, y);
        g.stroke();
      }
    });
  },
  /** 毎フレーム形の変わる稲妻 */
  link({ g }, a, b, color, width) {
    const n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 22));
    const bend = width * 2.4;
    additive(g, () => {
      g.strokeStyle = color;
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(a.x, a.y);
      for (let i = 1; i < n; i++) {
        g.lineTo(a.x + ((b.x - a.x) * i) / n + (Math.random() - 0.5) * bend, a.y + ((b.y - a.y) * i) / n + (Math.random() - 0.5) * bend);
      }
      g.lineTo(b.x, b.y);
      for (const [size, opacity] of [[2.6, 0.18], [1, 0.45], [0.35, 1]]) {
        g.globalAlpha = opacity;
        g.lineWidth = width * size;
        g.stroke();
      }
    });
  },
  blast({ g }, b, radius, hole) {
    additive(g, () => {
      b.colors.forEach((color, i) => {
        const size = radius * (0.45 + (0.55 * (i + 1)) / b.colors.length);
        spikes(g, { ...b, turn: b.turn + i * 0.3 }, size, 0);
        g.strokeStyle = g.fillStyle = color;
        g.globalAlpha = (1 - hole) * 0.22;
        g.fill();
        for (const [width, opacity] of [[14, 0.15], [6, 0.3], [2, 1]]) {
          g.globalAlpha = (1 - hole) * opacity;
          g.lineWidth = width;
          g.stroke();
        }
      });
    });
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    additive(g, () => {
      g.strokeStyle = color;
      g.lineCap = 'round';
      if (kind === 'confetti') { // またたく十字の光
        const size = r * 1.3 * (0.4 + 0.6 * Math.abs(Math.sin(angle * 2)));
        g.beginPath();
        g.moveTo(x - size, y);
        g.lineTo(x + size, y);
        g.moveTo(x, y - size);
        g.lineTo(x, y + size);
      } else { // 火花: 進む向きに伸びる線
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - vx * 0.045, y - vy * 0.045);
      }
      const width = r * (kind === 'confetti' ? 0.35 : 0.7);
      for (const [size, opacity] of [[3, 0.2], [1, 1]]) {
        g.globalAlpha = Math.min(1, (1 - t) * 2) * opacity;
        g.lineWidth = width * size;
        g.stroke();
      }
    });
  },
};
