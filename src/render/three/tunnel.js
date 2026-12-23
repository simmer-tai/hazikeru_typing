// トンネル: 丸い壁のあいだを奥へ進む。打つたびに勢いがつき、光が壁を伝って走る。
import * as THREE from '../../../vendor/three/three.module.js';
import { isCalm, tileShape, waveKind } from './tools.js';
import { noise } from '../styles/tools.js';

const AROUND = 28;    // 1周の板の数
const ROWS = 42;      // 奥行きの板の数
const TWIST = 0.035;  // 1列ごとのねじれ
const LAMPS = 0.06;   // 光ったままの板の割合
const LIGHT = { speed: 4200, width: 330, max: 22 };
/** 走る光の強さ、輪の幅 (板の数。0 なら1周ぜんぶ)、進む勢い */
const KINDS = {
  key: { strength: 0.85, band: 0.9, kick: 170 },
  word: { strength: 0.3, band: 0, kick: 700 },
  group: { strength: 0.9, band: 2, kick: 260 },
  pop: { strength: 0.5, band: 0.7, kick: 30 },
};

/** 壁の板の色。背景の色味のまま、明るさだけ少し変えた2色 (板ごとに、この間のどこかになる) */
function wallTones(color, [a, b]) {
  const { h, s, l } = color.getHSL({}, THREE.SRGBColorSpace);
  const away = l > 0.5 ? -0.5 : 1; // 明るい壁は、差を控えめにする
  a.setHSL(h, s * 0.6, l + away * 0.07, THREE.SRGBColorSpace);
  b.setHSL(h, s * 0.6, l + away * 0.17, THREE.SRGBColorSpace);
}

export function createTunnel(world) {
  const calm = isCalm();
  const glow = new THREE.InstancedBufferAttribute(new Float32Array(AROUND * ROWS), 1);
  const geometry = tileShape(0.05).setAttribute('glow', glow);
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => { // 光る板は、明かりの当たり方によらず明るい
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  const panels = new THREE.InstancedMesh(geometry, material, AROUND * ROWS);
  panels.setColorAt(0, new THREE.Color());
  panels.frustumCulled = false;
  world.add(panels);
  world.background = new THREE.Color();
  world.fog = new THREE.Fog('#000000', 1, 2);

  let [radius, step, middle] = [1, 1, 0];
  let travel = 0;  // 進んだ距離
  let kick = 0;    // 打鍵でついた勢い (px/s)
  let last = null; // 前のコマの時刻と phase
  let turn = 0;    // 次の光が走る角度
  let lights = [];
  const base = new THREE.Color();
  const fresh = new THREE.Color();
  const pair = () => [new THREE.Color(), new THREE.Color()];
  const [tones, freshTones, rowTones] = [pair(), pair(), pair()];
  const color = new THREE.Color();
  const end = new THREE.Color();
  let change = null;
  let tints = [];

  return {
    look: { sun: 1.7, ambient: 1.1, from: [-0.4, 0.8, 1], shadow: false, eye: 0.05, skin: 'metal' },
    resize(w, h, far) {
      middle = h * 0.05;
      radius = Math.hypot(w / 2, h / 2 + middle) * 1.03; // 玉の面で、画面の四隅がちょうど隠れる太さ
      step = (radius * Math.PI * 2) / AROUND;
      Object.assign(world.fog, { near: far + step * 3, far: far + step * (ROWS - 3) });
    },
    paint(c) {
      base.set(c);
      change = null;
    },
    repaint({ color: c, done }) {
      fresh.set(c);
      change = done;
    },
    wave(ring, x, y, { time, palette }) {
      const kind = KINDS[waveKind(ring)];
      if (!kind || calm) return;
      kick = Math.min(2200, kick + kind.kick);
      turn = (turn + 0.381966) % 1; // 黄金角。続けて打っても、光が同じ所に固まらない
      const hex = ring.color ?? (kind.band ? palette.balls[lights.length % palette.balls.length] : palette.ink);
      lights.push({ since: time, at: turn * AROUND, ...kind, color: new THREE.Color(hex) });
      if (lights.length > LIGHT.max) lights.shift();
    },
    update({ time, phase, palette }) {
      const dt = last ? Math.min(0.05, Math.max(0, time - last.time)) : 0;
      if (last && !calm) travel += Math.max(0, phase - last.phase) * 230 + kick * dt;
      kick *= Math.exp(-2.6 * dt);
      last = { time, phase };

      const deep = step * ROWS;
      wallTones(base, tones);
      if (change !== null) wallTones(fresh, freshTones);
      tints = palette.balls.map((c, i) => (tints[i] ?? new THREE.Color()).set(c));
      end.copy(base);
      if (change !== null) end.lerp(fresh, change);
      world.background.copy(end);
      world.fog.color.copy(end);

      const alive = [];
      for (const l of lights) {
        l.front = step * 1.5 - (time - l.since) * LIGHT.speed;
        if (l.front > -deep) alive.push(l);
      }
      lights = alive;

      const m = panels.instanceMatrix.array;
      const c = panels.instanceColor.array;
      const passed = Math.floor(travel / step);
      const slide = travel - passed * step;
      for (let row = 0; row < ROWS; row++) {
        const id = passed + row; // 同じ板は、近づいてきても同じ見た目のまま
        const z = step * 1.5 - row * step + slide;
        // 塗り替えは、奥から手前へ押し寄せる
        const mixed = change === null ? 0 : Math.min(1, Math.max(0, (change * 1.35 - (1 - row / ROWS)) / 0.35));
        rowTones.forEach((c_, i) => c_.lerpColors(tones[i], freshTones[i], mixed));
        const calmer = 0.3 + 0.7 * Math.min(1, row / 9); // 手前は画面を大きく占めるので、光を弱める
        const near = lights.filter((l) => Math.abs(z - l.front) < LIGHT.width * 2.4);
        for (let k = 0; k < AROUND; k++) {
          const i = row * AROUND + k;
          const n = noise(id * 3.17 + k * 41.3);
          const lamp = n < LAMPS;
          let shine = lamp ? 0.7 * calmer : 0;
          if (lamp) color.copy(tints[(id + k) % tints.length]);
          else color.lerpColors(rowTones[0], rowTones[1], n);
          let lift = noise(id * 7.7 + k * 13.1) * 0.12;
          for (const l of near) {
            const u = (z - l.front) / LIGHT.width;
            let power = l.strength * calmer * Math.exp(-u * u);
            if (l.band) {
              const away = Math.abs(((k - l.at + AROUND * 1.5) % AROUND) - AROUND / 2) / l.band;
              power *= Math.exp(-away * away);
            }
            if (power < 0.02) continue;
            color.lerp(l.color, Math.min(1, power));
            shine = Math.max(shine, power * 0.7);
            lift += power * 0.3;
          }
          glow.array[i] = shine;
          const a = ((k + 0.5) / AROUND) * Math.PI * 2 + id * TWIST;
          const [cos, sin] = [Math.cos(a), Math.sin(a)];
          const r = radius * 1.04 - lift * step * 0.45;
          m.set([-sin * step, cos * step, 0, 0, 0, 0, -step, 0, -cos * step, -sin * step, 0, 0, cos * r, sin * r + middle, z, 1], i * 16);
          c[i * 3] = color.r;
          c[i * 3 + 1] = color.g;
          c[i * 3 + 2] = color.b;
        }
      }
      panels.instanceMatrix.needsUpdate = panels.instanceColor.needsUpdate = glow.needsUpdate = true;
    },
  };
}
