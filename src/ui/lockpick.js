// Minigra otwierania zamków (wytrych). Dwie koncepcje do wyboru (?zamek=1 albo 2, domyślnie zapisane w flags.crime.lpStyle):
//   1 „Zapadki”: przekrój zamka z bębenkami. Aktywny bolec jeździ góra-dół, SPACJA zatrzaskuje go na linii ścinania (zielony pas).
//   2 „Napięcie”: widok z przodu na dziurkę. A/D obraca wytrych, SPACJA przytrzymana napręża zamek; ukryty kąt otwiera zamek,
//     im bliżej, tym dalej obróci się rdzeń. Zły kąt przy naprężeniu = wytrych drży i pęka.
// Grafika rysowana programowo (piksel po pikselu), skala CSS pixelated. Okno ma pasek hałasu/świadków: pełny = zauważony.
import { t } from '../core/i18n.js';
import { play } from './sfx.js';
import { pickParams } from '../world/crime.js';

const W = 200, H = 128;
const C = {
  bg: '#120e0b', bg2: '#1b1511', iron: '#2b231d', iron2: '#3a3029', ironL: '#54463a',
  brass: '#a87a2a', brassL: '#e0b050', brassD: '#5e4214', brassH: '#f6dc86',
  steel: '#8e939c', steelL: '#d2d6dc', steelD: '#4e5260', hole: '#050403',
  green: '#4ea04a', greenL: '#9ae080', red: '#b83a2a', redL: '#f07058', spring: '#7a6a58',
};
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class LockPick {
  constructor() {
    this.open = false;
    const el = this.el = document.createElement('div');
    el.id = 'lockpick'; el.className = 'hidden';
    el.innerHTML = '<div id="lp-box"><div id="lp-head"><b id="lp-title"></b><span id="lp-sub"></span></div>' +
      '<canvas id="lp-cv" width="' + W + '" height="' + H + '"></canvas><div id="lp-hint"></div>' +
      '<div id="lp-risk"><span id="lp-risk-l"></span><i><u id="lp-risk-b"></u></i></div>' +
      '<div id="lp-foot"><span id="lp-picks"></span><span id="lp-help"></span></div></div>';
    document.body.appendChild(el);
    this.cv = el.querySelector('#lp-cv'); this.g = this.cv.getContext('2d');
    this.q = (s) => el.querySelector(s);
  }

  // cfg: {style, lvl, skill, picks, rate(): świadkowie/s, title, onBreak(): zostało wytrychów, onTick(dt), onEnd(result)}
  start(cfg) {
    this.cfg = cfg; this.open = true; this.t = 0;
    this.combo = cfg.style === 3;                       // styl 3: najpierw zapadki, potem napięcie (najtrudniejsze zamki)
    this.style = cfg.style === 2 ? 2 : 1;
    this.picks = cfg.picks; this.risk = 0; this.done = null; this.doneT = 0; this.msg = '';
    this.prm = pickParams(cfg.lvl, cfg.skill);
    this.newPick();
    this.hintKey = null; this.q('#lp-hint').textContent = '';
    let seen = false; try { seen = !!localStorage.getItem('vaeldor.lp.wrench'); if (cfg.style !== 1) localStorage.setItem('vaeldor.lp.wrench', '1'); } catch (e) { /* brak storage */ }
    this.intro = seen ? 0 : 9;
    this.el.classList.remove('hidden', 'lp-closing'); void this.el.offsetWidth; this.el.classList.add('lp-opening');
    this.setTitle();
    this.q('#lp-sub').textContent = `${t('lp.lvl', { n: cfg.lvl })} · ${t('lp.skill', { n: cfg.skill })}`;
    this.q('#lp-risk-l').textContent = t('lp.risk');
    play('open');
  }

  setTitle() {
    this.q('#lp-title').textContent = t('lp.title') + ' · ' + (this.combo ? t('lp.combo') + ' ' : '') + t(this.style === 1 ? 'lp.pins' : 'lp.wrench');
    this.q('#lp-help').textContent = t(this.style === 1 ? 'lp.help_pins' : 'lp.help_wrench');
  }

  newPick() {
    const p = this.prm;
    if (this.combo && this.style === 2) { this.style = 1; this.setTitle(); }
    this.dur = p.durability; this.flash = 0; this.shake = 0; this.snap = 0;
    if (this.style === 1) {
      this.n = p.pins; this.set = 0; this.pos = Math.random(); this.dir = 1; this.fall = 0; this.glint = new Array(this.n).fill(0);
    } else {
      this.ang = (Math.random() - 0.5) * 80; this.sweet = (Math.random() - 0.5) * 120; this.limit = 0.3; this.hintKey = null; this.warm = 0;
      this.turn = 0; this.strain = 0; this.sparks = [];
    }
  }

  finish(res) {
    if (this.done) return;
    this.done = res; this.doneT = 0;
    if (res === 'open') play('lock_open');
  }

  close() {
    this.open = false;
    this.el.classList.remove('lp-opening'); this.el.classList.add('lp-closing');
    setTimeout(() => { if (!this.open) this.el.classList.add('hidden'); }, 220);
  }

  addNoise(n) { this.risk = clamp(this.risk + n, 0, 1.2); }

  update(input, dt) {
    this.t += dt;
    const cfg = this.cfg;
    if (this.done) {                         // krótka animacja końcowa i wyjście
      this.doneT += dt;
      this.draw();
      if (this.doneT > (this.done === 'open' ? 0.9 : 0.6)) { const r = this.done; this.close(); cfg.onEnd(r); }
      return;
    }
    if (input.wasPressed('Escape')) { this.finish('cancel'); return; }
    // świadkowie i hałas
    const rate = cfg.rate ? cfg.rate() : 0;
    this.risk = clamp(this.risk + (rate > 0 ? rate * dt * 0.55 : -0.1 * dt), 0, 1.2);
    if (this.risk >= 1) { play('alarm'); this.finish('spotted'); return; }
    if (cfg.onTick) cfg.onTick(dt);
    if (this.snap > 0) {                     // pęknięty wytrych: chwila przerwy, potem następny albo koniec
      this.snap -= dt;
      if (this.snap <= 0) { this.msg = ''; if (this.picks <= 0) this.finish('nopicks'); else this.newPick(); }
    } else if (this.style === 1) this.updatePins(input, dt); else this.updateWrench(input, dt);
    this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt * 4);
    this.draw();
  }

  breakPick() {
    this.picks = this.cfg.onBreak ? this.cfg.onBreak() : this.picks - 1;
    this.snap = 0.8; play('lock_snap'); this.addNoise(0.08);
    this.msg = t('crime.broke');
  }

  // ---- koncepcja 1: zapadki
  updatePins(input, dt) {
    const p = this.prm, sp = p.speed * (1 + this.set * 0.12);
    this.pos += this.dir * sp * dt;
    if (this.pos > 1) { this.pos = 1; this.dir = -1; } else if (this.pos < 0) { this.pos = 0; this.dir = 1; }
    this.fall = Math.max(0, this.fall - dt * 3);
    if (Math.abs(this.pos - 0.5) <= p.zone / 2) this.lastIn = this.t;          // do „łaski” opóźnienia: trafienie liczy się tuż po wyjściu ze strefy
    for (let i = 0; i < this.n; i++) this.glint[i] = Math.max(0, this.glint[i] - dt * 2.5);
    if (input.wasPressed('Space', 'KeyE', 'Enter')) {
      const dist = Math.abs(this.pos - 0.5);
      if (dist <= p.zone / 2 || this.t - (this.lastIn ?? -9) < 0.1) {
        this.glint[this.set] = 1; this.set++; this.pos = Math.random(); play('lock_set'); this.flash = 0.12;
        if (this.set >= this.n) { if (this.combo) this.toWrench(); else this.finish('open'); }
      } else {
        this.dur -= 1; this.shake = 1; play('lock_miss'); this.addNoise(0.1);
        if (this.set > 0 && Math.random() < 0.5) { this.set--; this.fall = 1; }
        if (this.dur <= 0) this.breakPick();
      }
    }
  }

  // zamek łączony: po zapadkach trzeba jeszcze znaleźć kąt i dokręcić rdzeń
  toWrench() {
    this.style = 2; this.setTitle(); this.msg = '';
    this.ang = (Math.random() - 0.5) * 80; this.sweet = (Math.random() - 0.5) * 120; this.limit = 0.3; this.hintKey = null; this.warm = 0;
    this.turn = 0; this.strain = 0; this.sparks = []; this.dur = Math.max(this.dur, this.prm.durability * 0.6);
    play('lock_set');
  }

  // ---- koncepcja 2: napięcie
  updateWrench(input, dt) {
    const p = this.prm;
    const d = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    this.ang = clamp(this.ang + d * 85 * dt, -80, 80);
    const dist = Math.abs(this.ang - this.sweet);
    const limit = dist <= p.tol ? 1 : clamp(0.55 - (dist - p.tol) / 60, 0.03, 0.55);
    this.limit = limit;
    this.warm = dist <= p.tol ? 1 : clamp(1 - (dist - p.tol) / 60, 0, 1);       // „ciepło”: bliskość kąta
    const holding = input.isDown('Space', 'KeyE', 'Enter');
    const assist = this.cfg.skill - this.cfg.lvl >= 3;                           // pełne podpowiedzi tylko przy dużej wprawie
    let key = !assist ? 'lp.h_feel' : this.warm > 0.8 ? 'lp.h_hot' : this.warm > 0.4 ? 'lp.h_warm' : 'lp.h_cold';
    if (holding && this.turn >= limit - 0.005 && limit < 1) key = 'lp.h_stuck';
    if (this.intro > 0) { this.intro -= dt; if (!holding) key = 'lp.intro'; }
    this.setHint(key);
    if (input.isDown('Space', 'KeyE', 'Enter')) {
      this.turn = Math.min(1, this.turn + 0.6 * dt);
      if (this.turn > limit) {
        this.turn = limit; this.strain += dt;
        this.dur -= dt * (1.1 + (1 - limit) * 1.4); this.shake = 0.7;
        this.addNoise(dt * 0.045);
        if (Math.random() < dt * 14) play('lock_creak');
        if (Math.random() < 0.4) this.sparks.push({ x: 100 + (Math.random() - 0.5) * 8, y: 62 + Math.random() * 6, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, l: 0.3 });
        if (this.dur <= 0) { this.breakPick(); return; }
      } else this.strain = Math.max(0, this.strain - dt);
      if (this.turn >= 1) this.finish('open');
    } else {
      this.turn = Math.max(0, this.turn - 1.6 * dt); this.strain = Math.max(0, this.strain - dt * 2);
    }
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 80 * dt; s.l -= dt; }
    this.sparks = this.sparks.filter((s) => s.l > 0);
  }

  setHint(key) { if (this.hintKey === key) return; this.hintKey = key; const e = this.q('#lp-hint'); e.textContent = t(key); e.dataset.k = key.slice(5); }

  // ---- rysowanie
  px(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  draw() {
    const g = this.g;
    g.clearRect(0, 0, W, H);
    // tło: ciemne żelazo z delikatnym ziarnem
    this.px(0, 0, W, H, C.bg);
    for (let y = 0; y < H; y += 8) this.px(0, y, W, 1, C.bg2);
    for (let i = 0; i < 70; i++) { const x = (i * 37 + 11) % W, y = (i * 53 + 7) % H; this.px(x, y, 1, 1, i % 3 ? C.iron : C.bg2); }
    if (this.style === 1) this.drawPins(); else this.drawWrench();
    // pasek ryzyka i wytrychy w DOM
    const b = this.q('#lp-risk-b'); b.style.width = Math.round(clamp(this.risk, 0, 1) * 100) + '%';
    b.style.background = this.risk < 0.4 ? '#6aa84a' : this.risk < 0.75 ? '#d8a838' : '#c8402c';
    const pk = this.q('#lp-picks'); const txt = t('lp.picks') + ': ' + '✦'.repeat(Math.max(0, this.picks)) + (this.msg ? ' · ' + this.msg : '');
    if (pk.textContent !== txt) pk.textContent = txt;
    if (this.done === 'open') { const a = clamp(this.doneT / 0.4, 0, 1) * 0.5; this.px(0, 0, W, H, `rgba(255,230,150,${a})`); }
  }

  drawPins() {
    const sx = this.shake ? Math.round((Math.random() - 0.5) * 3 * this.shake) : 0;
    const n = this.n, x0 = 38, x1 = 168, gap = (x1 - x0) / (n - 1 || 1);
    const SHEAR = 56, TOP = 16, LOW = 88;                         // linia ścinania, góra szybu, dół bolca w spoczynku
    // korpus zamka nad linią ścinania
    this.px(14, TOP - 6, 172, SHEAR - TOP + 6, C.brassD);
    this.px(14, TOP - 6, 172, 2, C.brass); this.px(14, TOP - 6, 172, 1, C.brassL);
    this.px(14, SHEAR - 1, 172, 3, C.iron);
    this.px(14, SHEAR, 172, 1, C.brassH);
    // rdzeń (plug) poniżej linii
    this.px(10, SHEAR + 1, 180, 46, C.brass); this.px(10, SHEAR + 1, 180, 2, C.brassL);
    for (let y = SHEAR + 4; y < SHEAR + 46; y += 2) this.px(10, y, 180, 1, y % 4 ? C.brass : '#9a6e24');
    this.px(10, SHEAR + 45, 180, 3, C.brassD);
    // szczelina na klucz
    this.px(10, SHEAR + 30, 170, 6, C.hole); this.px(10, SHEAR + 30, 170, 1, C.iron2);
    // śruby po bokach
    for (const sx2 of [18, 182]) { this.px(sx2 - 2, SHEAR + 12, 5, 5, C.iron); this.px(sx2 - 1, SHEAR + 13, 3, 3, C.ironL); this.px(sx2, SHEAR + 12, 1, 5, C.hole); }
    const half = this.prm.zone / 2;
    for (let i = 0; i < n; i++) {
      const cx = Math.round(x0 + i * gap) + sx;
      this.px(cx - 6, TOP, 12, SHEAR - TOP, C.bg);                // szyb pinów
      this.px(cx - 6, TOP, 1, SHEAR - TOP, C.iron2); this.px(cx + 5, TOP, 1, SHEAR - TOP, C.iron2);
      const isSet = i < this.set, active = i === this.set && !this.done;
      let ky;                                                     // górna krawędź bolca-klucza (kontakt z driverem)
      if (isSet) ky = SHEAR - 1; else if (active) ky = lerp(LOW, TOP + 8, this.pos); else ky = LOW;
      if (active && this.fall > 0) ky = lerp(ky, LOW, this.fall);
      const driverY = Math.min(ky, SHEAR - 1) - 11;               // driver siedzi na bolcu
      const sTop = TOP + 1, sBot = Math.max(sTop + 2, driverY);   // sprężyna nad driverem
      for (let y = sTop; y < sBot; y += 2) { const o = ((y - sTop) / 2) % 2 ? 2 : -2; this.px(cx - 3 + o, y, 5, 1, C.spring); }
      this.px(cx - 4, driverY, 9, 10, C.steelD); this.px(cx - 4, driverY, 9, 2, C.steel); this.px(cx - 3, driverY + 2, 2, 7, C.steelL);
      const kt = Math.max(ky, SHEAR + 1), bottom = SHEAR + 28;    // bolec-klucz w rdzeniu
      const hi = this.glint[i] > 0;
      this.px(cx - 4, kt, 9, bottom - kt, hi ? C.brassH : C.steel); this.px(cx - 4, kt, 1, bottom - kt, C.steelD); this.px(cx + 4, kt, 1, bottom - kt, C.steelD);
      this.px(cx - 2, kt + 1, 2, Math.max(0, bottom - kt - 4), C.steelL);
      this.px(cx - 3, bottom - 3, 7, 3, C.steelD);
      this.px(cx - 2, TOP - 4, 5, 2, isSet ? C.greenL : active ? C.brassH : C.iron2);   // lampka zapadki
      if (isSet) this.px(cx - 6, SHEAR - 1, 12, 2, hi ? C.brassH : C.greenL);
      if (active) {
        // pas trafienia: zielona strefa wokół linii ścinania
        const zy = lerp(LOW, TOP + 8, 0.5), zh = (LOW - TOP - 8) * half;
        const inZ = Math.abs(this.pos - 0.5) <= half;
        this.px(cx - 6, zy - zh, 12, zh * 2, inZ ? 'rgba(154,224,128,.55)' : 'rgba(78,160,74,.3)');   // pasmo strefy w szybie
        this.px(cx - 5, ky - 1, 11, 2, inZ ? C.greenL : C.brassH);                                    // czapka bolca: to ona ma wejść w pasmo
        this.px(cx - 8, zy - zh, 1, zh * 2, C.green); this.px(cx + 8, zy - zh, 1, zh * 2, C.green);
        this.px(cx - 8, zy - zh, 3, 1, C.greenL); this.px(cx - 8, zy + zh, 3, 1, C.greenL); this.px(cx + 6, zy - zh, 3, 1, C.greenL); this.px(cx + 6, zy + zh, 3, 1, C.greenL);
        const ty = SHEAR + 32;                                    // wytrych pod aktywnym bolcem
        for (let k = 0; k < 40; k++) this.px(cx + k * 1.6 - 2, ty + k * 0.55, 3, 2, k % 5 ? C.steel : C.steelL);
        this.px(cx - 2, ty - 3, 3, 4, C.steelL);
      }
    }
    // napinacz w szczelinie
    this.px(6, SHEAR + 29, 18, 3, C.steel); this.px(6, SHEAR + 29, 18, 1, C.steelL); this.px(2, SHEAR + 29, 6, 12, C.steelD); this.px(2, SHEAR + 29, 6, 2, C.steel);
    for (let i = 0; i < n; i++) this.px(100 + (i - (n - 1) / 2) * 7 - 2, 108, 5, 5, i < this.set ? C.greenL : C.iron2);
    const dm = Math.ceil(this.prm.durability);
    for (let i = 0; i < dm; i++) this.px(12 + i * 5, 122, 4, 2, i < this.dur ? C.brassL : C.iron2);
    if (this.snap > 0) this.px(0, 0, W, H, 'rgba(180,60,40,.18)');
  }

  drawWrench() {
    const cx = 100, cy = 62, sh = this.shake ? (Math.random() - 0.5) * 2 * this.shake : 0;
    // okucie: mosiężna płyta ze śrubami
    for (let y = -50; y <= 50; y++) {
      const w = Math.floor(Math.sqrt(2500 - y * y));
      this.px(cx - w, cy + y, w * 2, 1, y < -40 ? C.brassL : y > 38 ? C.brassD : C.brass);
    }
    for (let y = -46; y <= 46; y++) { const w = Math.floor(Math.sqrt(2116 - y * y)); this.px(cx - w, cy + y, 1, 1, C.brassD); this.px(cx + w, cy + y, 1, 1, C.brassD); }
    for (const [sx, sy] of [[-34, -34], [34, -34], [-34, 34], [34, 34]]) { this.px(cx + sx - 2, cy + sy - 2, 5, 5, C.iron); this.px(cx + sx - 1, cy + sy - 1, 3, 3, C.ironL); this.px(cx + sx - 2, cy + sy, 5, 1, C.hole); }
    // rdzeń obraca się o turn * 90°
    const a = this.turn * Math.PI / 2, R = 30;
    for (let y = -R; y <= R; y++) { const w = Math.floor(Math.sqrt(R * R - y * y)); this.px(cx - w, cy + y, w * 2, 1, y < -R + 5 ? C.steelL : y > R - 6 ? C.steelD : C.steel); }
    for (let k = 0; k < 24; k++) { const th = k / 24 * Math.PI * 2 + a; this.px(cx + Math.cos(th) * R - 1, cy + Math.sin(th) * R - 1, 2, 2, C.steelD); }
    const rot = (x, y) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)];
    for (let u = -3; u <= 3; u++) for (let v = -10; v <= 12; v++) {
      const wid = v > 4 ? 1 : 3;
      if (Math.abs(u) <= wid) { const [x, y] = rot(u, v); this.px(x, y, 2, 2, C.hole); }
    }
    // wytrych: z dołu, obrót o ang wokół dziurki
    const pa = this.ang * Math.PI / 180;
    for (let k = 0; k < 40; k++) {
      const x = cx + Math.sin(pa) * (k - 4) * 1.5 + sh, y = cy + 8 + (k - 4) * Math.cos(pa) * 1.45 - 4;
      this.px(x - 1, y, 3, 2, k > 36 ? C.steelL : k % 7 ? C.steel : C.steelL);
    }
    const hx = cx + Math.sin(pa) * 70 + sh, hy = Math.min(cy + 8 + 64 * Math.cos(pa) * 0.9, H - 6);
    this.px(hx - 3, hy, 7, 6, C.brassD); this.px(hx - 3, hy, 7, 1, C.brassL);
    // napinacz (L) pod dziurką
    const [tx, ty] = rot(0, 15);
    this.px(tx - 7, ty, 15, 2, C.steelD); this.px(tx - 7, ty - 4, 2, 6, C.steel); this.px(tx - 7, ty - 4, 2, 1, C.steelL);
    for (const s of this.sparks) this.px(s.x, s.y, 2, 2, C.brassH);
    const dm = Math.ceil(this.prm.durability);
    for (let i = 0; i < dm; i++) this.px(12 + i * 5, 118, 4, 3, i < this.dur ? C.brassL : C.iron2);
    this.px(160, 20, 6, 80, C.iron2);                              // wskaźnik obrotu rdzenia
    this.px(160, 100 - 80 * this.turn, 6, 80 * this.turn, this.strain > 0.05 ? C.redL : C.greenL);
    this.px(160, 20, 6, 1, C.ironL);
    const assist = this.cfg.skill - this.cfg.lvl >= 3;
    if (assist) this.px(157, 100 - 80 * this.limit - 1, 12, 2, C.brassH);                     // ogranicznik: dalej rdzeń nie ruszy przy tym kącie
    const wm = this.warm || 0, hc = wm > 0.8 ? '#e8602c' : wm > 0.4 ? '#e0a040' : '#4a78b8';
    if (assist) { this.px(34, 20, 6, 80, C.iron2); this.px(34, 100 - 80 * wm, 6, 80 * wm, hc); for (let i = 0; i < 5; i++) this.px(32, 20 + i * 20, 10, 1, C.ironL); }   // „ciepło” tylko z dużą wprawą
    if (this.strain > 0.05) this.px(0, 0, W, H, `rgba(200,70,40,${Math.min(0.25, this.strain * 0.2)})`);
    if (this.snap > 0) this.px(0, 0, W, H, 'rgba(180,60,40,.18)');
  }
}

