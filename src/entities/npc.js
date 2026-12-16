// NPC: postać z rutyną dnia (data/npcs.json), kolizją podstawy i obrotem w stronę gracza.
// Grafika z assets.npcs (tools/art/npc.py), sortowanie po stopach jak gracz i obiekty.
import { rect } from '../engine/objects.js';
import { reactOffset } from '../world/emotes.js';
import { deckLift } from '../r3d/bridges.js';

const FRAME_TIME = { idle: 0.7, sit: 1.1, hold: 0.9, drink: 0.32, wipe: 0.22, walk: 0.17, sweep: 0.2, tidy: 0.45, weigh: 0.4, angry: 0.25, hammer: 0.17, bellows: 0.3, quench: 0.45, grind: 0.2, inspect: 0.5, cook: 0.3, repair: 0.17, count: 0.35, maul: 0.2, sharpen: 0.22, thatch: 0.3, sleep: 1.5, play: 0.2 };
const NOTICE_DIST = 44;      // z tej odległości NPC odwraca się do gracza

export class Npc {
  constructor(id, def, gfx) {
    this.id = id;
    this.def = def;          // dane z data/npcs.json
    this.gfx = gfx;          // klatki z assets.npcs
    this.present = false;
    this.mapId = null;
    this.x = 0; this.y = 0;
    this.facing = 'down';
    this.anim = 'idle';
    this.animTime = Math.random() * 3;
    this.slot = null;
    this.talking = false;
    this.cyc = Math.random() * 9;
    this.hold = false;       // true = wraca za ladę i czeka (obsługa klienta)
    this.lift = 0;           // px nad ziemią (drabina Pella przy dachu)
    this.cy = null;          // stan cyklu zajęć (slot.cycle)   // cykl picia siedzących (slot.drinks)
  }

  // Gdzie jest teraz według rutyny (godziny od..do, mogą przechodzić przez północ)
  routineAt(hour) {
    return this.def.routine.find((r) => (r.from <= r.to ? hour >= r.from && hour < r.to : hour >= r.from || hour < r.to)) || null;
  }

