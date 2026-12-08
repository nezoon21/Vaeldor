// Przeciwnik z prostym AI: czuwa przy swoim leżu, wykrywa gracza, goni, zapowiada cios (zamach/kuczenie),
// uderza (skok wilka, cięcie bandyty), odpoczywa. Dane: data/enemies.json, grafika: assets.npcs[def.sprite].
// Kolizja tylko podstawą (jak NPC); martwy znika po chwili i odradza się, gdy gracz jest daleko.
import { rect } from '../engine/objects.js';
import { compose, topple, WEAPONS, HIT_P, MARGIN } from '../gfx/combat_fx.js';

const FRAME = { idle: 0.55, walk: 0.13, run: 0.1, attack: 0.1 };
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const faceOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) * 1.15 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
const STRIKE_T = 0.18;

export class Enemy {
  constructor(n, type, def, gfx, spawn) {
    this.n = n; this.type = type; this.def = def; this.gfx = gfx;
    this.mapId = spawn.map; this.home = { x: spawn.at[0], y: spawn.at[1] };
    this.weapon = def.weapon || null;
    this.reset();
  }

  reset() {
    this.x = this.home.x; this.y = this.home.y;
    this.hp = this.def.hp;
    this.alive = true; this.active = false;
    this.facing = 'down'; this.state = 'idle'; this.t = 0; this.stun = 0; this.flash = 0;
    this.kx = 0; this.ky = 0; this.deadT = 0; this.animTime = Math.random() * 2;
    this.wander = null; this.wanderWait = 1 + Math.random() * 3;
    this.fall = undefined; this.shiver = 0;
    this.barT = 0; this.barHp = this.hp; this.struck = false; this.sdx = 0; this.sdy = 0; this.sign = 1;
  }

  get present() { return this.alive && this.active; }       // dla kolizji (collision.dynamic)
  get visible() { return this.active && (this.alive || this.deadT < 0.9); }
  baseRect(x = this.x, y = this.y) { const b = this.gfx.base; return rect(x + b.x, y + b.y, b.w, b.h); }
  centerY() { return this.y - (this.gfx.h > 30 ? 20 : 9); }

  // Linia wzroku: palisada, budynki i inne przeszkody zasłaniają gracza (próbkowanie co 10 px)
  lineClear(pl, world) {
    const dx = pl.x - this.x, dy = pl.y - this.y, n = Math.ceil(Math.hypot(dx, dy) / 10);
    for (let i = 1; i < n; i++) if (world.collision.hit(this.baseRect(this.x + dx * i / n, this.y + dy * i / n), this)) return false;
    return true;
  }

  step(dx, dy, world) {
    const tx = this.x + dx, ty = this.y + dy;
    if (dx && !world.collision.hit(this.baseRect(tx, this.y), this)) this.x = tx;
    if (dy && !world.collision.hit(this.baseRect(this.x, ty), this)) this.y = ty;
  }

