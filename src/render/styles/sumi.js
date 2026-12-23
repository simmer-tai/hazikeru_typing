// 墨と和紙: 繊維の見える紙に、にじんだ墨の玉。はじけると墨が飛び散り、紙にしみこんで消える。
import { alpha, mix } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';
import { disc, pop } from './pop.js';
import { TAU, canvasOf, noise } from './tools.js';


/** 縁がゆらいだ円 */
function blob(g, x, y, radius, seed, rough) {
  g.beginPath();
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU;
    const r = radius * (1 + rough * (Math.sin(a * 3 + seed) + 0.6 * Math.sin(a * 7 + seed * 2.3) + 0.4 * Math.sin(a * 13 + seed * 4)));
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

let paperKey = '';
let paper = null;
/** 紙の繊維と、下のほうにかすむ遠い山。大きさか配色が変わったときだけ描く */
function paperOf(w, h, { ink }) {
  const key = [Math.round(w), Math.round(h), ink].join();
  if (key === paperKey) return paper;
  paperKey = key;
  paper = canvasOf(w, h);
  const g = paper.getContext('2d');
  g.lineCap = 'round';
  for (let i = 0; i < (w * h) / 1500; i++) {
    const x = noise(i) * w;
    const y = noise(i + 0.31) * h;
    const a = noise(i + 0.62) * TAU;
    const length = 5 + noise(i + 0.87) * 22;
    g.strokeStyle = alpha(ink, 0.025 + noise(i + 0.44) * 0.05);
    g.lineWidth = 0.6 + noise(i + 0.15) * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * length, y + Math.sin(a) * length, x + Math.cos(a + 0.7) * length * 1.6, y + Math.sin(a + 0.7) * length * 1.6);
    g.stroke();
  }
  [[0.62, 0.1, 0.07], [0.74, 0.08, 0.1], [0.86, 0.06, 0.13]].forEach(([base, height, strength], k) => {
    const top = h * (base - height);
    const wash = g.createLinearGradient(0, top, 0, h * (base + 0.2));
    wash.addColorStop(0, alpha(ink, strength));
    wash.addColorStop(1, alpha(ink, 0));
    g.fillStyle = wash;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) {
      const u = x / Math.max(w, 600);
      g.lineTo(x, h * (base - height * (0.5 * Math.sin(u * 5 + k * 2.1) + 0.3 * Math.sin(u * 11 + k * 4) + 0.12 * Math.sin(u * 29 + k))));
    }
    g.lineTo(w, h);
    g.fill();
  });
  return paper;
}

const SPRITE = 160; // にじみを含む画像の一辺
const UNIT = 62;    // その中での玉の半径
const sprites = new Map();
/** 縁が濃く、中にむらのある墨の玉。形と色ごとに4種類だけ描いて使い回す */
function drop(shape, color, variant) {
  const key = shape + color + variant;
  let c = sprites.get(key);
  if (c) return c;
  if (sprites.size > 160) sprites.clear();
  c = canvasOf(SPRITE, SPRITE);
  const g = c.getContext('2d');
  g.translate(SPRITE / 2, SPRITE / 2);
  g.save();
  g.scale(UNIT, UNIT);
  const path = new Path2D(SHAPES[shape].path);
  g.fillStyle = g.shadowColor = color;
  g.shadowBlur = 9; // 紙へのにじみ
  g.fill(path);
  g.shadowBlur = 0;
  g.clip(path);
  const light = mix(color, '#ffffff', 0.2);
  for (let i = 0; i < 7; i++) { // 水で薄まったむら
    const n = variant * 20 + i;
    const [x, y, r] = [(noise(n) - 0.5) * 1.1, (noise(n + 0.3) - 0.5) * 1.1, 0.3 + noise(n + 0.6) * 0.4];
    const pool = g.createRadialGradient(x, y, 0, x, y, r);
    pool.addColorStop(0, alpha(light, 0.5));
    pool.addColorStop(1, alpha(light, 0));
    g.fillStyle = pool;
    g.fillRect(-1.3, -1.3, 2.6, 2.6);
  }
  g.restore();
  g.fillStyle = color;
  for (let i = 0; i < 9; i++) { // 縁の細かな飛び散り
    const a = noise(variant * 31 + i) * TAU;
    const far = UNIT * (0.98 + noise(variant * 17 + i) * 0.16);
    disc(g, Math.cos(a) * far, Math.sin(a) * far, 1 + noise(i + variant) * 3, color);
  }
  sprites.set(key, c);
  return c;
}

