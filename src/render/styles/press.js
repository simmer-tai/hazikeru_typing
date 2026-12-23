// 活版印刷: 厚い紙に、金属の活字の玉。はじけると網点と、版のずれた2色のインクが広がる。
import { alpha, mix } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';
import { disc, pop } from './pop.js';
import { TAU, canvasOf, keep, noise, spriteSheet } from './tools.js';

/** 紙のざらつきと、四隅のトンボ (見当合わせの印) */
const sheetOf = keep((w, h, { ink }) => {
  const c = canvasOf(w, h);
  const g = c.getContext('2d');
  for (let i = 0; i < (w * h) / 260; i++) {
    g.fillStyle = alpha(noise(i + 0.5) < 0.5 ? ink : '#ffffff', 0.04 + noise(i + 0.8) * 0.09);
    g.fillRect(noise(i) * w, noise(i + 0.33) * h, 1 + noise(i + 0.6) * 1.4, 1);
  }
  g.strokeStyle = alpha(ink, 0.4);
  g.lineWidth = 1;
  g.beginPath();
  for (const [x, y] of [[w / 2, 14], [14, h / 2], [w - 14, h / 2]]) {
    g.moveTo(x - 10, y);
    g.lineTo(x + 10, y);
    g.moveTo(x, y - 10);
    g.lineTo(x, y + 10);
    g.moveTo(x + 5.5, y);
    g.arc(x, y, 5.5, 0, TAU);
  }
  g.stroke();
  return c;
});

/** 円の中の網点。外側ほど点が小さい */
function halftone(g, x, y, radius, angle, color, strength) {
  const step = Math.max(6, radius / 9);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  g.fillStyle = alpha(color, strength);
  g.beginPath();
  for (let i = -9; i <= 9; i++) {
    for (let k = -9; k <= 9; k++) {
      const far = Math.hypot(i, k) * step / radius;
      const r = step * 0.62 * (1 - far);
      if (r < 0.5) continue;
      const px = x + (i * cos - k * sin) * step;
      const py = y + (i * sin + k * cos) * step;
      g.moveTo(px + r, py);
      g.arc(px, py, r, 0, TAU);
    }
  }
  g.fill();
}

const SPRITE = 160;
const UNIT = 62;
const cached = spriteSheet(SPRITE, UNIT);
/** 金属の胴に、インクののった面。面のかすれは4種類 */
const sort = (shape, color, kind) => cached(shape + color + kind, (g) => {
  const path = new Path2D(SHAPES[shape].path);
  const metal = g.createLinearGradient(-0.8, -1, 0.8, 1);
  for (const [at, tone] of [[0, '#f4f4f0'], [0.3, '#a9abad'], [0.5, '#dcdddb'], [0.75, '#7d8084'], [1, '#54575c']]) metal.addColorStop(at, tone);
  g.shadowColor = alpha('#000000', 0.35);
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  g.fillStyle = metal;
  g.fill(path);
  g.shadowColor = alpha('#000000', 0);
  g.strokeStyle = alpha('#2c2e32', 0.7);
  g.lineWidth = 0.03;
  g.stroke(path);
  g.save();
  g.scale(0.8, 0.8);
  g.fillStyle = color;
  g.fill(path);
  g.clip(path);
  for (let i = 0; i < 26; i++) { // インクのむら
    const n = kind * 50 + i;
    disc(g, noise(n) * 2 - 1, noise(n + 0.4) * 2 - 1, 0.02 + noise(n + 0.7) * 0.05, alpha(i % 3 ? '#ffffff' : '#000000', 0.16));
  }
  g.strokeStyle = alpha('#000000', 0.3); // 面のふちの段差
  g.lineWidth = 0.08;
  g.stroke(path);
  g.restore();
});

export const press = {
  ...pop,
  motion: { gravity: 1.1, life: 1.1 },
  /** インクのローラーが上から下へ通り、次の紙になる */
  wipe({ g, w, h }, { size, color, edge }, outer, inner) {
    const reach = (r) => (r / size) * (h + 70);
    const [front, back] = [reach(outer), reach(inner)];
    g.fillStyle = edge;
    g.fillRect(0, 0, w, front);
    g.fillStyle = color;
    g.fillRect(0, 0, w, back - 20);
    for (let x = 0; x < w; x += 3) g.fillRect(x, back - 21, 3, (noise(x) * 0.5 + noise(Math.floor(x / 24) + 0.5)) * 11); // かすれた端
  },
  decor({ g, w, h, palette }) {
    g.drawImage(sheetOf([Math.round(w), Math.round(h), palette.ink].join(), w, h, palette), 0, 0, w, h);
  },
  /** 版がずれた2重の輪 */
  ring({ g, palette }, { x, y, t, width, color = palette.ink, quiet }, radius) {
    const shift = quiet ? 0 : 3;
    for (const [tone, d] of quiet ? [[color, 0]] : [[palette.balls[0], shift], [color, 0]]) {
      g.strokeStyle = alpha(tone, (1 - t) * (quiet ? 0.3 : 0.55));
      g.lineWidth = width * 0.6 * (1 - t) + 0.5;
      g.beginPath();
      g.arc(x + d, y + d * 0.6, radius, 0, TAU);
      g.stroke();
    }
  },
  ball({ g }, { x, y, angle, char, shapeSeed }, { r, color, text, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(sort(shape, color, shapeSeed % 4), -size / 2, -size / 2, size, size);
    drawChar(g, char, r * 1.12, text, font);
    g.restore();
  },
  /** 刷り跡が点々と残る */
  trail({ g }, { x, y }, { dx, dy, r, color }) {
    for (let i = 1; i <= 7; i++) disc(g, x - (dx * 1.3 * i) / 7, y - (dy * 1.3 * i) / 7, r * 0.55 * (1 - i / 8), alpha(color, 0.5));
  },
  /** 罫線 (太い線と細い線) */
  link({ g }, a, b, color, width) {
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / d, (b.x - a.x) / d];
    g.strokeStyle = color;
    g.lineCap = 'butt';
    for (const [shift, size] of [[-width * 0.5, width], [width * 0.8, Math.max(1, width * 0.3)]]) {
      g.lineWidth = size;
      g.beginPath();
      g.moveTo(a.x + nx * shift, a.y + ny * shift);
      g.lineTo(b.x + nx * shift, b.y + ny * shift);
      g.stroke();
    }
  },
  /** 網点を2色、少しずらして刷り重ねる */
  blast({ g, palette }, { x, y, turn, colors }, radius, hole) {
    const left = 1 - hole;
    const shift = radius * (0.05 + hole * 0.08);
    halftone(g, x + shift, y + shift * 0.6, radius * 1.05, turn + 0.5, palette.ink, 0.45 * left);
    halftone(g, x, y, radius * 1.15, turn, colors[0], 0.95 * left);
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    const strength = Math.min(1, (1 - t) * 2);
    if (kind === 'drop') return disc(g, x, y, r * 0.8 * (1 - t * 0.5), alpha(color, strength));
    if (kind === 'spark') {
      g.strokeStyle = alpha(color, strength * 0.9);
      g.lineCap = 'butt';
      g.lineWidth = Math.max(1, r);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - vx * 0.024, y - vy * 0.024);
      return g.stroke();
    }
    g.save(); // 小さな活字と込め物
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = alpha(mix(color, '#6e7176', 0.5), strength);
    g.fillRect(-r * 0.5, -r, r, r * 2);
    g.fillStyle = alpha('#ffffff', 0.5 * strength);
    g.fillRect(-r * 0.5, -r, r * 0.25, r * 2);
    g.restore();
  },
};
