// 設定メニューの操作。開いたままでもゲームは打てるので、その場で試せる。
import { contrast } from '../theme/color.js';
import { MOODS } from '../theme/moods.js';
import { activeTheme, createTheme } from '../theme/theme.js';
import { createSound } from '../audio/sound-settings.js';
import { panelHtml, showValue } from './panel-sections.js';

export function createThemePanel({ themes, stage, sound, soundEnabled, onSound, onChange }) {
  const panel = document.getElementById('theme-panel');
  const opener = document.getElementById('open-theme');
  const theme = () => activeTheme(themes);
  const randomPalette = () => MOODS[themes.mood].randomPalette();
  const palette = () => theme().palettes[theme().current];
  let tab = 'color';
  let dim = MOODS[themes.mood].dim; // 雰囲気の一覧で見ているサブタブ (2D / 3D)
  let editing = false; // 「配色を作る・色を変える」を開いているか

  /** 色だけの変化。DOM を作り直さないので、カラーピッカーを開いたまま追従できる */
  function paint() {
    if (tab !== 'color') return;
    panel.querySelectorAll('.palettes button').forEach((b, i) => {
      const p = theme().palettes[i];
      b.style.setProperty('--p-bg', p.bg);
      b.style.setProperty('--p-ink', p.ink);
      b.querySelectorAll('i').forEach((dot, j) => { dot.style.background = p.balls[j]; });
    });
    panel.querySelector('.warn').hidden = contrast(palette().bg, palette().ink) >= 3;
  }
  /** 作り直しても、押していたボタンとスクロール位置は保つ */
  function render() {
    const { act, value } = document.activeElement?.dataset ?? {};
    const hadFocus = panel.contains(document.activeElement);
    const top = panel.scrollTop;
    panel.innerHTML = panelHtml(tab, { mood: themes.mood, dim, theme: theme(), palette: palette(), editing, sound, soundOn: soundEnabled() });
    panel.querySelector('details')?.addEventListener('toggle', (e) => { editing = e.target.open; });
    paint();
    panel.scrollTop = top;
    if (hadFocus && act) {
      const same = [...panel.querySelectorAll(`[data-act="${act}"]:enabled`)];
      (same.find((b) => b.dataset.value === value) ?? same[0] ?? panel.querySelector('[data-act="close"]')).focus({ preventScroll: true });
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    document.body.classList.toggle('theming', open);
    opener.setAttribute('aria-expanded', open);
    opener.setAttribute('aria-pressed', open);
    stage.refresh(); // 開閉でゲームの幅が変わる
    dim = MOODS[themes.mood].dim;
    if (open) render();
    else opener.focus();
  }

  function addPalette(p) {
    theme().palettes.push(p);
    stage.goTo(theme().palettes.length - 1);
  }

  const actions = {
    mood(v) {
      themes.mood = v;
      stage.refresh();
    },
    select: (v) => stage.goTo(Number(v)),
    random: () => addPalette(randomPalette()),
    copy: () => addPalette(structuredClone(palette())),
    delete() {
      theme().palettes.splice(theme().current, 1);
      stage.goTo(Math.min(theme().current, theme().palettes.length - 1));
    },
    'add-ball': () => palette().balls.push(randomPalette().balls[1]),
    'remove-ball': (v) => palette().balls.splice(Number(v), 1),
    shape: (v) => { theme().shape = v; },
    font: (v) => { theme().font = v; stage.refresh(); },
    switch(v) {
      sound.switch = v;
      onSound();
    },
    'reset-sound'() {
      Object.assign(sound, createSound());
      onSound();
    },
    reset(_, button) {
      // 作った配色も消えるので、2回押しで確定
      if (!button.dataset.sure) {
        button.dataset.sure = '1';
        button.textContent = '色・玉・動きが全部戻り、作った配色も消えます。もう一度押すと戻します';
        return false;
      }
      Object.assign(theme(), createTheme(themes.mood));
      stage.refresh();
    },
  };

  panel.addEventListener('click', (e) => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    const { act, value } = button.dataset;
    if (act === 'close') return setOpen(false);
    if (act === 'tab') {
      tab = value;
      render();
      panel.scrollTop = 0;
      return;
    }
    if (act === 'dim') {
      dim = Number(value);
      render();
      return;
    }
    if (actions[act](value, button) === false) return;
    render();
    onChange();
  });

  panel.addEventListener('input', ({ target }) => {
    const { color, ball, slider, sound: key } = target.dataset;
    if (key) {
      sound[key] = Number(target.value);
      target.previousElementSibling.querySelector('output').textContent = showValue(key, sound[key]);
      onChange();
      return;
    }
    if (color) palette()[color] = target.value;
    else if (ball) palette().balls[ball] = target.value;
    else if (slider) {
      theme()[slider] = Number(target.value);
      target.previousElementSibling.querySelector('output').textContent = showValue(slider, theme()[slider]);
    } else if (target.id === 'theme-cycle') theme().cycle = target.checked;
    stage.refresh();
    paint();
    onChange();
  });

  // スライダーを離したら試し聞き
  panel.addEventListener('change', ({ target }) => {
    if (target.dataset.sound) onSound();
  });

  opener.addEventListener('click', () => setOpen(panel.hidden));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) setOpen(false);
  });

  return {
    /** ゲーム側で配色が進んだとき、開いているメニューの表示を合わせる */
    sync() { if (!panel.hidden) render(); },
  };
}
