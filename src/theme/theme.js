// テーマのデータ。themes = { mood: 選んでいる雰囲気, sets: { 雰囲気ごとのテーマ } }。
// 1つのオブジェクトを書き換えながら、描画・音・メニューで共有する。
import { MOODS } from './moods.js';
import { RETIRED } from './palettes.js';
import { FONTS } from './fonts.js';
import { MIX, SHAPES } from './shapes.js';

export const MAX_BALL_COLORS = 6;
export const MAX_PALETTES = 24;

/** スライダーで変えられる項目。メニューはこの表から作られる */
export const SLIDERS = {
  size: { label: '玉の大きさ', min: 0.6, max: 1.3, step: 0.05, value: 1 },
  burstAt: { label: '全部はじけるまでの打数', min: 10, max: 500, step: 10, value: 110 },
  launch: { label: '飛び出す勢い', min: 0.1, max: 4, step: 0.1, value: 1 },
  shake: { label: '画面のゆれ', min: 0, max: 3, step: 0.25, value: 1 },
};

export const createTheme = (mood) => ({
  palettes: structuredClone(MOODS[mood].palettes),
  current: 0,
  cycle: true, // 全部はじけたら次の配色へ進む
  shape: MOODS[mood].shape,
  font: MOODS[mood].font,
  ...Object.fromEntries(Object.entries(SLIDERS).map(([k, s]) => [k, s.value])),
});

const isColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const isPalette = (p) => isColor(p?.bg) && isColor(p.ink) && Array.isArray(p.balls) && p.balls.length > 0 && p.balls.every(isColor);

const same = (a, b) => JSON.stringify([a.bg, a.ink, a.balls]) === JSON.stringify([b.bg, b.ink, b.balls]);
function renew(mood, palette) {
  const i = RETIRED[mood]?.findIndex((old) => same(old, palette)) ?? -1;
  return i < 0 ? palette : MOODS[mood].palettes[i];
}

/** 保存データを読み込む。壊れた項目や知らない値は初期値にする */
function restoreTheme(mood, saved) {
  const theme = createTheme(mood);
  if (!saved || typeof saved !== 'object') return theme;
  const palettes = Array.isArray(saved.palettes) ? saved.palettes.filter(isPalette) : [];
  if (palettes.length) {
    theme.palettes = palettes.slice(0, MAX_PALETTES).map((p) => renew(mood, p)).map(({ bg, ink, balls }) => ({ bg, ink, balls: balls.slice(0, MAX_BALL_COLORS) }));
  }
  if (Number.isInteger(saved.current) && theme.palettes[saved.current]) theme.current = saved.current;
  if (typeof saved.cycle === 'boolean') theme.cycle = saved.cycle;
  if (Object.hasOwn(SHAPES, saved.shape) || saved.shape === MIX) theme.shape = saved.shape;
  if (Object.hasOwn(FONTS, saved.font)) theme.font = saved.font;
  for (const [key, { min, max }] of Object.entries(SLIDERS)) {
    if (Number.isFinite(saved[key])) theme[key] = Math.min(max, Math.max(min, saved[key]));
  }
  return theme;
}

export function restoreThemes(saved) {
  return {
    mood: Object.hasOwn(MOODS, saved?.mood) ? saved.mood : 'pop',
    sets: Object.fromEntries(Object.keys(MOODS).map((id) => [id, restoreTheme(id, saved?.sets?.[id])])),
  };
}

export const activeTheme = (themes) => themes.sets[themes.mood];
