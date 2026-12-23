// ブループリント: 方眼紙に線だけで描いた製図。玉には中心線、爆発には補助線がつく。
import { alpha, mix } from '../../theme/color.js';
import { drawChar } from './lettering.js';
import { PATHS, disc, pop, spikes } from './pop.js';

const TAU = Math.PI * 2;
const MINOR = 20; // 細かい方眼 (px)。5マスごとに濃い線

function line(g, x1, y1, x2, y2) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
function grid(g, w, h, step, color) {
  g.strokeStyle = color;
  g.beginPath();
  for (let x = (w / 2) % step; x < w; x += step) {
    g.moveTo(Math.round(x) + 0.5, 0);
    g.lineTo(Math.round(x) + 0.5, h);
  }
  for (let y = (h / 2) % step; y < h; y += step) {
    g.moveTo(0, Math.round(y) + 0.5);
    g.lineTo(w, Math.round(y) + 0.5);
  }
  g.stroke();
}

export const blueprint = {
  ...pop,
  wipe({ g, palette }, { x, y, color }, outer) {
    disc(g, x, y, outer, color);
    g.strokeStyle = palette.ink;
    g.lineWidth = 1.5;
    g.setLineDash([14, 6, 2, 6]);
    g.beginPath();
    g.arc(x, y, Math.max(0, outer - 8), 0, TAU);
    g.stroke();
    g.setLineDash([]);
  },
  decor({ g, w, h, palette, phase }) {
    g.lineWidth = 1;
    grid(g, w, h, MINOR, alpha(palette.ink, 0.06));
    grid(g, w, h, MINOR * 5, alpha(palette.ink, 0.13));
    // 紙の端の目盛り。打つほど速く送られる
    g.strokeStyle = alpha(palette.ink, 0.45);
    g.beginPath();
    const shift = (phase * 14) % 100;
    for (let i = -10; i < w / 10; i++) {
      const x = i * 10 + shift;
      const long = (i + 100) % 10 === 0 ? 14 : (i + 100) % 5 === 0 ? 9 : 5;
      g.moveTo(x, h);
      g.lineTo(x, h - long);
    }
    g.stroke();
  },
  /** 破線の円と、半径を示す寸法線 */
  ring({ g, palette }, { x, y, t, width, color = palette.ink, quiet }, radius) {
    g.strokeStyle = color;
    g.globalAlpha = (1 - t) * 0.8;
    g.lineWidth = 1 + (width / 8) * (1 - t);
    g.setLineDash(quiet ? [3, 4] : [12, 5, 2, 5]);
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    if (!quiet && radius > 60) {
      const a = -0.7;
      const [ex, ey] = [x + Math.cos(a) * radius, y + Math.sin(a) * radius];
      g.lineWidth = 1;
      line(g, x, y, ex, ey);
      for (const turn of [2.75, -2.75]) line(g, ex, ey, ex + Math.cos(a + turn) * 10, ey + Math.sin(a + turn) * 10);
    }
    g.globalAlpha = 1;
  },
  ball({ g, palette }, { x, y, angle, char }, { r, color, shape, font }) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(r, r);
    g.fillStyle = mix(palette.bg, color, 0.2);
    g.fill(PATHS[shape]);
    g.strokeStyle = color;
    g.lineWidth = 2 / r;
    g.stroke(PATHS[shape]);
    g.lineWidth = 1 / r; // 中心線
    g.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      g.moveTo(dx * 0.74, dy * 0.74);
      g.lineTo(dx * 1.22, dy * 1.22);
    }
    g.stroke();
    g.scale(1 / r, 1 / r);
    drawChar(g, char, r * 1.05, color, font);
    g.restore();
  },
  trail({ g }, { x, y }, { dx, dy, color }) {
    g.strokeStyle = alpha(color, 0.7);
    g.lineWidth = 1;
    g.setLineDash([6, 4]);
    line(g, x, y, x - dx * 1.5, y - dy * 1.5);
    g.setLineDash([]);
  },
  link({ g }, a, b, color) {
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 1.5;
    line(g, a.x, a.y, b.x, b.y);
    g.fillRect(a.x - 3, a.y - 3, 6, 6);
    g.fillRect(b.x - 3, b.y - 3, 6, 6);
  },
  /** 輪郭だけの爆発と、中心から放射状に伸びる補助線 */
  blast({ g }, b, radius, hole) {
    g.strokeStyle = b.colors[0];
    g.globalAlpha = 1 - hole;
    g.lineWidth = 2;
    spikes(g, b, radius, 0);
    g.stroke();
    g.lineWidth = 1;
    spikes(g, { ...b, turn: b.turn + 0.2 }, radius * 0.6, 0);
    g.stroke();
    g.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = b.turn + (i / 12) * TAU;
      const from = radius * (0.2 + hole);
      g.moveTo(b.x + Math.cos(a) * from, b.y + Math.sin(a) * from);
      g.lineTo(b.x + Math.cos(a) * radius * 1.5, b.y + Math.sin(a) * radius * 1.5);
    }
    g.stroke();
    g.globalAlpha = 1;
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    g.strokeStyle = color;
    g.globalAlpha = Math.min(1, (1 - t) * 2);
    g.lineWidth = 1.5;
    if (kind === 'spark') line(g, x, y, x - vx * 0.03, y - vy * 0.03);
    else if (kind === 'drop') {
      g.beginPath();
      g.arc(x, y, Math.max(1, r * 0.7), 0, TAU);
      g.stroke();
    } else { // 三角定規のかけら
      g.beginPath();
      for (let i = 0; i < 3; i++) g.lineTo(x + Math.cos(angle + i * 2.1) * r * 1.2, y + Math.sin(angle + i * 2.1) * r * 1.2);
      g.closePath();
      g.stroke();
    }
    g.globalAlpha = 1;
  },
};
