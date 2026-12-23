// ポップ: ベタ塗りの色面と玉。
import { SHAPES, SHAPE_IDS } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';

export const PATHS = Object.fromEntries(SHAPE_IDS.map((id) => [id, new Path2D(SHAPES[id].path)]));

export function disc(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  g.fill();
}

/** トゲのある爆発の輪郭。hole (0-1) だけ中が抜ける */
export function spikes(g, { x, y, turn }, radius, hole) {
  const n = 28;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const r = radius * (i % 2 ? 0.62 : 0.86 + 0.14 * Math.sin((i % n) * 2.4 + turn));
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
  if (hole > 0) {
    g.moveTo(x + radius * hole, y);
    g.arc(x, y, radius * hole, 0, Math.PI * 2);
  }
}

export const pop = {
  resolution: (dpr) => dpr,
  begin({ g }, scale, ox, oy) { g.setTransform(scale, 0, 0, scale, ox * scale, oy * scale); },
  fill({ g, w, h }, color) {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
  },
  /** 淡い色の縁が先に広がり、新しい背景色が追いかける */
  wipe({ g }, { x, y, color, edge }, outer, inner) {
    disc(g, x, y, outer, edge);
    disc(g, x, y, inner, color);
  },
  decor() {},
  ring({ g, palette }, { x, y, t, width, color }, radius) {
    g.globalAlpha = (1 - t) * (color ? 1 : 0.45);
    g.lineWidth = width * (1 - t) + 0.5;
    g.strokeStyle = color ?? palette.ink;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
  },
  ball({ g }, { x, y, angle, char }, { r, color, text, shape, font }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(r, r);
    g.fillStyle = color;
    g.fill(PATHS[shape]);
    g.scale(1 / r, 1 / r);
    g.translate(0, r * 0.08);
    drawChar(g, char, r * 1.15, text, font);
    g.restore();
  },
  trail({ g }, { x, y }, { dx, dy, r, color }) {
    const d = Math.hypot(dx, dy) || 1;
    const nx = (-dy / d) * r * 0.8;
    const ny = (dx / d) * r * 0.8;
    g.globalAlpha = 0.35;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x + nx, y + ny);
    g.lineTo(x - dx, y - dy);
    g.lineTo(x - nx, y - ny);
    g.fill();
    g.globalAlpha = 1;
  },
  link({ g }, a, b, color, width) {
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineWidth = width * (0.8 + Math.random() * 0.8);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  },
  /** 外側から順に色を重ねた、漫画のような爆発 */
  blast({ g }, b, radius, hole) {
    [...b.colors].reverse().forEach((color, i, { length }) => {
      g.fillStyle = color;
      spikes(g, { ...b, turn: b.turn + i * 0.3 }, radius * (1 - i / (length + 0.6)), hole);
      g.fill('evenodd');
    });
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    if (kind === 'drop') return disc(g, x, y, r * (1 - t), color);
    if (kind === 'spark') {
      g.strokeStyle = color;
      g.lineCap = 'round';
      g.lineWidth = r * 2 * (1 - t);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - vx * 0.035, y - vy * 0.035);
      return g.stroke();
    }
    // 紙吹雪: ひらひら裏返り、最後に小さくなる
    const size = r * Math.min(1, (1 - t) * 4);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(1, Math.cos(angle * 1.7));
    g.fillStyle = color;
    g.fillRect(-size, -size * 0.6, size * 2, size * 1.2);
    g.restore();
  },
};
