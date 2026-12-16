// Gracz: bohater 24x40 (tools/art/hero.py). Ruch WASD, sprint z powidokami i kurzem,
// kolizja tylko hitboxem stóp z podstawami obiektów, animacje w 4 kierunkach (stanie, chód, sprint).
import { rect } from '../engine/objects.js';
import { deckLift } from '../r3d/bridges.js';
import { compose, tumble, WEAPONS, MARGIN, HIT_P } from '../gfx/combat_fx.js';
import { STANCE } from '../world/character.js';
import { composeRoll, RM } from '../gfx/roll.js';
import { holster, anchor, freeArm, drawArm, ease, REACH } from '../gfx/draw_arm.js';
import { composeGreat, greatStep, greatSkill, greatState, bladeAt, GM, MOVESET } from '../gfx/great.js';

export const SIT_DRINK_FRAME = 0.32;   // czas jednej klatki picia (8 klatek, sitting.py)

const WALK_SPEED = 64;   // piksele świata na sekundę
const RUN_SPEED = 112;
const FRAME_TIME = { idle: 0.3, walk: 0.075, run: 0.055 };
const SLIP = true;   // poślizg przy sprincie po mokrej lub ośnieżonej drodze (false = wyłączony)
const ATK_STYLE = { sword: 'slash', katana: 'iai', spear: 'thrust', axe: 'heavy', club: 'heavy', cleaver: 'heavy', knife: 'stab', fist: 'punch' };   // style z tools/art/hero_attack.py
// Rozciąganie klatki od stóp (sq > 1 w górę, < 1 przysiad), jak w ulcie włóczni. ox, oy = stopy w płótnie.
function squash(img, ox, oy, sq) {
  if (Math.abs(sq - 1) < 0.02) return img;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(ox, oy); g.scale(2 - sq, sq); g.drawImage(img, -ox, -oy);
  cv.blade = img.blade; return cv;
}
// sq w czasie: klucze [p, sq], liniowo
const curve = (keys, p) => { for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return x + (y - x) * (p - a) / (b - a || 1); } return keys[keys.length - 1][1]; };
const SQ_ATK = [[0, 1], [0.18, 0.92], [0.24, 0.93], [0.34, 1.07], [0.48, 1], [0.6, 0.95], [1, 1]];
const SQ_JUMP = [[0, 1], [0.1, 0.8], [0.18, 1.18], [0.45, 1.02], [0.75, 1.06], [0.82, 1], [0.86, 0.78], [1, 1]];
const SQ_ROLL = [[0, 1], [0.08, 0.86], [0.2, 1.04], [0.8, 1], [0.9, 0.84], [1, 1]];

const DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

// Dodatkowe animacje (tools/art/hero_extra.py): czas trwania, pętla, czas klatki (ft); warm trwa, dopóki gracz stoi przy ogniu
const ACTS = {
  wave: { dur: 2.0, loop: true, ft: 0.16 }, bow: { dur: 1.5 }, shrug: { dur: 1.2 }, dance: { dur: 6.4, loop: true, ft: 0.2 },
  salute: { dur: 1.8 }, clap: { dur: 2.2, loop: true, ft: 0.14 }, cheer: { dur: 2.2, loop: true, ft: 0.18 }, laugh: { dur: 2.4, loop: true, ft: 0.16 },
  toast: { dur: 2.6 }, threat: { dur: 1.9, loop: true, ft: 0.12 }, touched: { dur: 2.4, loop: true, ft: 0.4 }, point: { dur: 1.6 }, finger: { dur: 2.0, loop: true, ft: 0.14 },
  drink: { dur: 2.2 }, shake: { dur: 1.1, loop: true, ft: 0.07 }, warm: { dur: Infinity, loop: true, ft: 0.45 },
  // losowe animacje bezczynności (envUpdate): look = rozglądanie się obrotem postaci, rub = zacieranie rąk (klatki warm)
  stretch: { dur: 2.2 }, yawn: { dur: 2.0 }, cloak: { dur: 1.8 }, scratch: { dur: 1.8, loop: true, ft: 0.2 }, kick: { dur: 1.5 },
  pouch: { dur: 2.0 }, lean: { dur: 5.5, loop: true, ft: 0.9 }, look: { dur: 3.6 }, rub: { dur: 2.6, loop: true, ft: 0.12, frames: 'warm' },
};
const IDLE_POOL = [   // [nazwa, waga bazowa, warunek(env)]
  ['stretch', 3, () => true], ['yawn', 1, () => true], ['look', 3, () => true], ['cloak', 2, () => true], ['scratch', 2, () => true],
  ['kick', 2, (e) => e.outdoor], ['pouch', 2, () => true], ['shrug', 1, () => true], ['lean', 2, (e) => e.weapon], ['drink', 1, (e) => e.outdoor],
  ['rub', 0, (e) => e.cold], ['shake', 0, (e) => e.rain],
];
const LOW = new Set(['fence', 'bench', 'crate', 'bin', 'tub', 'baskets', 'seeds']);   // niskie przeszkody: da się przeskoczyć
const JUMP_PH = [0.12, 0.22, 0.42, 0.58, 0.8];   // granice klatek skoku: przysiad, odbicie, wznoszenie, szczyt, opadanie, lądowanie
const JUMP_H = 12, JUMP_DIST = 30, JUMP_DUR = 0.54;
let DROP = null;

const SHEATHE_DUR = 0.5;          // czas wyjmowania/chowania (s): sięgnięcie ręką, potem ruch z bronią
const FACE_ANG = { right: 0, down: 90, left: 180, up: 270 };
const lerp = (a, b, t) => a + (b - a) * t;
const angLerp = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;

// Wyjęta broń bez postawy z kreatora: kąt w dłoni (bezwzględny). Broń nisko przed sobą, włócznia grotem do góry.
// Przodem i tyłem czubek odchyla się na zewnątrz, po stronie dłoni.
function handAngle(kind, facing, handX) {
  const spear = kind === 'spear' || kind === 'staff';
  if (kind === 'bow') return facing === 'right' ? -80 : facing === 'left' ? -100 : handX < 0 ? -102 : -78;
  if (kind === 'totem') return facing === 'right' ? -55 : facing === 'left' ? -125 : handX < 0 ? -112 : -68;
  if (facing === 'right') return spear ? -65 : 55;
  if (facing === 'left') return spear ? -115 : 125;
  const out = handX < 0 ? 1 : -1;
  return spear ? -90 - 12 * out : 90 + 22 * out;
}

