// Walka dużych mieczy (oburącz): „Rozpęd” (klinga: żywioł zostaje w powietrzu) i „Ciężar” (kiel: żywioł idzie po ziemi).
// Klatki ciała i choreografia: tools/art/hero_great.py -> assets/hero_great.json. Tu: stan w czasie ciosu, sklejanie klatki, efekty w świecie.
import { isStoneKind, drawStoneBurst } from './stone_fx.js';
import { drawBigSword } from './big_swords.js';
import { ELEMS } from '../world/elements.js';
import { skillGround, skillFx } from './skill_fx.js';

// Który ruch dostaje który miecz. Anthony: oba „jako typ A” (Rozpęd); „Ciężar” zostaje w arkuszu: kiel: 'kiel' go przywraca.
export const MOVESET = { klinga: 'klinga', kiel: 'klinga' };
export const GM = 60;                                   // zapas płótna wokół sprite'a (klinga 36 px + wyskok)
const PLAIN = { hi: '#ffffff', color: '#c8ccd8', lo: '#7e8296' };
const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));

// Jeden cios: klucze z czasem startu; prev = poza, z której cios wychodzi
export function greatStep(set, step) {
  const prev = step === 0 ? set.rest : set.steps[step - 1][set.steps[step - 1].length - 1];
  let t = 0;
  const keys = set.steps[step].map((k) => { const o = { ...k, t0: t }; t += k.ms; return o; });
  const hit = keys.find((k) => k.ev.includes('cut')) || keys.find((k) => k.ev.some((e) => e.startsWith('slam'))) || keys[0];
  return { keys, prev, total: t, hitP: (hit.t0 + hit.ms * 0.6) / t };
}

// Umiejętność Q/R/G: jedna sekwencja kluczy; trafienie w chwili uderzenia o ziemię (R: w środku obrotu)
export function greatSkill(set, id) {
  let t = 0;
  const keys = set.skills[id].map((k) => { const o = { ...k, t0: t }; t += k.ms; return o; });
  const hit = keys.find((k) => k.ev.some((e) => e === 'qslam' || e === 'ring' || e === 'gslam')) || keys[0];
  return { keys, prev: set.rest, total: t, hitP: (hit.t0 + hit.ms * 0.6) / t, skill: id };
}

export function greatState(g, ms) {
  let i = g.keys.findIndex((k) => ms < k.t0 + k.ms);
  if (i < 0) i = g.keys.length - 1;
  const k = g.keys[i], p = i ? g.keys[i - 1] : g.prev, u = clamp((ms - k.t0) / k.ms);
  const e = k.swing ? 1 - (1 - u) ** 2.2 : 1 - (1 - u) ** 3, L = (a) => lerp(p[a], k[a], e);
  let ang = L('ang');
  if (i === 0 && !k.swing && Math.abs(k.ang - p.ang) > 330) ang = k.ang;
  return { k, ang, hx: lerp(p.hand[0], k.hand[0], e), hy: lerp(p.hand[1], k.hand[1], e), x: L('x'), z: L('z'), sq: L('sq') };
}
// punkt na klindze (r px od dłoni) w układzie sprite'a (0..w, 0..h), z wyskokiem
export function bladeAt(s, r) { const a = s.ang * Math.PI / 180; return { x: s.hx + Math.cos(a) * r * s.sq, y: s.hy - s.z + Math.sin(a) * r }; }

function smear(c, g, ms, E, type) {
  const heavy = type === 'B', life = g.skill ? 110 : heavy ? 120 : 230;
  for (let back = life; back >= 0; back -= g.skill ? 1 : 5) {
    const tt = ms - back;
    if (tt < 0) continue;
    const s = greatState(g, tt);
    if (!s.k.swing || (g.skill && s.k.ms > 140)) continue;
    const age = back / life, a = s.ang * Math.PI / 180, r0 = lerp(heavy || g.skill ? 28 : 20, 37, age);
    for (let r = r0; r <= 41; r += 0.9) {
      const x = Math.round(GM + s.hx + Math.cos(a) * r * s.sq), y = Math.round(GM + s.hy - s.z + Math.sin(a) * r), edge = (r - r0) / Math.max(1, 41 - r0);
      if (heavy && ((r + s.ang * 0.35) % 6 + 6) % 6 > 3.6 && edge > 0.6) continue;     // Kieł: poszarpany brzeg
      if (age > 0.55 && rnd(x * 7 + y) < age - 0.45) continue;
      c.fillStyle = edge > 0.8 ? E.hi : edge > 0.4 ? E.color : E.lo; c.fillRect(x, y, 1, 1);
    }
  }
}

