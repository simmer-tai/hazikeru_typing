// ガラス: ぼんやり動く光の前に、透けたガラス玉。はじけると破片になって光る。
import { alpha, mix, textOn } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { drawChar } from './lettering.js';
import { disc, pop } from './pop.js';
import { TAU, canvasOf } from './tools.js';


const MESH = 72; // 光の幕はぼけているので、小さく描いて引き伸ばす
let mesh = null;
function lights({ g, w, h, palette, phase }) {
  mesh ??= canvasOf(MESH, MESH);
  const m = mesh.getContext('2d');
  m.clearRect(0, 0, MESH, MESH);
  palette.balls.forEach((color, i) => {
    const x = MESH * (0.5 + 0.46 * Math.sin(phase * 0.13 + i * 2.1));
    const y = MESH * (0.45 + 0.42 * Math.cos(phase * 0.1 + i * 1.7));
    const r = MESH * 0.55;
    const light = m.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, alpha(color, 0.5));
    light.addColorStop(1, alpha(color, 0));
    m.fillStyle = light;
    m.fillRect(0, 0, MESH, MESH);
  });
  g.drawImage(mesh, 0, 0, w, h);
}

const SPRITE = 160;
const UNIT = 68;
const sprites = new Map();
function cached(key, paint) {
  let c = sprites.get(key);
  if (c) return c;
  if (sprites.size > 120) sprites.clear();
  c = canvasOf(SPRITE, SPRITE);
  const g = c.getContext('2d');
  g.translate(SPRITE / 2, SPRITE / 2);
  g.scale(UNIT, UNIT);
  paint(g);
  sprites.set(key, c);
  return c;
}
/** 透けた色。縁ほど濃い */
const body = (shape, color) => cached(shape + color, (g) => {
  const path = new Path2D(SHAPES[shape].path);
  const tint = g.createRadialGradient(0.15, 0.25, 0.1, 0, 0, 1.1);
  tint.addColorStop(0, alpha(mix(color, '#ffffff', 0.35), 0.5));
  tint.addColorStop(0.7, alpha(color, 0.66));
  tint.addColorStop(1, alpha(mix(color, '#000000', 0.12), 0.85));
  g.fillStyle = tint;
  g.fill(path);
  g.strokeStyle = alpha('#ffffff', 0.75);
  g.lineWidth = 0.05;
  g.stroke(path);
});
/** 光の映り込み。玉が転がっても向きは変わらない */
const shine = () => cached('shine', (g) => {
  const glare = g.createLinearGradient(0, -0.85, 0, -0.1);
  glare.addColorStop(0, alpha('#ffffff', 0.8));
  glare.addColorStop(1, alpha('#ffffff', 0));
  g.fillStyle = glare;
  g.beginPath();
  g.ellipse(-0.12, -0.46, 0.56, 0.32, -0.25, 0, TAU);
  g.fill();
  g.strokeStyle = alpha('#ffffff', 0.55);
  g.lineCap = 'round';
  g.lineWidth = 0.07;
  g.beginPath();
  g.arc(0, 0, 0.8, 0.45, 1.25);
  g.stroke();
});

/** 三角の破片 */
function shard(g, x, y, size, angle, color, strength) {
  g.beginPath();
  g.moveTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
  g.lineTo(x + Math.cos(angle + 2.4) * size * 0.7, y + Math.sin(angle + 2.4) * size * 0.7);
  g.lineTo(x + Math.cos(angle + 3.7) * size * 0.9, y + Math.sin(angle + 3.7) * size * 0.9);
  g.closePath();
  g.fillStyle = alpha(color, 0.6 * strength);
  g.fill();
  g.strokeStyle = alpha('#ffffff', 0.9 * strength);
  g.lineWidth = 1;
  g.stroke();
}

export const glass = {
  ...pop,
  decor: lights,
  ring({ g, palette }, { x, y, t, width, color = palette.ink, quiet }, radius) {
    for (const [tone, size, strength] of [[color, width * 1.6, 0.22], ['#ffffff', 1.5, quiet ? 0.45 : 0.8]]) {
      g.strokeStyle = alpha(tone, (1 - t) * strength);
      g.lineWidth = size * (1 - t) + 0.5;
      g.beginPath();
      g.arc(x, y, radius, 0, TAU);
      g.stroke();
    }
  },
  ball({ g, palette }, { x, y, angle, char }, { r, color, shape, font }) {
    const size = (SPRITE / UNIT) * r;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(body(shape, color), -size / 2, -size / 2, size, size);
    const seen = mix(palette.bg, color, 0.68); // 透けて見える実際の色
    drawChar(g, char, r * 1.05, textOn(seen, mix(color, '#0a1020', 0.82)), font);
    g.rotate(-angle);
    g.drawImage(shine(), -size / 2, -size / 2, size, size);
    g.restore();
  },
  trail({ g }, { x, y }, { dx, dy, r, color }) {
    const light = g.createLinearGradient(x - dx, y - dy, x, y);
    light.addColorStop(0, alpha(color, 0));
    light.addColorStop(1, alpha(color, 0.4));
    g.strokeStyle = light;
    g.lineCap = 'butt';
    g.lineWidth = r * 1.6;
    g.beginPath();
    g.moveTo(x - dx, y - dy);
    g.lineTo(x, y);
    g.stroke();
  },
  link({ g }, a, b, color, width) {
    g.lineCap = 'round';
    for (const [size, strength] of [[2.4, 0.2], [0.8, 0.8]]) {
      g.strokeStyle = alpha(color, strength);
      g.lineWidth = width * size;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
  },
  /** 砕けた破片が回りながら広がる */
  blast({ g }, { x, y, turn, colors }, radius, hole) {
    const flash = g.createRadialGradient(x, y, 0, x, y, Math.max(1, radius * 0.9));
    flash.addColorStop(0, alpha('#ffffff', (1 - hole) * 0.6));
    flash.addColorStop(1, alpha('#ffffff', 0));
    disc(g, x, y, radius * 0.9, flash);
    for (let i = 0; i < 18; i++) {
      const a = turn + (i / 18) * TAU;
      const far = radius * (0.35 + (i % 3) * 0.2 + hole * 0.4);
      shard(g, x + Math.cos(a) * far, y + Math.sin(a) * far, radius * (0.2 - (i % 3) * 0.035), a + hole * (i % 2 ? 3 : -3), colors[i % colors.length], 1 - hole);
    }
  },
  bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
    const strength = Math.min(1, (1 - t) * 2);
    if (kind === 'confetti') return shard(g, x, y, r * 1.3, angle, color, strength);
    if (kind === 'drop') {
      disc(g, x, y, r, alpha(color, 0.6 * strength));
      return disc(g, x - r * 0.3, y - r * 0.3, r * 0.3, alpha('#ffffff', 0.9 * strength));
    }
    g.strokeStyle = alpha(mix(color, '#ffffff', 0.5), strength);
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, r * 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - vx * 0.03, y - vy * 0.03);
    g.stroke();
  },
};
