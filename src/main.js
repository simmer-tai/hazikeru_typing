// 各モジュールをつなぐだけの場所。ゲームの流れはここを読めば分かる。
import { MODES } from './core/session.js';
import { Flow } from './core/flow.js';
import { load, save } from './core/storage.js';
import { listenKeyboard } from './input/keyboard.js';
import { AudioEngine } from './audio/engine.js';
import { Sfx } from './audio/sfx.js';
import { Music } from './audio/music.js';
import { Stage } from './render/stage.js';
import { wordView } from './render/word-view.js';
import { createHud } from './ui/hud.js';
import { createThemePanel } from './ui/theme-panel.js';
import { restoreThemes } from './theme/theme.js';
import { VOICES } from './audio/voices.js';
import { restoreSound } from './audio/sound-settings.js';

const state = load();
if (!Object.hasOwn(MODES, state.mode)) state.mode = 'ja';
// state.theme は雰囲気が1つだったころの保存形式。ポップとして引き継ぐ
const themes = (state.themes = restoreThemes(state.themes ?? { sets: { pop: state.theme } }));
delete state.theme;
const sound = (state.sound = restoreSound(state.sound));
const flow = new Flow();
const engine = new AudioEngine();
const sfx = new Sfx(engine, sound);
const music = new Music(engine);
const stage = new Stage(document.getElementById('stage'), themes, {
  pop: (ratio) => sfx.pop(ratio),
  chain(e) {
    sfx.chain(e.combo);
  },
  finale: () => {
    sfx.finale();
    themePanel.sync();
    save(state);
  },
});
let session = MODES[state.mode]();
let count = 0;

const hud = createHud({
  onMode(mode) {
    state.mode = mode;
    session = MODES[mode]();
    wordView.render(session.view);
    hud.settings(state);
    save(state);
  },
  onToggle(kind) {
    state[kind] = !state[kind];
    engine.setEnabled(kind, state[kind]);
    hud.settings(state);
    themePanel.sync();
    save(state);
  },
});

const applyVoice = () => { engine.voice = VOICES[themes.mood]; };
applyVoice();
const themePanel = createThemePanel({
  themes,
  stage,
  sound,
  soundEnabled: () => state.sfx,
  /** 選んだ音をその場で試し聞きする */
  onSound() {
    engine.unlock();
    sfx.press();
    setTimeout(() => sfx.release(), 90);
  },
  onChange() {
    applyVoice();
    save(state);
  },
});

function press(char, at) {
  engine.unlock();
  music.start();
  const origin = at ?? wordView.cursor();
  const result = session.press(char);
  if (result.type === 'ignore') return;
  if (result.type === 'miss') {
    sfx.miss();
    wordView.nudge();
    return;
  }

  if (result.completed && state.mode !== 'free') stage.dropLetters(wordView.letters());
  flow.hit(performance.now() / 1000);
  stage.launch(char, origin);
  sfx.key(result.progress);
  wordView.render(session.view);
  wordView.bump(result.completed);
  if (result.completed) {
    sfx.word();
    stage.impact(wordView.center());
  }
  count++;
  state.total++;
  hud.counts(count, state.total);
  save(state);
}

listenKeyboard((char) => press(char), () => sfx.release());
// 「なんでも」モードは画面タップでも遊べる
stage.canvas.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'free') return;
  press('abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)], { x: e.clientX, y: e.clientY });
});

let last = performance.now();
let speedShownAt = 0;
function frame(ms) {
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000));
  last = ms;
  const now = performance.now() / 1000;
  flow.update(now, dt);
  music.flow = stage.flow = flow.level;
  stage.update(dt);
  stage.draw();
  if (ms - speedShownAt > 200) {
    speedShownAt = ms;
    hud.speed(flow.speed(now));
  }
  requestAnimationFrame(frame);
}

engine.setEnabled('sfx', state.sfx);
engine.setEnabled('bgm', state.bgm);
hud.settings(state);
hud.counts(count, state.total);
wordView.render(session.view);
requestAnimationFrame(frame);
