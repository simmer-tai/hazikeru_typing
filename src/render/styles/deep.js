// 深海: 上から光の筋が差す水の中に、光る泡の玉。はじけると小さな泡になって昇っていく。
import { alpha, mix } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';
import { disc, pop } from './pop.js';
import { TAU, canvasOf, keep, noise, spriteSheet } from './tools.js';

/** 上は明るく、下へ行くほど暗い水 */
const waterOf = keep((h, { ink, balls }) => {
  const c = canvasOf(1, h);
  const g = c.getContext('2d');
  const depth = g.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, alpha(mix(balls[0], ink, 0.3), 0.3));
  depth.addColorStop(0.45, alpha(balls[0], 0.06));
  depth.addColorStop(0.7, alpha('#000008', 0.05));
  depth.addColorStop(1, alpha('#000008', 0.5));
  g.fillStyle = depth;
  g.fillRect(0, 0, 1, h);
  return c;
});

/** 輪郭と映り込みだけの小さな泡 */
function bubble(g, x, y, r, color, strength) {
  g.strokeStyle = alpha(mix(color, '#ffffff', 0.4), 0.85 * strength);
  g.lineWidth = Math.max(0.8, r * 0.14);
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
  if (r > 2.5) disc(g, x - r * 0.35, y - r * 0.38, r * 0.2, alpha('#ffffff', 0.9 * strength));
}

const SPRITE = 160;
const UNIT = 62;
const cached = spriteSheet(SPRITE, UNIT);
/** 縁ほど明るく光る、透けた体 */
const body = (shape, color) => cached(shape + color, (g) => {
  const path = new Path2D(SHAPES[shape].path);
  g.shadowColor = color;
  g.shadowBlur = 16;
  g.strokeStyle = mix(color, '#ffffff', 0.25);
  g.lineWidth = 0.07;
  g.stroke(path);
  g.shadowBlur = 0;
  const glow = g.createRadialGradient(0, 0.1, 0.15, 0, 0, 1.05);
  glow.addColorStop(0, alpha(mix(color, '#00101c', 0.55), 0.8));
  glow.addColorStop(0.7, alpha(mix(color, '#00101c', 0.35), 0.75));
  glow.addColorStop(1, alpha(color, 0.9));
  g.fillStyle = glow;
  g.fill(path);
});
const shine = () => cached('shine', (g) => {
  g.strokeStyle = alpha('#ffffff', 0.75);
  g.lineCap = 'round';
  g.lineWidth = 0.1;
  g.beginPath();
  g.arc(0, 0, 0.78, -2.65, -1.95);
  g.stroke();
  disc(g, -0.2, -0.75, 0.055, alpha('#ffffff', 0.75));
});

/** 遠くをただよう大きなクラゲ */
function jellyfish(g, x, y, r, beat, color) {
  const squash = 1 + 0.12 * Math.sin(beat);
  g.save();
  g.translate(x, y);
  g.strokeStyle = alpha(color, 0.16);
  g.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    for (let k = 0; k <= 10; k++) g.lineTo(i * r * 0.24 + Math.sin(beat * 0.8 + k * 0.6 + i) * k * 0.9, (k / 10) * r * (2.4 - Math.abs(i) * 0.25));
    g.stroke();
  }
  const bell = g.createLinearGradient(0, -r, 0, r * 0.2);
  bell.addColorStop(0, alpha(mix(color, '#ffffff', 0.3), 0.3));
  bell.addColorStop(1, alpha(color, 0.07));
  g.fillStyle = bell;
  g.beginPath();
  g.ellipse(0, 0, r * squash, r / squash, 0, Math.PI, TAU);
  g.quadraticCurveTo(0, r * 0.3, -r * squash, 0);
  g.fill();
  g.restore();
}

