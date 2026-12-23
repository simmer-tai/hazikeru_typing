import test from 'node:test';
import assert from 'node:assert/strict';
import { SWITCHES } from '../src/audio/switches.js';
import { SOUND_SLIDERS, createSound, restoreSound } from '../src/audio/sound-settings.js';

test('キーの音の設定がそのまま戻り、壊れた値は初期値か範囲内になる', () => {
  const mine = { ...createSound(), switch: 'topre', pitch: 0.8, room: 0.4 };
  assert.deepEqual(restoreSound(JSON.parse(JSON.stringify(mine))), mine);
  assert.deepEqual(restoreSound(undefined), createSound());
  assert.deepEqual(restoreSound({ switch: 'toString', click: 'x' }), createSound());
  assert.equal(restoreSound({ pitch: 99 }).pitch, SOUND_SLIDERS.pitch.max);
});

test('どのスイッチにも押し込みと戻りの音がある', () => {
  for (const [id, s] of Object.entries(SWITCHES)) {
    for (const layer of [...s.press, ...s.release]) {
      assert.ok((layer.hz || (layer.tone && layer.to)) && layer.gain > 0 && layer.ms > 0, id);
    }
    assert.ok(s.press.length && s.release.length, id);
  }
});
