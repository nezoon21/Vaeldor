// Ult broni (prototyp: miecz). Osobny moduł: cała kinematografia (slow-mo, kamera, filtr, nakładki) i ładowanie.
// Dwa klimaty (?ult=A|B): A „Zasłona Próżni” (fiolet+złoto, pęknięcia rzeczywistości), B „Stalowy zmierzch” (brutalne anime: stop-klatka, kreski, wstrząs).
// Trzy ładowania (?lad=A|B|C): A Furia (pasek), B ładunki za serię bez trafień, C odnowienie + mana. Klawisz U = ult, F10 = klimat, Shift+F10 = ładowanie.
// Zasady: bez krwi, bez migania (jeden krótki błysk ≤0,5), całość ≤ ok. 3,5 s, pominięcie klawiszem U / Spacja.
import { SpearUlt, SPEAR_NAMES, SPEAR_KF, SPEAR_END, SPEAR_IMPACT } from './ult_spear.js';
const NAMES = { A: 'UDERZENIE KRATERU', B: 'WYROK ZASŁONY', S: 'GNIEW BURZY' };
const LAD = { A: 'Furia', B: 'Ładunki', C: 'Odnowienie' };
// Wiersze: [t, czas gry, zoom (mnożnik dystansu), przechył, FOV, patrzenie w górę, mnożnik pochylenia, orbita (yaw), nasycenie, tint r g b a, winieta, aberracja, rozmycie radialne]
const N = [0, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0];
const KF = {
  // A „Uderzenie Kraju”: ciężki, cielesny cios. Żar zbiera się wokół ostrza, niska kamera okrąża bohatera, skok, trzask o ziemię, pył i odłamki
  A: [
    N,
    [0.3, 0.22, 0.62, 0, 46, 0.1, 0.6, 0.15, 0.85, 1, 0.75, 0.5, 0.25, 0.3, 0, 0],
    [1.0, 0.18, 0.5, 0.015, 50, 0.2, 0.5, 0.5, 0.8, 1, 0.7, 0.4, 0.35, 0.4, 0, 0.1],
    [1.12, 0.45, 0.55, 0, 52, 0.15, 0.55, 0.38, 0.8, 1, 0.7, 0.4, 0.35, 0.4, 0.2, 0.4],
    [1.34, 0.02, 0.47, 0, 50, 0.1, 0.55, 0.25, 0.8, 1, 0.75, 0.5, 0.3, 0.4, 0.4, 0.5],
    [1.44, 0.08, 0.52, 0, 54, 0.05, 0.7, -0.15, 1.05, 1, 0.85, 0.7, 0.12, 0.25, 0.5, 0.5],
    [1.95, 0.25, 0.7, 0, 48, 0.02, 0.95, -0.1, 1, 1, 0.92, 0.8, 0.08, 0.15, 0.3, 0.2],
    [2.7, 0.6, 1.05, 0, 42, 0, 1.02, -0.03, 1, 1, 1, 0.95, 0.03, 0.05, 0.1, 0.05],
    [3.4, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0],
  ],
  // S „Gniew Burzy” (laska): błyskawice zbierają się wokół kostura, niska orbita, pauza, potem pioruny biją w każdego wroga naraz
  S: [
    N,
    [0.3, 0.25, 0.66, 0, 44, 0.1, 0.65, -0.12, 0.8, 0.7, 0.85, 1, 0.3, 0.35, 0, 0],
    [1.0, 0.15, 0.5, 0, 50, 0.25, 0.55, 0.3, 0.75, 0.6, 0.8, 1, 0.4, 0.45, 0.1, 0.1],
    [1.42, 0.03, 0.46, 0, 50, 0.25, 0.5, 0.15, 0.75, 0.6, 0.8, 1, 0.4, 0.45, 0.35, 0.2],
    [1.52, 0.1, 0.7, 0, 52, 0.05, 0.85, -0.1, 1.05, 0.9, 0.95, 1, 0.15, 0.25, 0.6, 0.5],
    [2.1, 0.25, 0.9, 0, 48, 0.02, 0.95, -0.05, 1, 0.95, 0.98, 1, 0.07, 0.15, 0.3, 0.2],
    [2.8, 0.6, 1.05, 0, 42, 0, 1.0, 0, 1, 1, 1, 1, 0.03, 0.05, 0.1, 0.05],
    [3.4, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0],
  ],
  // B „Wyrok Zasłony”: czas staje, kamera tnie między ujęciami, trzy cięcia znaczą wrogów, wyrok spada naraz
  B: [
    N,
    [0.2, 0.03, 0.62, 0, 36, 0.25, 0.8, -0.4, 0.3, 0.75, 0.6, 1, 0.5, 0.55, 0.2, 0],
    [0.58, 0.03, 0.62, 0, 36, 0.25, 0.8, -0.4, 0.3, 0.75, 0.6, 1, 0.5, 0.55, 0.2, 0],
    [0.62, 0.03, 0.5, 0.04, 33, 0.3, 0.75, 0.35, 0.3, 0.75, 0.6, 1, 0.5, 0.55, 0.35, 0],
    [0.98, 0.03, 0.5, 0.04, 33, 0.3, 0.75, 0.35, 0.3, 0.75, 0.6, 1, 0.5, 0.55, 0.35, 0],
    [1.02, 0.03, 0.46, -0.05, 32, 0.3, 0.7, -0.25, 0.25, 0.75, 0.6, 1, 0.55, 0.6, 0.45, 0],
    [1.38, 0.03, 0.46, -0.05, 32, 0.3, 0.7, -0.25, 0.25, 0.75, 0.6, 1, 0.55, 0.6, 0.45, 0],
    [1.42, 0.03, 0.4, 0, 30, 0.35, 0.65, 0.0, 0.2, 0.75, 0.6, 1, 0.6, 0.65, 0.6, 0],
    [1.98, 0.03, 0.4, 0, 30, 0.35, 0.65, 0.0, 0.2, 0.75, 0.6, 1, 0.6, 0.65, 0.7, 0],
    [2.06, 0.2, 1.2, 0, 50, 0, 1.2, 0.25, 1.1, 1, 0.9, 1, 0.1, 0.2, 1.0, 0.6],
    [2.8, 0.6, 1.04, 0, 42, 0, 1, 0.05, 1, 1, 1, 1, 0.04, 0.1, 0.3, 0.1],
    [3.3, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0],
  ],
};
const END = { A: 3.4, B: 3.3, S: 3.4 }, IMPACT = { A: 1.36, B: 2.0, S: 1.5 };
Object.assign(NAMES, SPEAR_NAMES); Object.assign(KF, SPEAR_KF); Object.assign(END, SPEAR_END); Object.assign(IMPACT, SPEAR_IMPACT);
const sm = (x) => x * x * (3 - 2 * x);
function sample(rows, t) {
  if (t <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) {
    if (t <= rows[i][0]) { const a = rows[i - 1], b = rows[i], k = sm((t - a[0]) / (b[0] - a[0] || 1)); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); }
  }
  return rows[rows.length - 1].slice(1);
}
const rnd = (a, b) => a + Math.random() * (b - a);

