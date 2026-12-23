// さざなみ: タイルの壁。打鍵のたびに波が立ち、波の頭だけ玉の色に染まる。
import * as THREE from '../../../vendor/three/three.module.js';
import { isCalm, tileShape, waveKind } from './tools.js';

const TILE = 40;          // タイルの間隔 (px)。画面が大きければ、枚数を抑えるため大きくする
const MAX_TILES = 1500;
const WAVE = {
  speed: 620,             // 広がる速さ (px/s)
  width: 62,              // 波の幅 (px)
  max: 26,                // 同時に見せる波の数
  limit: 46,              // 速く打って波が重なっても、これより高くしない (px)
};
const MARGIN = 1.14;      // 壁は玉より奥にあるので、その分だけ広く敷く
/** 波の高さと、届く距離 */
const KINDS = {
  key: { height: 25, reach: 280 },
  word: { height: 42, reach: 700 },
  group: { height: 28, reach: 330 },
  pop: { height: 9, reach: 130 },
};

export function createWall(world) {
  const calm = isCalm();
  const geometry = tileShape();
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial());
  world.add(back);

  let tiles = null;
  let [cols, rows, side, far] = [0, 0, 1, 1];
  let xs = [];
  let ys = [];
  let heights = new Float32Array(0);
  let tints = new Float32Array(0); // タイルごとの、波の色 r, g, b と濃さ
  let depth = 80;
  let waves = [];
  const base = new THREE.Color();
  const fresh = new THREE.Color();
  const blend = new THREE.Color();
  let change = null; // 塗り替えの途中

  return {
    resize(w, h, distance) {
      far = distance;
      side = Math.max(TILE, Math.sqrt((w * h * MARGIN * MARGIN) / MAX_TILES));
      cols = Math.ceil((w * MARGIN) / side) + 1;
      rows = Math.ceil((h * MARGIN) / side) + 1;
      const n = cols * rows;
      xs = Array.from({ length: n }, (_, i) => ((i % cols) - (cols - 1) / 2) * side);
      ys = Array.from({ length: n }, (_, i) => (Math.floor(i / cols) - (rows - 1) / 2) * side);
      heights = new Float32Array(n);
      tints = new Float32Array(n * 4);
      if (tiles) {
        world.remove(tiles);
        tiles.dispose();
      }
      tiles = new THREE.InstancedMesh(geometry, material, n);
      tiles.setColorAt(0, base);
      tiles.castShadow = tiles.receiveShadow = true;
      tiles.frustumCulled = false;
      world.add(tiles);
      back.scale.set(w * 1.5, h * 1.5, 1);
    },
    paint(color) {
      base.set(color);
      change = null;
    },
    /** 中央から順に、タイルが次の色へ移っていく。inner より内は塗り終わり、outer より外はまだ */
    repaint({ x, y, color, outer, inner }) {
      fresh.set(color);
      change = { x, y, outer, inner };
    },
    wave(ring, x, y, { time }) {
      const kind = KINDS[waveKind(ring)];
      if (!kind || calm) return;
      waves.push({ x, y, since: time, ...kind, color: ring.color ? new THREE.Color(ring.color) : null });
      if (waves.length > WAVE.max) waves.shift();
    },
    /** reach は、いちばん大きい玉の半径。壁はその分だけ奥へ下がる */
    update({ time, phase }, reach) {
      depth += (Math.min(far * 0.1, Math.max(84, reach + 40)) - depth) * 0.06;
      const zoom = (far + depth) / far; // 画面の位置を、奥の壁の上の位置に直す倍率
      waves = waves.filter((v) => (time - v.since) * WAVE.speed < v.reach * 2.2);
      const n = cols * rows;
      for (let i = 0; i < n; i++) { // 何もしなくても、ゆっくり息をするようにうねる
        heights[i] = calm ? 0 : 5 * Math.sin(xs[i] * 0.0062 + phase * 0.5) * Math.cos(ys[i] * 0.0081 - phase * 0.37);
      }
      tints.fill(0);
      for (const v of waves) {
        const front = (time - v.since) * WAVE.speed;
        const [vx, vy] = [v.x * zoom, v.y * zoom];
        const limit = front + WAVE.width * 2.5;
        const fade = Math.exp(-front / v.reach) * Math.max(0, 1 - front / (v.reach * 2.2));
        for (let i = 0; i < n; i++) {
          const dx = xs[i] - vx;
          const dy = ys[i] - vy;
          if (Math.abs(dx) > limit || Math.abs(dy) > limit) continue;
          const u = (Math.hypot(dx, dy) - front) / WAVE.width;
          if (Math.abs(u) > 2.5) continue;
          const swell = Math.exp(-u * u);
          heights[i] += v.height * fade * swell * Math.cos(u * 2.2);
          if (!v.color) continue;
          const strength = fade * swell * 0.75;
          const k = i * 4;
          tints[k] += v.color.r * strength;
          tints[k + 1] += v.color.g * strength;
          tints[k + 2] += v.color.b * strength;
          tints[k + 3] += strength;
        }
      }
      for (let i = 0; i < n; i++) heights[i] = WAVE.limit * Math.tanh(heights[i] / WAVE.limit);
      const m = tiles.instanceMatrix.array;
      const c = tiles.instanceColor.array;
      for (let i = 0; i < n; i++) {
        const col = i % cols;
        const slopeX = (heights[col < cols - 1 ? i + 1 : i] - heights[col ? i - 1 : i]) / (2 * side);
        const slopeY = (heights[i + cols < n ? i + cols : i] - heights[i >= cols ? i - cols : i]) / (2 * side);
        const long = side / Math.hypot(slopeX, slopeY, 1);
        // 波の坂に沿って傾ける (光の当たり方が変わって、波が見える)
        m.set([side, 0, slopeX * side, 0, 0, side, slopeY * side, 0, -slopeX * long, -slopeY * long, long, 0, xs[i], ys[i], heights[i] - depth, 1], i * 16);

        let color = base;
        if (change) {
          const d = Math.hypot(xs[i] / zoom - change.x, ys[i] / zoom - change.y);
          if (d < change.outer) color = blend.copy(fresh).lerp(base, Math.max(0, (d - change.inner) / (change.outer - change.inner || 1)));
        }
        const k = i * 4;
        const total = tints[k + 3];
        const keep = 1 - Math.min(0.75, total);
        const share = total ? (1 - keep) / total : 0;
        c[i * 3] = color.r * keep + tints[k] * share;
        c[i * 3 + 1] = color.g * keep + tints[k + 1] * share;
        c[i * 3 + 2] = color.b * keep + tints[k + 2] * share;
      }
      tiles.instanceMatrix.needsUpdate = tiles.instanceColor.needsUpdate = true;
      back.position.z = -depth - side * 0.6;
      back.material.color.copy(base);
      if (change) back.material.color.lerp(fresh, Math.min(1, change.inner / far)); // すき間から見える奥の色
      back.material.color.multiplyScalar(0.72);
    },
  };
}
