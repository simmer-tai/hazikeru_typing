// 3D の雰囲気の舞台: カメラと光と玉。背景の景色だけを、雰囲気ごとの SETS が受け持つ。
// 1コマのあいだ stage.js から受け取ったものをためて、最後にまとめて描く。
// 座標は、画面の1px = 3Dの1。原点は画面の中央で、玉は z = 0 の面を動く (お題の文字とぴったり重なる)。
//
// 景色は { look, resize, paint, repaint, wave, update } を返す:
//   look     光と玉の質感、目の高さ (下の LOOK を上書きする)
//   resize(w, h, far)       画面の大きさが変わった。far はカメラから z = 0 までの距離
//   paint(color)            背景の色
//   repaint({ x, y, color, outer, inner, done })  塗り替えの途中。done は 0 から 1
//   wave(ring, x, y, scene) 輪 (effects.js の rings) が新しく出た。種類は waveKind で見分ける
//   update(scene, reach)    描く直前。reach はいちばん大きい玉の半径
import * as THREE from '../../../vendor/three/three.module.js';
import { createBalls } from './balls.js';
import { createBits } from './bits.js';
import { createMeadow } from './meadow.js';
import { sharedRenderer } from './renderer.js';
import { createTunnel } from './tunnel.js';
import { createWall } from './wall.js';

const SETS = { ripple: createWall, tunnel: createTunnel, meadow: createMeadow };
const LOOK = { sun: 2.3, ambient: 1.35, from: [-0.5, 0.75, 1], shadow: true, eye: 0, skin: 'glossy' };
const FOV = 28;
const MAX_DPR = 1.5; // これ以上細かくしても、重くなるだけで見分けがつかない

export function createView(id) {
  const { renderer, environment, fit } = sharedRenderer();
  const world = new THREE.Scene();
  const set = SETS[id](world);
  const look = { ...LOOK, ...set.look };
  const camera = new THREE.PerspectiveCamera(FOV);
  const from = new THREE.Vector3(...look.from).normalize();
  const sun = new THREE.DirectionalLight('#ffffff', look.sun);
  sun.castShadow = look.shadow;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 2;
  world.add(sun, sun.target, new THREE.AmbientLight('#ffffff', look.ambient));
  const balls = createBalls(world, environment, look.skin);
  const bits = createBits(world);
  const size = { w: 0, h: 0, far: 0 };
  let seen = new WeakSet();

  function resize(w, h) {
    if (w === size.w && h === size.h) return;
    const far = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // この距離なら z = 0 で 1px = 1
    Object.assign(size, { w, h, far });
    Object.assign(camera, { aspect: w / h, near: far * 0.3, far: far * 8 });
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = -2 * look.eye; // 目の高さを変えても、z = 0 の面は動かさない
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const reach = Math.hypot(w, h) * 0.6;
    sun.position.copy(from).multiplyScalar(reach * 1.5);
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 3 });
    sun.shadow.camera.updateProjectionMatrix();
    set.resize(w, h, far);
  }

  const at = (x, y) => [x - size.w / 2, size.h / 2 - y];
  return {
    begin({ w, h }, scale, ox, oy) {
      fit(w, h, Math.min(scale, MAX_DPR));
      resize(w, h);
      camera.position.set(-ox, look.eye * h + oy, size.far); // 画面のゆれ
    },
    fill(_, color) { set.paint(color); },
    wipe(_, { x, y, color, size: full }, outer, inner) {
      const [cx, cy] = at(x, y);
      set.repaint({ x: cx, y: cy, color, outer, inner, done: Math.min(1, inner / full) });
    },
    ring(scene, ring) {
      if (seen.has(ring)) return;
      seen.add(ring);
      set.wave(ring, ...at(ring.x, ring.y), scene);
    },
    ball(_, b, style) { balls.add(b, ...at(b.x, b.y), style); },
    /** 尾は、だんだん小さくなる玉の列 */
    trail(_, { x, y }, { dx, dy, r, color }) {
      for (let i = 1; i <= 4; i++) bits.dot(...at(x - dx * i * 0.36, y - dy * i * 0.36), -r * 0.3, r * (0.62 - i * 0.12), color);
    },
    link(_, a, b, color, width) { bits.line(...at(a.x, a.y), ...at(b.x, b.y), a.r, width * 0.6, color); },
    /** 花が開くように、細い花びらが外へ抜ける */
    blast(_, { x, y, turn, colors }, radius, hole) {
      const n = 14;
      const [cx, cy] = at(x, y);
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * Math.PI * 2;
        const far = radius * (i % 2 ? 0.72 : 1);
        const near = far * (0.3 + 0.7 * hole);
        bits.line(cx + Math.cos(a) * near, cy + Math.sin(a) * near, cx + Math.cos(a) * far, cy + Math.sin(a) * far, 30, radius * 0.05 * (1 - hole) + 0.5, colors[i % colors.length]);
      }
    },
    bit(_, p) { bits.fly(p, ...at(p.x, p.y)); },
    end(scene) {
      set.update(scene, balls.reach);
      balls.flush();
      bits.flush();
      renderer.render(world, camera);
    },
  };
}
