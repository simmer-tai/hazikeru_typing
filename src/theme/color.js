// 色の計算。色はすべて #rrggbb で扱う。
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
/** WCAG のコントラスト比 (1-21) */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** その色の上で読みやすい文字色 */
export const textOn = (hex, dark = '#1a1208', light = '#ffffff') =>
  contrast(hex, dark) >= contrast(hex, light) ? dark : light;

/** a に b を t (0-1) だけ混ぜた色 */
export function mix(a, b, t) {
  const to = rgb(b);
  return `#${rgb(a).map((c, i) => Math.round((c + (to[i] - c) * t) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** #rrggbb に透明度 a (0-1) をつける */
export const alpha = (color, a) => color + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');

export function hsl(h, s, l) {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** まとまりのある配色をランダムに作る */
export function randomPalette(rnd = Math.random) {
  const h = rnd() * 360;
  const between = (a, b) => a + rnd() * (b - a);
  const l = [between(0.12, 0.24), between(0.5, 0.62), between(0.84, 0.94)][Math.floor(rnd() * 3)];
  const bg = hsl(h, between(0.6, 0.95), l);
  const ink = textOn(bg, hsl(h, 0.8, 0.08), hsl(h, 0.6, 0.97));
  const turn = [150, 180, 210][Math.floor(rnd() * 3)];
  return {
    bg,
    ink,
    balls: [ink, hsl((h + turn) % 360, 0.9, 0.6), hsl((h + 40) % 360, 0.95, l > 0.7 ? 0.55 : 0.75), hsl((h + turn + 60) % 360, 0.75, l > 0.4 ? 0.3 : 0.65)],
  };
}
