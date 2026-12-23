// 描いた絵の置き場。いっぱいになったら、長く使っていないものから1枚ずつ捨てる。
const caches = [];

/** 書体は後から読み込まれることがある。仮の書体で描いた絵だけを捨てて、描き直させる */
globalThis.document?.fonts?.addEventListener('loadingdone', () => {
  for (const { made, waiting } of caches) {
    for (const key of waiting) made.delete(key);
    waiting.clear();
  }
});

export function spriteCache(limit) {
  const made = new Map();
  const waiting = new Set(); // 書体の読み込み待ちのまま描いた絵
  caches.push({ made, waiting });
  return {
    get(key) {
      const sprite = made.get(key);
      if (sprite) { // 使ったものを一番新しい位置へ
        made.delete(key);
        made.set(key, sprite);
      }
      return sprite;
    },
    /** 文字を描いた絵なら、使った書体 font (CSS の書き方) と文字 char も渡す */
    set(key, sprite, font, char) {
      if (made.size >= limit) made.delete(made.keys().next().value);
      made.set(key, sprite);
      if (font && globalThis.document?.fonts?.check(font, char) === false) waiting.add(key);
      return sprite;
    },
  };
}
