// 設定と累計打鍵数の保存。使えない環境でもゲームは動く。
const KEY = 'endless-typing/v1';
// themes の中身は src/theme/theme.js が検査して読み込む
const DEFAULTS = { mode: 'ja', sfx: true, bgm: true, total: 0 };

export function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 保存できなくても続行 */ }
}