export class Player {
  constructor(x, y, hero) {
    this.hero = hero;    // klatki, punkt stóp i hitbox z assets/manifest.json
    this.x = x;          // punkt stóp (float, logika); rysowanie zaokrągla do pełnych pikseli
    this.y = y;
    this.facing = 'down';
    this.anim = 'idle';
    this.animTime = 0;
    this.ghosts = [];    // powidoki sprintu: {x, y, dir, anim, frame, age}
    this.dust = [];      // kurz spod butów: {x, y, vx, vy, age, life}
    this.ghostTimer = 0;
    this.carry = null;   // koszyk w dłoni: { img, ax, ay } (ustawia shopfloor.js)
    this.tired = false;  // brak kondycji: sprint zablokowany (ustawia main.js)
    this.running = false; this.moving = false;
    this.dustTimer = 0;
    this.slippery = false; this.sliding = false; this.svx = 0; this.svy = 0;
    // walka: zamach {kind, t, dur, sign, hit}, niewrażliwość po ranie, błysk rany, odrzut, brak przytomności
    this.atk = null; this.nextSign = 1; this.invuln = 0; this.flash = 0; this.kx = 0; this.ky = 0; this.dead = false;
    this.seat = null; this.drinkT = -1;   // siedzenie (seat z mapy) i picie z kufla (czas animacji)
    this.crouch = false; this.act = null; this.jump = null; this.sleep = null; this.cool = 0;   // kucanie, emotka/akcja, skok, sen w łóżku
    this.wetT = 0; this.idleT = 0; this.drops = [];                                          // mokry po deszczu, bezczynność, krople
    this.hitReady = false; this.buffer = 0; this.roll = null; this.dash = null; this.stumble = 0; this.atkGhost = 0; this.guardT = -1; this.guardKind = 'fist'; this.stance = null; this.sheathed = false; this.drawT = -1; this.drawDir = 'draw';
  }

  attacking() { return !!this.atk; }
  // Zamach: nie można zacząć nowego w trakcie (bufor 0,15 s pozwala płynnie łączyć ciosy)
  // opts: durMul (postawa broni / umiejętność), noMove (bez wypadu), skill (id umiejętności), force (omija ochronę przed nakładaniem zamachów)
  startAttack(kind, big = false, opts = {}) {
    if (this.jump || this.sleep || this.dash) return false;
    this.crouch = false; this.act = null;
    if (!opts.force && this.atk && this.atk.t / this.atk.dur < 0.7) { this.buffer = 0.18; return false; }
    const sid = { dash: 'q', whirl: 'r', smash: 'g' }[opts.skill];
    const sset = sid && WEAPONS[kind].big && this.hero.great && this.hero.great[this.facing][MOVESET[kind] || kind];
    if (sset && sset.skills) {                            // duży miecz: własne animacje Q/R/G („Młot”)
      const g = greatSkill(sset, sid);
      this.atk = { kind, t: 0, dur: g.total / 1000, sign: 1, hit: false, big: true, noMove: true, skill: opts.skill,
        great: { g, step: sid, dir: this.facing, ms: 0, seen: new Set(), type: WEAPONS[kind].big, move: MOVESET[kind] || kind, vec: opts.vec || DIRS[this.facing], xk: opts.xk ?? 1 } };
      this.atkGhost = 0;
      return true;
    }
    if (!opts.force && this.atk && this.atk.great && this.atk.skill && this.atk.t / this.atk.dur < 0.85) { this.buffer = 0.18; return false; }
    const set = !opts.skill && WEAPONS[kind].big && this.hero.great && this.hero.great[this.facing][MOVESET[kind] || kind];
    if (set) {                                            // duży miecz: własne 3 ciosy oburącz (src/gfx/great.js)
      const step = opts.step ?? (big ? 2 : 0), g = greatStep(set, step);
      this.atk = { kind, t: 0, dur: g.total / 1000 * (opts.durMul || 1), sign: 1, hit: false, big, noMove: true, skill: null,
        great: { g, step, dir: this.facing, ms: 0, seen: new Set(), type: WEAPONS[kind].big, move: MOVESET[kind] || kind } };
      this.atkGhost = 0;
      return true;
    }
    this.atk = { kind, t: 0, dur: WEAPONS[kind].dur * (big ? 1.3 : 1) * (opts.durMul || 1), sign: this.nextSign, hit: false, big, noMove: !!opts.noMove, skill: opts.skill || null };
    this.atkGhost = 0;
    this.nextSign = -this.nextSign;
    return true;
  }
  // Postęp ciosu dużym mieczem: wypad wg choreografii i zdarzenia (efekty w świecie)
  greatUpdate(a, world) {
    const G = a.great, g = G.g, before = G.ms, ms = Math.min(g.total, a.t / a.dur * g.total);
    G.ms = ms;
    const s = greatState(g, ms), dx = s.x - greatState(g, before).x, [fx, fy] = DIRS[G.dir];
    if (dx > 0) { const [vx, vy] = G.vec || [fx, fy], m = dx * 0.7 * (G.xk ?? 1); this.tryMove(vx * m, 0, world); this.tryMove(0, vy * m, world); }
    const F = this.greatFx;
    if (!F) return;
    const dp = () => ({ x: this.x - this.hero.foot.x, y: this.y - this.hero.foot.y });
    const at = (t, r) => { const q = bladeAt(greatState(g, t), r), o = dp(); return { x: o.x + q.x, y: o.y + q.y }; };
    const onGround = (t) => { const q = at(t, 30); return { x: this.x + Math.max(-30, Math.min(30, q.x - this.x)) + fx * 8, y: this.y + fy * 18 }; };
    g.keys.forEach((k, i) => {
      if (k.swing && !g.skill && G.move === 'klinga' && !G.seen.has('r' + i) && ms >= k.t0 + k.ms * 0.85) {           // ślad w powietrzu po zamachu
        G.seen.add('r' + i);
        F.ribbon(Array.from({ length: 17 }, (_, n) => at(k.t0 + k.ms * n / 16.5, 34)), this.weaponElem);
      }
      for (const ev of k.ev) {
        const when = k.t0 + (ev === 'drag' || ev === 'charge' || ev === 'load' || ev === 'jump' ? 0 : k.ms * (ev === 'rip' || ev === 'tear' || ev === 'gtear' ? 0.3 : 0.6));
        if (G.seen.has(i + ev) || ms < when) continue;
        G.seen.add(i + ev);
        const pts = ev === 'drag' ? Array.from({ length: 12 }, (_, n) => ({ x: at(k.t0 + k.ms * n / 11.5, 36).x, y: this.y + 1 + fy * 6 })) : null;
        if (g.skill) { F.skill(ev, { p: onGround(when), me: { x: this.x, y: this.y }, hit: at(when, 24), dir: [fx, fy], elem: this.weaponElem, support: this.support }); continue; }
        F.event(ev, { p: onGround(when), hit: at(when, ev === 'charge' ? 22 : 30), dir: [fx, fy], elem: this.weaponElem, support: this.support, type: G.type, ms: k.ms, pts });
      }
    });
  }
  // Doskok (umiejętność): szybki wypad w kierunku (dx, dy) z powidokami; cb po zakończeniu; inv = czas niewrażliwości
  startDash(dx, dy, dist, dur, inv, cb) {
    const d = Math.hypot(dx, dy) || 1;
    if (this.jump || this.sleep || this.roll || this.dash) return false;
    this.crouch = false; this.act = null; this.atk = null;
    this.dash = { t: 0, dur, dx: dx / d, dy: dy / d, speed: dist / dur * 1.25, inv, done: cb };
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (inv) this.invuln = Math.max(this.invuln, inv);
    return true;
  }
  // Unik (przewrót): krótki, szybki ślizg z niewrażliwością i powidokami
  startRoll(dx, dy, inv = 0.38) {
    const d = Math.hypot(dx, dy) || 1;
    if (this.jump || this.sleep) return;
    this.crouch = false; this.act = null;
    this.roll = { t: 0, dur: 0.34, dx: dx / d, dy: dy / d, inv };
    this.atk = null; this.invuln = Math.max(this.invuln, inv);
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  }
  // Ślizg (Z w biegu): dłuższy i niższy od uniku, bez niewrażliwości
  startSlide(dx, dy) {
    this.startRoll(dx, dy, 0);
    if (this.roll) Object.assign(this.roll, { dur: 0.5, slide: true });
  }
  consumeHit() { const h = this.hitReady; this.hitReady = false; return h; }
  hurt(fromX, fromY, power = 80) {
    const dx = this.x - fromX, dy = this.y - fromY, d = Math.hypot(dx, dy) || 1;
    this.kx = dx / d * power; this.ky = dy / d * power * 0.7;
    this.invuln = 0.75; this.flash = 0.14; this.act = null;
  }

