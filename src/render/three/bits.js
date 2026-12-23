// 飛び散る粒と、伸びた光の筋。小さな玉と小さな板を、引き伸ばして使い回す。
import * as THREE from '../../../vendor/three/three.module.js';

const LIMIT = 2600;

export function createBits(world) {
  const pool = (geometry) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.4 }), LIMIT);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    world.add(mesh);
    return { mesh, count: 0 };
  };
  const beads = pool(new THREE.SphereGeometry(1, 10, 8));
  const chips = pool(new THREE.BoxGeometry(2, 1.3, 0.3));

  const color = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const pose = new THREE.Quaternion();
  const turn = new THREE.Euler();
  const scale = new THREE.Vector3();
  function put(group, x, y, z, rx, ry, rz, sx, sy, sz, hex) {
    if (group.count >= LIMIT) return;
    group.mesh.setMatrixAt(group.count, matrix.compose(place.set(x, y, z), pose.setFromEuler(turn.set(rx, ry, rz)), scale.set(sx, sy, sz)));
    group.mesh.setColorAt(group.count++, color.set(hex));
  }

  return {
    dot(x, y, z, r, hex) { put(beads, x, y, z, 0, 0, 0, r, r, r, hex); },
    line(x1, y1, x2, y2, z, width, hex) {
      put(beads, (x1 + x2) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(y2 - y1, x2 - x1), Math.max(0.1, Math.hypot(x2 - x1, y2 - y1) / 2), width, width, hex);
    },
    /** effects.js の粒。手前へも飛んでくる */
    fly(p, x, y) {
      p.toward ??= Math.random() * 260 - 20;
      const z = p.toward * p.t;
      const r = p.r * Math.min(1, (1 - p.t) * 2.5) * 0.9;
      if (p.kind === 'confetti') put(chips, x, y, z, p.angle * 1.7, p.angle, p.angle * 0.6, r, r, r, p.color);
      else if (p.kind === 'spark') put(beads, x, y, z, 0, 0, Math.atan2(-p.vy, p.vx), r + Math.hypot(p.vx, p.vy) * 0.018, r, r, p.color);
      else put(beads, x, y, z, 0, 0, 0, r, r, r, p.color);
    },
    flush() {
      for (const group of [beads, chips]) {
        group.mesh.count = group.count;
        group.mesh.visible = group.count > 0;
        group.mesh.instanceMatrix.needsUpdate = group.mesh.instanceColor.needsUpdate = true;
        group.count = 0;
      }
    },
  };
}
