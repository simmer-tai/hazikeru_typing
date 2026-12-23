// 中央のお題表示 (DOM)。
const $ = (id) => document.getElementById(id);
const el = { root: $('word'), reading: $('reading'), text: $('text'), keys: $('keys'), next: $('next') };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 全角は1、半角は約0.62文字ぶんの幅として数える
const widthOf = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 0.66 : 1), 0);
const center = (node) => {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// 英語はお題と打つ文字が同じなので、keys だけを大きく見せる
const hero = () => (el.root.classList.contains('plain') ? el.keys : el.text);

export const wordView = {
  render(view) {
    el.root.classList.toggle('free', !!view.free);
    el.root.classList.toggle('plain', !view.free && !view.reading);
    el.text.textContent = view.text;
    el.reading.textContent = view.reading === view.text ? '' : view.reading ?? '';
    el.next.textContent = view.free ? view.next : `つぎ  ${view.next}`;
    el.text.style.setProperty('--text-len', Math.max(2, widthOf(view.text)));
    const typed = view.typed ?? '';
    const all = typed + (view.rest ?? '');
    el.keys.style.setProperty('--key-len', Math.max(4, all.length));
    el.keys.replaceChildren(...[...all].map((c, i) => {
      const s = document.createElement('span');
      s.textContent = c;
      if (i < typed.length) s.className = 'done';
      else if (i === typed.length) s.className = 'now';
      return s;
    }));
  },
  /** 次に打つ文字の画面座標 (玉の出どころ) */
  cursor() { return center(el.keys.querySelector('.now') ?? el.text); },
  center() { return center(hero()); },
  /** お題の1文字ごとの位置と大きさ。次のお題に書き換える前に呼ぶ */
  letters() {
    const node = hero();
    const size = parseFloat(getComputedStyle(node).fontSize);
    const range = document.createRange();
    const letters = [];
    for (const { firstChild } of node === el.keys ? el.keys.children : [node]) {
      let at = 0;
      for (const char of firstChild?.data ?? '') {
        range.setStart(firstChild, at);
        range.setEnd(firstChild, (at += char.length));
        const { left, top, width, height } = range.getBoundingClientRect();
        if (char.trim()) letters.push({ char, x: left + width / 2, y: top + height / 2, r: Math.min(size * 0.48, Math.max(size * 0.28, width * 0.54)) });
      }
    }
    return letters;
  },
  bump(strong) {
    if (calm) return;
    const from = strong ? 'scale(1.16)' : 'scale(1.035)';
    hero().animate([{ transform: from }, { transform: 'none' }], { duration: strong ? 320 : 110, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  },
  nudge() {
    if (calm) return;
    el.keys.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 90 });
  },
};