export class Ult {
  // h: { player, enemies(), hit(e, mult, cx, cy), vit(), say(text), play(name), fx, renderer, weaponOk(), facingVec() }
  constructor(h) {
    this.h = h;
    const q = new URLSearchParams(location.search);
    const pick = (k, ls, ok) => { const v = (q.get(k) || '').toUpperCase(); if (ok.includes(v)) { localStorage.setItem(ls, v); return v; } const s = localStorage.getItem(ls); return ok.includes(s) ? s : ok[0]; };
    this.style = pick('ult', 'vaeldor.ultStyle', ['A', 'B']);
    this.mode = pick('lad', 'vaeldor.ultMode', ['A', 'B', 'C']);
    this.meter = 0; this.pips = 0; this.streak = 0; this.cd = 0;
    this.cfg = { furyMax: 100, furyHit: 6, furyBig: 6, furyPerfect: 3, furyKill: 10, furyHurt: 4, hitsPerPip: 4, pipsNeed: 3, mana: 40, cd: 40, calm: 8, decay: 5, pipDecay: 6, show: 6 };
    this.idle = 99; this.pipT = 0;   // sekundy od ostatniej wymiany ciosów
    this.cast = null; this.scale = 1; this.cracks = []; this.gashes = []; this.dust = []; this.debris = []; this.motes = []; this.rings = []; this.bolts = [];
    this.lastReady = false; this.tt = 0;
    if (q.get('ultfull') === '1') this.fill();
    const wl = q.get('wl'); if (wl) localStorage.setItem('vaeldor.ultSpear', wl);
    this.spearStyle = localStorage.getItem('vaeldor.ultSpear') === '2' ? 'W2' : 'W1';
    this.spear = new SpearUlt(h);
    this.buildDom();
  }

