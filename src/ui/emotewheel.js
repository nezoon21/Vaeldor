// Koło emotek: przytrzymaj V, wybierz myszką (kierunek od środka) albo WASD/strzałkami, puść V (albo kliknij), żeby zagrać.
// Segmenty to miniatury klatek bohatera z hero.extra, na tych samych ramkach co szybkie sloty (.slot).
import { t } from '../core/i18n.js';

export const EMOTES = ['wave', 'bow', 'shrug', 'dance', 'drink', 'stretch', 'yawn', 'look'];   // od góry zgodnie z ruchem wskazówek
const DIRS = { up: 0, upright: 1, right: 2, downright: 3, down: 4, downleft: 5, left: 6, upleft: 7 };

export class EmoteWheel {
  constructor(hero, onPick) {
    this.hero = hero; this.onPick = onPick; this.open = false; this.sel = -1; this.t0 = 0;
    const el = this.el = document.createElement('div');
    el.id = 'emote-wheel'; el.style.display = 'none';
    el.innerHTML = '<div class="ew-ring"></div><div class="ew-label"></div>';
    this.cells = EMOTES.map((id, i) => {
      const c = document.createElement('div'); c.className = 'ew-cell';
      const a = (i / EMOTES.length) * Math.PI * 2 - Math.PI / 2;
      c.style.left = `calc(50% + ${Math.cos(a) * 118}px)`; c.style.top = `calc(50% + ${Math.sin(a) * 118}px)`;
      const cv = document.createElement('canvas'); cv.width = 24; cv.height = 40;
      const list = id === 'look' ? hero.anims.left.idle : hero.extra && hero.extra.down && hero.extra.down[id];
      if (list) cv.getContext('2d').drawImage(list[Math.min(list.length - 1, id === 'bow' ? 3 : id === 'drink' ? 2 : 1)], 0, 0);
      c.appendChild(cv); el.appendChild(c);
      c.addEventListener('mouseenter', () => this.select(i));
      c.addEventListener('mousedown', (e) => { e.stopPropagation(); this.select(i); this.confirm(); });
      return c;
    });
    this.label = el.querySelector('.ew-label');
    document.body.appendChild(el);
  }

  show() { this.open = true; this.sel = -1; this.lm = null; this.t0 = performance.now(); this.el.style.display = 'block'; this.select(-1); }
  hide() { this.open = false; this.el.style.display = 'none'; }
  select(i) {
    this.sel = i;
    this.cells.forEach((c, k) => c.classList.toggle('on', k === i));
    this.label.textContent = i >= 0 ? t(`emote.${EMOTES[i]}`) : t('emote.wheel');
  }
  confirm() { const id = this.sel >= 0 ? EMOTES[this.sel] : null; this.hide(); if (id) this.onPick(id); }

  // wywoływane co klatkę, gdy koło jest otwarte
  update(input) {
    const dx = input.mouse.x - innerWidth / 2, dy = input.mouse.y - innerHeight / 2;
    const moved = this.lm && ( this.lm[0] !== input.mouse.x || this.lm[1] !== input.mouse.y);
    this.lm = [input.mouse.x, input.mouse.y];
    if (moved && Math.hypot(dx, dy) > 38) {
      const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
      const i = Math.round(a / (Math.PI * 2 / EMOTES.length)) % EMOTES.length;
      if (i !== this.sel) this.select(i);
    }
    const u = input.isDown('KeyW', 'ArrowUp'), d = input.isDown('KeyS', 'ArrowDown'), l = input.isDown('KeyA', 'ArrowLeft'), r = input.isDown('KeyD', 'ArrowRight');
    if (input.wasPressed('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight')) {
      const k = (u ? 'up' : d ? 'down' : '') + (r ? 'right' : l ? 'left' : '');
      if (DIRS[k] !== undefined) this.select(DIRS[k]);
    }
    if (input.wasPressed('Escape')) { this.hide(); return; }
    if (input.mouse.clicked || !input.isDown('KeyV')) {
      if (performance.now() - this.t0 < 150 && this.sel < 0) { this.hide(); return; }
      this.confirm();
    }
  }
}
