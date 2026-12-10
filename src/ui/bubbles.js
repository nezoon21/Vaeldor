import { iconUrl } from './emoteart.js';
// Dymki nad głowami NPC (HTML nad kanwą, ostre piksele ramki z CSS). Jeden dymek na właściciela.
export class Bubbles {
  constructor(renderer) {
    this.renderer = renderer;
    this.canvas = document.getElementById('game');
    this.root = document.createElement('div');
    this.root.id = 'bg-bubbles';
    document.body.appendChild(this.root);
    this.list = [];
  }

  // owner: { x, y, lift?, present? }; text: gotowy tekst; sec: czas życia
  show(owner, text, sec = 4.2, icon = null) {
    const old = this.list.find((b) => b.owner === owner);
    if (old) old.el.remove();
    this.list = this.list.filter((b) => b.owner !== owner);
    const el = document.createElement('div');
    el.className = 'bg-bubble';
    if (icon) { const im = new Image(); im.src = iconUrl(icon); im.className = 'bg-ico'; el.appendChild(im); if (!text) el.classList.add('bg-iconly'); }
    if (text) el.appendChild(document.createTextNode(text));
    this.root.appendChild(el);
    this.list.push({ owner, el, t: sec, age: 0 });
  }

  has(owner) { return this.list.some((b) => b.owner === owner); }

  clear() { for (const b of this.list) b.el.remove(); this.list = []; }

  update(dt, camX, camY, hidden = false) {
    const r = this.canvas.getBoundingClientRect(), k = this.renderer.cssScale;
    for (const b of [...this.list]) {
      b.t -= dt; b.age += dt;
      const o = b.owner;
      if (b.t <= 0 || o.present === false) { b.el.remove(); this.list.splice(this.list.indexOf(b), 1); continue; }
      const up = (o.lift || 0) + 46 + (o.slot && o.slot.anim === 'sit' ? 14 : 0);
      // 2.5D (src/r3d): punkt nad głową rzutowany z kamery 3D
      const p3 = this.renderer.toScreen ? this.renderer.toScreen(o.x, o.y, up) : null;
      const sx = p3 ? p3.x : r.left + (o.x - camX) * k, sy = p3 ? p3.y : r.top + ((o.y - camY) * (this.renderer.c || 1) - up) * k;
      b.el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
      b.el.style.opacity = hidden ? 0 : Math.min(1, b.age * 6, b.t * 4);
    }
  }
}
