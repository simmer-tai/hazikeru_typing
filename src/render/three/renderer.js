// 3D の雰囲気すべてで1つだけ使う、描画先の canvas と、玉に映り込む照明。
import * as THREE from '../../../vendor/three/three.module.js';

/** 撮影スタジオのような照明 */
function studio(renderer) {
  const room = new THREE.Scene();
  const glow = (strength) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(strength), side: THREE.DoubleSide });
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), glow(0.42)));
  for (const [x, y, z, w, h, strength] of [[-6, 7, 7, 7, 5, 9], [9, 2, 5, 2, 9, 3.5], [0, -9, 4, 12, 4, 0.9]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(strength));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.03);
  maker.dispose();
  return texture;
}

let shared = null;
export function sharedRenderer() {
  if (shared) return shared;
  const canvas = Object.assign(document.createElement('canvas'), { id: 'stage-3d' });
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('stage').before(canvas);
  const screen = { w: 0, h: 0, dpr: 0 };
  shared = {
    renderer,
    environment: studio(renderer),
    fit(w, h, dpr) {
      if (w === screen.w && h === screen.h && dpr === screen.dpr) return;
      Object.assign(screen, { w, h, dpr });
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h); // 設定メニューを開いて狭くなった分も、表示の大きさをそろえる
    },
  };
  return shared;
}
