import test from 'node:test';
import assert from 'node:assert/strict';
import { activeTheme, createTheme, restoreThemes } from '../src/theme/theme.js';
import { MOODS } from '../src/theme/moods.js';
import { RETIRED } from '../src/theme/palettes.js';
import { VOICES } from '../src/audio/voices.js';
import { contrast } from '../src/theme/color.js';

const initial = restoreThemes(undefined);

test('保存したテーマが雰囲気ごとにそのまま戻る', () => {
  const t = restoreThemes(undefined);
  t.mood = 'dot';
  Object.assign(t.sets.neon, { current: 2, cycle: false, shape: 'mix', font: 'dela', size: 1.2 });
  t.sets.pop.palettes.push(MOODS.pop.randomPalette());
  assert.deepEqual(restoreThemes(JSON.parse(JSON.stringify(t))), t);
  assert.equal(activeTheme(t), t.sets.dot);
});

test('雰囲気が1つだったころの保存はポップに引き継ぐ', () => {
  const old = { ...createTheme('pop'), shape: 'star', current: 3 };
  assert.deepEqual(restoreThemes({ sets: { pop: old } }).sets.pop, old);
});

test('壊れた値は初期値になる', () => {
  const broken = { palettes: [{ bg: 'red' }], current: 99, shape: 'toString', font: null, size: 'x' };
  assert.deepEqual(restoreThemes({ mood: 'toString', sets: { pop: broken, neon: 3 } }), initial);
});

test('どの雰囲気にも音色があり、配色は文字が読める', () => {
  for (const [id, mood] of Object.entries(MOODS)) {
    assert.ok(VOICES[id], id);
    for (const p of [...mood.palettes, ...Array.from({ length: 200 }, () => mood.randomPalette())]) {
      assert.match(p.bg + p.ink + p.balls.join(''), /^(#[0-9a-f]{6})+$/);
      assert.ok(contrast(p.bg, p.ink) >= 4, id + JSON.stringify(p));
    }
  }
});

test('以前のネオンの配色は新しいものに替わり、自作の配色は残る', () => {
  const mine = { bg: '#101010', ink: '#ffffff', balls: ['#ff0000'] };
  const { neon } = restoreThemes({ sets: { neon: { palettes: [RETIRED.neon[1], mine] } } }).sets;
  assert.deepEqual(neon.palettes, [MOODS.neon.palettes[1], mine]);
});
