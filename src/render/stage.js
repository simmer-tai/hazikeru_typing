// Canvas 側の演出の進行: 玉・連鎖・背景の塗り替え。
// 粒や輪の内容は effects.js、実際の描き方は雰囲気ごとに src/render/styles/ が受け持つ。
import { CONFIG } from '../config.js';
import { Pile } from './pile.js';
import { Chain } from './chain.js';
import { Effects, linksOf } from './effects.js';
import { FONTS } from '../theme/fonts.js';
import { MIX, SHAPE_IDS } from '../theme/shapes.js';
import { MOODS } from '../theme/moods.js';
import { activeTheme } from '../theme/theme.js';
import { mix, textOn } from '../theme/color.js';
import { pop } from './styles/pop.js';
import { neon } from './styles/neon.js';
import { dot } from './styles/dot.js';
import { blueprint } from './styles/blueprint.js';
import { sumi } from './styles/sumi.js';
import { glass } from './styles/glass.js';
import { space } from './styles/space.js';
import { deep } from './styles/deep.js';
import { press } from './styles/press.js';
import { solid } from './styles/solid.js';

const STYLES = { pop, neon, dot, blueprint, sumi, glass, space, deep, press, ripple: solid('ripple'), tunnel: solid('tunnel'), meadow: solid('meadow') };
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => t * t * (3 - 2 * t);
const WIPE_SECONDS = 0.9;

export class Stage {
  pile = new Pile();
  chain = new Chain();
  fed = 0;   // 前に全部はじけてから打った数
  time = 0;  // はじめてからの秒数
  wipe = null;
  burst = null;
  shake = 0;
  flow = 0;  // のってる度。背景の動く速さになる
  phase = 0; // 背景アニメーションの進み
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  fx = new Effects(this.calm);

