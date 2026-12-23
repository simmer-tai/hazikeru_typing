// キーの音の設定。どの雰囲気でも共通。WebAudio には触らない。
import { SWITCHES } from './switches.js';

export const SOUND_SLIDERS = {
  click: { label: 'スイッチの音の大きさ', min: 0, max: 2, step: 0.05, value: 1 },
  pitch: { label: 'スイッチの音の高さ', min: 0.5, max: 1.8, step: 0.05, value: 1 },
  room: { label: '部屋の響き', min: 0, max: 1, step: 0.05, value: 0 },
  note: { label: '重なる音階の大きさ', min: 0, max: 1, step: 0.05, value: 0.35 },
};

export const createSound = () => ({
  switch: 'silver',
  ...Object.fromEntries(Object.entries(SOUND_SLIDERS).map(([k, s]) => [k, s.value])),
});

/** 保存データを読み込む。壊れた項目は初期値にする */
export function restoreSound(saved) {
  const sound = createSound();
  if (Object.hasOwn(SWITCHES, saved?.switch)) sound.switch = saved.switch;
  for (const [key, { min, max }] of Object.entries(SOUND_SLIDERS)) {
    if (Number.isFinite(saved?.[key])) sound[key] = Math.min(max, Math.max(min, saved[key]));
  }
  return sound;
}
