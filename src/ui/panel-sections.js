// メニューの中身 (HTML)。タブごとに1つの関数。操作は theme-panel.js が受け持つ。
// 色や番号はすべて restoreTheme / restoreSound の検査を通った値なので、そのまま埋め込める。
import { FONTS } from '../theme/fonts.js';
import { MOODS } from '../theme/moods.js';
import { MIX, SHAPES } from '../theme/shapes.js';
import { MAX_BALL_COLORS, MAX_PALETTES, SLIDERS } from '../theme/theme.js';
import { SOUND_SLIDERS } from '../audio/sound-settings.js';
import { SWITCHES } from '../audio/switches.js';

const BASE_COLORS = { bg: '背景', ink: '文字' };
const MIX_PATH = 'M-.95 -.95H-.1V-.1H-.95ZM.55 -.1A.43 .43 0 1 1 .56 -.1ZM-.5 .1L-.05 .95H-.95ZM.1 .1H.95V.95H.1Z';
const shapeIcon = (path) => `<svg viewBox="-1.2 -1.2 2.4 2.4" aria-hidden="true"><path d="${path}"/></svg>`;
const map = (obj, fn) => Object.entries(obj).map(([k, v]) => fn(k, v)).join('');

export const showValue = (key, v) => (key === 'burstAt' ? `${v}打` : `${Math.round(v * 100)}%`);
const slider = (kind, key, s, value) => `<label class="slider"><span>${s.label}<output>${showValue(key, value)}</output></span>
  <input type="range" id="${kind}-${key}" data-${kind}="${key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${value}"></label>`;

const DIMS = { 2: '2D', 3: '3D' };

function color({ mood, dim, theme, palette, editing }) {
  const full = theme.palettes.length >= MAX_PALETTES ? 'disabled' : '';
  return `
  <div class="dims" role="tablist" aria-label="雰囲気の種類">
    ${map(DIMS, (id, label) => `<button role="tab" data-act="dim" data-value="${id}" aria-selected="${Number(id) === dim}" aria-controls="moods">${label}</button>`)}
  </div>
  <div class="moods" id="moods" role="tabpanel" aria-label="${DIMS[dim]}の雰囲気">
    ${map(MOODS, (id, m) => m.dim !== dim ? '' : `<button class="${id}" data-act="mood" data-value="${id}" aria-pressed="${id === mood}"><b>あ</b>${m.label}</button>`)}
  </div>

  <h3>配色</h3>
  <div class="palettes">${theme.palettes.map((p, i) => `
    <button data-act="select" data-value="${i}" aria-label="配色${i + 1}" aria-pressed="${i === theme.current}">
      <span>あ</span><span class="dots">${p.balls.map(() => '<i></i>').join('')}</span>
    </button>`).join('')}
  </div>
  <label class="check"><input type="checkbox" id="theme-cycle" ${theme.cycle ? 'checked' : ''}>全部はじけるたびに次の配色へ</label>

  <details ${editing ? 'open' : ''}>
    <summary>配色を作る・色を変える</summary>
    <div class="row">
      <button data-act="random" ${full}>おまかせで作る</button>
      <button data-act="copy" ${full}>複製</button>
      <button data-act="delete" ${theme.palettes.length < 2 ? 'disabled' : ''}>削除</button>
    </div>
    <h3>背景と文字</h3>
    <div class="colors">
      ${map(BASE_COLORS, (key, label) => `<label class="swatch"><input type="color" id="theme-${key}" data-color="${key}" value="${palette[key]}">${label}</label>`)}
    </div>
    <p class="warn" hidden>背景と文字の色が近く、読みにくくなっています</p>
    <h3>玉の色</h3>
    <div class="colors balls">
      ${palette.balls.map((c, i) => `<div class="swatch">
        <input type="color" id="theme-ball-${i}" data-ball="${i}" value="${c}" aria-label="玉の色${i + 1}">
        ${palette.balls.length > 1 ? `<button class="remove" data-act="remove-ball" data-value="${i}" aria-label="玉の色${i + 1}を外す">×</button>` : ''}
      </div>`).join('')}
      ${palette.balls.length < MAX_BALL_COLORS ? '<button class="add" data-act="add-ball" aria-label="玉の色を足す">+</button>' : ''}
    </div>
  </details>`;
}

const shape = ({ theme }) => `
  <h3>玉の形</h3>
  <div class="choices">
    ${map({ ...SHAPES, [MIX]: { label: 'まぜる', path: MIX_PATH } }, (id, s) => `<button data-act="shape" data-value="${id}" aria-pressed="${id === theme.shape}">${shapeIcon(s.path)}${s.label}</button>`)}
  </div>
  ${slider('slider', 'size', SLIDERS.size, theme.size)}

  <h3>書体</h3>
  <div class="choices fonts">
    ${map(FONTS, (id, f) => `<button data-act="font" data-value="${id}" aria-pressed="${id === theme.font}"><b style='font-family:${f.family};font-weight:${f.weight}'>あAa</b>${f.label}</button>`)}
  </div>`;

const motion = ({ theme }) => map(SLIDERS, (key, s) => (key === 'size' ? '' : slider('slider', key, s, theme[key])));

const sound = ({ sound: s, soundOn }) => `
  ${soundOn ? '' : '<p class="warn">上の「打鍵音」がオフなので鳴りません</p>'}
  <h3>キースイッチ</h3>
  <div class="choices switches">
    ${map(SWITCHES, (id, k) => `<button data-act="switch" data-value="${id}" aria-pressed="${id === s.switch}"><b>${k.label}</b>${k.note}</button>`)}
  </div>
  ${map(SOUND_SLIDERS, (key, range) => slider('sound', key, range, s[key]))}
  <div class="row reset"><button data-act="reset-sound">音を最初の状態に戻す</button></div>`;

const TABS = {
  color: { label: '色', body: color },
  shape: { label: '玉と文字', body: shape },
  motion: { label: '動き', body: motion },
  sound: { label: '音', body: sound },
};

export const panelHtml = (tab, state) => `
  <div class="top">
    <div class="bar"><h2>設定</h2><button data-act="close">閉じる</button></div>
    <div class="tabs" role="tablist" aria-label="設定の種類">
      ${map(TABS, (id, t) => `<button role="tab" data-act="tab" data-value="${id}" aria-selected="${id === tab}" aria-controls="panel-body">${t.label}</button>`)}
    </div>
  </div>
  <div id="panel-body" role="tabpanel" aria-label="${TABS[tab].label}">
    ${TABS[tab].body(state)}
    ${tab === 'sound' ? '' : `<div class="row reset"><button data-act="reset">「${MOODS[state.mood].label}」を最初の状態に戻す</button></div>`}
  </div>`;