// Klatka: ciało (w wyskoku uniesione), klinga, dłonie na rękojeści, smuga
export function composeGreat(great, ms, type, elem, time, foot, tint = null) {
  const g = great.g, s = greatState(g, ms), img = s.k.img;
  const cv = Object.assign(document.createElement('canvas'), { width: img.width + GM * 2, height: img.height + GM * 2 });
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const E = elem ? ELEMS[elem] : null, hx = GM + s.hx, hy = GM + s.hy - s.z;
  const sword = () => {
    c.save(); c.beginPath(); c.rect(0, 0, cv.width, GM + foot.y + (great.dir === 'down' ? 18 : 3)); c.clip();   // czubek wbity w ziemię znika (przodem: ziemia przed postacią)
    drawBigSword(c, type, hx, hy, s.ang * Math.PI / 180, E, time, s.sq); c.restore();
  };
  smear(c, g, ms, E || PLAIN, type);
  if (s.k.behind) sword();
  let body = img;
  if (tint) { body = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }); const b = body.getContext('2d'); b.drawImage(img, 0, 0); b.globalCompositeOperation = 'source-atop'; b.fillStyle = tint; b.fillRect(0, 0, img.width, img.height); }
  const by = Math.round(GM - s.z);
  c.drawImage(body, GM, by);
  if (!s.k.behind) {
    sword();
    for (const h of [s.k.hand, s.k.hand2]) {                                                  // dłonie na rękojeści: wycinek ciała nad klingą
      const x = Math.round(h[0]) - 1, y = Math.round(h[1]) - 1;
      if (x >= 0 && y >= 0 && x + 3 <= img.width && y + 3 <= img.height) c.drawImage(body, x, y, 3, 3, GM + x, by + y, 3, 3);
    }
  }
  const a = s.ang * Math.PI / 180, dx = Math.cos(a) * s.sq, dy = Math.sin(a);
  cv.blade = { bx: hx + dx * 5, by: hy + dy * 5, tx: hx + dx * 40, ty: hy + dy * 40, big: true };
  return cv;
}

// ---- efekty w świecie: każdy wpis to czysta funkcja wieku (ms)
export class GreatFx {
  constructor() { this.list = []; this.seed = 1; this.onShake = null; }
  add(type, o) { const f = { type, age: 0, seed: (this.seed += 37), ...o }; this.list.push(f); return f; }
  clear() { this.list.length = 0; }
  update(dt) {
    for (const f of this.list) f.age += dt * 1000;
    this.list = this.list.filter((f) => f.age < ({ qslam: 1400, ring360: 1400, scoop: 1100, gslam: 1900, gtear: 800, load: 340, dust: 800, ground: 900, ribbon: 620, crack: 900, debris: 520, burst: 900, drag: 200, charge: 320, impact: 420, ring: 260, scratch: 180 }[f.type] || 500));
  }
  lights() {
    return this.list.filter((f) => f.elem && (f.type === 'ground' || f.type === 'ribbon' || f.type === 'impact') && f.age < 600)
      .map((f) => ({ x: f.x ?? f.pts[f.pts.length >> 1].x, y: f.y ?? f.pts[f.pts.length >> 1].y, r: 56, strength: 0.9 * (1 - f.age / 600) }));
  }

