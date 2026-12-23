// モード・音の切り替えと打鍵数。
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString('ja-JP');

export function createHud({ onMode, onToggle }) {
  const modeButtons = [...document.querySelectorAll('[data-mode]')];
  const toggles = { sfx: $('toggle-sfx'), bgm: $('toggle-bgm') };
  for (const b of modeButtons) b.addEventListener('click', () => onMode(b.dataset.mode));
  for (const [kind, b] of Object.entries(toggles)) b.addEventListener('click', () => onToggle(kind));

  return {
    settings(state) {
      for (const b of modeButtons) b.setAttribute('aria-pressed', b.dataset.mode === state.mode);
      for (const [kind, b] of Object.entries(toggles)) b.setAttribute('aria-pressed', state[kind]);
    },
    counts(session, total) {
      $('stat-session').textContent = fmt(session);
      $('stat-total').textContent = fmt(total);
    },
    speed(v) { $('stat-speed').textContent = v.toFixed(1); },
  };
}
