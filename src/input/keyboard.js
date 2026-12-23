// 物理キー入力を1文字に正規化する。IME がオンでも e.code から復元する。
function toChar(e) {
  if (/^[a-z0-9-]$/i.test(e.key)) return e.key.toLowerCase();
  if (e.key === 'Process' || e.keyCode === 229) {
    if (/^Key[A-Z]$/.test(e.code)) return e.code[3].toLowerCase();
    if (e.code === 'Minus') return '-';
  }
  return null;
}

export function listenKeyboard(onChar, onRelease) {
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const char = toChar(e);
    if (!char) return;
    e.preventDefault();
    onChar(char);
  });
  addEventListener('keyup', (e) => {
    if (toChar(e)) onRelease();
  });
}
