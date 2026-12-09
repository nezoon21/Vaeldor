// Strzała łucznika: leci po ziemi z prędkością z trybu walki, rysowana na wysokości klatki piersiowej, ginie na przeszkodzie
// (kolizja podstawy obiektów), po zasięgu albo po trafieniu. Cień na ziemi pod strzałą.
import { rect } from '../engine/objects.js';
import { arrowImg } from '../gfx/enemy_props.js';

let nextId = 0;
export class Arrow {
  constructor(x, y, ux, uy, speed, dmg, owner, mapId) {
    this.x = x; this.y = y + 14;            // ground y (y startu to wysokość piersi, więc +14 = stopy łucznika)
    this.h = 14;                            // wysokość lotu nad ziemią
    this.ux = ux; this.uy = uy; this.speed = speed; this.dmg = dmg; this.owner = owner; this.mapId = mapId;
    this.life = 1.6; this.dead = false; this.id = 3000 + (nextId++ % 500);
    this.gy = this.y;
  }
  // Ruch z podziałem na kroki po 4 px (nie przeskakuje cienkich przeszkód); zwraca 'wall' po zderzeniu
  update(dt, world) {
    this.life -= dt;
    if (this.life <= 0) { this.dead = true; return null; }
    const n = Math.max(1, Math.ceil(this.speed * dt / 4));
    for (let i = 0; i < n; i++) {
      this.x += this.ux * this.speed * dt / n; this.gy += this.uy * this.speed * dt / n;
      if (world.collision.hit(rect(this.x - 1, this.gy - 1, 2, 2), this.owner)) { this.dead = true; return 'wall'; }
    }
    return null;
  }
  sortables() {
    if (this.dead) return [];
    const img = arrowImg(this.ux, this.uy);
    return [{ footY: Math.round(this.gy), footX: Math.round(this.x), id: this.id, x: Math.round(this.x) - 8, y: Math.round(this.gy - this.h) - 8, img, alpha: 1 }];
  }
  drawGround(ctx) {                          // cień pod lecącą strzałą
    if (this.dead) return;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#0a0610';
    ctx.fillRect(Math.round(this.x) - 2, Math.round(this.gy), 4, 1);
    ctx.globalAlpha = 1;
  }
}

// Oszczep / rzucona włócznia: leci po ziemi, trafia wroga albo ściankę/zasięg i zostaje leżeć do podniesienia.
const JAV = { s: '#9a7240', S: '#6e4a28', h: '#c8ccd8', H: '#f4f6fc', f: '#d8d0c0', F: '#a0302c', o: '#1a0e14' };
const javCache = new Map();
export function javImg(ux, uy, spear) {
  const a = Math.round(Math.atan2(uy, ux) / (Math.PI / 8)), key = `${a}${spear ? 's' : 'j'}`;
  if (javCache.has(key)) return javCache.get(key);
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const g = c.getContext('2d'), th = a * Math.PI / 8, dx = Math.cos(th), dy = Math.sin(th), cx = 16, cy = 16, L = spear ? 13 : 10;
  const put = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1); };
  for (let i = -L; i <= L - 3; i += 0.5) { put(dx * i, dy * i, JAV.s); put(dx * i - dy * 0.0, dy * i + 0.6, JAV.S); }
  for (let i = L - 3; i <= L; i += 0.5) { const w = Math.sin((i - L + 3) / 3 * Math.PI) * 1.4; put(dx * i, dy * i, JAV.h); put(dx * i - dy * w, dy * i + dx * w, JAV.H); put(dx * i + dy * w, dy * i - dx * w, JAV.h); }
  put(dx * (L + 1), dy * (L + 1), JAV.H);
  if (!spear) for (let i = -L; i <= -L + 3; i++) { put(dx * i - dy * 1.4, dy * i + dx * 1.4, i % 2 ? JAV.F : JAV.f); put(dx * i + dy * 1.4, dy * i - dx * 1.4, i % 2 ? JAV.f : JAV.F); }
  javCache.set(key, c); return c;
}
export class Javelin {
  constructor(x, y, ux, uy, speed, range, mapId, itemId, dmg) {
    Object.assign(this, { x, gy: y, ux, uy, speed, range, mapId, itemId, dmg, h: 14, state: 'fly', dead: false, id: 3600 + (nextId++ % 100), travelled: 0, spear: itemId !== 'javelin', age: 0 });
  }
  update(dt, world, owner) {
    this.age += dt;
    if (this.state !== 'fly') { if (this.state === 'ground' && this.age > 90) this.dead = true; return null; }
    const n = Math.max(1, Math.ceil(this.speed * dt / 4));
    for (let i = 0; i < n; i++) {
      const sx = this.ux * this.speed * dt / n, sy = this.uy * this.speed * dt / n;
      this.x += sx; this.gy += sy; this.travelled += Math.hypot(sx, sy);
      if (world.collision.hit(rect(this.x - 1, this.gy - 1, 2, 2), owner)) { this.land(); return 'wall'; }
      if (this.travelled >= this.range) { this.land(); return 'range'; }
    }
    return null;
  }
  land() { this.state = 'ground'; this.h = 1; this.age = 0; }
  sortables() {
    if (this.dead) return [];
    const img = javImg(this.ux, this.uy, this.spear), z = this.state === 'fly' ? this.h : 1;
    return [{ footY: Math.round(this.gy), footX: Math.round(this.x), id: this.id, x: Math.round(this.x) - 16, y: Math.round(this.gy - z) - 16, img, alpha: 1 }];
  }
  drawGround(ctx) {
    if (this.dead || this.state !== 'fly') return;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#0a0610'; ctx.fillRect(Math.round(this.x) - 3, Math.round(this.gy), 6, 1); ctx.globalAlpha = 1;
  }
}