  update(dt, time, worldId, player) {
    if (this.emoCd > 0) this.emoCd -= dt;
    if (this.react) reactOffset(this, dt);
    // bywalcy tawerny (def.attend 0..1): nie każdego dnia ich widać, więc sala nie jest zawsze pełna
    const away = this.def.attend !== undefined && ((Math.imul((time.day | 0) * 2654435761 ^ this.def.order * 40503, 2246822519) >>> 0) % 1000) / 1000 > this.def.attend;
    let slot = away ? null : this.routineAt(time.hour);
    // zła pogoda (def.shelter, Npc.shelter z main.js): z dworu do wnętrza albo do domu; w trakcie rozmowy nic się nie zmienia
    const sh = this.def.shelter;
    if (sh && slot && slot.map === 'hollowmere' && Npc.shelter >= sh.level) slot = sh.hide ? null : this.def.routine[sh.use];
    // święto (def.festival, Npc.festival z main.js): wieczorem na rynek, o ile pogoda nie zagoniła pod dach
    const fs = Npc.festival && this.def.festival?.[Npc.festival];
    if (fs && !away && !(sh && Npc.shelter >= sh.level)) slot = fs;
    if (this.talking && this.slot) slot = this.slot;
    if (slot !== this.slot) {
      this.slot = slot; this.cy = null; this.lift = 0;
      if (slot && slot.at) { this.x = slot.at[0]; this.y = slot.at[1]; this.facing = slot.facing || 'down'; }
      if (slot && slot.walk) { this.x = slot.walk.pts[0][0]; this.y = slot.walk.pts[0][1]; this.seg = 0; this.dir = 1; this.wait = 0; }
    }
    this.mapId = slot ? slot.map : null;
    this.present = (!!slot && slot.map === worldId && !slot.hidden) || !!(this.chase && this.chase.map === worldId && this.chase.t > 0);   // hidden = śpi w łóżku (rysuje go łóżko), nie ma go w świecie
    if (!this.present) { this.chase = null; return; }
    if (this.chase && this.chase.t > 0) {            // pościg (włamania): strażnik biegnie do gracza
      const c = this.chase, cx = player.x - this.x, cy = player.y - this.y, d = Math.hypot(cx, cy);
      c.t -= dt; c.dist = d;
      if (d > 18) { const st = Math.min(d, 104 * dt); this.x += cx / d * st; this.y += cy / d * st; }
      const f = Math.abs(cx) > Math.abs(cy) * 1.2 ? (cx < 0 ? 'left' : 'right') : (cy < 0 ? 'up' : 'down');
      const A2 = this.gfx.anims[f], an = d > 18 && A2 && A2.walk ? 'walk' : 'idle';
      if (an !== this.anim) { this.anim = an; this.animTime = 0; }
      this.facing = f; this.animTime += dt * 1.7;
      return;
    }
    this.chase = null;

    const dx = player.x - this.x, dy = player.y - this.y;
    const near = Math.hypot(dx, dy) < NOTICE_DIST;
    let anim = slot.anim || 'idle';
    let facing = slot.facing || 'down';
    if (slot.cycle) {
      const r = this.updateCycle(dt, slot.cycle);
      anim = r.anim; facing = r.facing;
      if (r.atCounter && (near || this.talking)) { anim = 'idle'; facing = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
    }
    if (slot.cycle && slot.faceNear && (near || this.talking) && !this.lift && anim !== 'walk') {   // praca na dworze: przerywa i patrzy na gracza
      anim = 'idle';
      facing = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }
    if (slot.walk && !(near || this.talking)) {
      // przechodzień: idzie po punktach tam i z powrotem, na końcach chwilę stoi
      const pts = slot.walk.pts;
      if (this.wait > 0) { this.wait -= dt; anim = 'idle'; facing = this.facing; }
      else {
        const [tx, ty] = pts[this.seg + this.dir];
        const ddx = tx - this.x, ddy = ty - this.y, dist = Math.hypot(ddx, ddy), step = slot.walk.speed * dt;
        if (dist <= step) {
          this.x = tx; this.y = ty; this.seg += this.dir;
          if (this.seg + this.dir < 0 || this.seg + this.dir >= pts.length) { this.dir = -this.dir; this.wait = slot.walk.pause ?? 4; }
        } else { this.x += (ddx / dist) * step; this.y += (ddy / dist) * step; }
        anim = 'walk';
        facing = Math.abs(ddx) > Math.abs(ddy) * 1.2 ? (ddx < 0 ? 'left' : 'right') : (ddy < 0 ? 'up' : 'down');
      }
    }
    if (!slot.cycle && (near || this.talking) && slot.anim !== 'sit' && !slot.fixed) {   // siedzący nie wstają i nie odwracają się
      anim = 'idle';
      facing = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }
    // siedzący pijak: trzyma kufel, co kilka sekund pije (hold -> drink -> hold), nie reaguje na gracza
    let drinkT = null;
    const A = this.gfx.anims[facing];
    if (slot.drinks && A && A.drink && A.hold) {
      this.cyc += dt;
      const hold = slot.hold ?? 5.5, dur = A.drink.length * FRAME_TIME.drink, t = this.cyc % (hold + dur);
      anim = t < hold ? 'hold' : 'drink';
      if (anim === 'drink') drinkT = t - hold;
    }
    if (this.react && this.react.t > 0 && A && A[this.react.anim]) { anim = this.react.anim; this.react.t -= dt; }
    if (!A || !A[anim]) anim = 'idle';
    if (anim !== this.anim) { this.anim = anim; this.animTime = 0; }
    if (this.react && !slot.cycle && !slot.fixed && slot.anim !== 'sit' && slot.anim !== 'sleep' && !slot.walk) { facing = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); }
    // po obrocie do gracza bieżąca animacja może nie istnieć w nowym kierunku -> idle
    { const A2 = this.gfx.anims[facing]; if (!A2 || !A2[anim]) { anim = 'idle'; this.anim = anim; this.animTime = 0; } }
    this.facing = facing;
    this.sway = slot.sway ? Math.round(Math.sin(this.cyc * 0.9 + this.animTime * 0.3) * 1.2) : 0;
    if (slot.sway) this.cyc += dt;
    this.animTime += dt;
    if (drinkT !== null && anim === 'drink') this.animTime = drinkT;
  }

