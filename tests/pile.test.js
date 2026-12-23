import test from 'node:test';
import assert from 'node:assert/strict';
import { Pile } from '../src/render/pile.js';

test('お題の玉は大きいまま現れ、縮みながら落ちて、ふつうの玉として積もる', () => {
  const pile = new Pile();
  pile.resize(1000, 700, 110, 1);
  pile.add({ x: 500, y: 300 }, 0, -300, 50);
  const [ball] = pile.balls;
  assert.equal(ball.r, 50);
  for (let i = 0; i < 240; i++) pile.update(1 / 60);
  assert.equal(ball.r, pile.radius * ball.scale);
  assert.ok(Math.abs(ball.y - (700 - ball.r)) < 1);
});
