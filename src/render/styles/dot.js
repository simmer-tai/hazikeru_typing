// ドット: 低解像度のキャンバスに整数座標で描き、CSS で拡大する。
import { mix, textOn } from '../../theme/color.js';
import { SHAPES } from '../../theme/shapes.js';
import { GLYPHS } from './glyphs.js';
import { spriteCache } from './sprite-cache.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const probe = canvasOf(1, 1).getContext('2d');
const sprites = spriteCache(1500);

const [OUTLINE, SHADE, LIGHT, FILL] = [0, 1, 2, 3];
const masks = new Map();
/** 玉のどのドットを何の役で塗るか [x, y, 役]。形の判定は重いので、形と大きさごとに1度だけ */
function maskOf(shape, r, half) {
  const key = shape + r;
  if (masks.has(key)) return masks.get(key);
  const size = half * 2 + 1;
  const path = new Path2D(SHAPES[shape].path);
  const grid = Array.from({ length: (size + 2) ** 2 }, (_, i) => probe.isPointInPath(path, ((i % (size + 2)) - 1 - half) / (r + 0.35), (Math.floor(i / (size + 2)) - 1 - half) / (r + 0.35)));
  const inside = (x, y) => grid[(y + 1) * (size + 2) + x + 1] ?? false;
  const edge = (x, y) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  const mask = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) continue;
      if (edge(x, y)) mask.push([x, y, OUTLINE]);
      else if (edge(x, y + 1) || edge(x + 1, y)) mask.push([x, y, SHADE]);
      else if (edge(x, y - 1) && x < half) mask.push([x, y, LIGHT]);
      else mask.push([x, y, FILL]);
    }
  }
  masks.set(key, mask);
  return mask;
}

