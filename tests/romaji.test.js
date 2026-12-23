import test from 'node:test';
import assert from 'node:assert/strict';
import { KanaMatcher, romanize } from '../src/core/romaji.js';
import { WORDS_JA } from '../src/data/words-ja.js';
import { WORDS_EN } from '../src/data/words-en.js';
import { WORDS_EASY } from '../src/data/words-easy.js';

const accepts = (kana, keys) => {
  const m = new KanaMatcher(kana);
  return [...keys].every((k) => !m.done && m.press(k)) && m.done;
};

test('複数の打ち方を受け付ける', () => {
  for (const [kana, ...ways] of [
    ['しゃしん', 'shashin', 'syasin', 'silyasin', 'shixyashin'],
    ['きっぷ', 'kippu', 'kixtupu', 'kiltupu'],
    ['まっちゃ', 'maccha', 'mattya', 'maxtucha'],
    ['さんぽ', 'sanpo', 'sannpo', 'saxnpo'],
    ['こんにゃく', 'konnnyaku', 'koxnnyaku'],
    ['ぜんいん', 'zennin', 'zexnin'],
    ['じぇっとこーすたー', 'jettoko-suta-', 'zyettoco-suta-'],
  ]) for (const w of ways) assert.ok(accepts(kana, w), `${kana} ${w}`);
});

test('間違ったキーは状態を変えない', () => {
  const m = new KanaMatcher('さんあ');
  for (const k of 'san') m.press(k);
  assert.equal(m.press('a'), false);
  assert.equal(m.typed + m.rest, 'sanna');
});

test('全単語が表示どおりに打ち切れる', () => {
  for (const { text, reading } of WORDS_JA) {
    assert.match(reading, /^[ぁ-ゔー]+$/, `${text} のよみ`);
    assert.ok([...text].length <= 11, `${text} は長すぎて字が小さくなる`);
    assert.ok(accepts(reading, romanize(reading)), text);
  }
  for (const { text } of WORDS_EN) assert.match(text, /^[a-z-]+$/);
});

test('重複した単語がない', () => {
  for (const list of [WORDS_JA, WORDS_EN, WORDS_EASY]) assert.equal(new Set(list.map((w) => w.text)).size, list.length);
});

test('「ゆるく」のお題は、短くて打ちにくい字がない', () => {
  for (const { text, reading } of WORDS_EASY) {
    assert.match(text, /^[あ-ん]+$/, text);
    assert.doesNotMatch(text, /[ぁぃぅぇぉっゃゅょゎ]/, text);
    const keys = romanize(reading);
    assert.ok(keys.length <= 10, `${text} は長い`);
    assert.ok(accepts(reading, keys), text);
  }
});
