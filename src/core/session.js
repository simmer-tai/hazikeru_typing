// お題の進行。描画も音も知らない純粋なロジック。
import { KanaMatcher } from './romaji.js';
import { CONFIG } from '../config.js';
import { WORDS_JA } from '../data/words-ja.js';
import { WORDS_EN } from '../data/words-en.js';
import { WORDS_EASY } from '../data/words-easy.js';

class PlainMatcher {
  constructor(text) { this.typed = ''; this.rest = text; }
  get done() { return !this.rest; }
  press(key) {
    if (this.rest[0] !== key) return false;
    this.typed += key;
    this.rest = this.rest.slice(1);
    return true;
  }
}

/** 全部出し切るまで同じ単語が出ないランダム。 */
function createBag(items) {
  let bag = [];
  let last;
  return () => {
    if (!bag.length) {
      bag = [...items];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag.at(-1) === last) bag.reverse();
    }
    return (last = bag.pop());
  };
}


class WordSession {
  constructor(draw, createMatcher) {
    this.draw = draw;
    this.createMatcher = createMatcher;
    this.upcoming = this.draw();
    this.swallowN = false;
    this.advance();
  }
  advance() {
    this.word = this.upcoming;
    this.upcoming = this.draw();
    this.matcher = this.createMatcher(this.word);
  }
  /** @returns {{type:'hit'|'miss'|'ignore', char:string, progress?:number, completed?:boolean}} */
  press(key) {
    const { matcher } = this;
    const swallow = this.swallowN && key === 'n';
    this.swallowN = false;
    if (!matcher.press(key)) return { type: swallow ? 'ignore' : 'miss', char: key };
    const { typed, rest, done } = matcher;
    if (done) {
      // 語末の「ん」は n 1つで確定する。癖で nn と打っても失敗扱いにしない
      this.swallowN = /[^n]n$/.test(typed) && this.word.reading?.endsWith('ん');
      this.advance();
    }
    return { type: 'hit', char: key, completed: done, progress: typed.length / (typed.length + rest.length) };
  }
  get view() {
    return {
      text: this.word.text,
      reading: this.word.reading ?? '',
      typed: this.matcher.typed,
      rest: this.matcher.rest,
      next: this.upcoming.text,
    };
  }
}

/** どのキーを打っても正解になるモード。 */
class FreeSession {
  count = 0;
  char = '';
  press(key) {
    this.char = key;
    const n = CONFIG.freeWordLength;
    const step = (this.count++ % n) + 1;
    return { type: 'hit', char: key, completed: step === n, progress: step / n };
  }
  get view() {
    return { free: true, text: this.char.toUpperCase(), next: this.char ? '' : 'どのキーでも、好きなだけ' };
  }
}

/** モードごとの始め方 */
export const MODES = {
  ja: () => new WordSession(createBag(WORDS_JA), (w) => new KanaMatcher(w.reading)),
  en: () => new WordSession(createBag(WORDS_EN), (w) => new PlainMatcher(w.text)),
  easy: () => new WordSession(createBag(WORDS_EASY), (w) => new KanaMatcher(w.reading)),
  free: () => new FreeSession(),
};
