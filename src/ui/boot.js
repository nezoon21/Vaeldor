// Ekran wczytywania: to samo animowane tło co tytuł, pasek postępu i losowa wskazówka.
import { TitleBg } from './titlebg.js';
import { randomTip } from './tips.js';

const el = document.getElementById('boot');
let bg = null, bar = null, shown = 0, target = 0, raf = 0, startAt = performance.now();
if (el) {
  bg = new TitleBg(document.getElementById('boot-canvas')); bg.start();
  document.getElementById('boot-tip').textContent = randomTip();
  bar = el.querySelector('#boot-bar i');
  const tick = () => { shown += (target - shown) * 0.12; bar.style.width = `${Math.round(shown * 100)}%`; raf = requestAnimationFrame(tick); };
  tick();
}
export function bootProgress(f) { target = Math.max(target, Math.min(1, f)); }
export function bootDone() {
  if (!el) return;
  target = 1;
  // pasek chwilę widać pełny, potem ekran gaśnie (pod spodem jest tytuł z tym samym tłem lub gra)
  const wait = Math.max(120, 450 - (performance.now() - startAt));
  window.__bootMs = Math.round(performance.now());     // realny czas wczytania, pokazywany w menu pauzy
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { el.remove(); bg.stop(); cancelAnimationFrame(raf); }, 280);
  }, wait);
}
