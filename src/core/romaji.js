// かな → ローマ字の入力判定。si/shi、nn/n、っ の重ね打ちなど複数の打ち方を受け付ける。
// 各かなの先頭が画面に表示される標準の綴り。
const TABLE = {};
const add = (src) => src.trim().split(/\s+/).forEach((e) => {
  const [kana, romas] = e.split('=');
  TABLE[kana] = romas.split(',');
});

add(`
あ=a い=i,yi う=u,wu,whu え=e お=o
か=ka,ca き=ki く=ku,cu,qu け=ke こ=ko,co
さ=sa し=shi,si,ci す=su せ=se,ce そ=so
た=ta ち=chi,ti つ=tsu,tu て=te と=to
な=na に=ni ぬ=nu ね=ne の=no
は=ha ひ=hi ふ=fu,hu へ=he ほ=ho
ま=ma み=mi む=mu め=me も=mo
や=ya ゆ=yu よ=yo
ら=ra り=ri る=ru れ=re ろ=ro
わ=wa を=wo
が=ga ぎ=gi ぐ=gu げ=ge ご=go
ざ=za じ=ji,zi ず=zu ぜ=ze ぞ=zo
だ=da ぢ=di づ=du で=de ど=do
ば=ba び=bi ぶ=bu べ=be ぼ=bo
ぱ=pa ぴ=pi ぷ=pu ぺ=pe ぽ=po
ぁ=xa,la ぃ=xi,li ぅ=xu,lu ぇ=xe,le ぉ=xo,lo
ゃ=xya,lya ゅ=xyu,lyu ょ=xyo,lyo
っ=xtu,ltu,xtsu,ltsu ー=- ゔ=vu
しゃ=sha,sya しゅ=shu,syu しょ=sho,syo しぇ=she,sye
ちゃ=cha,tya,cya ちゅ=chu,tyu,cyu ちょ=cho,tyo,cyo ちぇ=che,tye,cye
じゃ=ja,zya,jya じゅ=ju,zyu,jyu じょ=jo,zyo,jyo じぇ=je,zye,jye
ふぁ=fa ふぃ=fi ふぇ=fe ふぉ=fo
てぃ=thi でぃ=dhi でゅ=dhu とぅ=twu どぅ=dwu
うぃ=wi うぇ=we うぉ=who ゔぁ=va ゔぃ=vi ゔぇ=ve ゔぉ=vo
`);
for (const [kana, c] of Object.entries({
  き: 'ky', ぎ: 'gy', に: 'ny', ひ: 'hy', び: 'by', ぴ: 'py', み: 'my', り: 'ry', ぢ: 'dy',
})) {
  TABLE[kana + 'ゃ'] = [c + 'a'];
  TABLE[kana + 'ゅ'] = [c + 'u'];
  TABLE[kana + 'ょ'] = [c + 'o'];
}

/** kana の i 文字目から打てる綴りの候補。len は消費するかなの数。 */
export function optionsAt(kana, i) {
  const out = [];
  const ch = kana[i];
  if (ch === undefined) return out;

  if (ch === 'っ') {
    for (const o of optionsAt(kana, i + 1)) {
      if (/^[^aiueon-]/.test(o.roma)) out.push({ roma: o.roma[0] + o.roma, len: o.len + 1 });
    }
  }
  if (ch === 'ん') {
    if (i === kana.length - 1) out.push({ roma: 'n', len: 1 });
    for (const o of optionsAt(kana, i + 1)) {
      if (/^[^aiueony]/.test(o.roma)) out.push({ roma: 'n' + o.roma, len: o.len + 1 });
    }
    out.push({ roma: 'nn', len: 1 }, { roma: 'xn', len: 1 });
    return out;
  }
  const pair = TABLE[kana.slice(i, i + 2)];
  if (pair && i + 1 < kana.length) pair.forEach((roma) => out.push({ roma, len: 2 }));
  (TABLE[ch] ?? []).forEach((roma) => out.push({ roma, len: 1 }));
  return out;
}

/** i 文字目以降の標準の綴り。 */
export function romanize(kana, i = 0) {
  let s = '';
  while (i < kana.length) {
    const o = optionsAt(kana, i)[0];
    if (!o) throw new Error(`ローマ字にできない文字: ${kana[i]} (${kana})`);
    s += o.roma;
    i += o.len;
  }
  return s;
}

/** 1単語ぶんの入力状態。EnglishMatcher と同じ形 (press / typed / rest / done)。 */
export class KanaMatcher {
  constructor(kana) {
    this.kana = kana;
    this.pos = 0;
    this.buf = '';
    this.typed = '';
    this.rest = romanize(kana);
  }
  get done() { return this.pos >= this.kana.length; }

  press(key) {
    const next = this.buf + key;
    const hits = optionsAt(this.kana, this.pos).filter((o) => o.roma.startsWith(next));
    if (!hits.length) return false;
    this.typed += key;
    const exact = hits.find((o) => o.roma === next);
    if (exact) {
      this.pos += exact.len;
      this.buf = '';
      this.rest = romanize(this.kana, this.pos);
    } else {
      this.buf = next;
      this.rest = hits[0].roma.slice(next.length) + romanize(this.kana, this.pos + hits[0].len);
    }
    return true;
  }
}