  get active() { return !!this.cast; }
  fill() { this.meter = this.cfg.furyMax; this.pips = this.cfg.pipsNeed; this.cd = 0; const v = this.h.vit(); if (v) v.mana = Math.max(v.mana, this.cfg.mana); }
  ready() {
    const c = this.cfg;
    if (this.mode === 'A') return this.meter >= c.furyMax;
    if (this.mode === 'B') return this.pips >= c.pipsNeed;
    const v = this.h.vit(); return this.cd <= 0 && v && v.mana >= c.mana;
  }
  toggleStyle() {
    if (this.h.weaponOk() === 'spear') { this.spearStyle = this.spearStyle === 'W1' ? 'W2' : 'W1'; localStorage.setItem('vaeldor.ultSpear', this.spearStyle[1]); this.h.say(`Ult: ${NAMES[this.spearStyle]}`); this.refresh(); return; }
    this.style = this.style === 'A' ? 'B' : 'A'; localStorage.setItem('vaeldor.ultStyle', this.style); this.h.say(`Ult: ${NAMES[this.style]}`); this.refresh(); }
  toggleMode() { this.mode = this.mode === 'A' ? 'B' : this.mode === 'B' ? 'C' : 'A'; localStorage.setItem('vaeldor.ultMode', this.mode); this.h.say(`Ładowanie ulta: ${LAD[this.mode]}`); this.refresh(); }

  // ---- ładowanie
  onDeal(big, perfect, killed) {
    const c = this.cfg;
    if (this.cast) return;
    this.idle = 0;
    if (this.mode === 'A') this.meter = Math.min(c.furyMax, this.meter + c.furyHit + (big ? c.furyBig : 0) + (perfect ? c.furyPerfect : 0) + (killed ? c.furyKill : 0));
    else if (this.mode === 'B' && this.pips < c.pipsNeed) { this.streak++; if (this.streak >= c.hitsPerPip) { this.streak = 0; this.pips++; this.h.play('cue'); } }
    this.refresh();
  }
  onHurt() {
    if (this.cast) return;
    this.idle = 0;
    if (this.mode === 'A') this.meter = Math.min(this.cfg.furyMax, this.meter + this.cfg.furyHurt);
    else if (this.mode === 'B') { this.streak = 0; if (this.pips > 0) this.pips--; }
    this.refresh();
  }

  // Po chwili bez walki ładunek powoli opada
  cool(dt) {
    const c = this.cfg; this.idle += dt;
    if (this.idle < c.calm) { this.pipT = 0; return; }
    if (this.mode === 'A' && this.meter > 0) { this.meter = Math.max(0, this.meter - c.decay * dt); this.refresh(); }
    else if (this.mode === 'B' && (this.pips > 0 || this.streak > 0)) { this.streak = 0; this.pipT += dt; if (this.pipT >= c.pipDecay) { this.pipT = 0; this.pips = Math.max(0, this.pips - 1); this.refresh(); } }
  }
  // Wskaźnik widać w walce i dopóki jest w nim ładunek
  shown() {
    if (this.idle < this.cfg.show) return true;
    return this.mode === 'A' ? this.meter > 0 : this.mode === 'B' ? this.pips > 0 : this.cd > 0 && this.idle < 30;
  }

