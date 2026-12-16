// Przeciwnik z AI zależnym od def.ai: zwykły (goni i tnie), 'pack' (wilk: okrąża stadem, atakuje po kolei),
// 'shield' (rozbójnik z tarczą: blokuje z frontu, gard pęka od poise), 'archer' (łucznik: trzyma dystans, strzela z telegrafem).
// Czuwa przy swoim leżu, wykrywa gracza, zapowiada cios (zamach/kuczenie/naciąg), uderza, odpoczywa. Dane: data/enemies.json, grafika: assets.npcs[def.sprite].
// Kolizja tylko podstawą (jak NPC); martwy znika po chwili i odradza się, gdy gracz jest daleko.
import { rect } from '../engine/objects.js';
import { compose, topple, WEAPONS, HIT_P, MARGIN } from '../gfx/combat_fx.js';
import { M } from '../world/combat_rules.js';
import { timeMul } from '../world/elements.js';
import { env as stoneEnv } from '../world/stones.js';
import { shieldImg, bowImg } from '../gfx/enemy_props.js';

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
    this.hp = this.def.hp; this.st = null;
    this.alive = true; this.active = false;
    this.facing = 'down'; this.state = 'idle'; this.t = 0; this.stun = 0; this.flash = 0;
    this.kx = 0; this.ky = 0; this.deadT = 0; this.animTime = Math.random() * 2;
    this.wander = null; this.wanderWait = 1 + Math.random() * 3;
    this.fall = undefined; this.shiver = 0;
    this.barT = 0; this.barHp = this.hp; this.struck = false; this.sdx = 0; this.sdy = 0; this.sign = 1;
    this.ang = Math.PI / 2; this.poise = this.maxPoise; this.poiseT = 0; this.shieldFlash = 0;
    this.side = this.n % 2 ? 1 : -1; this.ringOff = ((this.n * 7) % 11) - 5; this.patience = 1; this.cd = 0.5 + Math.random();
    this.pinned = 0; this.lost = 0; this.aimX = 0; this.aimY = 0; this.tell = false;
  }

  get ai() { return this.def.ai || 'melee'; }
  get maxPoise() { return this.def.shield ? this.def.shield.poise * M().poise : 0; }
  get windupT() { return this.def.windup * (this.ai === 'archer' ? M().arrowWind : M().enemyWind); }
  get guardUp() {                                                       // tarcza podniesiona: nie atakuje i nie jest ogłuszony
    if (!this.def.shield || !this.alive) return false;
    if (['windup', 'strike', 'stagger', 'broken'].includes(this.state)) return false;
    return this.state !== 'recover' || this.t > this.def.cooldown * M().enemyCd * 0.55;
  }
  // Czy cios z punktu (px, py) trafia w tarczę (przód w łuku ±arc od kierunku patrzenia)
  shieldBlocks(px, py) {
    if (!this.guardUp) return false;
    const ax = px - this.x, ay = py - this.y, d = Math.hypot(ax, ay) || 1;
    return (ax * Math.cos(this.ang) + ay * Math.sin(this.ang)) / d > this.def.shield.cos;
  }
  // Blok: zbija poise; zwraca true, gdy gard pękł
  blockHit(poiseDmg, fx, fy) {
    this.shieldFlash = 0.14; this.barT = 4; this.poiseT = 0; this.shiver = 0.1;
    const dx = this.x - fx, dy = this.y - fy, d = Math.hypot(dx, dy) || 1;
    this.kx = dx / d * 26; this.ky = dy / d * 16;
    this.poise -= poiseDmg;
    if (this.poise <= 0) { this.breakGuard(); return true; }
    return false;
  }
  // Pęknięcie gardy: ogłuszenie, otwarty na ciosy (x1,5 obrażeń), tarcza opuszczona
  breakGuard(time = M().brokenTime) {
    this.poise = 0; this.stun = time; this.flash = 0.2; this.shiver = 0.35; this.barT = 4;
    this.enter('broken');
  }
  // Mocne ogłuszenie (umiejętność Rozbicie): tarczę łamie, resztę przewraca na dłużej
  heavyStun(t) {
    if (this.def.shield) this.breakGuard(Math.max(t, M().brokenTime)); else { this.stun = t; this.shiver = 0.3; this.flash = 0.2; this.enter('stagger'); }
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
    dt *= timeMul(this);                                                   // żywioły: mróz spowalnia, zamrożony stoi
    if (env.frozen) return;
    if (this.kx || this.ky) {                                              // odrzut po trafieniu
      this.step(this.kx * dt, this.ky * dt, env.world);
      const f = Math.pow(0.0012, dt); this.kx *= f; this.ky *= f;
      if (Math.hypot(this.kx, this.ky) < 6) this.kx = this.ky = 0;
    }
    const aggro = this.def.aggro * (env.darkness > 0.5 ? 1.25 : 1) * (pl.crouch ? 0.55 : 1) * (env.vis ?? 1) * (stoneEnv.bonus === 'cma' && stoneEnv.night ? 0.85 : 1);   // skradanie zmniejsza zasięg wykrycia
    const canSee = !pl.dead && dist < aggro && this.lineClear(pl, env.world);
    const tune = M();
    this.t += dt;
    if (this.shieldFlash > 0) this.shieldFlash -= dt;
    if (this.def.shield) {                                              // poise wraca po chwili bez trafień; tarcza obraca się w stronę gracza z ograniczoną prędkością
      this.poiseT += dt;
      if (this.poise < this.maxPoise && this.state !== 'broken' && this.poiseT > 2.2) this.poise = Math.min(this.maxPoise, this.poise + 14 * dt);
      if (['chase', 'recover', 'windup', 'circle'].includes(this.state) && !pl.dead) {
        const want = Math.atan2(dy, dx), diff = Math.atan2(Math.sin(want - this.ang), Math.cos(want - this.ang));
        const maxTurn = tune.enemyTurn * (this.state === 'windup' ? 0.35 : 1) * dt;
        this.ang += Math.max(-maxTurn, Math.min(maxTurn, diff));
      }
    }
    switch (this.state) {
      case 'idle': {
        if (canSee) { this.alertUp(env); break; }
        this.wanderWait -= dt;
        if (!this.wander && this.wanderWait <= 0) {
          const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 26;
          this.wander = { x: this.home.x + Math.cos(a) * r, y: this.home.y + Math.sin(a) * r * 0.6 };
        }
        if (this.wander) {
          const wx = this.wander.x - this.x, wy = this.wander.y - this.y, wd = Math.hypot(wx, wy);
          if (wd < 2) { this.wander = null; this.wanderWait = 2 + Math.random() * 4; }
          else { const s = this.def.speed * 0.45 * dt; this.step(wx / wd * s, wy / wd * s, env.world); this.facing = faceOf(wx, wy); this.ang = Math.atan2(wy, wx); }
        }
        break;
      }
      case 'chase': {
        const homeD = Math.hypot(this.home.x - this.x, this.home.y - this.y);
        if (pl.dead || dist > this.def.leash || homeD > this.def.leash * 1.4) { this.enter('return'); break; }
        this.facing = faceOf(dx, dy);
        if (this.ai === 'archer') { this.enter('kite'); break; }
        if (this.ai === 'pack' && dist <= this.def.circleR * 1.25) { this.enter('circle'); break; }
        if (this.ai !== 'pack' && dist <= this.def.range && this.t > 0.15) { this.enter('windup'); break; }
        const slow = this.def.shield ? 0.78 : 1;
        if (dist > 11) { const s = this.def.speed * slow * dt; this.step(dx / dist * s, dy / dist * s, env.world); }
        break;
      }
      case 'circle': {                                                  // wilk: krąży wokół gracza, w przeciwnych kierunkach niż towarzysz, czeka na swoją kolej
        if (pl.dead || dist > this.def.leash) { this.enter('return'); break; }
        this.facing = faceOf(dx, dy);
        const R = this.def.circleR + this.ringOff, d = dist || 1;
        const radial = Math.max(-1, Math.min(1, (dist - R) / 14)), s = this.def.speed * 0.95 * dt;
        this.step((-dy / d * this.side * 0.85 + dx / d * radial * 0.95) * s, (dx / d * this.side * 0.85 + dy / d * radial * 0.95) * s, env.world);
        if (dist > R * 2.4) { this.enter('chase'); break; }
        if (this.t > this.patience && dist < R + 14 && this.attackSlot(env, pl)) this.enter('windup');
        break;
      }
      case 'kite': {                                                    // łucznik: utrzymuje dystans, ucieka przed zwarciem, strzela, gdy ma czyste pole
        if (pl.dead || dist > this.def.leash * 1.25) { this.enter('return'); break; }
        this.facing = faceOf(dx, dy);
        const d = dist || 1, sp = this.def.speed * dt, bx = this.x, by = this.y;
        let mx = 0, my = 0, k = 1;
        if (dist < this.def.keepMin) { mx = -dx / d; my = -dy / d; k = 1.12; }
        else if (dist > this.def.keepMax) { mx = dx / d; my = dy / d; }
        else { mx = -dy / d * this.side * 0.45; my = dx / d * this.side * 0.45; }
        this.step(mx * sp * k, my * sp * k, env.world);
        if (dist < this.def.keepMin && Math.hypot(this.x - bx, this.y - by) < sp * 0.3) this.pinned += dt; else this.pinned = Math.max(0, this.pinned - dt);
        this.cd -= dt;
        const clear = this.lineClear(pl, env.world);
        this.lost = clear ? 0 : this.lost + dt;
        if (this.lost > 3.5) { this.enter('return'); break; }
        if (this.cd <= 0 && clear && dist <= this.def.shootRange && (dist >= 24 || this.pinned > 0.5)) { this.aimX = pl.x; this.aimY = pl.y; this.enter('windup'); }
        break;
      }
      case 'return': {
        const hx = this.home.x - this.x, hy = this.home.y - this.y, hd = Math.hypot(hx, hy);
        if (canSee && hd < this.def.leash) { this.enter('chase'); break; }
        if (hd < 4) { this.hp = Math.min(this.def.hp, this.hp + this.def.hp * 0.5); this.poise = this.maxPoise; this.enter('idle'); break; }
        const s = this.def.speed * 0.8 * dt; this.step(hx / hd * s, hy / hd * s, env.world); this.facing = faceOf(hx, hy); this.ang = Math.atan2(hy, hx);
        break;
      }
      case 'windup': {                                                    // zapowiedź ciosu: da się uniknąć
        this.facing = faceOf(dx, dy);
        if (this.ai === 'archer') {                                        // celuje w gracza, ostatnie 0,3 s namiar jest zablokowany (unik możliwy)
          if (this.t < this.windupT - 0.3) { this.aimX = pl.x; this.aimY = pl.y; }
          if (this.t >= this.windupT) {
            const ax = this.aimX - this.x, ay = this.aimY - this.y, al = Math.hypot(ax, ay) || 1;      // lot po płaszczyźnie ziemi (strzała wizualnie na wysokości piersi)
            env.onShoot && env.onShoot(this, ax / al, ay / al, this.x, this.y - 14);
            this.cd = this.def.cooldown * tune.enemyCd; this.enter('recover');
          }
          break;
        }
        this.aimDir = [dx / (dist || 1), dy / (dist || 1)];
        if (this.t >= this.windupT) {
          this.enter('strike');
          const d = dist || 1; this.sdx = dx / d; this.sdy = dy / d; this.struck = false;
        }
        break;
      }
      case 'strike': {
        const near = Math.hypot(pl.x - this.x, pl.y - this.y) < 9;            // nie wchodzi w gracza
        const s = near ? 0 : this.def.dash * (this.move === 'bite' ? 1.3 : this.move === 'claw' ? 0.6 : 1) * dt * (this.t < STRIKE_T ? 1 : 0);
        this.step(this.sdx * s, this.sdy * s, env.world);
        const ready = this.weapon ? this.t >= STRIKE_T * ((HIT_P - 0.24) / 0.28) : true;
        if (!this.struck && ready && Math.hypot(pl.x - this.x, pl.y - this.y) <= this.def.hitRange) {
          this.struck = true;
          const r = env.onStrike && env.onStrike(this);
          if (this.move === 'bite' && r === 'hit') { this.enter('clamp'); env.onJaw && env.onJaw(this); break; }
        }
        if (this.t >= STRIKE_T) this.enter('recover');
        break;
      }
      case 'recover': {
        if (this.ai === 'archer') { this.cd -= dt; if (this.t >= 0.5) this.enter(canSee || dist < aggro * 1.4 ? 'kite' : 'return'); break; }
        if (this.t >= this.def.cooldown * tune.enemyCd) this.enter(canSee ? (this.ai === 'pack' ? 'circle' : 'chase') : 'return');
        break;
      }
      case 'howl': {                                                    // wycie przywódcy stada: przyzywa towarzyszy, chwila bezbronności
        this.facing = faceOf(dx, dy);
        if (this.t >= (this.def.howlT || 0.9)) this.enter('chase');
        break;
      }
      case 'clamp': {                                                   // szczęka zaciśnięta na graczu: trzyma się go, szarpie, puszcza po chwili
        if (pl.dead) { this.enter('recover'); break; }
        const d = dist || 1, hold = 11;                                  // dociąga się do gracza
        this.step((dx / d * (d - hold)) * Math.min(1, dt * 10), (dy / d * (d - hold)) * Math.min(1, dt * 10), env.world);
        this.facing = faceOf(dx, dy);
        if (this.t >= (this.def.clampT || 1.1)) { this.cd = 0; this.enter('recover'); }
        break;
      }
      case 'stagger': {
        if (this.t >= this.stun) this.enter(this.ai === 'archer' ? 'kite' : 'chase');
        break;
      }
      case 'broken': {                                                    // gard pęknięty: stoi otwarty
        if (this.t >= this.stun) { this.poise = this.maxPoise; this.enter('chase'); }
        break;
      }
    }
    if (this.tell) { this.tell = false; env.onTell && env.onTell(this); }
    if (this.def.shield) this.facing = faceOf(Math.cos(this.ang), Math.sin(this.ang));
  }

  alertUp(env) {
    const callR = this.def.howlR || 150, leader = this.def.howl && this.ai === 'pack';
    this.enter(leader ? 'howl' : 'chase'); env.onAlert && env.onAlert(this);
    if (leader) env.onHowl && env.onHowl(this);
    if (this.ai === 'pack') for (const o of env.enemies || []) if (o !== this && o.present && o.ai === 'pack' && o.state === 'idle' && Math.hypot(o.x - this.x, o.y - this.y) < callR) o.enter('chase');
  }

  // Kolejka stada: naraz atakuje packMax wilków (tryb B: tylko gdy gracz jest otwarty albo po długim czekaniu)
  attackSlot(env, pl) {
    const tune = M();
    let n = 0;
    for (const o of env.enemies || []) if (o !== this && o.present && o.ai === 'pack' && (o.state === 'windup' || o.state === 'strike')) n++;
    if (n >= tune.packMax) return false;
    if (!tune.packWaitsOpening) return true;
    const open = (pl.atk && pl.atk.t / pl.atk.dur > 0.55) || pl.stumble > 0 || pl.tired || pl.guardT < 0 && pl.roll;
    return open || this.t > this.patience + 3.2;
  }

  enter(s) {
    this.state = s; this.t = 0;
    if (s === 'idle') { this.wander = null; this.wanderWait = 2 + Math.random() * 3; }
    if (s === 'circle') this.patience = (0.5 + Math.random() * 1.1) * M().packPatience + (this.n % 3) * 0.35;
    if (s === 'windup') { this.tell = true; const mv = this.def.moves; if (mv) this.move = Math.random() < mv.bite ? 'bite' : 'claw'; }
  }

  // Zwraca true, gdy cios zabił. from = środek ciosu (kierunek odrzutu)
  hurt(dmg, fx, fy, crit, power = 1) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = power > 1 ? 0.2 : 0.14; this.barT = 4; this.shiver = 0.2;
    const dx = this.x - fx, dy = this.y - fy, d = Math.hypot(dx, dy) || 1;
    const k = (crit ? 1.4 : 1) * power * this.def.knock * 22;
    this.kx = dx / d * k; this.ky = dy / d * k * 0.6;
    if (this.hp <= 0) { this.alive = false; this.deadT = 0; return true; }
    this.stun = (crit ? 0.42 : 0.28) + (power > 1 ? 0.25 : 0);
    if (this.state === 'idle' || this.state === 'return') { this.facing = faceOf(-dx, -dy); this.ang = Math.atan2(-dy, -dx); }
    if (this.state === 'broken') return false;                              // pęknięta garda: trwa dalej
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
    const atk = this.def.moves ? (this.move || 'claw') : 'attack';
    if (this.state === 'windup' && a[atk]) { anim = atk; idx = 0; }
    else if (this.state === 'strike' && a[atk]) { anim = atk; idx = 1; }
    else if (this.state === 'clamp' && a.clamp) { anim = 'clamp'; idx = Math.floor(this.t / 0.09) % a.clamp.length; }
    else if (this.state === 'howl' && a.howl) { anim = 'howl'; idx = 0; }
    else if ((this.state === 'stagger' || this.state === 'broken') && a.hit) { anim = 'hit'; idx = 0; }
    else if (['chase', 'return', 'circle', 'kite'].includes(this.state) || (this.state === 'idle' && this.wander)) anim = a.walk ? 'walk' : 'idle';
    list = a[anim] || a.idle;
    if (anim === 'idle' || anim === 'walk') idx = Math.floor(this.animTime / FRAME[anim]) % list.length;
    return list[idx];
  }

  swingP() {
    if (!this.weapon) return null;
    if (this.state === 'windup') return Math.min(0.24, 0.24 * this.t / this.windupT);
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
    else if (this.alive && this.st && this.st.tint) { flashColor = this.st.tint.c; mixAmt = this.st.tint.mix; }
    const sp = this.alive ? this.swingP() : null;
    const lunge = this.state === 'windup' ? this.back(-2) : this.state === 'strike' ? this.back(this.t < STRIKE_T ? 1 : 0) : null;
    let out = img, ox = Math.round(this.x) - f.x, oy = Math.round(this.y) - f.y;
    if (sp !== null || flashColor) {
      out = compose(img, { foot: f, facing: this.facing, atk: sp !== null ? { kind: this.weapon, p: sp, sign: 1 } : null, tint: flashColor, tintMix: mixAmt, lunge });
      ox -= MARGIN; oy -= MARGIN;
    } else if (lunge) { ox += Math.round(lunge[0]); oy += Math.round(lunge[1]); }
    if (this.shiver > 0 && this.alive) { ox += Math.round((Math.random() - 0.5) * 2.4); }
    const alpha = dying ? Math.max(0, 1 - (this.deadT - 0.15) / 0.75) : 1;
    const list = [{ footY: Math.round(this.y), footX: Math.round(this.x), id: 2000 + this.n, x: ox, y: oy + (dying ? Math.min(3, this.deadT * 8) : 0), img: out, alpha }];
    const prop = this.propSortable(ox + (sp !== null || flashColor ? MARGIN : 0), oy + (sp !== null || flashColor ? MARGIN : 0));
    if (prop) list.push(prop);
    return list;
  }

  // Tarcza (rozbójnik) albo łuk (łucznik) w dłoni: osobny element sortowany tuż przed/za ciałem
  propSortable(bx, by) {
    const f = this.gfx.foot, face = this.facing, cx = Math.round(this.x), cy = Math.round(this.y);
    const side = face === 'right' ? 1 : face === 'left' ? -1 : 0;
    if (this.def.shield) {
      const low = !this.guardUp, flash = this.shieldFlash > 0 || (this.state === 'broken' && Math.floor(this.t / 0.1) % 2 === 0);
      const img = shieldImg(face, low, flash);
      const ox = side ? cx + side * 7 - Math.floor(img.width / 2) : cx - (face === 'down' ? 8 : -6) - Math.floor(img.width / 2);
      const oy = cy - (low ? 17 : 24) + (this.state === 'broken' ? 4 : 0);
      return { footY: cy + (face === 'up' ? -0.3 : 0.3), footX: cx, id: 2000 + this.n + 0.5, x: ox, y: oy, img, alpha: 1 };
    }
    if (this.def.bow) {
      const drawn = this.state === 'windup' ? Math.min(1, this.t / Math.max(0.1, this.windupT)) : 0;
      const img = bowImg(face, drawn);
      const ox = side ? cx + side * 6 - Math.floor(img.width / 2) : cx - (face === 'down' ? 8 : -8) - Math.floor(img.width / 2);
      return { footY: cy + (face === 'up' ? -0.3 : 0.3), footX: cx, id: 2000 + this.n + 0.5, x: ox, y: cy - 28, img, alpha: 1 };
    }
    return null;
  }

  back(amount) { const [dx, dy] = DIRS[this.facing]; return [dx * amount, dy * amount]; }

  drawUnderlay(ctx) {
    if (!this.visible) return;
    const sh = this.gfx.shadowImg;
    ctx.globalAlpha = this.alive ? 0.4 : 0.4 * Math.max(0, 1 - this.deadT / 0.9);
    ctx.drawImage(sh.canvas, Math.round(this.x + 1 - sh.ox), Math.round(this.y - 1 - sh.oy));
    ctx.globalAlpha = 1;
    this.drawTell(ctx);
  }

  // Telegraf ciosu na ziemi: pas ostrzegawczy w kierunku uderzenia (rośnie i czerwienieje w trakcie zapowiedzi);
  // łucznik rysuje linię strzału do punktu, w który celuje
  drawTell(ctx) {
    if (!this.alive || this.state !== 'windup') return;
    const u = Math.min(1, this.t / Math.max(0.1, this.windupT));
    let ux, uy, len, w;
    if (this.ai === 'archer') {
      const ax = this.aimX - this.x, ay = this.aimY - this.y, l = Math.hypot(ax, ay) || 1;
      ux = ax / l; uy = ay / l; len = Math.min(this.def.shootRange + 30, 150); w = 1;
    } else {
      const a = this.aimDir || [0, 1]; ux = a[0]; uy = a[1];                // namiar śledzi gracza do końca zapowiedzi
      len = this.def.dash * STRIKE_T + this.def.hitRange; w = this.ai === 'pack' ? 3 : 5;
    }
    const col = u > 0.66 ? '#ff4a30' : u > 0.33 ? '#ff9a3a' : '#ffd060', ox = this.x, oy = this.y - 2;
    const px = -uy, py = ux;                                           // prostopadła
    if (this.ai === 'archer') {                                        // linia strzału: przerywana, na końcu celownik
      ctx.fillStyle = col;
      for (let i = 6; i < len; i += 1) {
        if (Math.floor(i / 3) % 2) continue;
        ctx.globalAlpha = 0.3 + 0.6 * u; ctx.fillRect(Math.round(ox + ux * i), Math.round(oy + uy * i), 1, 1);
      }
      const tx = Math.round(this.aimX), ty = Math.round(this.aimY);
      ctx.globalAlpha = 0.4 + 0.6 * u;
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillRect(tx + dx, ty + dy, 1, 1);
      ctx.globalAlpha = 1; return;
    }
    const reach = Math.round(len * (0.5 + 0.5 * Math.min(1, u * 1.6))), wmax = this.ai === 'pack' ? 6 : 9, startW = 1.5;
    for (let i = 3; i < reach; i++) {                                  // klin: wypełnienie + jaśniejsze krawędzie + szewrony
      const k = i / len, half = startW + (wmax - startW) * k;
      for (let j = -Math.round(half); j <= Math.round(half); j++) {
        const edge = Math.abs(j) >= Math.round(half), chev = ((i + Math.round(Math.abs(j) * 1.5)) % 7) === 0;
        ctx.globalAlpha = edge ? 0.55 + 0.4 * u : chev ? 0.35 + 0.4 * u : 0.14 + 0.3 * u;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ox + ux * i + px * j), Math.round(oy + uy * i + py * j), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Pasek zdrowia nad głową (tylko po trafieniu): ciemna ramka, czerwień, biała smuga utraty
  drawBar(ctx) {
    if (!this.alive || !this.active || this.barT <= 0) return;
    const w = 16, x = Math.round(this.x - w / 2), y = Math.round(this.y - this.gfx.h - 2 + (this.gfx.h > 30 ? 3 : 8));
    ctx.globalAlpha = Math.min(1, this.barT / 0.6);
    ctx.fillStyle = '#1a0e14'; ctx.fillRect(x - 1, y - 1, w + 2, 4);
    ctx.fillStyle = '#4a1824'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = '#e8d8c0'; ctx.fillRect(x, y, Math.round(w * this.barHp / this.def.hp), 2);
    ctx.fillStyle = '#b02a3a'; ctx.fillRect(x, y, Math.round(w * this.hp / this.def.hp), 2);
    ctx.fillStyle = '#e0505a'; ctx.fillRect(x, y, Math.round(w * this.hp / this.def.hp), 1);
    if (this.def.shield) {                                                  // pasek gardy (poise): złoty, miga, gdy pęknięta
      const pf = Math.max(0, this.poise / this.maxPoise), by = y + 4;
      ctx.fillStyle = '#1a0e14'; ctx.fillRect(x - 1, by - 1, w + 2, 3);
      ctx.fillStyle = '#3a2a14'; ctx.fillRect(x, by, w, 1);
      ctx.fillStyle = this.state === 'broken' && Math.floor(this.t / 0.1) % 2 ? '#ffffff' : '#e8b040'; ctx.fillRect(x, by, Math.round(w * pf), 1);
    }
    ctx.globalAlpha = 1;
  }
}