  /** @param {{pop:(ratio:number)=>void, chain:(e:{combo:number})=>void, finale:()=>void}} on */
  constructor(canvas, themes, on) {
    this.themes = themes;
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.on = on;
    this.refresh();
    const ro = new ResizeObserver(() => this.#resize());
    ro.observe(canvas);
    this.#resize();
  }
  get theme() { return activeTheme(this.themes); }
  get style() { return STYLES[this.themes.mood]; }
  get palette() { return this.theme.palettes[this.theme.current]; }

  #resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.scale = this.style.resolution(Math.min(devicePixelRatio || 1, 2));
    this.canvas.width = Math.ceil(w * this.scale);
    this.canvas.height = Math.ceil(h * this.scale);
    this.pile.resize(w, h, this.theme.burstAt, this.theme.size);
  }
  /** テーマの変更をすぐ反映する */
  refresh() {
    this.wipe = null;
    this.bg = this.palette.bg;
    this.#applyCss();
    this.#resize();
  }
  /** 配色 index へ、中央から塗り替える */
  goTo(index) {
    if (this.wipe) this.bg = this.wipe.color;
    this.theme.current = index;
    const { width: w, height: h } = this.pile;
    this.wipe = { x: w / 2, y: h * 0.45, t: 0, size: Math.hypot(w, h) * 0.6, color: this.palette.bg, edge: mix(this.palette.bg, this.palette.balls[0], 0.35) };
    this.#applyCss();
  }
  #applyCss() {
    const s = document.documentElement.style;
    const font = FONTS[this.theme.font];
    document.documentElement.dataset.mood = this.themes.mood;
    document.documentElement.dataset.dim = MOODS[this.themes.mood].dim;
    s.setProperty('--glow', this.palette.balls[0]);
    s.setProperty('--shade', mix(this.palette.bg, this.palette.ink, 0.3));
    s.setProperty('--font', font.family);
    s.setProperty('--weight', font.weight);
    s.setProperty('--bg', this.palette.bg);
    s.setProperty('--ink', this.palette.ink);
  }

  /** 打った文字を玉にして飛ばす */
  launch(char, { x, y }) {
    const v = CONFIG.feel.launch * this.theme.launch;
    // 色と形は番号で持つので、テーマを変えると積もった玉にもすぐ反映される
    this.pile.add({ x, y, char: char.toUpperCase(), colorSeed: Math.floor(Math.random() * 60), shapeSeed: Math.floor(Math.random() * 60) },
      (Math.random() - 0.5) * v * 1.5, -v * (0.6 + Math.random() * 0.6));
    this.fx.key(x, y, this.pile.radius, this.#colorOf(this.pile.balls.at(-1)));
    this.fed++;
    if (!this.burst && this.fed >= this.theme.burstAt) this.#startBurst();
  }

  #colorOf({ colorSeed }) {
    const { balls } = this.palette;
    return balls[colorSeed % balls.length];
  }

  /** 単語を打ち切ったときの衝撃 */
  impact({ x, y }) {
    this.fx.word(x, y, Math.max(this.pile.width, this.pile.height) * 0.55, this.pile.radius, this.palette.balls);
    if (this.calm) return;
    this.pile.shock(CONFIG.feel.shock);
    this.shake = CONFIG.feel.shake * this.theme.shake;
  }

  /** 打ち終わったお題を、1文字ずつ玉にして山へ落とす */
  dropLetters(letters) {
    if (!letters.length) return;
    const { hop, spread } = CONFIG.letters;
    const middle = (letters[0].x + letters.at(-1).x) / 2;
    const seed = Math.floor(Math.random() * 60);
    letters.forEach(({ char, x, y, r }, i) => this.pile.add({ x, y, char, colorSeed: seed + i, shapeSeed: seed + i },
      (x - middle) * spread, -hop * (0.7 + Math.random() * 0.6), r));
  }

  #startBurst() {
    this.fed = 0;
    this.chain.reset();
    const queue = [...this.pile.balls].sort((a, b) => b.y - a.y);
    this.burst = { queue, total: queue.length, popped: 0, t: 0 };
  }
  #updateBurst(dt) {
    const b = this.burst;
    if (!b) return;
    b.t += dt;
    // だんだん加速しながらはじける
    const target = Math.min(1, b.t / CONFIG.pile.burstSeconds) ** 2 * b.total;
    let popped = false;
    while (b.popped < target && b.queue.length) {
      const ball = b.queue.shift();
      this.pile.balls.splice(this.pile.balls.indexOf(ball), 1);
      this.fx.pop(ball, this.#colorOf(ball), true);
      b.popped++;
      popped = true;
    }
    if (popped) this.on.pop(b.popped / b.total);
    if (!b.queue.length) {
      this.burst = null;
      this.#finish();
      this.on.finale();
    }
  }
  /** 同じ色がくっついた組をはじけさせる */
  #updateChain(dt) {
    if (this.burst) return;
    const { pile } = this;
    const hit = this.chain.update(dt, pile.balls, this.palette.balls);
    if (!hit) return;
    const { balls, combo } = hit;
    let x = 0;
    let y = 0;
    for (const ball of balls) {
      pile.balls.splice(pile.balls.indexOf(ball), 1);
      this.fx.pop(ball, this.#colorOf(ball));
      x += ball.x / balls.length;
      y += ball.y / balls.length;
    }
    const power = Math.min(combo, 8);
    this.fx.group(x, y, pile.radius, this.#colorOf(balls[0]), power);
    if (!this.calm) {
      pile.blast(x, y, pile.radius * 6, CONFIG.chain.shock);
      this.shake = Math.max(this.shake, CONFIG.feel.shake * this.theme.shake * (0.4 + power * 0.15));
    }
    this.on.chain({ combo });
  }
  #finish() {
    const { theme } = this;
    if (theme.cycle) this.goTo((theme.current + 1) % theme.palettes.length);
  }

  update(realDt) {
    const dt = this.fx.slow(realDt);
    if (!this.calm) this.phase += dt * (0.4 + this.flow * 2.6);
    this.time += dt;
    this.pile.update(dt);
    this.#updateBurst(dt);
    this.#updateChain(dt);
    this.fx.update(dt, this.style.motion);
    this.shake *= Math.exp(-14 * dt);
    if (this.wipe && (this.wipe.t += dt / WIPE_SECONDS) >= 1) {
      this.bg = this.wipe.color;
      this.wipe = null;
    }
  }

  draw() {
    const { g, wipe, pile, style, scale, palette, phase, fx, chain, time } = this;
    const scene = { g, w: pile.width, h: pile.height, palette, phase, time, charge: this.burst ? 1 : this.fed / this.theme.burstAt, rings: fx.rings.filter((r) => r.t >= 0) };
    style.begin(scene, scale, 0, 0);
    style.fill(scene, this.bg);
    if (wipe) style.wipe(scene, wipe, wipe.size * easeInOut(Math.min(1, wipe.t * 1.2)), wipe.size * easeInOut(wipe.t));
    style.decor(scene);

    const jolt = () => (this.shake > 0.2 ? (Math.random() - 0.5) * this.shake : 0);
    style.begin(scene, scale, jolt(), jolt());
    for (const r of scene.rings) style.ring(scene, r, r.size * easeOut(r.t));
    for (const b of pile.balls) this.#trail(scene, b);

    const { theme } = this;
    const font = FONTS[theme.font];
    const colors = palette.balls.map((c) => [c, textOn(c)]);
    const flash = textOn(palette.bg);
    const charged = new Set(chain.group);
    for (const b of pile.balls) {
      const [color, text] = colors[b.colorSeed % colors.length];
      const shape = theme.shape === MIX ? SHAPE_IDS[b.shapeSeed % SHAPE_IDS.length] : theme.shape;
      const r = b.fromWord ? b.r : b.r * (0.4 + 0.6 * Math.min(1, b.age / 0.12)); // 打った玉は飛び出しざまに膨らむ
      if (charged.has(b)) style.ball(scene, b, { r: r * 1.15, color: flash, text: color === flash ? palette.bg : color, shape, font }); // はじける直前の光
      else style.ball(scene, b, { r, color, text, shape, font });
    }
    // 上に重ねるもの: 玉を結ぶ光 → 爆発 → 粒
    if (chain.group && !this.calm) {
      const links = linksOf(chain.group);
      const width = pile.radius * 0.22 * Math.min(1, 6 / links.length) ** 0.6; // 多いときは細くして、潰れないようにする
      for (const [a, b] of links) style.link(scene, a, b, flash, width);
    }
    for (const b of fx.blasts) style.blast(scene, b, b.size * easeOut(Math.min(1, b.t * 1.6)), Math.max(0, (b.t - 0.25) / 0.75));
    for (const p of fx.bits) style.bit(scene, p);
    style.end?.(scene); // 1コマ分をまとめて描く雰囲気のため
  }
  /** 飛び出したばかりの速い玉は尾を引く */
  #trail(scene, b) {
    const { step } = CONFIG.physics;
    const vx = (b.x - b.px) / step;
    const vy = (b.y - b.py) / step;
    if (this.calm || b.age > 1.2 || Math.hypot(vx, vy) < CONFIG.effects.trailSpeed) return;
    const color = this.#colorOf(b);
    this.style.trail(scene, b, { dx: vx * 0.07, dy: vy * 0.07, r: b.r * Math.min(1, b.age / 0.12), color });
  }
}