  // Cykl zajęć: stoi za ladą, potem idzie zamiatać / układać towar i wraca. Trasy (via) wiodą od lady,
  // więc przejście między stanowiskami = wstecz po via jednego, naprzód po via drugiego. hold = wraca za ladę i czeka.
  updateCycle(dt, c) {
    const st = c.stops;
    if (!this.cy) { this.cy = { i: 0, t: this.rnd(st[0].dur), path: [] }; this.x = st[0].at[0]; this.y = st[0].at[1]; }
    const cy = this.cy;
    if (this.lift > 0 && cy.path.length) { this.lift = Math.max(0, this.lift - 24 * dt); return { anim: 'walk', facing: 'up', atCounter: false }; }
    if (cy.path.length) {
      const [tx, ty] = cy.path[0];
      const ddx = tx - this.x, ddy = ty - this.y, dist = Math.hypot(ddx, ddy), step = (c.speed || 36) * dt;
      if (dist <= step) { this.x = tx; this.y = ty; cy.path.shift(); if (!cy.path.length) cy.t = this.rnd(st[cy.i].dur); }
      else { this.x += ddx / dist * step; this.y += ddy / dist * step; }
      const facing = Math.abs(ddx) > Math.abs(ddy) * 1.2 ? (ddx < 0 ? 'left' : 'right') : (ddy < 0 ? 'up' : 'down');
      return { anim: 'walk', facing, atCounter: false };
    }
    // drabina: przed ruszeniem z miejsca schodzi, po dojściu do stanowiska z lift wchodzi (plecami do widza)
    if ((st[cy.i].lift || 0) > this.lift) { this.lift = Math.min(st[cy.i].lift, this.lift + 24 * dt); return { anim: 'walk', facing: 'up', atCounter: false }; }
    const here = st[cy.i];
    if (this.hold && cy.i !== 0) this.goTo(0);
    else if (!this.hold && !this.talking) {
      cy.t -= dt;
      if (cy.t <= 0) {
        if (cy.i !== 0) this.goTo(0);
        else { const o = st.slice(1); this.goTo(st.indexOf(o[Math.floor(Math.random() * o.length)])); }
      }
    }
    const s = st[cy.i];
    // przy ladzie na zmianę stoi, wazy i zapisuje (anim z listy anims, zmiana co kilka sekund)
    let anim = s.anim;
    if (s.anims) { cy.sub = (cy.sub || 0) + dt; anim = s.anims[Math.floor(cy.sub / 4.5) % s.anims.length]; }
    return { anim, facing: s.facing, atCounter: cy.i === 0 };
  }

  away() { return !!(this.slot && this.slot.cycle && this.cy && (this.cy.i !== 0 || this.cy.path.length)); }
  atCounter() { return !!(this.slot && this.slot.cycle) && !this.away(); }

  goTo(j) {
    const st = this.slot.cycle.stops, cy = this.cy;
    const path = [...[...(st[cy.i].via || [])].reverse(), ...(st[j].via || []), st[j].at];
    cy.i = j; cy.path = path; cy.sub = 0;
  }

  rnd(d) { return d[0] + Math.random() * (d[1] - d[0]); }

  baseRect() {
    const b = this.gfx.base;
    return rect(this.x + b.x, this.y + b.y, b.w, b.h);
  }

  // Strefa rozmowy: podstawa z zapasem albo prostokąt z danych (np. przez ladę)
  talkRect() {
    const r = this.slot && this.slot.talk;
    if (r && !this.away()) return rect(r[0], r[1], r[2], r[3]);
    const b = this.baseRect();
    return rect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
  }

  frame() {
    const set = this.gfx.anims[this.facing] || this.gfx.anims.down;
    let anim = this.anim;
    let list = set[anim];
    if (!list || !list.length) { anim = 'idle'; list = set.idle || this.gfx.anims.down.idle; }
    const i = Math.floor(this.animTime / (FRAME_TIME[anim] || 0.2));
    return list[anim === 'drink' ? Math.min(i, list.length - 1) : i % list.length];
  }

  sortables() {
    if (!this.present) return [];
    const ro = reactOffset(this, 0) || { x: 0, y: 0 };   // reakcja na emotkę gracza (world/emotes.js)
    return [{
      footY: Math.round(this.y), footX: Math.round(this.x), id: 1000 + this.def.order,
      x: Math.round(this.x) - this.gfx.foot.x + (this.sway || 0) + ro.x, y: Math.round(this.y - this.lift - deckLift(this.x, this.y)) - this.gfx.foot.y + ro.y, img: this.frame(),
    }];
  }

  drawUnderlay(ctx) {
    if (!this.present || this.lift > 0) return;
    const sh = this.gfx.shadowImg;
    ctx.globalAlpha = 0.4;
    ctx.drawImage(sh.canvas, Math.round(this.x + 1 - sh.ox), Math.round(this.y - 1 - sh.oy));
    ctx.globalAlpha = 1;
  }

  // Klatka do portretu w oknie rozmowy (zawsze przodem)
  portrait() { return this.gfx.anims.down.idle[0]; }
}
Npc.shelter = 0;
Npc.festival = false;