  // Emotka lub akcja (klucze ACTS). mid = wywołanie w połowie (np. łyk z bukłaka). Zwraca false, gdy teraz nie można.
  startAct(name, mid = null) {
    const D = ACTS[name], X = this.hero.extra;
    if (!D || !X || this.act || this.jump || this.seat || this.dead || this.roll || this.atk || this.sleep) return false;
    this.crouch = false;
    if (this.facing === 'up' && !(X.up && X.up[name])) this.facing = 'down';
    this.act = { name, t: 0, dur: D.dur, loop: !!D.loop, ft: D.ft, fr: D.frames || name, mid, midDone: false, orig: this.facing };
    this.animTime = 0;
    return true;
  }
  // Skok w kierunku ruchu (albo patrzenia); niskie przeszkody (płot, ława, skrzynia) są przeskakiwane
  startJump(dx, dy) {
    if (!this.hero.extra || this.jump || this.cool > 0 || this.seat || this.dead || this.roll || this.atk || this.sleep) return false;
    this.crouch = false; this.act = null;
    const d = Math.hypot(dx, dy);
    let ux, uy;
    if (d) { ux = dx / d; uy = dy / d; this.facing = Math.abs(ux) > Math.abs(uy) ? (ux < 0 ? 'left' : 'right') : (uy < 0 ? 'up' : 'down'); }
    else [ux, uy] = DIRS[this.facing];
    this.jump = { t: 0, dur: JUMP_DUR, ux, uy, z: 0 };
    this.animTime = 0;
    return true;
  }
  jumpMove(dx, dy, world) {
    const nx = this.x + dx, ny = this.y + dy, h = world.collision.hit(this.baseRect(nx, ny));
    if (!h || (typeof h === 'object' && LOW.has(h.kind))) { this.x = nx; this.y = ny; }
  }
  updateJump(dt, world) {
    const j = this.jump;
    j.t += dt; this.animTime += dt;
    this.invuln = Math.max(0, this.invuln - dt); this.flash = Math.max(0, this.flash - dt);
    const p = j.t / j.dur, air = p >= 0.12 && p < 0.8;
    if (air) { const sp = JUMP_DIST / (0.68 * j.dur) * dt; this.jumpMove(j.ux * sp, 0, world); this.jumpMove(0, j.uy * sp, world); }
    j.z = air ? JUMP_H * Math.sin(Math.PI * (p - 0.12) / 0.68) : 0;
    if (p >= 1) this.land(world);
  }
  // Lądowanie na wolnym miejscu: najpierw dalej do przodu (do 14 px), potem z powrotem; kurz spod butów
  land(world) {
    const j = this.jump, free = (x, y) => !world.collision.hit(this.baseRect(x, y));
    if (!free(this.x, this.y)) {
      let done = false;
      for (let s = 1; !done && s <= 14; s++) if (free(this.x + j.ux * s, this.y + j.uy * s)) { this.x += j.ux * s; this.y += j.uy * s; done = true; }
      for (let s = 1; !done && s <= 34; s++) if (free(this.x - j.ux * s, this.y - j.uy * s)) { this.x -= j.ux * s; this.y -= j.uy * s; done = true; }
    }
    for (let i = 0; i < 6; i++) this.dust.push({ x: this.x + (Math.random() * 10 - 5), y: this.y - 1, vx: Math.random() * 14 - 7, vy: -4 - Math.random() * 5, age: 0, life: 0.4 });
    this.jump = null; this.cool = 0.2; this.animTime = 0;
  }
  // Otoczenie: deszcz moczy (po przestaniu opada otrząśnięcie), przy ogniu bohater grzeje dłonie. env: { rain, fire }
  envUpdate(dt, env) {
    if (env.rain) this.wetT = Math.min(60, this.wetT + dt); else this.wetT = Math.max(0, this.wetT - dt * 0.12);
    const idle = !this.moving && !this.act && !this.jump && !this.seat && !this.sleep && !this.atk && !this.roll && !this.dead && !this.crouch;
    this.idleT = idle ? this.idleT + dt : 0;
    if (!idle) this.nextIdle = 5 + Math.random() * 9;
    if (this.nextIdle === undefined) this.nextIdle = 6 + Math.random() * 8;
    // losowa bezczynność: po kilku-kilkunastu sekundach bez ruchu, zależna od kontekstu, bez powtórki dwóch ostatnich
    if (idle && !env.fire && this.idleT > this.nextIdle && !this.act) {
      const hist = this.idleHist || (this.idleHist = []);
      const pool = IDLE_POOL.filter(([n, , ok]) => ok(env) && !hist.includes(n))
        .map(([n, w]) => [n, n === 'yawn' && env.night ? 5 : n === 'rub' ? 6 : n === 'shake' ? 4 : w]).filter(([, w]) => w > 0);
      let r = Math.random() * pool.reduce((a, [, w]) => a + w, 0), pick = pool[0][0];
      for (const [n, w] of pool) { if ((r -= w) < 0) { pick = n; break; } }
      if (this.startAct(pick)) {
        hist.push(pick); if (hist.length > 2) hist.shift();
        if (pick === 'kick') this.kickT = 0.4;
      }
      this.idleT = 0; this.nextIdle = 5 + Math.random() * 9;
    }
    if (idle && !env.rain && this.wetT > 7 && this.idleT > 0.5) { this.startAct('shake'); this.wetT = 0; }
    else if (idle && env.fire && this.idleT > 1.4) this.startAct('warm');
    if (this.act && this.act.name === 'warm' && !env.fire) this.act = null;
  }