  // env: {player, world, worldId, darkness, frozen, onStrike(enemy), onAlert(enemy), dt}
  update(dt, env) {
    this.active = this.mapId === env.worldId;
    if (!this.active) return;
    const pl = env.player;
    const dx = pl.x - this.x, dy = pl.y - this.y, dist = Math.hypot(dx, dy);
    if (!this.alive) {
      this.deadT += dt;
      if (this.deadT > this.def.respawn && (dist > 170)) this.reset(), (this.active = true);
      return;
    }
    this.animTime += dt;
    for (const o of env.enemies || []) {                                   // wrogowie nie nakładają się na siebie
      if (o === this || !o.present) continue;
      const ox = this.x - o.x, oy = this.y - o.y, od = Math.hypot(ox, oy);
      if (od < 14) { const k = od > 0.1 ? (14 - od) * 0.5 / od : 0.5; this.step(ox * k * Math.min(1, dt * 12), oy * k * Math.min(1, dt * 12), env.world); }
    }
    if (this.flash > 0) this.flash -= dt;
    if (this.shiver > 0) this.shiver -= dt;
    this.barT = Math.max(0, this.barT - dt);
    this.barHp += (this.hp - this.barHp) * Math.min(1, dt * 4);
    if (env.frozen) return;
    if (this.kx || this.ky) {                                              // odrzut po trafieniu
      this.step(this.kx * dt, this.ky * dt, env.world);
      const f = Math.pow(0.0012, dt); this.kx *= f; this.ky *= f;
      if (Math.hypot(this.kx, this.ky) < 6) this.kx = this.ky = 0;
    }
    const aggro = this.def.aggro * (env.darkness > 0.5 ? 1.25 : 1) * (pl.crouch ? 0.55 : 1);   // skradanie zmniejsza zasięg wykrycia
    const canSee = !pl.dead && dist < aggro && this.lineClear(pl, env.world);
    this.t += dt;
    switch (this.state) {
      case 'idle': {
        if (canSee) { this.enter('chase'); env.onAlert && env.onAlert(this); break; }
        this.wanderWait -= dt;
        if (!this.wander && this.wanderWait <= 0) {
          const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 26;
          this.wander = { x: this.home.x + Math.cos(a) * r, y: this.home.y + Math.sin(a) * r * 0.6 };
        }
        if (this.wander) {
          const wx = this.wander.x - this.x, wy = this.wander.y - this.y, wd = Math.hypot(wx, wy);
          if (wd < 2) { this.wander = null; this.wanderWait = 2 + Math.random() * 4; }
          else { const s = this.def.speed * 0.45 * dt; this.step(wx / wd * s, wy / wd * s, env.world); this.facing = faceOf(wx, wy); }
        }
        break;
      }
      case 'chase': {
        const homeD = Math.hypot(this.home.x - this.x, this.home.y - this.y);
        if (pl.dead || dist > this.def.leash || homeD > this.def.leash * 1.4) { this.enter('return'); break; }
        this.facing = faceOf(dx, dy);
        if (dist <= this.def.range && this.t > 0.15) { this.enter('windup'); break; }
        if (dist > 11) { const s = this.def.speed * dt; this.step(dx / dist * s, dy / dist * s, env.world); }
        break;
      }
      case 'return': {
        const hx = this.home.x - this.x, hy = this.home.y - this.y, hd = Math.hypot(hx, hy);
        if (canSee && hd < this.def.leash) { this.enter('chase'); break; }
        if (hd < 4) { this.hp = Math.min(this.def.hp, this.hp + this.def.hp * 0.5); this.enter('idle'); break; }
        const s = this.def.speed * 0.8 * dt; this.step(hx / hd * s, hy / hd * s, env.world); this.facing = faceOf(hx, hy);
        break;
      }
      case 'windup': {                                                    // zapowiedź ciosu: da się uniknąć
        this.facing = faceOf(dx, dy);
        if (this.t >= this.def.windup) {
          this.enter('strike');
          const d = dist || 1; this.sdx = dx / d; this.sdy = dy / d; this.struck = false;
        }
        break;
      }
      case 'strike': {
        const near = Math.hypot(pl.x - this.x, pl.y - this.y) < 9;            // nie wchodzi w gracza
        const s = near ? 0 : this.def.dash * dt * (this.t < STRIKE_T ? 1 : 0);
        this.step(this.sdx * s, this.sdy * s, env.world);
        const ready = this.weapon ? this.t >= STRIKE_T * ((HIT_P - 0.24) / 0.28) : true;
        if (!this.struck && ready && Math.hypot(pl.x - this.x, pl.y - this.y) <= this.def.hitRange) { this.struck = true; env.onStrike && env.onStrike(this); }
        if (this.t >= STRIKE_T) this.enter('recover');
        break;
      }
      case 'recover': {
        if (this.t >= this.def.cooldown) this.enter(canSee ? 'chase' : 'return');
        break;
      }
      case 'stagger': {
        if (this.t >= this.stun) this.enter('chase');
        break;
      }
    }
  }

  enter(s) { this.state = s; this.t = 0; if (s === 'idle') { this.wander = null; this.wanderWait = 2 + Math.random() * 3; } }

