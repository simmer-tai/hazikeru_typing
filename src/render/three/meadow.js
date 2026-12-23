// 草原: 打つと風が草をなびかせ、花が増える。全部はじけるころに満開になる。
// 長さは u (高さ720の画面での1px) を単位にして、どの画面でも同じ眺めにする。
import * as THREE from '../../../vendor/three/three.module.js';
import { contrast } from '../../theme/color.js';
import { noise } from '../styles/tools.js';
import { extend, isCalm, waveKind } from './tools.js';

const EYE = -0.17;         // 目の高さ (画面の高さに対して)。地平線がここに来る
const BLADES = 17000;
const FLOWERS = 460;
const TREES = 30;
const CLOUDS = 6;
const MOTES = 80;
const GUSTS = 12;          // 同時に吹く風の数
const GUST_SPEED = 1000;
/** 風の強さと、届く距離 */
const KINDS = {
  key: { strength: 0.75, reach: 420 },
  word: { strength: 1.3, reach: 1100 },
  group: { strength: 1, reach: 600 },
  pop: { strength: 0.35, reach: 220 },
};

/** 草も花も同じ風になびく。root は生えている場所 */
const WIND = `
  uniform float u;
  uniform float clock;
  uniform vec4 gusts[${GUSTS}]; // x, z, 広がった距離, 強さ
  vec2 windAt(vec3 root) {
    vec2 p = root.xz / u;
    vec2 b = vec2(0.1 + sin(p.x * 0.008 + p.y * 0.005 + clock * 1.1) * 0.17 + sin(p.x * 0.023 - clock * 1.7) * 0.07, 0.0);
    for (int i = 0; i < ${GUSTS}; i++) {
      vec2 d = p - gusts[i].xy;
      float r = length(d) + 1.0;
      float q = (r - gusts[i].z) / 130.0;
      b += d / r * gusts[i].w * exp(-q * q);
    }
    return b / max(1.0, length(b) / 1.1); // 寝すぎない
  }`;

/** なめらかに 0 から 1 */
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 地面の高さ (u 単位)。手前は平らで、奥は丘になる */
const hill = (x, z) => smooth(-500, -3600, z) * (70 + 85 * Math.sin(x * 0.0016 + 0.8) + 60 * Math.sin(x * 0.0037 - z * 0.0012) + 40 * Math.sin(z * 0.0021 + 2));

/** 茎と、5枚の花びらと、花の芯。part で塗り分ける (0 茎 / 1 花びら / 2 芯) */
function flowerShape() {
  const parts = [[new THREE.CylinderGeometry(0.018, 0.026, 1, 5, 3, true).translate(0, 0.5, 0), 0]];
  const head = (g) => g.rotateX(-0.45).translate(0, 1, 0.03);
  for (let i = 0; i < 5; i++) parts.push([head(new THREE.SphereGeometry(1, 8, 6).scale(0.115, 0.15, 0.045).translate(0, 0.15, 0).rotateZ((i / 5) * Math.PI * 2)), 1]);
  parts.push([head(new THREE.SphereGeometry(0.085, 8, 6).scale(1, 1, 0.7).translate(0, 0, 0.03)), 2]);
  const lists = { position: [], normal: [], part: [] };
  for (const [g, part] of parts) {
    const flat = g.toNonIndexed();
    lists.position.push(...flat.attributes.position.array);
    lists.normal.push(...flat.attributes.normal.array);
    for (let i = 0; i < flat.attributes.position.count; i++) lists.part.push(part);
  }
  return lists;
}

