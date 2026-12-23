// 3D の景色どうしで共有する小道具。
import * as THREE from '../../../vendor/three/three.module.js';

/** 「動きを減らす」設定なら、波や勢いは出さない */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 輪 (effects.js の rings) が何の合図か: key 1打 / word 単語を打ち切った / group 同じ色の組 / pop 玉が1つ。飾りの輪は null */
export function waveKind({ width, color, quiet }) {
  if (quiet) return color ? 'pop' : null;
  if (color) return 'group';
  return width > 10 ? 'word' : 'key';
}

/** 角と縁の丸いタイル。1辺が1で、表が z = 0 */
export function tileShape(gap = 0.022) {
  const [half, round, bevel] = [0.5 - gap / 2, 0.16, 0.05];
  const s = new THREE.Shape();
  const k = half - bevel;
  s.moveTo(-k + round, -k);
  for (const [x, y] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    const turn = Math.atan2(y, x) - Math.PI / 4;
    s.absarc(x * (k - round), y * (k - round), round, turn, turn + Math.PI / 2, false);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 3 });
  return g.translate(0, 0, -0.8 - bevel);
}

/** 描いている途中のシェーダーに、命令を書き足す。edits は [vertex / fragment, 目印の #include, 書き足す中身] */
export function extend(material, uniforms, edits) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    for (const [stage, mark, code] of edits) {
      const key = `${stage}Shader`;
      shader[key] = shader[key].replace(`#include <${mark}>`, `#include <${mark}>\n${code}`);
    }
  };
  return material;
}
