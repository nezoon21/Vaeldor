// Domy NPC z rutyną w środku (chata leśnika Garrowa, strażnica Sery): animacje zsynchronizowane z rutyną (ogień, para, wióry,
// sen łóżka, kot), drzwi zależne od pory dnia i relacji. Konfiguracja: data/homes.json. Decyzje: decisions.md.
import { levelOf, npcState } from '../world/relations.js';
import { play } from './sfx.js';

const ZZ = ['110', '011', '110'];
const inRange = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b);

export class HomeFloor {
  constructor(o) {
    Object.assign(this, o);        // cfg, npcs, time, player, say, flags(), worldId(), world()
    this.npc = this.npcs.find((n) => n.id === this.cfg.npc);
    this.el = 0; this.steam = []; this.chips = []; this.zz = [];
    this.last = { anim: null, fi: -1 };
    this.fr = { fire: 0, bed: 0, cat: 0 };
    this.zacc = 0; this.sacc = 0; this.glow = 1;
  }
  inHome() { return this.worldId() === this.cfg.map; }
  rel() { return npcState(this.flags(), this.cfg.npc, this.npc.def.startRelation ?? 0).rel; }
  sleeping() { const s = this.npc.slot; return !!(s && s.hidden && s.map === this.cfg.map); }
  isFriend() { return ['rel.friend', 'rel.confidant'].includes(levelOf(this.rel()).key); }

  // Drzwi: otwarte w godzinach `open`; poza nimi zamknięte z powodem; nocą wchodzi tylko przyjaciel
  canEnter() {
    const h = this.time.hour, c = this.cfg;
    if (c.open.some((r) => inRange(h, r))) return { ok: true };
    const why = (c.closed || []).find((r) => inRange(h, [r.from, r.to]));
    if (why) return { ok: false, msg: why.msg };
    return this.isFriend() ? { ok: true, night: true } : { ok: false, msg: c.night.msg };
  }

  onEnterWorld(worldId) {
    if (worldId !== this.cfg.map) return;
    const w = this.world();
    for (const o of w.objects) { const k = this.cfg.bind[o.def.name]; if (k) o.frameIndex = () => this.fr[k]; }
    this.steam = []; this.chips = []; this.zz = [];
    const m = this.cfg.msgs;
    if (this.sleeping()) this.say(m.night, 7);
    else if (!(this.npc.slot && this.npc.slot.map === this.cfg.map)) this.say(m.empty, 6);   // present liczy się dopiero po update w nowej mapie
    else this.say(['rel.enemy', 'rel.dislike'].includes(levelOf(this.rel()).key) ? m.dislike : m.plain, 6);
  }

  point(n) {
    const hs = n.gfx.hands && n.gfx.hands[n.facing] && n.gfx.hands[n.facing][n.anim];
    if (!hs) return [n.x, n.y - 14];
    const i = Math.floor(n.animTime / this.cfg.anims[n.anim]) % hs.length;
    return [n.x - n.gfx.foot.x + hs[i][0], n.y - n.gfx.foot.y + hs[i][1]];
  }

  update(dt) {
    this.el += dt;
    for (const s of this.steam) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 1.6; }
    this.steam = this.steam.filter((s) => s.age < s.life);
    for (const c of this.chips) { c.age += dt; c.vy += 140 * dt; c.x += c.vx * dt; c.y += c.vy * dt; }
    this.chips = this.chips.filter((c) => c.age < c.life);
    for (const z of this.zz) { z.age += dt; z.x += 5 * dt; z.y -= 9 * dt; }
    this.zz = this.zz.filter((z) => z.age < z.life);
    if (!this.inHome()) return;
    const n = this.npc, sleep = this.sleeping(), FT = this.cfg.anims;
    let anim = null, idx = 0;
    if (n.present) {
      anim = n.anim;
      const list = n.gfx.anims[n.facing] && n.gfx.anims[n.facing][anim];
      if (list && FT[anim]) idx = Math.floor(n.animTime / FT[anim]) % list.length; else anim = null;
    }
    this.fr.fire = Math.floor(this.el * 6) % 4;
    this.fr.cat = Math.floor(this.el / 1.5) % 2;
    this.fr.bed = sleep ? 1 + (Math.floor(this.el / 1.3) % 2) : 0;
    this.glow = sleep ? 0.7 : anim === 'cook' ? 1.15 : 1;
    const fi = n.present && anim ? Math.floor(n.animTime / FT[anim]) : -1;
    if (anim !== this.last.anim || fi !== this.last.fi) {
      this.last = { anim, fi };
      if (anim === 'repair' && idx === 2) {
        const [px, py] = this.point(n);
        for (let k = 0; k < 6; k++) this.chips.push({ x: px, y: py, vx: (Math.random() - 0.5) * 50, vy: -(20 + Math.random() * 30), life: 0.4 + Math.random() * 0.3, age: 0 });
        play('thock');
      } else if (anim === 'cook' && idx === 1) play('simmer');
    }
    const [sx, sy] = this.cfg.steam;
    this.sacc += dt * (anim === 'cook' ? 7 : 2);
    while (this.sacc >= 1) { this.sacc -= 1; this.steam.push({ x: sx + (Math.random() - 0.5) * 10, y: sy, vx: (Math.random() - 0.5) * 5, vy: -(8 + Math.random() * 10), life: 1.4 + Math.random(), age: 0, r: 1.6 + Math.random() * 1.4 }); }
    if (sleep) {
      this.zacc += dt;
      if (this.zacc >= 1.9) { this.zacc = 0; this.zz.push({ x: this.cfg.head[0], y: this.cfg.head[1], life: 2.6, age: 0 }); }
    }
  }

  lights() {
    if (!this.inHome()) return [];
    const [x, y, r] = this.cfg.light;
    return [{ x, y, r, strength: 0.5 * this.glow + 0.08 * Math.sin(this.el * 8) }];
  }

  drawWorld(ctx) {
    if (!this.inHome()) return;
    for (const s of this.steam) {
      ctx.globalAlpha = 0.28 * (1 - s.age / s.life);
      ctx.fillStyle = '#e4e0d8';
      ctx.fillRect(Math.round(s.x - s.r), Math.round(s.y - s.r * 0.6), Math.round(s.r * 2), Math.round(s.r * 1.2));
    }
    ctx.globalAlpha = 1;
    for (const c of this.chips) { ctx.fillStyle = c.age < 0.25 ? '#e6cd86' : '#a27c42'; ctx.fillRect(Math.round(c.x), Math.round(c.y), 1, 1); }
    for (const z of this.zz) {
      ctx.globalAlpha = Math.max(0, 1 - z.age / z.life);
      ctx.fillStyle = '#dfe6f4';
      ZZ.forEach((row, ry) => [...row].forEach((v, rx) => { if (v === '1') ctx.fillRect(Math.round(z.x) + rx, Math.round(z.y) + ry, 1, 1); }));
    }
    ctx.globalAlpha = 1;
  }
}