export function createMeadow(world) {
  const calm = isCalm();
  const wind = {
    u: { value: 1 },
    clock: { value: 0 },
    gusts: { value: Array.from({ length: GUSTS }, () => new THREE.Vector4()) },
  };
  const perPlant = (n, size) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
  const add = (mesh) => {
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  };

  // ---- 空と太陽 ----
  const sky = {
    base: { value: new THREE.Color() }, fresh: { value: new THREE.Color() }, sun: { value: new THREE.Color() },
    haze: { value: new THREE.Color() }, screen: { value: new THREE.Vector2(1, 1) }, wipe: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const backdrop = add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: sky, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vAt; uniform vec2 screen; void main() { vAt = position.xy * screen * 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `varying vec2 vAt;
      uniform vec2 screen; uniform vec3 base, fresh, haze, sun; uniform vec4 wipe; // wipe: 中心 x, y, 内側, 外側
      void main() {
        vec3 c = mix(fresh, base, smoothstep(wipe.z, wipe.w + 0.001, distance(vAt, wipe.xy)));
        c = mix(c, haze, smoothstep(0.42, 0.0, (vAt.y / screen.y - (${EYE.toFixed(2)}))) * 0.85);
        float d = distance(vAt, vec2(screen.x * 0.3, screen.y * -0.02)) / (min(screen.x, screen.y) * 0.075);
        c = mix(c, sun, 0.28 * exp(-max(0.0, d - 1.0) * 1.1));
        c = mix(c, sun, 1.0 - smoothstep(0.985, 1.015, d));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  backdrop.renderOrder = -1;
  world.fog = new THREE.Fog('#ffffff', 1, 2);

  // ---- 地面 ----
  const [COLS, LINES] = [70, 60];
  const land = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, COLS, LINES), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })));
  land.receiveShadow = true;

  // ---- 草 ----
  const blade = new THREE.InstancedBufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.42, 0.4, 0, 0.42, 0.4, 0, -0.28, 0.75, 0, 0.28, 0.75, 0, 0, 1, 0], 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 7 }, () => [0, 1, 0]).flat(), 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  blade.instanceCount = BLADES;
  const bladeRoot = perPlant(BLADES, 3);
  const bladeLook = perPlant(BLADES, 4); // 高さ, 向き, 明るさ, 幅
  blade.setAttribute('root', bladeRoot);
  blade.setAttribute('look', bladeLook);
  const grass = add(new THREE.Mesh(blade, extend(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), wind, [
    ['vertex', 'common', `attribute vec3 root; attribute vec4 look; varying float vTone;${WIND}`],
    ['vertex', 'beginnormal_vertex', 'objectNormal = normalize(vec3(sin(look.y) * 0.3, 1.0, 0.45));'],
    ['vertex', 'begin_vertex', `{
      float k = position.y;
      vec2 b = windAt(root);
      transformed = vec3(position.x * look.w * cos(look.y), k * look.x, position.x * look.w * sin(look.y));
      transformed.xz += b * k * k * look.x;
      transformed.y -= dot(b, b) * k * k * look.x * 0.4;
      transformed += root;
      vTone = look.z * mix(0.66, 1.12, k) + length(b) * k * 0.2; // なびいた所は明るい
    }`],
    ['fragment', 'common', 'varying float vTone;'],
    ['fragment', 'color_fragment', 'diffuseColor.rgb *= vTone;'],
  ])));
  grass.receiveShadow = true;

  // ---- 花 ----
  const shape = flowerShape();
  const flower = new THREE.InstancedBufferGeometry();
  flower.setAttribute('position', new THREE.Float32BufferAttribute(shape.position, 3));
  flower.setAttribute('normal', new THREE.Float32BufferAttribute(shape.normal, 3));
  flower.setAttribute('part', new THREE.Float32BufferAttribute(shape.part, 1));
  flower.instanceCount = FLOWERS;
  const flowerRoot = perPlant(FLOWERS, 3);
  const flowerGrow = perPlant(FLOWERS, 2); // 背の高さ, 向き
  const flowerTint = perPlant(FLOWERS, 3);
  flower.setAttribute('root', flowerRoot);
  flower.setAttribute('grow', flowerGrow);
  flower.setAttribute('tint', flowerTint);
  const paints = { stem: { value: new THREE.Color() }, core: { value: new THREE.Color() } };
  add(new THREE.Mesh(flower, extend(new THREE.MeshLambertMaterial(), { ...wind, ...paints }, [
    ['vertex', 'common', `attribute vec3 root, tint; attribute vec2 grow; attribute float part; uniform vec3 stem, core; varying vec3 vPaint;${WIND}
      mat2 facing(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }`],
    ['vertex', 'beginnormal_vertex', 'objectNormal.xz = facing(grow.y) * objectNormal.xz;'],
    ['vertex', 'begin_vertex', `{
      float k = min(1.0, position.y);
      vec2 b = windAt(root) * 0.55;
      transformed.xz = facing(grow.y) * transformed.xz;
      transformed *= grow.x;
      transformed.xz += b * k * k * grow.x;
      transformed.y -= dot(b, b) * k * k * grow.x * 0.4;
      transformed += root;
      vPaint = part < 0.5 ? stem : part < 1.5 ? tint : core;
    }`],
    ['fragment', 'common', 'varying vec3 vPaint;'],
    ['fragment', 'color_fragment', 'diffuseColor.rgb = vPaint;'],
  ])));
  const plants = Array.from({ length: FLOWERS }, () => ({ size: 0, speed: 0, height: 0 }));

  // ---- 木と雲と、漂う光 ----
  const puffs = (n, material, geometry = new THREE.IcosahedronGeometry(1, 3)) => add(new THREE.InstancedMesh(geometry, material, n));
  const crowns = puffs(TREES * 3, new THREE.MeshLambertMaterial());
  const trunks = puffs(TREES, new THREE.MeshLambertMaterial(), new THREE.CylinderGeometry(0.7, 1, 1, 6).translate(0, 0.5, 0));
  const clouds = puffs(CLOUDS * 5, new THREE.MeshLambertMaterial({ fog: false, emissiveIntensity: 0.28 })); // 下側が灰色に沈まないよう、少し自分で光る
  const dot = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
  const pen = dot.getContext('2d');
  const soft = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, '#ffffffff');
  soft.addColorStop(0.35, '#ffffffcc');
  soft.addColorStop(1, '#ffffff00');
  pen.fillStyle = soft;
  pen.fillRect(0, 0, 32, 32);
  const dust = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MOTES * 3), 3));
  const motes = add(new THREE.Points(dust, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, fog: false })));

  let [w, h, far, u] = [1, 1, 1, 1];
  let last = null;
  let gusts = [];
  let change = null;
  const base = new THREE.Color();
  const fresh = new THREE.Color();
  const paint = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const now = { hex: '', next: '' };

  const floor = () => -h / 2 - 14 * u;
  const ground = (x, z) => floor() + hill(x / u, z / u) * u;
  /** 画面の上で均等に散らばるように、奥行き near-deep (1 が玉の面、小さいほど奥) から場所を選ぶ */
  function scatter(i, near, deep) {
    const s = near + (deep - near) * noise(i + 0.31);
    const z = far - far / s;
    const x = ((noise(i + 0.77) - 0.5) * w * 1.12) / s;
    return [x, ground(x, z), z];
  }

  function place() {
    const at = land.geometry.attributes.position;
    for (let i = 0; i <= LINES; i++) {
      const s = 1.12 - (i / LINES) ** 0.8 * 0.93;
      const z = far - far / s;
      for (let k = 0; k <= COLS; k++) {
        const x = ((k / COLS - 0.5) * w * 1.25) / s;
        at.setXYZ(i * (COLS + 1) + k, x, ground(x, z), z);
      }
    }
    at.needsUpdate = true;
    land.geometry.computeVertexNormals();

    for (let i = 0; i < BLADES; i++) {
      const [x, y, z] = scatter(i, 0.97, 0.3);
      bladeRoot.setXYZ(i, x, y, z);
      bladeLook.setXYZW(i, (34 + noise(i + 0.5) * 34) * u, (noise(i + 0.9) - 0.5) * 1.6, 0.86 + noise(i + 0.13) * 0.26, (5 + noise(i + 0.2) * 4) * u * (1 - z / far / 4));
    }
    for (let i = 0; i < FLOWERS; i++) {
      const [x, y, z] = scatter(i + 50000, 0.93, 0.42);
      flowerRoot.setXYZ(i, x, y, z);
      plants[i].height = (62 + noise(i + 0.6) * 44) * u;
    }
    for (let i = 0; i < TREES; i++) {
      const s = 0.42 - noise(i + 9.1) * 0.18;
      const z = far - far / s;
      const side = i % 2 ? 1 : -1;
      const x = (side * (0.16 + noise(i + 5.3) * 0.4) * w) / s;
      const y = ground(x, z) - 6 * u;
      const size = (52 + noise(i + 2.2) * 44) * u;
      trunks.setMatrixAt(i, matrix.makeScale(size * 0.14, size * 1.3, size * 0.14).setPosition(x, y, z));
      [[0, 1.7, 1], [-0.55, 1.25, 0.72], [0.55, 1.3, 0.68]].forEach(([dx, dy, r], k) => crowns.setMatrixAt(i * 3 + k, matrix.makeScale(size * r, size * r * 0.95, size * r).setPosition(x + dx * size, y + dy * size, z + (k ? size * 0.3 : 0))));
    }
    crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = bladeRoot.needsUpdate = bladeLook.needsUpdate = flowerRoot.needsUpdate = true;
  }

  const isNight = (hex) => contrast(hex, '#ffffff') > 5;
  /** 塗り替えの途中なら、2つの空の色から決めた色を混ぜる */
  const blend = (target, pick) => {
    target.copy(pick(now.hex, base));
    if (change) target.lerp(pick(now.next, fresh), change.done);
    return target;
  };
  const scratch = new THREE.Color();
  const toned = (day, night) => (hex, sky_) => {
    const [c, amount] = isNight(hex) ? night : day;
    return scratch.copy(sky_).lerp(paint.set(c), amount);
  };

  return {
    look: { sun: 2.2, ambient: 1.55, from: [0.45, 0.9, 0.7], eye: EYE, skin: 'matte' },
    resize(width, height, distance) {
      [w, h, far, u] = [width, height, distance, height / 720];
      wind.u.value = u;
      sky.screen.value.set(w, h);
      Object.assign(world.fog, { near: far * 1.9, far: far * 6.2 });
      motes.material.size = 34 * u;
      place();
    },
    paint(color) {
      base.set(now.hex = color);
      change = null;
    },
    repaint(next) {
      fresh.set(now.next = next.color);
      change = next;
    },
    wave(ring, x, y, { time }) {
      const kind = KINDS[waveKind(ring)];
      if (!kind || calm) return;
      gusts.push({ x: (x / u) * 1.2, z: -280, since: time, ...kind });
      if (gusts.length > GUSTS) gusts.shift();
    },
    update({ time, phase, palette, charge }) {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, time - last));
      last = time;
      wind.clock.value = phase * 1.4;
      gusts = gusts.filter((v) => (time - v.since) * GUST_SPEED < v.reach * 2.5);
      wind.gusts.value.forEach((v, i) => {
        const gust = gusts[i];
        if (!gust) return v.set(0, 0, 0, 0);
        const front = (time - gust.since) * GUST_SPEED;
        v.set(gust.x, gust.z, front, gust.strength * Math.exp(-front / gust.reach) * Math.min(1, front / 60));
      });

      // 色。夜は全体の明かりを落とす
      const dim = (hex) => (isNight(hex) ? 0.62 : 1);
      const level = change ? dim(now.hex) + (dim(now.next) - dim(now.hex)) * change.done : dim(now.hex);
      const leaf = scratch.set(palette.balls[0]).multiplyScalar(level);
      const hold = change ? 0.12 : 1; // 塗り替えの間は、草の色もゆっくり移る
      const follow = (material, c) => (material.color.lerp(c, last && dt ? Math.min(1, hold + 0.05) : 1));
      follow(grass.material, leaf);
      land.material.color.copy(grass.material.color).multiplyScalar(0.8);
      paints.stem.value.copy(grass.material.color).multiplyScalar(0.8);
      const accent = palette.balls.slice(1);
      const petals = (accent.length ? accent : palette.balls).map((c) => new THREE.Color(c).multiplyScalar(0.35 + level * 0.65));
      paints.core.value.set('#ffd45c').multiplyScalar(level);
      crowns.material.color.copy(grass.material.color).lerp(paint.set(palette.ink), 0.16);
      trunks.material.color.set('#8a654c').multiplyScalar(level);
      sky.base.value.copy(base);
      sky.fresh.value.copy(change ? fresh : base);
      if (change) sky.wipe.value.set(change.x, change.y, change.inner, change.outer);
      else sky.wipe.value.set(0, 0, 0, 0);
      blend(sky.haze.value, toned(['#ffffff', 0.55], [palette.balls.at(-1), 0.22]));
      blend(sky.sun.value, toned(['#fffbe6', 0.92], ['#fff6d8', 0.85]));
      world.fog.color.copy(sky.haze.value);
      clouds.material.emissive.copy(blend(clouds.material.color, toned(['#ffffff', 0.8], ['#ffffff', 0.1])));

      // 花は、たまった分だけ咲く。ぽんと少し行きすぎてから戻る
      const open = charge * FLOWERS;
      plants.forEach((p, i) => {
        const goal = i < open ? 1 : 0;
        p.speed += ((goal - p.size) * (goal ? 170 : 60) - p.speed * 13) * dt;
        p.size = Math.max(0, p.size + p.speed * dt);
        flowerGrow.setXY(i, p.size * p.height, (noise(i + 0.4) - 0.5) * 1.1);
        const c = petals[i % petals.length];
        flowerTint.setXYZ(i, c.r, c.g, c.b);
      });
      flowerGrow.needsUpdate = flowerTint.needsUpdate = true;

      // 雲はゆっくり流れ、綿毛 (夜は蛍) が漂う
      const back = 0.36; // 雲のある奥行き
      for (let i = 0; i < CLOUDS; i++) {
        const across = ((noise(i + 3.3) + i / CLOUDS + phase * 0.0035) % 1) * 1.5 - 0.75;
        const y = (EYE * h + (0.2 + noise(i + 8.8) * 0.42) * h / 1) / 1;
        const size = (0.6 + noise(i + 1.4) * 0.6) * 30 * u;
        for (let k = 0; k < 5; k++) {
          const r = (size * [1, 1.5, 1.8, 1.3, 0.8][k]) / back;
          matrix.makeScale(r * 1.2, r * 0.8, r).setPosition((across * w + (k - 2) * size * 1.35) / back, EYE * h + (y - EYE * h + r * back * 0.35) / back, far - far / back);
          clouds.setMatrixAt(i * 5 + k, matrix);
        }
      }
      clouds.instanceMatrix.needsUpdate = true;
      const spot = dust.attributes.position;
      for (let i = 0; i < MOTES; i++) {
        const s = 0.95 - noise(i + 6.1) * 0.5;
        const x = (((noise(i + 0.15) + phase * 0.012 * (0.5 + noise(i + 4))) % 1) - 0.5) * w * 1.1;
        const rise = (noise(i + 0.65) + phase * 0.02 * (0.4 + noise(i + 7))) % 1;
        spot.setXYZ(i, x / s + Math.sin(phase + i) * 14 * u, -h * 0.42 + rise * h * 0.6, far - far / s);
      }
      spot.needsUpdate = true;
      motes.material.color.set(isNight(change ? now.next : now.hex) ? palette.balls[1 % palette.balls.length] : '#ffffff');
      motes.material.opacity = 0.85;
    },
  };
}