  update(dt, input, world) {
    if (this.drawT >= 0) { this.drawT += dt; if (this.drawT >= SHEATHE_DUR) this.drawT = -1; }
    if (this.seat) {            // siedzi: tylko animacja; wstawanie i picie obsługuje main.js
      this.moving = false; this.running = false; this.anim = 'idle';
      this.animTime += dt;
      this.invuln = Math.max(0, this.invuln - dt); this.flash = Math.max(0, this.flash - dt);
      if (this.drinkT >= 0) this.drinkT += dt;
      return;
    }
    this.cool = Math.max(0, this.cool - dt);
    if (this.sleep) {           // śpi w łóżku: rysuje go nakładka na łóżku (sortables)
      this.moving = false; this.running = false; this.anim = 'idle'; this.animTime += dt;
      return;
    }
    if (this.jump) { this.moving = false; this.running = false; this.updateJump(dt, world); return; }
    let mx = 0, my = 0;
    if (input.isDown('KeyA', 'ArrowLeft')) mx -= 1;
    if (input.isDown('KeyD', 'ArrowRight')) mx += 1;
    if (input.isDown('KeyW', 'ArrowUp')) my -= 1;
    if (input.isDown('KeyS', 'ArrowDown')) my += 1;

    if (this.dead || this.roll || this.dash) { mx = 0; my = 0; this.act = null; this.crouch = false; }
    const moving = mx !== 0 || my !== 0;
    if (this.crouch && moving && input.isDown('ShiftLeft', 'ShiftRight')) this.crouch = false;   // Shift w biegu = wstań i biegnij
    if (this.act && (moving || this.atk)) this.act = null;                                       // ruch lub cios przerywa emotkę
    const running = moving && !this.tired && !this.crouch && input.isDown('ShiftLeft', 'ShiftRight');
    this.running = running; this.moving = moving;   // dla kondycji w interfejsie
    const anim = this.roll || this.dash ? 'run' : !moving ? 'idle' : running ? 'run' : 'walk';
    if (anim !== this.anim) { this.anim = anim; this.animTime = 0; }

    let vx = 0, vy = 0;   // zadana prędkość (px/s)
    if (moving && dt > 0) {
      const len = Math.hypot(mx, my);
      const speed = (running ? RUN_SPEED : WALK_SPEED) * (this.crouch ? 0.5 : 1) * (this.speedMul ?? 1) * (this.jaw ? 0.5 : 1) * dt * (this.atk ? 0.3 : this.guardT >= 0 ? 0.4 : 1);
      // 2.5D (src/r3d): W idzie „od kamery” także przy obróconej kamerze; kierunek sprite'a liczony z klawiszy
      const yaw = Player.camYaw || 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const wx = mx * cs + my * sn, wy = -mx * sn + my * cs;
      vx = (wx / len) * speed / dt; vy = (wy / len) * speed / dt;
      if (this.atk) { /* kierunek zamachu jest zablokowany */ } else if (mx !== 0 && (my === 0 || Math.abs(mx) >= Math.abs(my))) this.facing = mx < 0 ? 'left' : 'right';
      else this.facing = my < 0 ? 'up' : 'down';
      // swobodna kamera (?kam): facing to kierunek w świecie, nie klawisz
      if (Player.camFree && !this.atk) this.facing = Math.abs(wx) > Math.abs(wy) ? (wx < 0 ? 'left' : 'right') : (wy < 0 ? 'up' : 'down');
    }
    // ślisko: po sprincie pęd zostaje przez chwilę (skręt i stop z poślizgiem); zwykły chód jest pewny
    const ice = SLIP && this.slippery && !this.roll && !this.dash && !this.jump && !this.dead;
    const gliding = ice && (running || (this.sliding && !moving));
    if (gliding) {
      const k = Math.min(1, dt * 5);
      this.svx += (vx - this.svx) * k; this.svy += (vy - this.svy) * k;
      const off = Math.hypot(vx - this.svx, vy - this.svy);
      if (off > 30 && Math.random() < dt * 30) this.dust.push({ x: this.x + Math.random() * 10 - 5, y: this.y - 1, vx: this.svx * 0.3 + Math.random() * 16 - 8, vy: -6 - Math.random() * 8, age: 0, life: 0.4, c: '#d8e8f8' });
    } else { this.svx = running ? vx : 0; this.svy = running ? vy : 0; }
    this.sliding = gliding && Math.hypot(this.svx, this.svy) > 10;
    const mvx = gliding ? this.svx : vx, mvy = gliding ? this.svy : vy;
    if (mvx) this.tryMove(mvx * dt, 0, world);
    if (mvy) this.tryMove(0, mvy * dt, world);
    this.animTime += dt;
    if (this.act) {
      const a = this.act;
      a.t += dt;
      if (a.mid && !a.midDone && a.t >= a.dur * 0.45) { a.midDone = true; a.mid(); }
      if (a.name === 'look') this.facing = ['down', 'left', 'left', 'right', 'right', 'down'][Math.min(5, Math.floor(a.t / a.dur * 6))];
      if (a.name === 'kick' && !a.kicked && a.t >= 0.5) {
        a.kicked = true; const f = DIRS[this.facing];
        this.drops.push({ x: this.x + f[0] * 8, y: this.y - 2 + f[1] * 6, vx: f[0] * 55 + (Math.random() * 10 - 5), vy: -45 + f[1] * 30, age: 0, life: 0.6, pebble: true });
      }
      if (a.name === 'shake' && Math.random() < 0.7) this.drops.push({ x: this.x + (Math.random() * 20 - 10), y: this.y - 20 - Math.random() * 12, vx: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 22), vy: -14 - Math.random() * 14, age: 0, life: 0.55 });
      if (a.t >= a.dur) { if (a.mid && !a.midDone) a.mid(); if (a.name === 'look') this.facing = a.orig; this.act = null; }
    }
    for (const d of this.drops) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 90 * dt; }
    this.drops = this.drops.filter((d) => d.age < d.life);
    this.invuln = Math.max(0, this.invuln - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.buffer = Math.max(0, this.buffer - dt);
    this.stumble = Math.max(0, this.stumble - dt);
    if (this.kx || this.ky) {
      this.tryMove(this.kx * dt, 0, world); this.tryMove(0, this.ky * dt, world);
      const f = Math.pow(0.001, dt); this.kx *= f; this.ky *= f;
      if (Math.hypot(this.kx, this.ky) < 5) this.kx = this.ky = 0;
    }
    if (this.roll) {
      const r = this.roll;
      r.t += dt;
      const sp = 150 * (1 - 0.55 * (r.t / r.dur)) * dt;
      this.tryMove(r.dx * sp, 0, world); this.tryMove(0, r.dy * sp, world);
      if (r.t < r.inv) this.invuln = Math.max(this.invuln, 0.05);
      this.ghostTimer = Math.min(this.ghostTimer, 0);
      if (r.t >= r.dur) this.roll = null;
    }
    if (this.dash) {
      const d = this.dash;
      d.t += dt;
      const sp = d.speed * (1 - 0.45 * (d.t / d.dur)) * dt;
      this.tryMove(d.dx * sp, 0, world); this.tryMove(0, d.dy * sp, world);
      if (d.inv) this.invuln = Math.max(this.invuln, 0.05);
      this.ghostTimer = Math.min(this.ghostTimer, 0);
      if (d.t >= d.dur) { const cb = d.done; this.dash = null; if (cb) cb(); }
    }
    if (this.atk) {
      const a = this.atk;
      a.t += dt;
      const p = a.t / a.dur;
      if (a.great) this.greatUpdate(a, world);
      if (p >= 0.24 && p < 0.52 && !a.noMove) {
        const [fx, fy] = DIRS[this.facing], sp = a.big ? 58 : 40;
        this.tryMove(fx * sp * dt, 0, world); this.tryMove(0, fy * sp * dt, world);
        this.atkGhost -= dt;
        if (this.atkGhost <= 0) { this.atkGhost = 0.035; this.ghosts.push({ x: Math.round(this.x), y: Math.round(this.y), dir: this.facing, anim: 'run', frame: 0, age: 0 }); }
      }
      if (!a.hit && p >= (a.great ? a.great.g.hitP : HIT_P)) { a.hit = true; this.hitReady = true; }
      if (p >= 1) this.atk = null;
    }

    // Sprint: 3 powidoki w chłodnym odcieniu i kurz spod butów
    this.ghostTimer -= dt;
    if ((running || this.roll || this.dash) && this.ghostTimer <= 0) {
      this.ghostTimer = 0.06;
      this.ghosts.push({ x: Math.round(this.x), y: Math.round(this.y), dir: this.facing, anim: 'run', frame: this.frameIndex(), age: 0 });
    }
    this.dustTimer -= dt;
    if (running && this.dustTimer <= 0) {
      this.dustTimer = 0.09;
      const [fx, fy] = DIRS[this.facing];
      this.dust.push({ x: this.x - fx * 5 + (Math.random() * 6 - 3), y: this.y - 1, vx: -fx * 8 + (Math.random() * 8 - 4), vy: -fy * 4 - 6, age: 0, life: 0.45 });
    }
    for (const g of this.ghosts) g.age += dt;
    this.ghosts = this.ghosts.filter((g) => g.age < 0.2);
    for (const d of this.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 18 * dt; }
    this.dust = this.dust.filter((d) => d.age < d.life);
  }

  tryMove(dx, dy, world) {
    const nx = this.x + dx, ny = this.y + dy;
    if (!world.collision.hit(this.baseRect(nx, ny))) {
      this.x = nx;
      this.y = ny;
    }
  }

  baseRect(x = this.x, y = this.y) {
    const b = this.hero.base;
    return rect(x + b.x, y + b.y, b.w, b.h);
  }

  facingPoint() {
    const [dx, dy] = DIRS[this.facing];
    return { x: this.x + dx * 10, y: this.y - 3 + dy * 10 };
  }

  // Chowanie i wyjmowanie broni (klawisz „schowaj broń”); to = true schowaj, false wyjmij
  setSheathed(to) {
    if (this.sheathed === to) return false;
    this.sheathed = to; this.drawT = 0; this.drawDir = to ? 'sheathe' : 'draw';
    return true;
  }

  // broń widoczna w dłoni: łuk, kostur i totem walczą jak nóż lub pałka, ale w ręce są sobą
  heldKind() { return this.noHand || this.guardKind; }

  // punkt dłoni z wyrzeźbionych klatek (względem stóp); bez nich przybliżony
  handPose() {
    const foot = this.hero.foot, hs = this.hero.hands && this.hero.hands[this.facing] && this.hero.hands[this.facing][this.anim];
    const h = hs && hs[this.frameIndex() % hs.length];
    const at = h ? [h[0] - foot.x, h[1] - foot.y] : [this.facing === 'right' ? 3 : this.facing === 'left' ? -3 : 5, -17];
    return { at, abs: handAngle(this.heldKind(), this.facing, at[0]), behind: this.facing === 'up' };
  }

  frameIndex() {
    const n = this.hero.anims[this.facing][this.anim].length;
    return Math.floor(this.animTime / FRAME_TIME[this.anim]) % n;
  }

  drawPos(x = this.x, y = this.y) {
    return { x: Math.round(x) - this.hero.foot.x, y: Math.round(y) - this.hero.foot.y - deckLift(x, y) };
  }

  // Ciało postaci w świecie: do sprawdzania, czy zasłania ją dach lub korona
  bodyRect() {
    const p = this.drawPos();
    return rect(p.x + 5, p.y + 2, 14, 36);
  }

  // Elementy do sortowania po stopach: powidoki (pod postacią) i sama postać
  sortables() {
    const out = [];
    this.ghosts.forEach((g, i) => {
      const p = this.drawPos(g.x, g.y);
      out.push({
        footY: g.y - 0.5, footX: g.x, id: -10 - i, x: p.x, y: p.y,
        img: this.hero.ghost[g.dir][g.anim][g.frame], alpha: 0.38 * (1 - g.age / 0.2),
      });
    });
    const p = this.drawPos();
    const carried = (anim = this.anim, dy = 0) => {      // koszyk w dłoni (this.carry = canvas z shopfloor.js), punkt dłoni z manifestu
      if (!this.carry || !this.hero.hands || this.seat) return;
      const hs = this.hero.hands[this.facing] && this.hero.hands[this.facing][anim];
      if (!hs) return;
      const i = this.frameIndex() % hs.length, h = hs[i];
      const sway = anim === 'idle' ? 0 : [0, 1, 0, -1][i % 4] * 0.6;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x) + 0.1, id: 0.1, x: Math.round(p.x + h[0] - this.carry.ax + sway), y: Math.round(p.y + h[1] - this.carry.ay + dy), img: this.carry.img });
    };
    if (this.sleep && this.hero.sleep) {          // śpi: głowa na poduszce, kołdra unosi się oddechem (nakładka na sprite łóżka)
      const bd = this.sleep.bed, bp = bd.drawPos();
      out.push({ footY: bd.y + 0.5, footX: bd.x, id: 0.2, x: bp.x, y: bp.y, img: this.hero.sleep[Math.floor(this.animTime / 1.1) % this.hero.sleep.length] });
      return out;
    }
    if (this.ultPose && this.hero.spear && !this.dead) {       // ult włóczni: pozy z hero_spear.py, ruch i obrót z ult_spear.js
      const u = this.ultPose, fr = this.hero.spear[this.facing][u.n], foot = this.hero.foot, M = 34;
      const body = u.hold === null ? fr.img : compose(fr.img, { foot, facing: this.facing, hand: fr.hand, hold: { kind: 'spear', ang: u.hold - { right: 0, down: 90, left: 180, up: 270 }[this.facing], behind: this.facing === 'up' }, elem: this.weaponElem });
      const o = u.hold === null ? 0 : MARGIN;
      const cv = this.ultCv && this.ultCv.width === fr.img.width + M * 2 ? document.createElement('canvas') : (this.ultCv = document.createElement('canvas'));
      cv.width = fr.img.width + M * 2; cv.height = fr.img.height + M * 2;
      cv.ver = (cv.ver | 0) + 1;
      const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      const cx = M + foot.x, fy = M + foot.y, hip = fy - 11;            // rozciąganie od stóp, obrót wokół bioder
      g.translate(cx, hip); g.rotate(u.rot * Math.PI / 180); g.translate(0, fy - hip); g.scale(2 - u.sq, u.sq); g.drawImage(body, -foot.x - o, -foot.y - o);
      const q = { footY: Math.round(this.y), footX: Math.round(this.x), x: p.x - M, y: p.y - M - Math.round(u.z) };
      const last = this.ultTrail && this.ultTrail[this.ultTrail.length - 1];
      if (!last || Math.abs(last.y - q.y) + Math.abs(last.x - q.x) + Math.abs(last.rot - u.rot) / 8 > 5) this.ultTrail = [...(this.ultTrail || []).slice(-3), { ...q, rot: u.rot, img: cv, age: performance.now() }];
      this.ultTrail.forEach((tr, i) => { const a = 1 - (performance.now() - tr.age) / 160; if (a > 0 && tr.img !== cv) out.push({ footY: tr.footY - 0.5, footX: tr.footX, id: -30 - i, x: tr.x, y: tr.y, img: tr.img, alpha: 0.3 * a }); });
      out.push({ ...q, id: 0, img: cv, alpha: 1 });
      return out;
    }
    const still = this.stance && !this.moving && !this.act && !this.jump && !this.seat && !this.sleep && !this.crouch && !this.atk && !this.dead && !this.roll;   // postawa preferowanej broni
    const stGuard = !!still && (this.stance === 'guard' || this.stance === 'reach'), stCrouch = !!still && this.stance === 'crouch';
    const X = this.hero.extra;
    if (X && !this.dead && !this.roll && !this.atk && !this.seat && (this.jump || this.act || this.crouch || stCrouch)) {
      let list, idx, lift = 0;
      if (this.jump) {
        const pj = this.jump.t / this.jump.dur;
        list = X[this.facing].jump; idx = JUMP_PH.filter((v) => pj >= v).length; lift = Math.round(this.jump.z);
      } else if (this.act) {
        const a = this.act, byDir = X[this.facing] || X.down;
        list = a.name === 'look' ? this.hero.anims[this.facing].idle : byDir[a.fr] || X.down[a.fr];
        idx = a.loop ? Math.floor(a.t / a.ft) % list.length : Math.min(list.length - 1, Math.floor(a.t / a.dur * list.length));
      } else {
        list = X[this.facing][this.moving ? 'crouch_walk' : 'crouch'];
        idx = this.moving ? Math.floor(this.animTime / 0.2) % list.length : Math.floor(this.animTime / 0.5) % list.length;
      }
      if (this.act && this.act.name === 'look') idx = Math.floor(this.animTime / 0.6) % list.length;
      const blink2 = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      const body = this.jump ? squash(list[idx], this.hero.foot.x, this.hero.foot.y, curve(SQ_JUMP, this.jump.t / this.jump.dur)) : list[idx];
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x, y: p.y - lift, img: body, alpha: blink2 ? 0.55 : 1 });
      if (this.crouch && !this.act && !this.jump) carried('idle', 5);
      this.drops.forEach((d, i) => { DROP = DROP || [['#bcd8f0', 1], ['#8a7a68', 2]].map(([col, n]) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, n, n); return c; }); out.push({ footY: this.y + 24, footX: this.x, id: 20 + i, x: Math.round(d.x), y: Math.round(d.y), img: DROP[d.pebble ? 1 : 0], alpha: 0.9 * (1 - d.age / d.life) }); });
      return out;
    }
    if (this.seat && this.hero.sit) {
      const S = this.hero.sit[this.seat.facing] || this.hero.sit.down;
      const list = this.drinkT >= 0 && S.drink ? S.drink : S.sit;
      const i = this.drinkT >= 0 && S.drink ? Math.min(Math.floor(this.drinkT / SIT_DRINK_FRAME), list.length - 1) : Math.floor(this.animTime / 1.1) % list.length;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x, y: p.y, img: list[i] });
      return out;
    }
    // broń schowana na plecach lub przy pasie; wyjmowanie i chowanie ręką (setSheathed, gfx/draw_arm.js)
    const kind = this.heldKind(), WK = WEAPONS[kind];
    if (WK && WK.len && (this.sheathed || this.drawT >= 0) && !this.atk && this.guardT < 0 && !this.roll && !this.dead && this.stumble <= 0) {
      const foot = this.hero.foot, fr = this.hero.anims[this.facing][this.anim][this.frameIndex()], H = holster(kind, this.facing);
      const hs = this.hero.hands && this.hero.hands[this.facing] && this.hero.hands[this.facing][this.anim];
      const h = hs && hs[this.frameIndex() % hs.length];
      const rest = h ? [h[0] - foot.x, h[1] - foot.y] : this.handPose().at;
      // m: 0 = broń schowana, 1 = gotowa w dłoni. reach: pusta dłoń między spoczynkiem a uchwytem.
      let hand = null, carried_ = false, m = 0, reach = 0;
      if (this.drawT >= 0) {
        const k = Math.min(1, this.drawT / SHEATHE_DUR), s = this.drawDir === 'draw' ? k : 1 - k;
        if (s < REACH) reach = ease(s / REACH); else { carried_ = true; m = ease((s - REACH) / (1 - REACH)); }
      }
      let rt = this.handPose();                                                             // cel: ten sam chwyt co potem w dłoni
      const SS = this.hero.stance && STANCE.id && this.stance && this.hero.stance[this.facing] && this.hero.stance[this.facing][STANCE.id];
      const sf = SS && SS.idle && SS.idle[0];
      if (WK.big && h) rt = { at: rest, abs: (MOVESET[kind] === 'kiel' ? { right: -138, left: -42, down: -125, up: -55 } : { right: -42, left: 222, down: -38, up: 218 })[this.facing], behind: this.facing === 'up' };
      else if (sf && sf.hand) rt = { at: [sf.hand.x - foot.x, sf.hand.y - foot.y], abs: SS.ang + FACE_ANG[this.facing], behind: !!SS.behind };
      const behind0 = H.back && this.facing !== 'up';
      let ang = H.ang, off = H.off, behind = behind0;
      if (carried_) {
        const arc = Math.sin(m * Math.PI);
        hand = [lerp(H.at[0], rt.at[0], m), lerp(H.at[1], rt.at[1], m) - (H.back ? 5 : 2) * arc];
        ang = angLerp(H.ang, rt.abs, m); off = H.off * (1 - m); behind = m < (WK.big ? 0.8 : 0.5) ? behind0 : rt.behind;
      } else if (reach > 0) hand = [lerp(rest[0], H.at[0], reach), lerp(rest[1], H.at[1], reach) - (H.back ? 2 : 0) * Math.sin(reach * Math.PI)];
      // póki broń wisi, rysuje ją sam sprite (moduł sprzętu); w ręce znika z ciała (przy katanie zostaje pochwa).
      // Wielkie miecze nie mają modułu, więc na plecach dorysowujemy je sami.
      let body = carried_ && !WK.big && kind !== 'katana' ? fr.bare || fr : fr;
      const procedural = carried_ || WK.big || !fr.bare;
      const at = anchor(carried_ ? hand : H.at, ang, off);
      if (m > 0.88) hand = null;            // już w garści: wraca narysowana ręka z klatki
      const arm = hand && freeArm(body, rest, foot, this.facing);
      if (arm) body = arm.img;
      const img = compose(body, { foot, facing: this.facing, hand: null, hold: procedural ? { kind, ang: ang - FACE_ANG[this.facing], behind, at } : null, elem: this.weaponElem, tint: this.flash > 0 ? '#ffffff' : null });
      if (arm) drawArm(img, foot, this.facing, rest, hand, arm.col, H.back);
      const blinkW = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img, alpha: blinkW ? 0.55 : 1 });
      carried();
      return out;
    }
    // postawa z bronią wybrana w kreatorze (low/shoulder/high/reverse): stanie i chód z bronią w dłoni; bieg, atak i garda jak dotąd
    const SS = this.hero.stance && STANCE.id && this.stance && this.hero.stance[this.facing] && this.hero.stance[this.facing][STANCE.id];
    if (SS && WK && WK.len && !WK.big && !this.noHand && this.anim !== 'run' && !this.atk && this.guardT < 0 && !this.roll && !this.dead && this.stumble <= 0) {
      const list = this.moving ? SS.walk : SS.idle, fr = list[this.frameIndex() % list.length];
      const blinkS = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      const img = compose(fr.img, { foot: this.hero.foot, facing: this.facing, hand: fr.hand, hold: { kind: this.guardKind, ang: SS.ang, behind: SS.behind }, elem: this.weaponElem, tint: this.flash > 0 ? '#ffffff' : null });
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img, alpha: blinkS ? 0.55 : 1 });
      carried();
      return out;
    }
    // duży miecz jest zawsze w ręku (stanie, chód, bieg); zamach i garda rysuje dalsza ścieżka
    const BIG = WEAPONS[this.guardKind] && WEAPONS[this.guardKind].big;
    if (BIG && this.hero.hands && !this.atk && this.guardT < 0 && !this.roll && !this.dead && this.stumble <= 0) {
      const i = this.frameIndex(), fr = this.hero.anims[this.facing][this.anim][i], hs = this.hero.hands[this.facing] && this.hero.hands[this.facing][this.anim];
      const FA = { right: 0, down: 90, left: 180, up: 270 }[this.facing], abs = (MOVESET[this.guardKind] === 'kiel' ? { right: -138, left: -42, down: -125, up: -55 } : { right: -42, left: 222, down: -38, up: 218 })[this.facing];   // „Ciężar”: miecz spoczywa na ramieniu
      const img = compose(fr, { foot: this.hero.foot, facing: this.facing, hand: hs ? { x: hs[i][0], y: hs[i][1] } : null, hold: { kind: this.guardKind, ang: abs - FA, behind: this.facing === 'up' }, elem: this.weaponElem, tint: this.flash > 0 ? '#ffffff' : null });
      const blinkB = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img, alpha: blinkB ? 0.55 : 1 });
      carried();
      return out;
    }
    // wyjęta broń bez wybranej postawy: trzymana w dłoni w staniu, chodzie i biegu (z ciała znika, przy katanie zostaje pochwa)
    if ((!SS || this.noHand) && !BIG && !this.sheathed && WK && WK.len && !this.atk && this.guardT < 0 && !this.roll && !this.dead && this.stumble <= 0) {
      const fr = this.hero.anims[this.facing][this.anim][this.frameIndex()], h = this.handPose();
      const body = kind === 'katana' ? fr : fr.bare || fr;
      const img = compose(body, { foot: this.hero.foot, facing: this.facing, hand: null, hold: { kind, ang: h.abs - FACE_ANG[this.facing], behind: h.behind, at: { x: h.at[0], y: h.at[1] } }, elem: this.weaponElem, tint: this.flash > 0 ? '#ffffff' : null });
      const blinkH = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img, alpha: blinkH ? 0.55 : 1 });
      carried();
      return out;
    }
    if (this.atk && this.atk.great && !this.dead && !this.roll) {
      const G = this.atk.great;
      const img = composeGreat(G, G.ms, G.type, this.weaponElem, performance.now() / 1000, this.hero.foot, this.flash > 0 ? '#ffffff' : null);
      const blinkG = this.invuln > 0 && Math.floor(this.invuln / 0.06) % 2 === 0;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - GM, y: p.y - GM, img, alpha: blinkG ? 0.55 : 1 });
      return out;
    }
    let frame = this.hero.anims[this.facing][this.anim][this.frameIndex()], hand = null;
    const AT = this.hero.attack;
    if (AT && this.atk && !this.dead) {                       // ręcznie rysowana klatka zamachu (faza p -> najbliższa wcześniejsza)
      const style = ATK_STYLE[this.atk.kind] || 'slash', A = AT[this.facing];
      const list = A[style + this.atk.sign] || A[style + '1'] || A[String(this.atk.sign)], pp = this.atk.t / this.atk.dur;
      let i = 0; AT.ps.forEach((v, k) => { if (pp >= v) i = k; });
      frame = list[i].img; hand = list[i].hand;
    } else if (AT && (this.guardT >= 0 || stGuard) && !this.atk && !this.dead) {
      const g = AT[this.facing].guard[0]; frame = g.img; hand = g.hand;
    }
    if (this.roll && !this.dead && this.hero.roll) {          // unik: własne klatki (src/gfx/roll.js)
      const img = composeRoll(this.hero.roll[this.facing], Math.min(1, this.roll.t / this.roll.dur), { foot: this.hero.foot, dir: this.facing, slide: this.roll.slide,
        big: WEAPONS[this.guardKind] && WEAPONS[this.guardKind].big, elem: this.weaponElem, time: performance.now() / 1000 });
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - RM, y: p.y - RM, img: squash(img, RM + this.hero.foot.x, RM + this.hero.foot.y, curve(SQ_ROLL, this.roll.t / this.roll.dur)), alpha: 1 });
      return out;
    }
    if (this.roll && !this.dead) {                            // zapas bez klatek uniku: pełny obrót
      const r = this.roll, dirSign = r.dx < 0 || (r.dx === 0 && r.dy < 0) ? -1 : 1;
      const img = tumble(frame, this.hero.foot, dirSign * Math.PI * 2 * Math.min(1, r.t / r.dur));
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img, alpha: 0.92 });
      return out;
    }
    const blink = this.invuln > 0 && !this.roll && !this.dead && Math.floor(this.invuln / 0.06) % 2 === 0;
    const guard = (this.guardT >= 0 || stGuard) && !this.atk && !this.dead;
    const stum = this.stumble > 0 && !this.atk && !this.dead && !guard;
    if (this.atk || this.flash > 0 || this.dead || guard || stum) {
      const a = this.atk;
      const p2 = a ? a.t / a.dur : 0;
      const lunge = a && p2 >= 0.24 && p2 < 0.6 ? DIRS[this.facing].map((v) => v * (a.big ? 4 : 3)) : null;
      const img = compose(frame, { foot: this.hero.foot, facing: this.facing, atk: a ? { kind: a.kind, p: p2, sign: a.sign, big: a.big, elem: this.weaponElem } : guard ? { kind: this.guardKind, p: 0.1, sign: 1, elem: this.weaponElem } : null, pose: stum ? { lean: -2.5, shift: -1.5, drop: 1.4 } : guard && !hand ? (this.stance === 'reach' && this.guardT < 0 ? { lean: -2.2, shift: -1.6, drop: 1.1 } : { lean: -1.5, shift: -1, drop: 0.6 }) : null, hand, lunge: hand ? null : lunge, tint: this.flash > 0 ? (this.dead ? '#a02030' : '#ffffff') : stum && Math.floor(this.stumble / 0.07) % 3 === 0 ? '#9aa0b8' : null });
      // cios: przysiad w zamachu, wyciągnięcie przy trafieniu; blok: spokojny oddech i ugięcie zaraz po przyjęciu gardy
      const sq = a ? curve(SQ_ATK, p2) : guard && this.guardT >= 0 ? (this.guardT < 0.16 ? 0.9 + this.guardT * 0.6 : 1 - 0.018 * (1 + Math.sin(this.animTime * 5))) : 1;
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x - MARGIN, y: p.y - MARGIN, img: squash(img, MARGIN + this.hero.foot.x, MARGIN + this.hero.foot.y, sq), alpha: this.dead ? 0.55 : blink ? 0.55 : 1 });
    } else {
      out.push({ footY: Math.round(this.y), footX: Math.round(this.x), id: 0, x: p.x, y: p.y, img: frame, alpha: blink ? 0.55 : this.roll ? 0.8 : 1 });
    }
    if (!this.atk && !this.roll && !this.dead) carried();
    return out;
  }

  // Cień i kurz rysowane na ziemi, przed obiektami
  drawUnderlay(ctx) {
    const sh = this.hero.shadowImg;
    ctx.globalAlpha = this.sleep ? 0 : 0.4 * (this.jump ? Math.max(0.35, 1 - this.jump.z / 18) : 1);
    ctx.drawImage(sh.canvas, Math.round(this.x + 1 - sh.ox), Math.round(this.y - 1 - sh.oy));
    for (const d of this.dust) {
      const t = d.age / d.life;
      ctx.globalAlpha = 0.55 * (1 - t);
      ctx.fillStyle = d.c || (t < 0.4 ? '#a17a55' : '#866045');
      const s = t < 0.5 ? 2 : 1;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), s, s);
    }
    ctx.globalAlpha = 1;
  }
}