  // zdarzenie z choreografii. o: { p: punkt na ziemi pod czubkiem, hit: punkt ciosu, dir: [dx, dy], elem, support, type: 'A'|'B', ms, pts }
  event(ev, o) {
    const { p, hit, dir, elem, support, type, ms, pts } = o, E = elem ? ELEMS[elem] : PLAIN;
    if (ev === 'slam' || ev === 'slam1') {
      const big = ev === 'slam';
      if (type === 'B' && elem) this.add('ground', { x: p.x, y: p.y, dir, elem, big });
      this.add('crack', { x: p.x, y: p.y, big });
      this.add('debris', { x: p.x, y: p.y, n: big ? 30 : 12, cols: ['#7a6248', '#4a3a2a', '#a89878'], v: big ? 90 : 55 });
      if (big) this.add('ring', { x: p.x, y: p.y, E });
      if (big && type === 'A' && elem) this.add('impact', { x: p.x, y: p.y, elem });
      if (this.onShake) this.onShake(big ? 3 : 1.5);
    }
    if (ev === 'cut' && elem) this.add('debris', { x: hit.x, y: hit.y, floor: p.y, n: 9, cols: [E.hi, E.color], v: 70 });
    if (ev === 'rip') { this.add('scratch', { x: hit.x, y: hit.y, dir, E }); this.add('debris', { x: hit.x, y: hit.y, floor: p.y, n: 16, cols: ['#e8dcb0', E.hi, E.color], v: 85 }); }
    if (ev === 'tear') this.add('debris', { x: p.x, y: p.y - 3, floor: p.y, n: 28, cols: ['#5c4030', '#8a6434', '#2c3a2a', E.color], v: 100 });
    if (ev === 'drag') this.add('drag', { pts, E, dur: ms });
    if (ev === 'charge') this.add('charge', { x: hit.x, y: hit.y, E });
    if (burstOk(support, this.stoneLvl) && (ev === 'cut' || ev === 'slam')) this.add('burst', { x: hit.x, y: hit.y, kind: support, big: ev === 'slam', lvl: this.stoneLvl });
  }
  // zdarzenia umiejętności (skill_fx.js rysuje). o: jak w event() + me = stopy bohatera
  skill(ev, o) {
    const { p, me, dir, elem, support } = o, E = elem ? ELEMS[elem] : PLAIN;
    if (ev === 'jump') this.add('dust', { x: me.x, y: me.y, n: 10, spread: 12 });
    if (ev === 'load') this.add('load', { x: o.hit.x, y: o.hit.y, fx: me.x, fy: me.y, E });
    if (ev === 'qslam') { this.add('qslam', { x: p.x, y: p.y, E, elem }); if (this.onShake) this.onShake(3.5); }
    if (ev === 'ring') { this.add('ring360', { x: me.x, y: me.y, E, elem }); if (this.onShake) this.onShake(1.8); }
    if (ev === 'scoop') this.add('scoop', { x: me.x, y: me.y, E, elem });
    if (ev === 'gslam') { this.gfan = this.add('gslam', { x: p.x, y: p.y, dir, E, elem }); if (this.onShake) this.onShake(4); }
    if (ev === 'gtear' && this.gfan) { this.gfan.torn = this.gfan.age; this.add('gtear', { x: this.gfan.x, y: this.gfan.y, dir, E }); if (this.onShake) this.onShake(2); }
    if (burstOk(support, this.stoneLvl) && (ev === 'qslam' || ev === 'gslam' || ev === 'ring')) this.add('burst', { x: ev === 'ring' ? me.x : p.x, y: (ev === 'ring' ? me.y : p.y) - 10, kind: support, big: true, lvl: this.stoneLvl });
  }
  ribbon(pts, elem) { if (elem) this.add('ribbon', { pts, elem }); }

