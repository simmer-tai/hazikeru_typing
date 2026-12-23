// 玉の中の文字。大きさや傾きが毎コマ変わる文字を書き直すと重いので、1度だけ描いた画像を使い回す。
import { spriteCache } from './sprite-cache.js';

const SIZE = 96; // 画像にするときの文字の大きさ
const cache = spriteCache(500);

/** 原点を中心に、高さ size の文字を描く。細い書体は、玉の上だけ太さ ballWeight にできる */
export function drawChar(g, char, size, color, font) {
  const key = [char, color, font.family].join();
  let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = SIZE * 1.5;
    const d = c.getContext('2d');
    d.font = `${font.ballWeight ?? font.weight} ${SIZE}px ${font.family}, sans-serif`;
    d.textAlign = 'center';
    d.textBaseline = 'middle';
    d.fillStyle = color;
    d.fillText(char, SIZE * 0.75, SIZE * 0.75);
    cache.set(key, c, d.font, char);
  }
  const side = size * 1.5;
  g.drawImage(c, -side / 2, -side / 2, side, side);
}