export const sumi = {
  ...pop,
  /** 墨が紙に広がるように、縁がゆらぐ */
  wipe({ g }, { x, y, color, edge }, outer, inner) {
    for (const [radius, fill] of [[outer, edge], [inner, color]]) {
      g.fillStyle = fill;
      blob(g, x, y, radius * 1.08, 2, 0.022);
      g.fill();
    }
  },
  decor({ g, w, h, palette }) { g.drawImage(paperOf(w, h, palette), 0, 0, w, h); },
  /** かすれた筆の輪 */
  ring({ g, palette }, { x, y, t, width, color = palette.ink, quiet }, radius) {
    g.strokeStyle = color;
    g.lineCap = 'round';
    const start = (x + y) % TAU;
    for (const [i, weight] of (quiet ? [0.5] : [1, 0.55, 0.3]).entries()) {
      g.globalAlpha = (1 - t) * (quiet ? 0.3 : 0.26);
      g.lineWidth = width * weight * (1 - t) + 0.6;
      g.beginPath();
      g.arc(x, y, radius * (1 + (i - 1) * 0.02), start + i * 0.25, start + 5.7 - i * 0.5);
      g.stroke();
    }
    g.globalAlpha = 1;
  },
  ball({ g }, { x, y, angle, char, shapeSeed }, { r, color, text, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(drop(shape, color, shapeSeed % 4), -size / 2, -size / 2, size, size);
    drawChar(g, char, r * 1.15, text, font);
    g.restore();
  },
  link({ g }, a, b, color, width) {
    const bend = width * 1.6;
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.globalAlpha = 0.75;
    g.lineWidth = width * 1.3;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo((a.x + b.x) / 2 + bend, (a.y + b.y) / 2 - bend, b.x, b.y);
    g.stroke();
    g.globalAlpha = 1;
  },
  /** 飛び散った墨。広がったあと、薄くなって紙にしみこむ */
  blast({ g }, { x, y, turn, colors }, radius, hole) {
    g.fillStyle = colors[0];
    g.globalAlpha = (1 - hole) * 0.85;
    blob(g, x, y, radius * 0.52, turn * 3, 0.07);
    for (let i = 0; i < 13; i++) {
      const a = turn + i * 0.483 + noise(i + turn) * 0.3;
      const far = radius * (0.6 + noise(i * 3 + turn) * 0.55);
      const base = radius * 0.09;
      const [cx, cy] = [Math.cos(a), Math.sin(a)];
      g.moveTo(x - cy * base, y + cx * base);
      g.lineTo(x + cx * far, y + cy * far);
      g.lineTo(x + cy * base, y - cx * base);
      const dot = radius * (0.025 + noise(i + 0.5 + turn) * 0.05);
      g.moveTo(x + cx * far + dot, y + cy * far);
      g.arc(x + cx * far, y + cy * far, dot, 0, TAU);
    }
    g.fill();
    g.globalAlpha = 1;
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    g.globalAlpha = Math.min(1, (1 - t) * 1.6) * 0.9;
    if (kind === 'spark') { // 筆を払った跡
      const d = Math.hypot(vx, vy) || 1;
      const [nx, ny] = [(-vy / d) * r, (vx / d) * r];
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x + nx, y + ny);
      g.lineTo(x - vx * 0.045, y - vy * 0.045);
      g.lineTo(x - nx, y - ny);
      g.fill();
    } else if (kind === 'drop') disc(g, x, y, r * (1 - t * 0.6), color);
    else { // 花びらのような細長いしずく
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.25 + 0.35 * Math.abs(Math.cos(angle * 1.7))), angle, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  },
};