/** 半径 r の玉の (cx, cy) に文字を描く */
function label(g, char, text, cx, cy, r) {
  const zoom = Math.max(1, Math.floor(r / 6.5));
  g.fillStyle = text;
  if (!GLYPHS[char]) { // かなや漢字は、16ドットの書体をそのまま使う
    g.font = `${r < 9 ? Math.round(r * 1.7) : 16 * Math.max(1, Math.floor(r / 11))}px "DotGothic16", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < (r < 9 ? 1 : 3); i++) g.fillText(char, cx + 0.5, cy + 0.5); // 重ねて輪郭のにじみを濃くする
  } else for (const [x, y] of GLYPHS[char]) {
    g.fillRect(cx + Math.round((x - 2.5) * zoom + 0.5), cy + Math.round((y - 3.5) * zoom + 0.5), zoom, zoom);
  }
}

/** 縁取りとハイライトつきの玉。形・色・大きさ・文字ごとに1度だけ描く */
function sprite(shape, color, text, r, char) {
  const key = [shape, color, text, r, char].join();
  let c = sprites.get(key);
  if (c) return c;

  const half = Math.ceil(r * 1.2);
  c = canvasOf(half * 2 + 1, half * 2 + 1);
  const g = c.getContext('2d');
  const paint = [mix(color, '#000000', 0.62), mix(color, '#000000', 0.22), mix(color, '#ffffff', 0.55), color];
  for (const [x, y, role] of maskOf(shape, r, half)) {
    g.fillStyle = paint[role];
    g.fillRect(x, y, 1, 1);
  }
  label(g, char, text, half, half, r);
  sprites.set(key, c, GLYPHS[char] ? null : '16px "DotGothic16"', char);
  return c;
}

let ditherKey = '';
let dither = null;
/** 画面の下に向かって濃くなる網点 */
function ditherPattern(g, h, color) {
  if (ditherKey !== h + color) {
    ditherKey = h + color;
    const c = canvasOf(4, h);
    const d = c.getContext('2d');
    d.fillStyle = color;
    for (let y = 0; y < h; y++) {
      const level = ((y / h - 0.55) / 0.45) * 13;
      for (let x = 0; x < 4; x++) if (BAYER[(y % 4) * 4 + x] < level) d.fillRect(x, y, 1, 1);
    }
    dither = g.createPattern(c, 'repeat-x');
  }
  return dither;
}

const CLOUD = [[4, 0, 8, 3], [2, 2, 17, 4], [0, 5, 24, 4]]; // x, y, 幅, 高さ
const SKY = Array.from({ length: 36 }, (_, i) => ({ x: (i * 0.618) % 1, y: ((i * 0.377) % 1) * 0.7, k: i % 5 }));

/** ドット絵の描き方ひとそろい。PIXEL は画面上の1ドットの大きさ (px) */
export const pixelStyle = (PIXEL) => {
  const low = (v) => Math.round(v / PIXEL);
  return {
    resolution: () => 1 / PIXEL,
    begin({ g }, _, ox, oy) { g.setTransform(1, 0, 0, 1, low(ox), low(oy)); },
    fill({ g, w, h }, color) {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
    },
    /** 四角いタイルが広がっていく塗り替え */
    wipe({ g, w, h }, { x, y, color, edge }, outer, inner) {
      const tile = 8;
      for (let ty = 0; ty < h / PIXEL; ty += tile) {
        for (let tx = 0; tx < w / PIXEL; tx += tile) {
          const jitter = ((tx * 7 + ty * 13) % 40) - 10;
          const d = (Math.hypot(tx - x / PIXEL, ty - y / PIXEL) + jitter) * PIXEL;
          if (d >= outer) continue;
          g.fillStyle = d < inner ? color : edge;
          g.fillRect(tx, ty, tile, tile);
        }
      }
    },
    decor({ g, w, h, palette, phase }) {
      const lw = Math.ceil(w / PIXEL);
      const lh = Math.ceil(h / PIXEL);
      g.fillStyle = ditherPattern(g, lh, mix(palette.bg, palette.ink, 0.16));
      g.fillRect(0, 0, lw, lh);

      if (textOn(palette.bg) === '#ffffff') { // 暗い背景は夜空
        for (const { x, y, k } of SKY) {
          const on = Math.floor(phase * 2 + k) % 5 !== 0;
          g.fillStyle = mix(palette.bg, palette.ink, on ? 0.5 : 0.2);
          const px = Math.round(x * lw);
          const py = Math.round(y * lh);
          g.fillRect(px, py, 1, 1);
          if (on && k === 0) {
            g.fillRect(px - 1, py, 3, 1);
            g.fillRect(px, py - 1, 1, 3);
          }
        }
        return;
      }
      g.fillStyle = mix(palette.bg, '#ffffff', 0.4);
      for (let i = 0; i < 5; i++) {
        const zoom = 1 + (i % 2);
        const span = lw + 60;
        const x = Math.round((i * 0.27 * span + phase * 5 * zoom) % span) - 52;
        const y = Math.round(lh * (0.2 + ((i * 0.37) % 0.5)));
        for (const [cx, cy, cw, ch] of CLOUD) g.fillRect(x + cx * zoom, y + cy * zoom, cw * zoom, ch * zoom);
      }
    },
    ring({ g, palette }, { x, y, t, width, color }, radius) {
      const r = radius / PIXEL;
      const size = Math.max(1, Math.round((width / PIXEL) * (1 - t)));
      const n = Math.max(8, Math.round((r * 5) / (size + 1)));
      g.fillStyle = color ?? palette.ink;
      g.globalAlpha = t < 0.5 ? 0.6 : 0.3; // 段階的に薄くする
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        g.fillRect(Math.round(x / PIXEL + Math.cos(a) * r), Math.round(y / PIXEL + Math.sin(a) * r), size, size);
      }
      g.globalAlpha = 1;
    },
    ball({ g }, { x, y, char }, { r, color, text, shape }) {
      const size = Math.max(3, low(r));
      const s = sprite(shape, color, text, size > 12 ? Math.round(size / 2) * 2 : size, char); // 大きい玉は2ドット刻みで縮める
      g.drawImage(s, low(x) - (s.width >> 1), low(y) - (s.width >> 1));
    },
    /** だんだん小さくなる四角の残像 */
    trail({ g }, { x, y }, { dx, dy, r, color }) {
      g.fillStyle = color;
      for (let i = 1; i <= 4; i++) {
        const size = Math.max(1, Math.round((r / PIXEL) * (1 - i * 0.2)));
        g.globalAlpha = 0.6 - i * 0.12;
        g.fillRect(low(x - (dx * i) / 4) - (size >> 1), low(y - (dy * i) / 4) - (size >> 1), size, size);
      }
      g.globalAlpha = 1;
    },
    link({ g }, a, b, color, width) {
      const size = Math.max(2, Math.round(width / PIXEL));
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / PIXEL / size);
      g.fillStyle = color;
      for (let i = 0; i <= n; i++) {
        const wave = Math.floor(Math.random() * 3 - 1) * size;
        g.fillRect(low(a.x + ((b.x - a.x) * i) / n) + wave, low(a.y + ((b.y - a.y) * i) / n) + wave, size, size);
      }
    },
    /** タイルでできた爆発。外側ほどまばらになり、中から抜けていく */
    blast({ g }, { x, y, colors }, radius, hole) {
      const tile = 3;
      const reach = Math.ceil(radius / PIXEL / tile);
      for (let ty = -reach; ty <= reach; ty++) {
        for (let tx = -reach; tx <= reach; tx++) {
          const d = Math.hypot(tx, ty) / (reach || 1);
          const noise = BAYER[(ty & 3) * 4 + (tx & 3)] / 16;
          if (d + noise * 0.3 > 1 || d < hole - noise * 0.25) continue;
          g.fillStyle = colors[Math.min(colors.length - 1, Math.floor((d + noise * 0.2) * colors.length))];
          g.fillRect(low(x) + tx * tile, low(y) + ty * tile, tile, tile);
        }
      }
    },
    bit({ g }, { kind, x, y, vx, vy, r, t, angle, color }) {
      const size = Math.max(1, Math.round((r / PIXEL) * 2 * (1 - t)));
      g.fillStyle = color;
      if (kind === 'confetti') { // 2コマで裏返る紙吹雪
        const wide = Math.sin(angle * 2) > 0;
        const s = Math.max(1, Math.round(r / PIXEL));
        return g.fillRect(low(x), low(y), wide ? s * 2 : s, wide ? s : s * 2);
      }
      g.fillRect(low(x), low(y), size, size);
      if (kind === 'spark') {
        g.globalAlpha = 0.5;
        g.fillRect(low(x - vx * 0.03), low(y - vy * 0.03), size, size);
        g.globalAlpha = 1;
      }
    },
  };
};

export const dot = pixelStyle(3);
