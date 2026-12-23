// 全体の雰囲気。描き方は src/render/styles/、音色は src/audio/voices.js、
// dim は 2D か 3D か (設定メニューのサブタブになる)。
// ボタンや文字の装飾は styles/moods.css に、同じ id で用意する。
import { hsl, randomPalette } from './color.js';
import { PALETTES } from './palettes.js';

const neonPalette = () => {
  const h = Math.random() * 360;
  const at = (d) => hsl((h + d) % 360, 1, 0.6);
  return { bg: '#050505', ink: '#ffffff', balls: [at(0), at([40, 130, 180][Math.floor(Math.random() * 3)]), '#ffffff'] };
};

const pick = (...list) => list[Math.floor(Math.random() * list.length)];
const blueprintPalette = () => {
  const h = Math.random() * 360;
  return { bg: hsl(h, 0.65, 0.2), ink: hsl(h, 0.6, 0.96), balls: ['#ffffff', hsl((h + 180) % 360, 0.95, 0.72), hsl((h + 60) % 360, 0.9, 0.7), hsl((h + 290) % 360, 0.9, 0.76)] };
};
const sumiPalette = () => {
  const h = Math.random() * 360;
  const ink = hsl(h, 0.25, 0.1);
  return { bg: hsl(h, 0.35, 0.91), ink, balls: [hsl(pick(8, 25, 150, 215, 340), 0.68, 0.4), ink, hsl(h, 0.1, 0.5), hsl(h, 0.22, 0.74)] };
};
const glassPalette = () => {
  const h = Math.random() * 360;
  const dark = Math.random() < 0.5;
  return { bg: hsl(h, 0.45, dark ? 0.13 : 0.92), ink: hsl(h, 0.45, dark ? 0.96 : 0.17), balls: [0, 80, 170, 255].map((d) => hsl((h + d) % 360, 0.95, 0.68)) };
};
const spacePalette = () => {
  const h = Math.random() * 360;
  return { bg: hsl(h, 0.55, 0.04), ink: hsl(h, 0.6, 0.96), balls: [0, 75, 165, 250].map((d) => hsl((h + d) % 360, 0.85, 0.7)) };
};
const deepPalette = () => {
  const h = 150 + Math.random() * 130; // 緑から紫までの、水らしい色
  return { bg: hsl(h, 0.75, 0.1), ink: hsl(h, 0.8, 0.95), balls: [0, 110, 200, 285].map((d) => hsl((h + d) % 360, 0.9, 0.74)) };
};
const pressPalette = () => {
  const h = Math.random() * 360;
  const ink = hsl(h, 0.3, 0.14);
  return { bg: hsl(20 + Math.random() * 40, 0.45, 0.88), ink, balls: [hsl(h, 0.65, 0.45), ink, hsl((h + 150) % 360, 0.45, 0.4), hsl((h + 60) % 360, 0.7, 0.56)] };
};
const tunnelPalette = () => {
  const h = Math.random() * 360;
  return { bg: hsl(h, 0.6, 0.07), ink: hsl(h, 0.6, 0.97), balls: [hsl((h + 150) % 360, 1, 0.65), hsl((h + 205) % 360, 1, 0.65), hsl((h + 60) % 360, 0.95, 0.68), hsl(h, 0.9, 0.72)] };
};
const meadowPalette = () => {
  const h = 170 + Math.random() * 200; // 空の色
  const night = Math.random() < 0.35;
  const flower = Math.random() * 360;
  return {
    bg: hsl(h % 360, 0.6, night ? 0.2 : 0.84), ink: hsl(h % 360, 0.55, night ? 0.96 : 0.17),
    balls: [hsl(60 + Math.random() * 110, 0.42, night ? 0.4 : 0.54), hsl(flower, 0.9, 0.7), hsl((flower + 60) % 360, 0.95, 0.72), hsl((flower + 210) % 360, 0.75, 0.74)],
  };
};
const ripplePalette = () => {
  const h = Math.random() * 360;
  const dark = Math.random() < 0.4;
  return {
    bg: hsl(h, dark ? 0.42 : 0.6, dark ? 0.24 : 0.86), ink: hsl(h, 0.45, dark ? 0.97 : 0.15),
    balls: [hsl((h + 170) % 360, 0.85, 0.6), hsl((h + 215) % 360, 0.95, 0.66), hsl((h + 120) % 360, 0.55, 0.5), dark ? '#f6f2ea' : hsl(h, 0.45, 0.4)],
  };
};

export const MOODS = {
  pop: { label: 'ポップ', dim: 2, palettes: PALETTES.pop, font: 'round', shape: 'circle', randomPalette },
  neon: { label: 'ネオン', dim: 2, palettes: PALETTES.neon, font: 'tube', shape: 'circle', randomPalette: neonPalette },
  dot: { label: 'ドット', dim: 2, palettes: PALETTES.dot, font: 'dot', shape: 'circle', randomPalette },
  blueprint: { label: 'ブループリント', dim: 2, palettes: PALETTES.blueprint, font: 'code', shape: 'circle', randomPalette: blueprintPalette },
  sumi: { label: '墨と和紙', dim: 2, palettes: PALETTES.sumi, font: 'brush', shape: 'circle', randomPalette: sumiPalette },
  glass: { label: 'ガラス', dim: 2, palettes: PALETTES.glass, font: 'maru', shape: 'circle', randomPalette: glassPalette },
  space: { label: '宇宙', dim: 2, palettes: PALETTES.space, font: 'thin', shape: 'circle', randomPalette: spacePalette },
  deep: { label: '深海', dim: 2, palettes: PALETTES.deep, font: 'maru', shape: 'circle', randomPalette: deepPalette },
  press: { label: '活版印刷', dim: 2, palettes: PALETTES.press, font: 'mincho', shape: 'square', randomPalette: pressPalette },
  ripple: { label: 'さざなみ', dim: 3, palettes: PALETTES.ripple, font: 'round', shape: 'circle', randomPalette: ripplePalette },
  tunnel: { label: 'トンネル', dim: 3, palettes: PALETTES.tunnel, font: 'thin', shape: 'circle', randomPalette: tunnelPalette },
  meadow: { label: '草原', dim: 3, palettes: PALETTES.meadow, font: 'maru', shape: 'circle', randomPalette: meadowPalette },
};