  // ---- rzucenie
  tryCast() {
    if (this.cast) return;
    const h = this.h;
    const wt = h.weaponOk();
    if (!wt) { h.say('Ult: załóż miecz, włócznię albo laskę (I).'); h.play('error'); return; }
    if (!this.ready()) { h.say(this.mode === 'C' && this.cd > 0 ? `Ult odnawia się jeszcze ${Math.ceil(this.cd)} s.` : 'Ult jeszcze niegotowy.'); h.play('error'); return; }
    const c = this.cfg;
    if (this.mode === 'A') this.meter = 0; else if (this.mode === 'B') { this.pips = 0; this.streak = 0; } else { h.vit().mana -= c.mana; this.cd = c.cd; }
    const p = h.player, f = h.facingVec();
    let tx = f[0], ty = f[1], best = 150;
    for (const e of h.enemies()) { if (!e.present) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < best) { best = d; tx = (e.x - p.x) / (d || 1); ty = (e.y - p.y) / (d || 1); } }
    this.cast = { t: 0, style: wt === 'staff' ? 'S' : wt === 'spear' ? this.spearStyle : this.style, kind: wt === 'staff' ? 'club' : 'sword', fired: {}, dx: tx, dy: ty, ox: p.x, oy: p.y };
    this.cracks = []; this.gashes = []; this.dust = []; this.debris = []; this.motes = []; this.rings = []; this.bolts = [];
    if (wt === 'spear') this.spear.start(this.cast); else this.spear.clear();
    p.invuln = Math.max(p.invuln, END[this.cast.style] + 0.3); p.atk = null; p.stumble = 0;
    h.play('cue'); this.refresh();
  }
  skip() { const c = this.cast; if (c && !c.skipped) { c.skipped = true; c.t = Math.max(c.t, IMPACT[c.style] - 0.12); } }

  strike(big, dur) { const p = this.h.player, k = this.cast ? this.cast.kind : 'sword'; p.startAttack(k, big, { durMul: dur, force: true, noMove: true, skill: 'ult' }); p.lastKind = k; p.lastBig = big; p.lastSkill = null; p.lastTiming = 'ok'; }
  damageAll(radius, mult, cx, cy) {
    for (const e of this.h.enemies()) {
      if (!e.present) continue;
      if (Math.hypot(e.x - cx, e.centerY() - cy) <= radius) this.h.hit(e, mult, cx, cy);
    }
  }

  // ---- co klatkę (dt = czas rzeczywisty), zwraca mnożnik czasu gry
  update(dt) {
    const h = this.h, R = h.renderer;
    this.tt += dt;
    if (this.cd > 0 && !this.cast) this.cd = Math.max(0, this.cd - dt);
    if (!this.cast) this.cool(dt);
    this.el?.classList.toggle('gone', !this.cast && !this.shown());
    const rd = this.ready(); if (rd !== this.lastReady) { this.lastReady = rd; this.refresh(); } else if (this.mode === 'C') this.refresh(true);
    const c = this.cast;
    if (!c) { this.scale = 1; if (R.camFx) R.camFx = null; h.player.ultPose = null; this.fade(dt); return 1; }
    c.t += dt;
    const st = c.style, p = h.player, t = c.t, fire = (k, at, fn) => { if (!c.fired[k] && t >= at) { c.fired[k] = 1; fn(); } };
    const aura = (n, cols, spread, up) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = rnd(4, spread); this.motes.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * 0.5, vx: Math.cos(a + 1.57) * 14, vy: -rnd(up * 0.5, up), age: 0, life: rnd(0.5, 1.1), c: cols[(Math.random() * cols.length) | 0] }); } };
    if (st[0] === 'W') {
      this.spear.step(c, dt, {
        damageAll: (r, m, x, y) => this.damageAll(r, m, x, y),
        ring: (x, y, v, kind) => this.rings.push({ x, y, r: 5, v, age: 0, kind }),
        crack: (x, y, a, len) => this.cracks.push({ x, y, a, len, age: 0 }),
        dust: (x, y, n, sp) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(sp * 0.2, sp); this.dust.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - rnd(0, 20), age: 0, life: rnd(0.8, 1.7), r: rnd(3, 9) }); } },
      });
    } else if (st === 'A') {
      if (t < 1.3 && Math.random() < dt * (40 + 140 * t)) aura(2, ['#ffb040', '#ff7020', '#fff0b0', '#ffd070'], 8 + 10 * t, 70);
      fire('lead', 0.05, () => { h.play('cue'); });
      fire('leap', 1.0, () => { p.startDash(c.dx, c.dy, 52, 0.22, 0.6, null); h.play('swing'); h.fx.shake(2); });
      fire('slam', 1.28, () => { this.strike(true, 1.1); h.play('finish'); });
      fire('boom', 1.36, () => {
        this.damageAll(120, 5.5, p.x, p.y - 8);
        this.rings.push({ r: 5, v: 300, age: 0, kind: 'dust' });
        for (let i = 0; i < 110; i++) { const a = rnd(0, 6.283), v = rnd(30, 170); this.dust.push({ x: p.x + Math.cos(a) * 6, y: p.y + Math.sin(a) * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - rnd(0, 20), age: 0, life: rnd(0.9, 1.8), r: rnd(5, 10) }); }
        for (let i = 0; i < 26; i++) { const a = rnd(0, 6.283), v = rnd(30, 110); this.debris.push({ x: p.x, y: p.y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: rnd(80, 190), age: 0, s: Math.random() < 0.4 ? 5 : 4, c: ['#6a5040', '#8a7460', '#a0a0a8', '#5a4a3a'][i % 4] }); }
        for (let i = 0; i < 11; i++) this.cracks.push({ a: i / 11 * 6.283 + rnd(-0.2, 0.2), len: rnd(38, 74), age: 0 });
        for (let i = 0; i < 24; i++) this.motes.push({ x: p.x + rnd(-6, 6), y: p.y, vx: rnd(-50, 50), vy: -rnd(30, 120), age: 0, life: rnd(0.5, 1.1), c: ['#ffb040', '#ff7020', '#fff0b0'][i % 3] });
        h.fx.flashWhite(0.3); h.fx.shake(9); h.play('shatter');
      });
    } else if (st === 'S') {
      if (t < 1.45 && Math.random() < dt * (30 + 120 * t)) aura(2, ['#bfe8ff', '#ffffff', '#7ab8ff'], 8 + 12 * t, 80);
      fire('lead', 0.05, () => { h.play('cue'); });
      fire('raise', 0.9, () => { this.strike(false, 1.1); h.play('swing'); h.fx.shake(2); });
      fire('boom', 1.5, () => {
        const near = h.enemies().filter((e) => e.present && Math.hypot(e.x - p.x, e.centerY() - p.y) < 170);
        const spots = near.map((e) => [e.x, e.centerY() + 4]);
        while (spots.length < 3) spots.push([p.x + rnd(-60, 60), p.y + rnd(-30, 30)]);
        this.damageAll(170, 5.0, p.x, p.y - 8);
        this.strike(true, 1.0);
        spots.forEach(([x, y], i) => {
          this.bolts.push({ x, y, seed: Math.random() * 99, age: -i * 0.05 });
          for (let k = 0; k < 5; k++) this.cracks.push({ x, y, a: rnd(0, 6.283), len: rnd(14, 28), age: 0, blue: true });
          for (let k = 0; k < 16; k++) this.motes.push({ x, y, vx: rnd(-70, 70), vy: -rnd(20, 110), age: 0, life: rnd(0.4, 0.9), c: ['#bfe8ff', '#ffffff', '#7ab8ff'][k % 3] });
          for (let k = 0; k < 14; k++) { const a = rnd(0, 6.283), v = rnd(20, 90); this.dust.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, age: 0, life: rnd(0.7, 1.4), r: rnd(3, 6) }); }
        });
        this.rings.push({ r: 5, v: 280, age: 0, kind: 'storm' }); this.rings.push({ r: 3, v: 170, age: -0.05, kind: 'white' });
        h.fx.flashWhite(0.3); h.fx.shake(8); h.play('shatter'); h.play('finish');
      });
    } else {
      if (t < 1.95 && Math.random() < dt * 60) aura(1, ['#ffd870', '#c8a0ff', '#fff0c0'], 14, 50);
      fire('lead', 0.05, () => { h.play('cue'); this.rings.push({ r: 8, v: 0, age: 0, kind: 'rune' }); });
      const cut = (k, at, ang, big) => fire(k, at, () => {
        this.strike(big, 0.5); h.play(big ? 'finish' : 'swing');
        for (const e of h.enemies()) if (e.present && Math.hypot(e.x - p.x, e.centerY() - p.y) < 125) this.gashes.push({ x: e.x, y: e.centerY() + 4, a: ang, len: 17 + rnd(0, 5), age: 0 });
        this.gashes.push({ x: p.x, y: p.y - 4, a: ang, len: 13, age: 0 });
      });
      cut('c1', 0.6, -0.5, false); cut('c2', 1.0, 0.45, false); cut('c3', 1.4, 1.57, true);
      fire('boom', 2.0, () => {
        this.damageAll(125, 5.0, p.x, p.y - 8);
        this.rings.push({ r: 6, v: 270, age: 0, kind: 'void' }); this.rings.push({ r: 4, v: 160, age: -0.05, kind: 'gold' });
        for (const g of this.gashes) g.boom = 0;
        for (let i = 0; i < 40; i++) this.motes.push({ x: p.x + rnd(-14, 14), y: p.y + rnd(-4, 4), vx: rnd(-40, 40), vy: -rnd(40, 140), age: 0, life: rnd(0.6, 1.3), c: ['#ffd870', '#b890ff', '#fff6d0'][i % 3] });
        h.fx.flashWhite(0.3); h.fx.shake(7); h.play('shatter');
      });
    }
    // Filtr, kamera i czas z tabeli klatek kluczowych
    const s = sample(KF[st], t);
    this.scale = s[0];
    R.camFx = { zoom: s[1], roll: s[2], fov: s[3], lookY: s[4], pitchMul: s[5], yaw: s[6], sat: s[7], tint: [s[8], s[9], s[10], s[11]], vig: s[12], ca: s[13], rb: s[14] };
    this.fade(dt);
    if (t >= END[st]) { this.cast = null; h.player.ultPose = null; R.camFx = null; this.scale = 1; this.refresh(); }
    return this.scale;
  }
  fade(dt) {
    this.spear.fade(dt);
    for (const m of this.motes) { m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt; }
    this.motes = this.motes.filter((m) => m.age < (m.life || 1.2));
    for (const d of this.dust) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - 2.2 * dt; d.vy = d.vy * (1 - 2.2 * dt) - 8 * dt; }
    this.dust = this.dust.filter((d) => d.age < d.life);
    for (const d of this.debris) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 420 * dt; if (d.z < 0) { d.z = 0; d.vz *= -0.3; d.vx *= 0.6; d.vy *= 0.6; } }
    this.debris = this.debris.filter((d) => d.age < 1.6);
    for (const r of this.rings) { r.age += dt; if (r.age > 0 && r.kind !== 'rune') r.r += r.v * dt * Math.max(0.15, 1 - r.age / 0.9); }
    this.rings = this.rings.filter((r) => (r.kind === 'rune' ? this.cast : r.age < 0.9));
    for (const b of this.bolts) b.age += dt;
    this.bolts = this.bolts.filter((b) => b.age < 0.6);
    for (const k of this.cracks) k.age += dt; this.cracks = this.cracks.filter((k) => k.age < 1.8);
    for (const g of this.gashes) { g.age += dt; if (g.boom !== undefined) g.boom += dt; }
    this.gashes = this.gashes.filter((g) => (g.boom === undefined ? !!this.cast : g.boom < 0.6));
  }
  sortables() { return this.spear.sortables(this.cast); }
  lights() {
    const c = this.cast; if (!c) return [];
    const p = this.h.player, t = c.t;
    if (c.style === 'A' || c.style === 'S') return [{ x: p.x, y: p.y - 6, r: 90, strength: t < IMPACT[c.style] ? Math.min(1.4, 0.4 + t) : Math.max(0, 1.8 - (t - IMPACT[c.style]) * 2) }];
    if (c.style[0] === 'W') return t < IMPACT[c.style] ? [] : [{ x: c.tx, y: c.ty - 6, r: 90, strength: Math.max(0, 1.4 - (t - IMPACT[c.style]) * 1.6) }];
    return [{ x: p.x, y: p.y - 6, r: 90, strength: t < 2 ? 0.9 : Math.max(0, 1.6 - (t - 2) * 2) }];
  }

  // ---- rysowanie: ziemia i unoszące się cząstki (w układzie świata) oraz nakładka ekranu
  drawGround(ctx) {
    const p = this.h.player, c = this.cast;
    const dot = (x, y, col, a = 1, s = 1) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
    const ring = (x, y, r, col, a, n = 48, sq = 0.5) => { for (let i = 0; i < n; i++) { const th = i * Math.PI * 2 / n; dot(x + Math.cos(th) * r, y + Math.sin(th) * r * sq, col, a); } };
    const line = (x, y, a, len, col, a0, wd = 1, from = 0) => { for (let d = from; d <= len; d += 1) dot(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, col, a0, wd); };
    if (c && c.style === 'A' && c.t < 1.3) {                          // żar zbiera się pod stopami
      const k = Math.min(1, c.t / 0.8), pul = 0.7 + 0.3 * Math.sin(this.tt * 14);
      ring(p.x, p.y, 8 + 14 * k, '#ff9030', 0.7 * k * pul, 40); ring(p.x, p.y, 5 + 8 * k, '#fff0b0', 0.8 * k, 28);
      for (let i = 0; i < 10; i++) { const th = i * 0.628 + this.tt * 2.4, rr = 8 + 14 * k; dot(p.x + Math.cos(th) * rr, p.y + Math.sin(th) * rr * 0.5 - 1, '#ffe0a0', k, 2); }
    }
    if (c && c.style === 'S' && c.t < 1.45) {                         // krąg burzy: błękitny pierścień i obiegające iskry
      const k = Math.min(1, c.t / 0.8), rot = this.tt * 3;
      ring(p.x, p.y, 8 + 16 * k, '#7ab8ff', 0.6 * k, 40); ring(p.x, p.y, 5 + 9 * k, '#ffffff', 0.7 * k, 26);
      for (let i = 0; i < 6; i++) { const th = rot + i * 1.047, rr = 8 + 16 * k; dot(p.x + Math.cos(th) * rr, p.y + Math.sin(th) * rr * 0.5 - 1, '#dff4ff', k, 2); }
    }
    this.spear.drawGround(ctx, c && c.style[0] === 'W' ? c : null, this.tt);
    for (const r of this.rings) {
      if (r.age < 0) continue;
      if (r.kind === 'rune' && c) {
        const k = Math.min(1, c.t / 0.5), R = 10 + 22 * k, rot = this.tt * 1.2;
        ring(p.x, p.y, R, '#d8b0ff', 0.55 * k, 56); ring(p.x, p.y, R * 0.62, '#ffd870', 0.7 * k, 40);
        for (let i = 0; i < 8; i++) { const th = rot + i * Math.PI / 4; dot(p.x + Math.cos(th) * R * 0.81, p.y + Math.sin(th) * R * 0.81 * 0.5, '#fff0b0', 0.9 * k, 2); }
        continue;
      }
      const a = Math.max(0, 1 - r.age / 0.9), col = r.kind === 'void' ? '#a070f0' : r.kind === 'gold' ? '#ffe090' : r.kind === 'storm' ? '#7ab8ff' : r.kind === 'white' ? '#ffffff' : '#d8c8a8';
      ring(r.x ?? p.x, r.y ?? p.y, r.r, col, a, 90); ring(r.x ?? p.x, r.y ?? p.y, r.r - 2, '#ffffff', a * 0.5, 80);
    }
    for (const k of this.cracks) {                                    // pęknięcia gruntu: żar gaśnie od środka
      const f = Math.min(1, k.age / 0.12), cool = Math.min(1, k.age / 1.4);
      const kx = k.x ?? p.x, ky = k.y ?? p.y;
      line(kx, ky, k.a, k.len * f, k.blue ? (cool < 0.5 ? '#cfeaff' : '#4a6a9a') : cool < 0.5 ? '#ffb050' : '#7a3a18', (1 - cool) * 0.95 + 0.05, 1, 3);
      line(kx, ky + 1, k.a, k.len * f * 0.9, '#2a1a10', 0.7 * (1 - cool * 0.6), 1, 3);
    }
    for (const g of this.gashes) {                                    // cięcia Zasłony: złote kreski z fioletową poświatą
      const f = Math.min(1, g.age / 0.1), boom = g.boom !== undefined ? Math.max(0, 1 - g.boom / 0.6) : 1, a = g.a;
      for (let d = -g.len * f; d <= g.len * f; d += 1) { const x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d * 0.5; dot(x, y - 1, '#8a5ae0', 0.4 * boom, 2); dot(x, y, g.boom !== undefined && g.boom < 0.12 ? '#ffffff' : '#ffe6a0', boom, 1); }
    }
    for (const d of this.dust) { const k = d.age / d.life; dot(d.x, d.y, k < 0.3 ? '#e0d0b0' : '#a89c84', 0.75 * (1 - k * k), Math.round(d.r * (0.7 + k))); }
    for (const d of this.debris) { dot(d.x, d.y - d.z, d.c, 1 - d.age / 1.6, d.s); dot(d.x, d.y + 1, '#1a120c', 0.3 * (1 - d.age / 1.6), d.s); }
    for (const m of this.motes) { const a = Math.max(0, 1 - m.age / (m.life || 1.2)); dot(m.x, m.y, m.c, a); if (m.age < 0.4) dot(m.x, m.y - 1, m.c, a * 0.6); }
    ctx.globalAlpha = 1;
  }
  drawPost(ctx, w, h) {
    const c = this.cast; if (!c) return;
    const t = c.t, st = c.style, R = this.h.renderer, kx = w / window.innerWidth, ky = h / window.innerHeight;
    for (const b of this.bolts) {                                     // piorun: poszarpana linia z nieba (rzut na ekran), rdzeń biały, poświata błękitna
      if (b.age < 0) continue;
      const a = Math.max(0, 1 - b.age / 0.6), pts = [];
      for (let i = 0; i <= 14; i++) { const q = R.toScreen(b.x + (i < 14 ? Math.sin(b.seed * 7 + i * 2.3) * 7 : 0), b.y, 190 * (1 - i / 14)); pts.push([q.x * kx + (i < 14 ? Math.cos(b.seed + i * 5.1) * 3 * (i ? 1 : 0) : 0), q.y * ky]); }
      ctx.lineJoin = 'round';
      for (const [wd, col, al] of [[6, '#4a78d8', 0.3], [3, '#9ac8ff', 0.6], [1.5, '#ffffff', 1]]) { ctx.globalAlpha = al * a; ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    const inK = Math.min(1, t / 0.3), outK = Math.min(1, Math.max(0, (END[st] - t) / 0.4)), bar = Math.round(h * 0.1 * sm(Math.min(inK, outK)));
    ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
    const ta = Math.min(1, Math.max(0, (t - 0.25) / 0.3)) * Math.min(1, Math.max(0, (END[st] - 0.5 - t) / 0.3));
    if (ta > 0 && bar > 8) {
      ctx.save(); ctx.globalAlpha = ta * 0.9; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(8, Math.round(bar * 0.42))}px Grenze, serif`; ctx.fillStyle = st === 'A' || st[0] === 'W' ? '#ffcf90' : '#e8d8ff';
      ctx.fillText(`${NAMES[st]}`, w / 2, h - bar / 2); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ---- mały wskaźnik ulta (DOM)
  setHidden(h) { if (this.el && h !== this.hidden) { this.hidden = h; this.el.style.display = h ? 'none' : ''; } }
  buildDom() {
    const st = document.createElement('style');
    st.textContent = `#ult-hud{position:fixed;left:50%;bottom:calc(var(--px,3px)*6 + 104px);transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:8px;padding:4px 10px;background:rgba(10,6,16,.78);border:2px solid #5a4a30;border-radius:3px;font:700 13px Grenze,serif;color:#c8b890;pointer-events:none;letter-spacing:.05em}
#ult-hud .k{border:1px solid #8a7a50;padding:0 5px;color:#ffe6a0}
#ult-hud .bar{width:110px;height:8px;background:#1a1220;border:1px solid #3a2e24;position:relative}
#ult-hud .bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#7a4ad0,#ffd870);width:0}
#ult-hud .pip{display:inline-block;width:10px;height:10px;margin:0 2px;transform:rotate(45deg);border:1px solid #8a7a50;background:#1a1220}
#ult-hud .pip.on{background:#ffd870;box-shadow:0 0 6px #ffd870}
#ult-hud.ready{border-color:#ffd870;color:#fff0c0;animation:ultp 1.6s ease-in-out infinite}
@keyframes ultp{50%{box-shadow:0 0 12px #ffd87099}}
#ult-hud{transition:opacity .6s}
#ult-hud.gone{opacity:0;animation:none}
#ult-hud.cast{display:none}`;
    document.head.appendChild(st);
    this.el = document.createElement('div'); this.el.id = 'ult-hud'; document.body.appendChild(this.el);
    this.refresh();
  }
  refresh() {
    if (!this.el) return;
    const c = this.cfg, v = this.h.vit();
    let mid = '';
    if (this.mode === 'A') mid = `<span class="bar"><i style="width:${Math.round(this.meter / c.furyMax * 100)}%"></i></span>`;
    else if (this.mode === 'B') mid = Array.from({ length: c.pipsNeed }, (_, i) => `<span class="pip${i < this.pips ? ' on' : ''}"></span>`).join('');
    else mid = this.cd > 0 ? `<span>${Math.ceil(this.cd)} s</span>` : `<span>mana ${Math.floor(v ? v.mana : 0)}/${c.mana}</span>`;
    this.el.className = (this.ready() ? 'ready ' : '') + (this.cast ? 'cast' : '') + (!this.cast && !this.shown() ? ' gone' : '');
    const name = NAMES[this.h.weaponOk() === 'spear' ? this.spearStyle : this.style];
    const key = `${this.mode}|${mid}|${this.ready()}|${!!this.cast}|${name}`;
    if (key === this.domKey) return; this.domKey = key;
    this.el.innerHTML = `<span class="k">U</span><span>${name}</span>${mid}`;
  }
}
