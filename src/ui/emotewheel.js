// Koło emotek: przytrzymaj V, wybierz myszką (kierunek od środka) albo A/D (poprzednia/następna), puść V (albo kliknij), żeby zagrać.
// Gesty z world/emotes.js, ikony z ui/emoteart.js. „Medaliony”: okrągłe odznaki z obrączką w kolorze tonu gestu + żywy podgląd bohatera w środku.
import { t } from '../core/i18n.js';
import { EMOTES } from '../world/emotes.js';
import { emoteIcon } from './emoteart.js';

export { EMOTES };
const N = EMOTES.length;

export class EmoteWheel {
  constructor(hero, onPick) {
    this.hero = hero; this.onPick = onPick; this.open = false; this.sel = -1; this.t0 = 0; this.pt = 0;
    this.mode = 1;
    const el = this.el = document.createElement('div');
    el.id = 'emote-wheel'; el.className = 'ew-m' + this.mode; el.style.display = 'none';
    el.innerHTML = '<div class="ew-ring"></div><div class="ew-core"><canvas class="ew-prev" width="24" height="40"></canvas><div class="ew-label"></div><div class="ew-tone"></div></div>';
    this.prev = el.querySelector('.ew-prev'); this.label = el.querySelector('.ew-label'); this.tone = el.querySelector('.ew-tone');
    const R = 150;
    this.cells = EMOTES.map((e, i) => {
      const c = document.createElement('div'); c.className = 'ew-cell tone-' + e.tone;
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      c.style.left = `calc(50% + ${Math.cos(a) * R}px)`; c.style.top = `calc(50% + ${Math.sin(a) * R}px)`;
      const ic = emoteIcon(e.icon); ic.classList.add('ew-ico');
      const icc = document.createElement('canvas'); icc.width = 16; icc.height = 16; icc.className = 'ew-ico'; icc.getContext('2d').drawImage(ic, 0, 0);
      c.appendChild(icc);
      el.appendChild(c);
      c.addEventListener('mouseenter', () => this.select(i));
      c.addEventListener('mousedown', (ev) => { ev.stopPropagation(); this.select(i); this.confirm(); });
      return c;
    });
    document.body.appendChild(el);
  }

  show() { this.open = true; this.sel = -1; this.lm = null; this.t0 = performance.now(); this.el.style.display = 'block'; this.select(-1); }
  hide() { this.open = false; this.el.style.display = 'none'; }
  select(i) {
    this.sel = i; this.pt = 0;
    this.cells.forEach((c, k) => c.classList.toggle('on', k === i));
    const e = EMOTES[i];
    this.label.textContent = e ? t(`emote.${e.id}`) : t('emote.wheel');
    this.tone.textContent = e ? t(`emote.tone.${e.tone}`) : t('emote.hint');
    this.tone.dataset.tone = e ? e.tone : '';
    this.drawPreview(0);
  }
  confirm() { const e = this.sel >= 0 ? EMOTES[this.sel] : null; this.hide(); if (e) this.onPick(e.id); }

  drawPreview(dt) {
    if (this.mode !== 1) return;
    const g = this.prev.getContext('2d'); g.clearRect(0, 0, 24, 40);
    const e = EMOTES[this.sel], X = this.hero.extra && this.hero.extra.down;
    const list = e ? X && X[e.id] : this.hero.anims.down.idle;
    if (!list) return;
    this.pt += dt;
    const ft = e ? (this.hero.frameTime && this.hero.frameTime[e.id]) || 0.2 : 0.7;
    g.drawImage(list[Math.floor(this.pt / ft) % list.length], 0, 0);
  }

  // wywoływane co klatkę, gdy koło jest otwarte
  update(input, dt = 1 / 60) {
    this.drawPreview(dt);
    const dx = input.mouse.x - innerWidth / 2, dy = input.mouse.y - innerHeight / 2;
    const moved = this.lm && (this.lm[0] !== input.mouse.x || this.lm[1] !== input.mouse.y);
    this.lm = [input.mouse.x, input.mouse.y];
    if (moved && Math.hypot(dx, dy) > 52) {
      const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
      const i = Math.round(a / (Math.PI * 2 / N)) % N;
      if (i !== this.sel) this.select(i);
    }
    if (input.wasPressed('KeyD', 'ArrowRight', 'KeyW', 'ArrowUp')) this.select(this.sel < 0 ? 0 : (this.sel + 1) % N);
    if (input.wasPressed('KeyA', 'ArrowLeft', 'KeyS', 'ArrowDown')) this.select(this.sel < 0 ? N - 1 : (this.sel + N - 1) % N);
    if (input.wasPressed('Escape')) { this.hide(); return; }
    if (input.mouse.clicked || !input.isDown('KeyV')) {
      if (performance.now() - this.t0 < 150 && this.sel < 0) { this.hide(); return; }
      this.confirm();
    }
  }
}
