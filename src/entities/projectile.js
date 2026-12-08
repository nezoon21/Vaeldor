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