  drawGround(c) {
    for (const f of this.list) {
      skillGround(c, f);
      if (f.type === 'crack') {
        c.globalAlpha = 1 - clamp((f.age - 500) / 400);
        c.fillStyle = '#14100c'; const w = f.big ? 22 : 12; c.fillRect(Math.round(f.x - w / 2), Math.round(f.y), w, 2);
        for (let i = 0; i < (f.big ? 7 : 3); i++) line(c, f.x, f.y + 1, f.x + (rnd(f.seed + i) - 0.5) * (f.big ? 44 : 24), f.y + 1 + (rnd(f.seed + i + 9) - 0.4) * 9, '#161a12');
      } else if (f.type === 'ring') {
        const r = 6 + f.age / 6;
        for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (rnd(i + f.seed) > f.age / 300) px(c, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.4, f.age < 100 ? f.E.hi : f.E.color, 2, 1); }
      }
    }
    c.globalAlpha = 1;
  }
  draw(c, time) {
    for (const f of this.list) {
      if (f.type === 'ground') groundFx(c, f);
      else if (skillFx(c, f)) continue;
      else if (f.type === 'ribbon') ribbonFx(c, f, time * 1000);
      else if (f.type === 'debris') {
        const t = f.age / 1000, floor = f.floor ?? f.y;
        for (let i = 0; i < f.n; i++) {
          const a = -Math.PI * (0.08 + rnd(f.seed + i) * 0.84), v = f.v * (0.4 + rnd(f.seed + i + 40));
          const x = f.x + Math.cos(a) * v * t, y = f.y + Math.sin(a) * v * t + 190 * t * t;
          if (y < floor + 5) px(c, x, y, f.cols[i % f.cols.length], i % 3 ? 1 : 2, i % 4 ? 1 : 2);
        }
      } else if (f.type === 'scratch') {
        const [dx, dy] = f.dir, L = 9 + f.age / 12;
        for (let i = -1; i <= 1; i++) line(c, f.x + dx * 8 - dy * i * 5, f.y + dy * 8 + dx * i * 5, f.x - dx * L - dy * i * 5, f.y - dy * L + dx * i * 5 + 3, i ? f.E.color : f.E.hi);
      } else if (f.type === 'drag') {
        const n = f.pts.length, q = f.pts[Math.min(n - 1, Math.floor(f.age / f.dur * n))];
        for (let i = 1; i < n && i <= f.age / f.dur * n; i++) line(c, f.pts[i - 1].x, f.pts[i - 1].y, f.pts[i].x, f.pts[i].y, f.E.lo);
        for (let i = 0; i < 10; i++) { const r = (f.age / 40 + rnd(i) * 7) % 7; px(c, q.x + (rnd(i + 3) - 0.5) * r * 3, q.y - r * rnd(i + 5) * 1.6, i % 3 === 0 ? f.E.hi : i % 3 === 1 ? f.E.color : '#8a7458'); }
      } else if (f.type === 'charge') {
        for (let i = 0; i < 22; i++) { const u = (f.age / 260 + rnd(i)) % 1, a = rnd(i + 30) * 6.283, r = (1 - u) * 24; px(c, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.75, u > 0.6 ? f.E.hi : f.E.color, u > 0.7 ? 2 : 1, 1); }
      } else if (f.type === 'impact') impactFx(c, f);
      else if (f.type === 'burst') burstFx(c, f);
    }
    c.globalAlpha = 1;
  }
}

const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function line(c, x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) px(c, lerp(x0, x1, i / n), lerp(y0, y1, i / n), col, w, w);
}

// Rozpęd: płonąca wstęga / kryształy, które pękają / łamany piorun po torze klingi
function ribbonFx(c, f, now) {
  const E = ELEMS[f.elem], { pts, age, seed } = f;
  if (f.elem === 'fire') {
    pts.forEach((q, i) => {
      if (age < 240) { const k = 1 - age / 240, h = Math.round((2 + rnd(seed + i + Math.floor(now / 80)) * 6) * k); px(c, q.x, q.y - h, E.lo, 2, h); px(c, q.x, q.y - h * 0.6, E.color, 2, Math.ceil(h * 0.7)); px(c, q.x, q.y, E.hi); }
      for (let j = 0; j < 2; j++) { const a = age / 620, r = rnd(seed + i * 3 + j); if (r > a) px(c, q.x + Math.sin(a * 9 + r * 7) * 3, q.y - a * (14 + r * 16), a < 0.3 ? E.hi : a < 0.6 ? E.color : E.lo); }
    });
  } else if (f.elem === 'frost') {
    pts.forEach((q, i) => {
      if (i % 2) return;
      const h = 3 + Math.floor(rnd(seed + i) * 5), dir = rnd(seed + i * 5) - 0.5;
      if (age < 300) {
        const L = Math.round(h * clamp((age + 120) / 160));
        for (let j = -L; j <= L; j++) { const w = Math.abs(j) < L * 0.5 ? 3 : 1; px(c, q.x + j * dir - (w >> 1), q.y + j, j < 0 ? E.hi : E.color, w, 1); }
        px(c, q.x + 1, q.y, E.lo);
      } else {
        const a = (age - 300) / 320;
        for (let j = 0; j < 3; j++) { const r = rnd(seed + i + j * 11) * 6.28; if (a < 1) px(c, q.x + Math.cos(r) * a * 10, q.y + Math.sin(r) * a * 6 + a * a * 18, j ? E.color : E.hi, a < 0.5 ? 2 : 1, 1); }
      }
    });
  } else if (age < 330) {
    if (age > 140 && Math.floor(age / 50) % 2) return;
    const tick = Math.floor(now / 70), q = pts.map((v, i) => ({ x: v.x + (rnd(seed + i + tick * 17) - 0.5) * 8, y: v.y + (rnd(seed + i * 2 + tick * 29) - 0.5) * 8 }));
    for (let i = 2; i < q.length; i += 2) { line(c, q[i - 2].x, q[i - 2].y + 1, q[i].x, q[i].y + 1, E.lo); line(c, q[i - 2].x, q[i - 2].y, q[i].x, q[i].y, age < 140 ? E.hi : E.color); }
    for (let i = 3; i < q.length; i += 4) line(c, q[i].x, q[i].y, q[i].x + (rnd(seed + i + tick) - 0.5) * 16, q[i].y + (rnd(seed + i + 1 + tick) - 0.5) * 16, E.color);
  }
}

