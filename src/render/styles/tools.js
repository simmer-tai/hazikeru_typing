// 描き方どうしで共有する小道具。
export const TAU = Math.PI * 2;

export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });

/** 同じ番号からは必ず同じ値が出る乱数 (0-1) */
export const noise = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** 直前と同じ key のあいだは、描いた結果を使い回す (背景用) */
export function keep(paint) {
  let last;
  let made;
  return (key, ...args) => {
    if (key !== last) {
      made = paint(...args);
      last = key;
    }
    return made;
  };
}

/** 中心が原点で、半径1が unit ドットになる正方形の画像を、key ごとに1度だけ描く (玉用) */
export function spriteSheet(side, unit, limit = 160) {
  const sprites = new Map();
  return (key, paint) => {
    let c = sprites.get(key);
    if (c) return c;
    if (sprites.size > limit) sprites.clear();
    c = canvasOf(side, side);
    const g = c.getContext('2d');
    g.translate(side / 2, side / 2);
    g.scale(unit, unit);
    paint(g);
    sprites.set(key, c);
    return c;
  };
}
