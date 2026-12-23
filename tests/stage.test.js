// 画面なしで描画の流れを最後まで回す。Canvas は、本物が例外を出す値を渡したら失敗する代用品。
import test from 'node:test';
import assert from 'node:assert/strict';

const gradient = () => ({
  addColorStop(at, color) {
    assert.ok(at >= 0 && at <= 1, `色の位置が範囲外: ${at}`);
    assert.match(color, /^#([0-9a-f]{6}|[0-9a-f]{8})$/i);
  },
});
const createContext = () => new Proxy({}, {
  get(target, key) {
    if (key in target) return target[key];
    if (key === 'arc') return (x, y, r) => assert.ok(r >= 0, `半径が負: ${r}`);
    if (key === 'isPointInPath') return (_, x, y) => x * x + y * y < 1;
    if (key === 'createLinearGradient') return (...a) => (assert.ok(a.every(Number.isFinite)), gradient());
    if (key === 'createRadialGradient') return (...a) => (assert.ok(a.every(Number.isFinite) && a[2] >= 0 && a[5] >= 0), gradient());
    return () => ({});
  },
});
const createCanvas = () => ({ clientWidth: 1100, clientHeight: 760, getContext: createContext });
globalThis.Path2D = class { addPath() {} moveTo() {} lineTo() {} rect() {} };
globalThis.DOMMatrix = class {};
globalThis.ResizeObserver = class { observe() {} };
globalThis.devicePixelRatio = 1;
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { createElement: createCanvas, documentElement: { dataset: {}, style: { setProperty() {} } } };

const { Stage } = await import('../src/render/stage.js');
const { restoreThemes } = await import('../src/theme/theme.js');
const { MOODS } = await import('../src/theme/moods.js');

for (const mood of Object.keys(MOODS)) {
  test(`${mood}: 玉がたまる → 全部はじける → 次の配色になる`, () => {
    const themes = restoreThemes({ mood });
    let finished = 0;
    const stage = new Stage(createCanvas(), themes, { pop() {}, chain() {}, finale() { finished++; } });
    const run = (frames) => { for (let i = 0; i < frames; i++) { stage.update(1 / 60); stage.draw(); } };
    for (let i = 0; i < 110; i++) {
      stage.launch('a', { x: 550, y: 300 });
      if (i % 8 === 7) {
        stage.impact({ x: 550, y: 300 });
        stage.dropLetters([...'玉Aー'].map((char, k) => ({ char, x: 450 + k * 100, y: 300, r: 48 })));
      }
      run(2);
    }
    run(170);
    assert.equal(finished, 1);
    assert.equal(themes.sets[mood].current, 1);
    assert.equal(stage.pile.balls.length, 0);
    assert.equal(stage.wipe, null);
    assert.equal(stage.bg, themes.sets[mood].palettes[1].bg);
  });
}
