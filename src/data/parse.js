// お題の表 { 種類: '空白・改行区切りの文字列' } を読み込む。
/** カタカナをひらがなにする。ー はそのまま */
const toHiragana = (s) => s.replace(/[ァ-ヴ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const parse = (raw, read) => Object.fromEntries(Object.entries(raw).map(([topic, list]) => [topic, list.trim().split(/\s+/).map(read)]));

/** 「漢字=よみ」か、かなだけ → { text, reading } */
export const parseJa = (raw) => parse(raw, (entry) => {
  const [text, reading = toHiragana(text)] = entry.split('=');
  return { text, reading };
});
export const parseEn = (raw) => parse(raw, (text) => ({ text }));
