import test from 'node:test';
import assert from 'node:assert/strict';
import { Chain, findGroup } from '../src/render/chain.js';

const ball = (x, colorSeed, age = 1) => ({ x, y: 0, r: 10, colorSeed, age });
const row = (...seeds) => seeds.map((s, i) => ball(i * 20, s));
const COLORS = ['#ff0000', '#00ff00', '#0000ff', '#ffffff']; // 4色なら4個で成立

test('同じ色がつながったときだけ組になる', () => {
  const find = (balls) => findGroup(balls, (b) => b.colorSeed, 4)?.length ?? 0;
  assert.equal(find(row(0, 0, 0, 0)), 4);
  assert.equal(find(row(1, 0, 0, 0, 0, 0, 1)), 5);
  assert.equal(find(row(0, 0, 1, 0, 0)), 0);
  assert.equal(find([...row(0, 0, 0), ball(100, 0)]), 0);
  assert.equal(find([...row(0, 0, 0), ball(60, 0, 0.1)]), 0, '飛んでいる最中の玉は数えない');
});

test('続けてはじけると連鎖が伸び、間があくと1に戻る', () => {
  const chain = new Chain();
  const next = (balls) => {
    for (let i = 0; i < 60; i++) {
      const hit = chain.update(1 / 60, balls, COLORS);
      if (hit) return hit.combo;
    }
    return null;
  };
  assert.equal(next(row(0, 0, 0, 0)), 1);
  assert.equal(next(row(1, 1, 1, 1)), 2);
  assert.equal(next([]), null);
  assert.equal(next([]), null);
  assert.equal(next(row(2, 2, 2, 2)), 1);
});

test('1色だけの配色では連鎖しない', () => {
  const chain = new Chain();
  for (let i = 0; i < 120; i++) assert.equal(chain.update(1 / 60, row(0, 1, 2, 3, 4, 5), ['#ff0000', '#ff0000']), null);
});
