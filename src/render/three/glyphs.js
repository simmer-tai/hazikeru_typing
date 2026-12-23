// 玉の文字の置き場。1文字を1枚の画像にして重ね、使うものだけ GPU に送る。
import * as THREE from '../../../vendor/three/three.module.js';

const SIDE = 128;
const LAYERS = 400; // 覚えておく文字の数。超えたら、長く使っていないものから書き換える

export function createGlyphs() {
  const data = new Uint8Array(SIDE * SIDE * LAYERS);
  const texture = new THREE.DataArrayTexture(data, SIDE, SIDE, LAYERS);
  Object.assign(texture, { format: THREE.RedFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
  const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  const layers = new Map(); // 古く使った順に並ぶ
  // 書体は後から届くことがあるので、届いたら描き直す
  document.fonts?.addEventListener('loadingdone', () => layers.clear());

  return {
    texture,
    layerOf(char, font) {
      const key = char + font.family;
      let layer = layers.get(key);
      if (layer !== undefined) {
        layers.delete(key);
        layers.set(key, layer);
        return layer;
      }
      layer = layers.size;
      if (layer >= LAYERS) {
        const oldest = layers.keys().next().value;
        layer = layers.get(oldest);
        layers.delete(oldest);
      }
      layers.set(key, layer);
      g.clearRect(0, 0, SIDE, SIDE);
      g.font = `${font.ballWeight ?? font.weight} ${SIDE / 1.5}px ${font.family}, sans-serif`;
      g.fillText(char, SIDE / 2, SIDE / 2);
      const pixels = g.getImageData(0, 0, SIDE, SIDE).data;
      const start = layer * SIDE * SIDE;
      for (let i = 0; i < SIDE * SIDE; i++) data[start + i] = pixels[i * 4 + 3];
      texture.addLayerUpdate(layer);
      texture.needsUpdate = true;
      return layer;
    },
  };
}