// CSS wstrzykiwany raz (okno ciemne: żelazo i mosiądz, nie pergamin)
const css = document.createElement('style');
css.textContent = `
#lockpick { position: fixed; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; background: rgba(4,3,2,.62); }
#lockpick.hidden { display: none; }
#lockpick.lp-opening #lp-box { animation: lp-in 260ms steps(5) both; }
#lockpick.lp-closing #lp-box { animation: lp-out 200ms steps(4) both; }
@keyframes lp-in { from { transform: translateY(14px) scale(.96); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes lp-out { to { transform: translateY(10px) scale(.97); opacity: 0; } }
#lp-box { width: min(780px, 94vw); background: #19130f; border: 3px solid #5e4214; box-shadow: 0 0 0 2px #0a0705, inset 0 0 0 2px #a87a2a, 0 10px 40px #000; padding: 10px 14px; font-family: 'Alegreya', Georgia, serif; color: #e8d6b0; }
#lp-head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #5e4214; padding-bottom: 4px; margin-bottom: 8px; }
#lp-title { font-family: var(--font-head, 'Jacquard 12', serif); font-size: 30px; font-weight: normal; color: #e0b050; letter-spacing: 1px; }
#lp-sub { font-size: 14px; color: #a89a7c; }
#lp-cv { display: block; width: 100%; image-rendering: pixelated; border: 2px solid #0a0705; background: #120e0b; }
#lp-risk { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 13px; color: #a89a7c; }
#lp-risk i { flex: 1; height: 10px; background: #0a0705; border: 1px solid #5e4214; display: block; }
#lp-risk u { display: block; height: 100%; width: 0; transition: width 80ms linear; }
#lp-foot { display: flex; justify-content: space-between; gap: 12px; margin-top: 6px; font-size: 13px; color: #a89a7c; }
#lp-picks { color: #e0b050; }
#lp-hint { min-height: 22px; margin-top: 6px; font-size: 17px; color: #e0b050; text-align: center; }
#lp-hint[data-k=h_cold] { color: #7aa8e0; }
#lp-hint[data-k=h_hot] { color: #f08040; }
#lp-hint[data-k=h_stuck] { color: #e05a4a; }
`;
document.head.appendChild(css);
