// 3D の雰囲気の入り口。中身は src/render/three/ にあり、初めて選ばれたときに読み込む。
// 読み込みが終わるまでと、3D が使えない環境では、ポップの描き方で代わりをする。
import { pop } from './pop.js';

/** id は src/render/three/view.js の SETS にある景色の名前 */
export function solid(id) {
  let view = null;
  let asked = false;
  function load() {
    asked = true;
    import('../three/view.js').then(({ createView }) => { view = createView(id); })
      .catch((e) => { if (globalThis.window) console.warn('3D で描けないため、平らな描き方にします', e); });
  }
  const either = (name) => [name, (...args) => (view ?? pop)[name](...args)];
  return {
    ...pop,
    begin(scene, scale, ox, oy) {
      if (!asked) load();
      pop.begin(scene, scale, ox, oy);
      if (!view) return;
      scene.g.clearRect(-50, -50, scene.w + 100, scene.h + 100); // 下に敷いた 3D を見せる
      view.begin(scene, scale, ox, oy);
    },
    ...Object.fromEntries(['fill', 'wipe', 'ring', 'ball', 'trail', 'link', 'blast', 'bit'].map(either)),
    end(scene) { view?.end(scene); },
  };
}
