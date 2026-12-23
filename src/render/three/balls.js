// 立体の玉。形ごとに1度の命令でまとめて描き、文字は表面に焼きつける。
import * as THREE from '../../../vendor/three/three.module.js';
import { SHAPES } from '../../theme/shapes.js';
import { createGlyphs } from './glyphs.js';

const LIMIT = 1200;       // 形ごとに描ける玉の数
const TUMBLE = 0.7;       // 飛び出してから、くるっと1回転するまでの秒数
const LETTER = 1.725;     // 文字の画像1枚が占める大きさ (玉の半径に対して)

/** shapes.js のパスを、厚みのある形にする */
function solid(id) {
  if (id === 'circle') return new THREE.SphereGeometry(1, 32, 20);
  const bevel = 0.24;
  let shape;
  if (id === 'square') {
    shape = new THREE.Shape();
    const [half, round] = [0.88, 0.32];
    for (const [x, y] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      const turn = Math.atan2(y, x) - Math.PI / 4;
      shape.absarc(x * (half - round), y * (half - round), round, turn, turn + Math.PI / 2, false);
    }
  } else {
    const numbers = SHAPES[id].path.match(/-?[\d.]+/g).map(Number);
    const points = [];
    for (let i = 0; i < numbers.length; i += 4) points.push(new THREE.Vector2(numbers[i], -numbers[i + 1])); // 1つおきで十分なめらか
    shape = new THREE.Shape(points.reverse());
  }
  const depth = 0.75;
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 6 }).translate(0, 0, -depth / 2);
}

/** 玉の質感 */
const SKINS = {
  glossy: { roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.62 }, // つやのある樹脂
  metal: { roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.15 }, // 塗装した金属
  matte: { roughness: 0.8, clearcoat: 0, envMapIntensity: 0.6 }, // 粘土
};

function skinned(environment, glyphs, skin) {
  const material = new THREE.MeshPhysicalMaterial({ envMap: environment, ...SKINS[skin] });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.glyphs = { value: glyphs.texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float layer;
        attribute vec3 ink;
        varying vec3 vSpot;
        varying vec3 vInk;
        flat varying float vLayer;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSpot = position;
        vInk = ink;
        vLayer = layer;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform mediump sampler2DArray glyphs;
        varying vec3 vSpot;
        varying vec3 vInk;
        flat varying float vLayer;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          // 裏にも同じ文字があるので、回っているあいだも読める
          vec2 q = vec2(vSpot.x * (vSpot.z < 0.0 ? -1.0 : 1.0), -vSpot.y - 0.06) / ${LETTER.toFixed(3)} + 0.5;
          float written = texture(glyphs, vec3(q, vLayer)).r;
          if (abs(q.x - 0.5) > 0.5 || abs(q.y - 0.5) > 0.5) written = 0.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, vInk, written);
        }`);
  };
  return material;
}

let glyphs = null; // 文字の画像は、どの雰囲気でも同じものを使う

export function createBalls(world, environment, skin) {
  glyphs ??= createGlyphs();
  const material = skinned(environment, glyphs, skin);
  const meshes = {};
  const meshOf = (shape) => (meshes[shape] ??= (() => {
    const geometry = solid(shape);
    const layer = new THREE.InstancedBufferAttribute(new Float32Array(LIMIT), 1);
    const ink = new THREE.InstancedBufferAttribute(new Float32Array(LIMIT * 3), 3);
    geometry.setAttribute('layer', layer);
    geometry.setAttribute('ink', ink);
    const mesh = new THREE.InstancedMesh(geometry, material, LIMIT);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    world.add(mesh);
    return { mesh, layer, ink, count: 0 };
  })());

  const colors = new Map();
  const colorOf = (hex) => {
    if (colors.size > 200) colors.clear();
    if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex));
    return colors.get(hex);
  };
  const matrix = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const pose = new THREE.Quaternion();
  const turn = new THREE.Euler(0, 0, 0, 'ZYX');
  const scale = new THREE.Vector3();
  let largest = 0;

  return {
    /** 前のコマで描いた、いちばん大きい玉の半径 (お題から落ちる途中の玉は除く) */
    reach: 0,
    add({ angle, age, char, colorSeed, extra }, x, y, { r, color, text, shape, font }) {
      const group = meshOf(shape);
      if (group.count >= LIMIT) return;
      const i = group.count++;
      if (!extra) largest = Math.max(largest, r);
      const spin = Math.max(0, 1 - age / TUMBLE) ** 2 * Math.PI * 2;
      turn.set(colorSeed % 2 ? spin : 0, colorSeed % 2 ? 0 : spin, -angle);
      group.mesh.setMatrixAt(i, matrix.compose(place.set(x, y, 0), pose.setFromEuler(turn), scale.setScalar(r)));
      group.mesh.setColorAt(i, colorOf(color));
      group.layer.setX(i, glyphs.layerOf(char, font));
      const ink = colorOf(text);
      group.ink.setXYZ(i, ink.r, ink.g, ink.b);
    },
    flush() {
      for (const group of Object.values(meshes)) {
        const { mesh, layer, ink } = group;
        mesh.count = group.count;
        mesh.visible = group.count > 0;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = layer.needsUpdate = ink.needsUpdate = true;
        group.count = 0;
      }
      this.reach = largest;
      largest = 0;
    },
  };
}