// Ciężar: ogień / kolce lodu / pęknięcia z wyładowaniami biegną od miejsca uderzenia w kierunku ciosu
function groundFx(c, f) {
  const E = ELEMS[f.elem], { x, y, age, big, seed } = f, [dx, dy] = f.dir;
  const n = big ? 9 : 4, step = big ? 8 : 6;
  const at = (i, side) => ({ x: x + dx * (i * step - 4) - dy * side, y: y + dy * (i * step - 4) * 0.8 + dx * side });
  c.globalAlpha = age > 600 ? 1 - (age - 600) / 300 : 1;
  const order = [...Array(n).keys()];
  if (dy < 0) order.reverse();                                    // bliższe widza rysowane na wierzchu
  if (f.elem === 'fire') {
    for (const i of order) {
      const a = age - i * 45; if (a < 0) continue;
      const q = at(i, (rnd(seed + i) - 0.5) * 5);
      px(c, q.x - 4, q.y, '#120c0a', 9, 2); px(c, q.x - 2, q.y, E.lo, 5, 1);
      const h = Math.round((big ? 22 : 11) * Math.sin(clamp(a / 420) * Math.PI) * (0.6 + rnd(seed + i * 3) * 0.6));
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 5)); px(c, q.x + Math.sin(j * 0.6 + a / 60 + i) * 2 - w / 2, q.y - j, j < h * 0.35 ? E.hi : j < h * 0.7 ? E.color : E.lo, w, 1); }
      if (a > 200) px(c, q.x + Math.sin(a / 90 + i) * 4, q.y - 8 - (a - 200) / 14, E.color);
    }
  } else if (f.elem === 'frost') {
    for (const i of order) {
      const a = age - i * 55; if (a < 0) continue;
      const q = at(i, (rnd(seed + i) - 0.5) * 6);
      const h = Math.round(clamp(a / 90) * ((big ? 8 : 5) + (big ? i * 1.8 : i)) * (0.75 + rnd(seed + i * 3) * 0.5)), lean = dx * 0.35;
      px(c, q.x - 5, q.y, E.lo, 11, 2); px(c, q.x - 3, q.y + 1, E.hi, 6, 1);
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 6)), sx = q.x + j * lean - w / 2; px(c, sx, q.y - j, E.color, w, 1); px(c, sx, q.y - j, E.hi, Math.max(1, w >> 1), 1); px(c, sx + w - 1, q.y - j, E.lo); }
      for (let j = 0; j < h * 0.55; j++) px(c, q.x - 4 - j * 0.3, q.y - j, E.color, Math.max(1, Math.round((1 - j / (h * 0.55)) * 3)), 1);
    }
  } else {
    for (let b = 0; b < (big ? 5 : 3); b++) {
      let q = { x, y };
      const spread = [-1, 0, 1, -3.2, 3.2][b], len = Math.min(n, Math.floor(age / 35) + 1);
      for (let i = 1; i <= len; i++) {
        const p = at(i * (b > 2 ? 0.6 : 1), spread * i * 1.3 + (rnd(seed + b * 17 + i * 5) - 0.5) * 7);
        line(c, q.x, q.y + 1, p.x, p.y + 1, '#14101c', 2); line(c, q.x, q.y, p.x, p.y, age < 450 ? E.color : E.lo);
        if (age < 520 && rnd(seed + i + b + Math.floor(age / 70)) > 0.6) { const hx = p.x + (rnd(i + age) - 0.5) * 6, hh = 4 + rnd(b + i + age) * (big ? 12 : 6); line(c, p.x, p.y, hx, p.y - hh * 0.5, E.hi); line(c, hx, p.y - hh * 0.5, hx + 3, p.y - hh, E.color); }
        q = p;
      }
    }
    if (big && age < 200 && Math.floor(age / 50) !== 2) { let q = { x, y }; for (let i = 0; i < 9; i++) { const p = { x: x + (rnd(seed + i + Math.floor(age / 50)) - 0.5) * 14, y: y - (i + 1) * 10 }; line(c, q.x, q.y, p.x, p.y, E.lo, 3); line(c, q.x, q.y, p.x, p.y, E.hi); q = p; } }
  }
  c.globalAlpha = 1;
}
function impactFx(c, f) {                                            // finisher Rozpędu: fontanna żywiołu w miejscu uderzenia
  const E = ELEMS[f.elem], u = f.age / 420;
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 4 * (0.4 + u), h = Math.round((20 - Math.abs(i - 4) * 3) * Math.sin(clamp(u * 1.2) * Math.PI) * (0.6 + rnd(f.seed + i)));
    if (h < 1) continue;
    if (f.elem === 'storm') { line(c, f.x + dx, f.y, f.x + dx * 1.3 + (rnd(i + Math.floor(f.age / 60)) - 0.5) * 8, f.y - h, E.color); px(c, f.x + dx, f.y - h, E.hi, 1, 2); }
    else if (f.elem === 'frost') for (let j = 0; j < h; j++) px(c, f.x + dx + dx * j / 40, f.y - j, j > h * 0.6 ? E.hi : E.color, Math.max(1, Math.round(3 * (1 - j / h))), 1);
    else { px(c, f.x + dx, f.y - h, E.color, 2, h); px(c, f.x + dx, f.y - h * 0.5, E.hi, 2, Math.ceil(h * 0.5)); }
  }
}
// nowe kamienie reagują na cios od poziomu 2 (poziom 1 to sama ozdoba)
const burstOk = (kind, lvl) => !!kind && (!isStoneKind(kind) || lvl >= 2);
function burstFx(c, f) {                                             // motyle / płatki / pióra rozsypują się po ciosie
  const dur = f.big ? 900 : 450;
  if (f.age > dur) return;
  if (isStoneKind(f.kind)) { drawStoneBurst(c, f.kind, f.x, f.y, f.age, dur, f.big, f.lvl || 1, f.seed); return; }
  const n = Math.round((f.big ? 22 : 9) * (f.lvl >= 3 ? 1.5 : 1)), u = f.age / dur, e = 1 - (1 - u) ** 2;
  c.globalAlpha = 1 - clamp((u - 0.6) / 0.4);
  for (let i = 0; i < n; i++) {
    const a = rnd(f.seed + i) * 6.283, v = 12 + rnd(f.seed + i + 20) * (f.big ? 26 : 16);
    let x = f.x + Math.cos(a) * v * e, y = f.y + Math.sin(a) * v * e * 0.7;
    if (f.kind === 'sakura') { y += u * u * 16; px(c, x, y, '#ffc4d8', 2, 1); px(c, x + (i % 2), y + 1, '#e46ea0', 2, 1); }
    else if (f.kind === 'piora') { y += u * u * 30 - (f.big ? 12 * (1 - u) : 0); x += Math.sin(u * 9 + i) * 4; line(c, x - 2, y + 1, x + 2, y - 1, '#1d1530', 2); line(c, x - 2, y + 1, x + 2, y - 1, '#6a58b0'); px(c, x - 3, y + 1, '#d9d0ea'); }
    else if (i % 2 === 0) { const w = Math.floor(f.age / 70 + i) % 2 ? 2 : 1; y -= u * 10; for (const m of [-1, 1]) { px(c, x + m * w, y - 2, '#be82ff'); px(c, x + m, y - 1, '#dcbeff'); px(c, x + m * w, y - 1, '#be82ff'); px(c, x + m, y, '#7850dc'); } px(c, x, y - 2, '#1e1028', 1, 3); }
  }
  c.globalAlpha = 1;
}