/** 水の中のようにゆらぐ円 */
function wobble(g, x, y, radius, amount, turn) {
  g.beginPath();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TAU;
    const r = radius * (1 + amount * (Math.sin(a * 5 + turn) + 0.6 * Math.sin(a * 8 - turn * 1.4)));
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

export const deep = {
  ...pop,
  motion: { gravity: -0.55, life: 1.9 }, // かけらは泡なので、ゆっくり昇る
  wipe({ g, phase }, { x, y, color, edge }, outer, inner) {
    for (const [radius, fill] of [[outer, alpha(edge, 0.6)], [inner + (outer - inner) * 0.35, edge], [inner, color]]) {
      g.fillStyle = fill;
      wobble(g, x, y, radius * 1.05, 0.018, phase * 3 + radius * 0.01);
      g.fill();
    }
  },
  decor({ g, w, h, palette, phase }) {
    const { ink, balls } = palette;
    g.drawImage(waterOf([Math.round(h), ink, balls].join(), h, palette), 0, 0, w, h);
    // 水面から差す光
    for (let i = 0; i < 6; i++) {
      const x = w * (0.02 + i * 0.19) + Math.sin(phase * 0.22 + i * 1.9) * w * 0.05;
      const wide = w * (0.03 + noise(i) * 0.05);
      const reach = h * (0.6 + noise(i + 0.5) * 0.3);
      const light = g.createLinearGradient(0, 0, 0, reach);
      light.addColorStop(0, alpha(ink, 0.1 + 0.05 * Math.sin(phase * 0.5 + i * 2.3)));
      light.addColorStop(1, alpha(ink, 0));
      g.fillStyle = light;
      g.beginPath();
      g.moveTo(x - wide, 0);
      g.lineTo(x + wide, 0);
      g.lineTo(x + wide * 3 + w * 0.12, reach);
      g.lineTo(x - wide + w * 0.12, reach);
      g.fill();
    }
    const size = Math.min(w, h) * 0.085;
    [[0.13, 0.62], [0.87, 0.36]].forEach(([px, speed], i) => {
      const span = h + size * 8;
      const y = h + size * 4 - ((phase * 9 * speed + i * span * 0.55 + span * 0.45) % span);
      jellyfish(g, w * px + Math.sin(phase * 0.2 + i * 3) * w * 0.04, y, size * (1 - i * 0.3), phase * 1.3 + i, balls[(i + 1) % balls.length]);
    });
    // 光るプランクトンと、昇る小さな泡
    for (let i = 0; i < 60; i++) {
      const rise = 3 + noise(i + 0.3) * 9;
      const y = h - ((phase * rise + noise(i + 0.6) * h) % h);
      const x = noise(i) * w + Math.sin(phase * 0.5 + i) * 7;
      if (i % 6 === 0) bubble(g, x, y, 2 + noise(i + 0.8) * 4, ink, 0.35);
      else disc(g, x, y, 0.7 + noise(i + 0.8) * 1.1, alpha(balls[i % balls.length], 0.25 + 0.25 * Math.sin(phase + i * 1.7)));
    }
  },
  ring({ g, palette, phase }, { t, x, y, width, color = palette.ink, quiet }, radius) {
    const fade = (1 - t) * (quiet ? 0.45 : 0.8);
    for (const [size, strength] of [[width * 1.7, 0.16], [1.5, 0.7]]) {
      g.strokeStyle = alpha(color, fade * strength);
      g.lineWidth = size * (1 - t) + 0.5;
      wobble(g, x, y, radius, 0.012, phase * 4 + radius * 0.02);
      g.stroke();
    }
  },
  ball({ g, phase }, { x, y, angle, char, shapeSeed }, { r, color, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    g.save();
    g.translate(x, y);
    if (shapeSeed % 4 === 0) { // 4つに1つは、触手のあるクラゲ
      g.strokeStyle = alpha(color, 0.6);
      g.lineCap = 'round';
      g.lineWidth = Math.max(1, r * 0.08);
      g.beginPath();
      for (let i = -1; i <= 1; i++) {
        g.moveTo(i * r * 0.45, r * 0.85);
        const sway = Math.sin(phase * 2.2 + i + shapeSeed) * r * 0.22;
        g.quadraticCurveTo(i * r * 0.5 + sway, r * 1.25, i * r * 0.5 - sway, r * 1.6);
      }
      g.stroke();
    }
    g.rotate(angle);
    g.drawImage(body(shape, color), -size / 2, -size / 2, size, size);
    drawChar(g, char, r * 1.1, mix(color, '#ffffff', 0.8), font);
    g.rotate(-angle);
    g.drawImage(shine(), -size / 2, -size / 2, size, size);
    g.restore();
  },
  /** 泡の列が後ろに残る */
  trail({ g, phase }, { x, y }, { dx, dy, r, color }) {
    const d = Math.hypot(dx, dy) || 1;
    for (let i = 1; i <= 6; i++) {
      const far = (i / 6) * 1.5;
      const side = Math.sin(i * 2.4 + phase * 6) * r * 0.4;
      bubble(g, x - dx * far - (dy / d) * side, y - dy * far + (dx / d) * side, r * (0.34 - i * 0.04), color, 1 - i / 7);
    }
  },
  link({ g, phase }, a, b, color, width) {
    const sway = Math.sin(phase * 8 + a.x) * width * 2.5;
    g.lineCap = 'round';
    for (const [size, strength] of [[2.6, 0.2], [0.7, 0.9]]) {
      g.strokeStyle = alpha(color, strength);
      g.lineWidth = width * size;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.quadraticCurveTo((a.x + b.x) / 2 + sway, (a.y + b.y) / 2 - sway, b.x, b.y);
      g.stroke();
    }
  },
  /** 泡の群れが、ふくらみながら昇る */
  blast({ g }, { x, y, turn, colors }, radius, hole) {
    const left = 1 - hole;
    const color = colors[0];
    const glow = g.createRadialGradient(x, y, 0, x, y, Math.max(1, radius));
    glow.addColorStop(0, alpha(mix(color, '#ffffff', 0.5), 0.6 * left));
    glow.addColorStop(0.5, alpha(color, 0.25 * left));
    glow.addColorStop(1, alpha(color, 0));
    disc(g, x, y, radius, glow);
    for (let i = 0; i < 24; i++) {
      const a = turn + i * 2.399;
      const far = radius * Math.sqrt((i + 0.5) / 24) * 0.95;
      const r = radius * (0.05 + noise(i + 0.3) * 0.12) * (1 + hole * 0.3);
      bubble(g, x + Math.cos(a) * far, y + Math.sin(a) * far - hole * radius * (0.3 + noise(i) * 0.5), r, i % 4 ? color : '#ffffff', left);
    }
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    const strength = Math.min(1, (1 - t) * 2);
    if (kind === 'spark') { // 発光する粒
      g.strokeStyle = alpha(mix(color, '#ffffff', 0.4), strength * 0.9);
      g.lineCap = 'round';
      g.lineWidth = Math.max(1, r * 0.8);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - vx * 0.018, y - vy * 0.018);
      return g.stroke();
    }
    // 昇るほど少しふくらみ、左右にゆれる
    bubble(g, x + Math.sin(angle * 0.5 + t * 9) * 6 * t, y, r * (0.75 + t * 0.35), color, strength);
  },
};
