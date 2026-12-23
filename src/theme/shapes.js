// 玉の形。半径1の SVG パスで定義し、Canvas とメニューの両方で使う。当たり判定は常に円。
const polar = (radius) => {
  const n = 120;
  const points = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const r = radius(t);
    return `${(Math.sin(t) * r).toFixed(3)} ${(-Math.cos(t) * r).toFixed(3)}`;
  });
  return `M${points.join('L')}Z`;
};

export const SHAPES = {
  circle: { label: 'まる', path: 'M1 0A1 1 0 1 1 -1 0A1 1 0 1 1 1 0Z' },
  square: {
    label: 'しかく',
    path: 'M-.58 -.9H.58A.32 .32 0 0 1 .9 -.58V.58A.32 .32 0 0 1 .58 .9H-.58A.32 .32 0 0 1 -.9 .58V-.58A.32 .32 0 0 1 -.58 -.9Z',
  },
  flower: { label: 'はな', path: polar((t) => 0.78 + 0.3 * Math.abs(Math.cos(2.5 * t))) },
  star: { label: 'ほし', path: polar((t) => 0.76 + 0.42 * (1 - Math.abs(Math.sin(2.5 * t)))) },
};
export const SHAPE_IDS = Object.keys(SHAPES);
/** SHAPES のほかに、玉ごとに形が変わる 'mix' を選べる */
export const MIX = 'mix';
