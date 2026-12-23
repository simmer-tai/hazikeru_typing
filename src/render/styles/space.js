// 宇宙: 流れる星の前に、惑星の玉。はじけると光の輪が広がり、星くずになる。
import { alpha, mix } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';
import { disc, pop } from './pop.js';
import { TAU, canvasOf, noise } from './tools.js';


// 星の層。奥ほど小さく、ゆっくり流れる
const LAYERS = [
  { area: 1500, size: 0.6, light: 0.45, speed: 2 },
  { area: 5000, size: 1, light: 0.7, speed: 5 },
  { area: 22000, size: 1.6, light: 0.95, speed: 11 },
];
let skyKey = '';
let sky = null;
/** 星雲と星の層。大きさか配色が変わったときだけ描く */
function skyOf(w, h, { ink, balls }) {
  const key = [Math.round(w), Math.round(h), ink, balls].join();
  if (key === skyKey) return sky;
  skyKey = key;
  const cloud = canvasOf(96, 96); // ぼけているので、小さく描いて引き伸ばす
  const c = cloud.getContext('2d');
  [[0.15, 0.3, 0.6], [0.9, 0.15, 0.5], [0.7, 0.85, 0.65]].forEach(([x, y, r], i) => {
    const glow = c.createRadialGradient(x * 96, y * 96, 0, x * 96, y * 96, r * 96);
    glow.addColorStop(0, alpha(balls[i % balls.length], 0.17));
    glow.addColorStop(1, alpha(balls[i % balls.length], 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, 96, 96);
  });
  const layers = LAYERS.map(({ area, size, light }, k) => {
    const layer = canvasOf(w, h);
    const g = layer.getContext('2d');
    for (let i = 0; i < (w * h) / area; i++) {
      const n = i + k * 5000;
      const tone = noise(n + 0.7) < 0.3 ? mix(ink, balls[i % balls.length], 0.6) : ink;
      disc(g, noise(n) * w, noise(n + 0.37) * h, size * (0.6 + noise(n + 0.53) * 0.7), alpha(tone, light * (0.4 + noise(n + 0.91) * 0.6)));
    }
    return layer;
  });
  sky = { cloud, layers };
  return sky;
}

const SPRITE = 160;
const UNIT = 60; // 画像の中での惑星の半径。残りは光と輪のぶん
const sprites = new Map();
function cached(key, paint) {
  let c = sprites.get(key);
  if (c) return c;
  if (sprites.size > 160) sprites.clear();
  c = canvasOf(SPRITE, SPRITE);
  const g = c.getContext('2d');
  g.translate(SPRITE / 2, SPRITE / 2);
  g.scale(UNIT, UNIT);
  paint(g);
  sprites.set(key, c);
  return c;
}
/** 惑星の地表。0 と 1 は縞模様、2 と 3 はクレーター */
const planet = (shape, color, kind) => cached(shape + color + kind, (g) => {
  const path = new Path2D(SHAPES[shape].path);
  g.fillStyle = g.shadowColor = color;
  g.shadowBlur = 14; // 大気の光
  g.fill(path);
  g.shadowBlur = 0;
  g.save();
  g.clip(path);
  if (kind < 2) {
    for (let i = 0; i < 6; i++) {
      const n = kind * 40 + i;
      g.fillStyle = alpha(i % 2 ? '#ffffff' : '#000000', 0.1 + noise(n) * 0.08);
      g.beginPath();
      g.ellipse(0, -0.95 + i * 0.36, 1.4, 0.07 + noise(n + 0.5) * 0.08, 0.06, 0, TAU);
      g.fill();
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const n = kind * 40 + i;
      const [a, far, r] = [noise(n) * TAU, 0.45 + noise(n + 0.3) * 0.5, 0.08 + noise(n + 0.6) * 0.14];
      disc(g, Math.cos(a) * far + 0.02, Math.sin(a) * far + 0.02, r, alpha('#ffffff', 0.16));
      disc(g, Math.cos(a) * far, Math.sin(a) * far, r, alpha('#000000', 0.15));
    }
  }
  g.restore();
});
/** 左上からの光と影。玉が転がっても向きは変わらない */
const shade = (shape) => cached('shade' + shape, (g) => {
  const light = g.createRadialGradient(-0.4, -0.45, 0.1, -0.2, -0.25, 1.35);
  light.addColorStop(0, alpha('#ffffff', 0.32));
  light.addColorStop(0.4, alpha('#ffffff', 0));
  light.addColorStop(0.62, alpha('#000010', 0));
  light.addColorStop(1, alpha('#000010', 0.55));
  g.fillStyle = light;
  if (shape === 'circle') disc(g, 0, 0, 1, light);
  else g.fill(new Path2D(SHAPES[shape].path));
});

/** 十字に光る星 */
function star(g, x, y, r, angle = 0) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = angle + (i / 8) * TAU;
    const far = i % 2 ? r * 0.22 : r;
    g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  g.closePath();
  g.fill();
}