  // Zwraca true, gdy cios zabił. from = środek ciosu (kierunek odrzutu)
  hurt(dmg, fx, fy, crit, power = 1) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = power > 1 ? 0.2 : 0.14; this.barT = 4; this.shiver = 0.2;
    const dx = this.x - fx, dy = this.y - fy, d = Math.hypot(dx, dy) || 1;
    const k = (crit ? 1.4 : 1) * power * this.def.knock * 22;
    this.kx = dx / d * k; this.ky = dy / d * k * 0.6;
    if (this.hp <= 0) { this.alive = false; this.deadT = 0; return true; }
    this.stun = (crit ? 0.42 : 0.28) + (power > 1 ? 0.25 : 0);
    if (this.state === 'idle' || this.state === 'return') this.facing = faceOf(-dx, -dy);
    this.enter('stagger');
    return false;
  }

  // Sparowany cios: wróg odbity i ogłuszony na dłużej
  parried(fx, fy) {
    const dx = this.x - fx, dy = this.y - fy, d = Math.hypot(dx, dy) || 1;
    this.kx = dx / d * 150; this.ky = dy / d * 90; this.flash = 0.2; this.shiver = 0.3; this.stun = 1.1; this.barT = 4;
    this.enter('stagger');
  }

  // Klatka: wilk ma własne klatki ataku (kuczenie, skok), reszta chodzi/stoi; bandyta wymachuje bronią (compose)
  frameInfo() {
    const a = this.gfx.anims[this.facing];
    let anim = 'idle', idx = 0, list;
    if (this.state === 'windup' && a.attack) { anim = 'attack'; idx = 0; }
    else if (this.state === 'strike' && a.attack) { anim = 'attack'; idx = 1; }
    else if (['chase', 'return'].includes(this.state) || (this.state === 'idle' && this.wander)) anim = a.walk ? 'walk' : 'idle';
    list = a[anim] || a.idle;
    if (anim !== 'attack') idx = Math.floor(this.animTime / FRAME[anim]) % list.length;
    return list[idx];
  }

  swingP() {
    if (!this.weapon) return null;
    if (this.state === 'windup') return Math.min(0.24, 0.24 * this.t / this.def.windup);
    if (this.state === 'strike') return 0.24 + 0.28 * Math.min(1, this.t / STRIKE_T);
    if (this.state === 'recover') return Math.min(0.72, 0.52 + 0.2 * (this.t / 0.25));
    return null;
  }

  sortables() {
    if (!this.visible) return [];
    const img = this.frameInfo(), f = this.gfx.foot;
    const dying = !this.alive;
    if (dying) {                                                           // upadek: obrót wokół stóp, leży, potem blaknie
      const u = Math.min(1, this.deadT / 0.32), e = 1 - Math.pow(1 - u, 2), ang = (this.fall ?? (this.fall = this.kx >= 0 ? 1 : -1)) * 1.5 * e;
      const wh = this.deadT < 0.1;
      const cv = topple(img, f, ang, wh ? '#ffffff' : null);
      const fade = this.deadT < 0.45 ? 1 : Math.max(0, 1 - (this.deadT - 0.45) / 0.45);
      return [{ footY: Math.round(this.y), footX: Math.round(this.x), id: 2000 + this.n, x: Math.round(this.x) - Math.round(cv.width / 2), y: Math.round(this.y) - f.y - MARGIN, img: cv, alpha: fade }];
    }
    let flashColor = null, mixAmt = 1;
    if (this.flash > 0 || (dying && this.deadT < 0.15)) flashColor = '#ffffff';
    else if (this.alive && this.state === 'windup' && Math.floor(this.t / 0.07) % 2 === 0) { flashColor = '#ffc860'; mixAmt = 0.5; }
    const sp = this.alive ? this.swingP() : null;
    const lunge = this.state === 'windup' ? this.back(-2) : this.state === 'strike' ? this.back(this.t < STRIKE_T ? 1 : 0) : null;
    let out = img, ox = Math.round(this.x) - f.x, oy = Math.round(this.y) - f.y;
    if (sp !== null || flashColor) {
      out = compose(img, { foot: f, facing: this.facing, atk: sp !== null ? { kind: this.weapon, p: sp, sign: 1 } : null, tint: flashColor, tintMix: mixAmt, lunge });
      ox -= MARGIN; oy -= MARGIN;
    } else if (lunge) { ox += Math.round(lunge[0]); oy += Math.round(lunge[1]); }
    if (this.shiver > 0 && this.alive) { ox += Math.round((Math.random() - 0.5) * 2.4); }
    const alpha = dying ? Math.max(0, 1 - (this.deadT - 0.15) / 0.75) : 1;
    return [{ footY: Math.round(this.y), footX: Math.round(this.x), id: 2000 + this.n, x: ox, y: oy + (dying ? Math.min(3, this.deadT * 8) : 0), img: out, alpha }];
  }

  back(amount) { const [dx, dy] = DIRS[this.facing]; return [dx * amount, dy * amount]; }

  drawUnderlay(ctx) {
    if (!this.visible) return;
    const sh = this.gfx.shadowImg;
    ctx.globalAlpha = this.alive ? 0.4 : 0.4 * Math.max(0, 1 - this.deadT / 0.9);
    ctx.drawImage(sh.canvas, Math.round(this.x + 1 - sh.ox), Math.round(this.y - 1 - sh.oy));
    ctx.globalAlpha = 1;
  }

  // Pasek zdrowia nad głową (tylko po trafieniu): ciemna ramka, czerwień, biała smuga utraty
  drawBar(ctx) {
    if (!this.alive || !this.active || this.barT <= 0) return;
    const w = 16, x = Math.round(this.x - w / 2), y = Math.round(this.y - this.gfx.h - 2 + (this.gfx.h > 30 ? 6 : 8));
    ctx.globalAlpha = Math.min(1, this.barT / 0.6);
    ctx.fillStyle = '#1a0e14'; ctx.fillRect(x - 1, y - 1, w + 2, 4);
    ctx.fillStyle = '#4a1824'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = '#e8d8c0'; ctx.fillRect(x, y, Math.round(w * this.barHp / this.def.hp), 2);
    ctx.fillStyle = '#b02a3a'; ctx.fillRect(x, y, Math.round(w * this.hp / this.def.hp), 2);
    ctx.fillStyle = '#e0505a'; ctx.fillRect(x, y, Math.round(w * this.hp / this.def.hp), 1);
    ctx.globalAlpha = 1;
  }
}