export const space = {
  ...pop,
  /** 新しい空が、光る縁をともなって開く */
  wipe({ g }, { x, y, color, edge }, outer, inner) {
    if (outer <= 0) return;
    const rim = g.createRadialGradient(x, y, Math.max(0, inner * 0.96), x, y, outer);
    rim.addColorStop(0, color);
    rim.addColorStop(0.12, mix(edge, '#ffffff', 0.35));
    rim.addColorStop(1, alpha(edge, 0));
    disc(g, x, y, outer, rim);
    disc(g, x, y, inner * 0.97, color);
  },
  decor({ g, w, h, palette, phase }) {
    const { cloud, layers } = skyOf(w, h, palette);
    g.drawImage(cloud, 0, 0, w, h);
    layers.forEach((layer, k) => {
      const shift = (phase * LAYERS[k].speed) % w;
      g.drawImage(layer, -shift, 0, w, h);
      g.drawImage(layer, w - shift, 0, w, h);
    });
    g.fillStyle = palette.ink; // またたく明るい星
    for (let i = 0; i < 7; i++) {
      const x = (((noise(i + 0.2) * w - phase * 11) % w) + w) % w;
      g.globalAlpha = 0.35 + 0.35 * Math.sin(phase * 0.9 + i * 2.4);
      star(g, x, noise(i + 0.6) * h, 4 + noise(i) * 4);
    }
    g.globalAlpha = 1;
  },
  /** 外側だけ明るい、薄い光の輪 */
  ring({ g, palette }, { x, y, t, width, color = palette.ink, quiet }, radius) {
    const fade = (1 - t) * (quiet ? 0.5 : 1);
    for (const [size, strength] of [[width * 1.8, 0.14], [1.4, 0.75]]) {
      g.strokeStyle = alpha(color, fade * strength);
      g.lineWidth = size * (1 - t) + 0.5;
      g.beginPath();
      g.arc(x, y, radius, 0, TAU);
      g.stroke();
    }
  },
  ball({ g }, { x, y, angle, char, shapeSeed }, { r, color, text, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    const kind = shapeSeed % 4;
    const ringed = kind === 0 && shape === 'circle'; // 4つに1つは、土星のような輪つき
    const halo = (from) => {
      g.strokeStyle = alpha(mix(color, '#ffffff', 0.55), 0.85);
      g.lineWidth = Math.max(1, r * 0.1);
      g.beginPath();
      g.ellipse(0, 0, r * 1.3, r * 0.36, 0, from, from + Math.PI);
      g.stroke();
    };
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    if (ringed) halo(Math.PI);
    g.drawImage(planet(shape, color, kind), -size / 2, -size / 2, size, size);
    if (shape === 'circle') g.rotate(-angle);
    g.drawImage(shade(shape), -size / 2, -size / 2, size, size);
    if (shape === 'circle') g.rotate(angle);
    if (ringed) { // 手前の輪は文字に重ならないよう、両端だけ
      g.strokeStyle = alpha(mix(color, '#ffffff', 0.55), 0.85);
      g.lineWidth = Math.max(1, r * 0.1);
      for (const from of [0, Math.PI - 0.75]) {
        g.beginPath();
        g.ellipse(0, 0, r * 1.3, r * 0.36, 0, from, from + 0.75);
        g.stroke();
      }
    }
    drawChar(g, char, r * 1.12, text, font);
    g.restore();
  },
  /** 彗星の尾 */
  trail({ g }, { x, y }, { dx, dy, r, color }) {
    const d = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / d) * r * 0.7, (dx / d) * r * 0.7];
    const tail = g.createLinearGradient(x, y, x - dx * 1.4, y - dy * 1.4);
    tail.addColorStop(0, alpha(mix(color, '#ffffff', 0.3), 0.55));
    tail.addColorStop(1, alpha(color, 0));
    g.fillStyle = tail;
    g.beginPath();
    g.moveTo(x + nx, y + ny);
    g.lineTo(x - dx * 1.4, y - dy * 1.4);
    g.lineTo(x - nx, y - ny);
    g.fill();
  },
  /** 星座の線 */
  link({ g }, a, b, color) {
    g.strokeStyle = alpha(mix(color, '#ffffff', 0.5), 0.8);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.fillStyle = '#ffffff';
    star(g, a.x, a.y, 7);
    star(g, b.x, b.y, 7);
  },
  /** 超新星: 中心の光、傾いた光の円盤、放射状の星くず */
  blast({ g }, { x, y, turn, colors }, radius, hole) {
    const left = 1 - hole;
    const color = colors[0];
    const core = g.createRadialGradient(x, y, 0, x, y, Math.max(1, radius));
    core.addColorStop(0, alpha('#ffffff', 0.9 * left));
    core.addColorStop(0.18, alpha(mix(color, '#ffffff', 0.4), 0.6 * left));
    core.addColorStop(0.55, alpha(color, 0.2 * left));
    core.addColorStop(1, alpha(color, 0));
    disc(g, x, y, radius, core);
    for (const [size, width, strength] of [[1.25, 0.09, 0.25], [1.25, 0.02, 0.9], [0.85, 0.015, 0.5]]) {
      g.strokeStyle = alpha(mix(color, '#ffffff', 0.4), strength * left);
      g.lineWidth = Math.max(0.5, radius * width);
      g.beginPath();
      g.ellipse(x, y, radius * size, radius * size * 0.34, turn, 0, TAU);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const a = turn + i * 2.399;
      const far = radius * (0.3 + noise(i + 0.4) * 0.75) * (0.8 + hole * 0.5);
      g.fillStyle = alpha(i % 3 ? mix(colors[i % colors.length], '#ffffff', 0.3) : '#ffffff', left);
      star(g, x + Math.cos(a) * far, y + Math.sin(a) * far, 2 + noise(i) * 5, a);
    }
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    const strength = Math.min(1, (1 - t) * 1.6);
    if (kind === 'spark') { // 流れ星
      g.strokeStyle = alpha(mix(color, '#ffffff', 0.55), strength);
      g.lineCap = 'round';
      g.lineWidth = Math.max(1, r * 0.6);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - vx * 0.035, y - vy * 0.035);
      g.stroke();
    } else if (kind === 'drop') disc(g, x, y, Math.max(0.8, r * 0.55), alpha(color, strength));
    else {
      g.fillStyle = alpha(mix(color, '#ffffff', 0.35), strength * (0.7 + 0.3 * Math.sin(angle * 6)));
      star(g, x, y, r * 1.2, angle);
    }
  },
};
