// Podgląd koncepcji animacji walki dużych mieczy (dane z tools/art/combat_concepts.py). Czysta funkcja czasu.
import { drawBigSword, drawSupport } from '../../src/gfx/big_swords.js';

const CW = 176, CH = 112, S = 3, FX = 66, FY = 90;                     // komórka, skala, stopy bohatera
const ELEMS = [
  { key: 'fire', name: 'ŻAR', hi: '#fff0b0', color: '#ff8c28', lo: '#c0341c', sup: 'motyle' },
  { key: 'frost', name: 'LÓD', hi: '#f4fdff', color: '#7ad0f0', lo: '#2f6fb0', sup: 'sakura' },
  { key: 'storm', name: 'BURZA', hi: '#ffffff', color: '#f4e05a', lo: '#8a5ad0', sup: 'piora' },
];
const SW = [{ t: 'A', name: 'Rozcięta Klinga' }, { t: 'B', name: 'Kieł' }];
let DATA, NAME, IMG, TL, TOTAL;
const cell = Object.assign(document.createElement('canvas'), { width: CW, height: CH }), c = cell.getContext('2d');
const out = Object.assign(document.createElement('canvas'), { width: CW * S * 3, height: CH * S * 2 }), o = out.getContext('2d');

const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function line(x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) px(lerp(x0, x1, i / n), lerp(y0, y1, i / n), col, w, w);
}

window.load = async (name, data) => {
  NAME = name; DATA = data; IMG = new Map(); TL = {};
  for (const s of ['A', 'B']) {
    let t = 0;
    for (const k of data[s]) {
      k.t0 = t; t += k.ms;
      const im = new Image(); im.src = k.img; await im.decode(); IMG.set(k, im);
    }
    TL[s] = t;
  }
  TOTAL = Math.max(TL.A, TL.B);
  return TOTAL;
};

// stan bohatera w chwili t (ms)
function state(keys, t) {
  let i = keys.findIndex((k) => t < k.t0 + k.ms);
  if (i < 0) i = keys.length - 1;
  const k = keys[i], p = keys[(i + keys.length - 1) % keys.length], u = clamp((t - k.t0) / k.ms);
  const e = k.swing ? 1 - (1 - u) ** 2.2 : 1 - (1 - u) ** 3 * 1;
  const L = (a) => lerp(p[a], k[a], i === 0 ? 1 : e);
  let ang = L('ang');
  if (i === 0) ang = k.ang + Math.sin(t / 260) * 1.2;
  else if (Math.abs(k.ang - p.ang) > 330 && !k.swing) ang = k.ang;
  const hx = lerp(p.hand[0], k.hand[0], i === 0 ? 1 : e), hy = lerp(p.hand[1], k.hand[1], i === 0 ? 1 : e);
  return { k, i, p, u, e, ang, hx, hy, x: L('x'), z: L('z'), sq: L('sq') };
}
const world = (s) => ({ x: FX - 12 + s.x + s.hx, y: FY - 39 + s.hy - s.z });
const tip = (s, r = 36) => { const g = world(s), a = s.ang * Math.PI / 180; return { x: g.x + Math.cos(a) * r * s.sq, y: g.y + Math.sin(a) * r }; };

function ground(shx) {
  c.fillStyle = '#20261f'; c.fillRect(0, 0, CW, CH);
  c.fillStyle = '#2c3a2a'; c.fillRect(0, FY - 16, CW, CH - FY + 16);
  for (let i = 0; i < 170; i++) {
    const x = rnd(i) * CW, y = FY - 15 + rnd(i + 500) * (CH - FY + 14);
    px(x + shx, y, ['#34462e', '#3c5434', '#243020', '#4a5c36'][i % 4], 1, i % 3 ? 1 : 2);
  }
}
function dummy(x, y, hurt, lean) {
  const col = (a) => (hurt ? '#ffffff' : a);
  px(x - 8, y - 1, 'rgba(0,0,0,.35)', 17, 3);
  px(x - 2 + lean, y - 12, col('#4a2e1c'), 4, 12);
  for (let j = 0; j < 17; j++) { const w = j < 2 || j > 14 ? 10 : 13, l = Math.round(lean * (1.4 - j / 20)); px(x - w / 2 + l, y - 29 + j, col(j % 5 === 0 ? '#6a4a24' : '#b08a48'), w, 1); px(x - w / 2 + l, y - 29 + j, col('#d8b874'), 2, 1); }
  for (let j = 0; j < 9; j++) px(x - 4 + lean * 2 + (j === 0 || j === 8 ? 1 : 0), y - 39 + j, col('#c09a58'), j === 0 || j === 8 ? 6 : 8, 1);
  px(x - 9 + lean, y - 27, col('#5a3a22'), 18, 2);
}

// ---- ślad w powietrzu (A) / cienka smuga (B)
function smear(keys, t, E, type, heavy) {
  const life = heavy ? 120 : 230, cur = state(keys, t);
  for (let back = life; back >= 0; back -= 4) {
    const tt = t - back;
    if (tt < 0) continue;
    const s = state(keys, tt);
    if (!s.k.swing) continue;
    const age = back / life, g = world(s), a = s.ang * Math.PI / 180;
    const r0 = lerp(heavy ? 28 : 20, 36, age), r1 = 41;
    for (let r = r0; r <= r1; r += 0.9) {
      const x = g.x + Math.cos(a) * r * s.sq, y = g.y + Math.sin(a) * r;
      const edge = (r - r0) / Math.max(1, r1 - r0);
      if (type === 'B' && ((r + s.ang * 0.35) % 6 + 6) % 6 > 3.6 && edge > 0.6) continue;   // Kieł: poszarpany brzeg
      if (age > 0.55 && rnd(Math.round(x) * 7 + Math.round(y)) < age - 0.45) continue;
      px(x, y, edge > 0.8 ? E.hi : edge > 0.4 ? E.color : E.lo);
    }
  }
  return cur;
}
// próbki toru czubka z zamachów, które skończyły się niedawno (dla efektów w powietrzu)
function swings(keys, t, maxAge) {
  const list = [];
  for (const k of keys) {
    if (!k.swing) continue;
    const age = t - (k.t0 + k.ms);
    if (t < k.t0 || age > maxAge) continue;
    const pts = [];
    for (let n = 0; n <= 16; n++) { const tt = k.t0 + k.ms * n / 16.5; if (tt <= t) pts.push(tip(state(keys, tt), 34)); }
    list.push({ k, age, pts });
  }
  return list;
}
function airFx(keys, t, E) {
  for (const { k, age, pts } of swings(keys, t, 620)) {
    const seed = k.t0;
    if (E.key === 'fire') {                                              // płonąca wstęga, z niej żar w górę
      pts.forEach((q, i) => {
        if (age < 240) { const f = 1 - clamp(age / 240), h = Math.round((2 + rnd(seed + i + Math.floor(t / 80)) * 6) * f); px(q.x, q.y - h, E.lo, 2, h); px(q.x, q.y - h * 0.6, E.color, 2, Math.ceil(h * 0.7)); px(q.x, q.y, E.hi); }
        for (let j = 0; j < 2; j++) { const a = Math.max(0, age) / 620, r = rnd(seed + i * 3 + j); if (r > a) px(q.x + Math.sin(a * 9 + r * 7) * 3, q.y - a * (14 + r * 16), a < 0.3 ? E.hi : a < 0.6 ? E.color : E.lo); }
      });
    } else if (E.key === 'frost') {                                      // kryształy zastygają w łuku i pękają
      pts.forEach((q, i) => {
        if (i % 2) return;
        const h = 3 + Math.floor(rnd(seed + i) * 5), dir = rnd(seed + i * 5) - 0.5;
        if (age < 300) {
          const g = clamp((age + 120) / 160), L = Math.round(h * g);
          for (let j = -L; j <= L; j++) { const w = Math.abs(j) < L * 0.5 ? 3 : 1; px(q.x + j * dir - (w >> 1), q.y + j, j < 0 ? E.hi : E.color, w, 1); }
          px(q.x + 1, q.y, E.lo);
        } else {
          const a = (age - 300) / 320;
          for (let j = 0; j < 3; j++) { const r = rnd(seed + i + j * 11) * 6.28; if (a < 1) px(q.x + Math.cos(r) * a * 10, q.y + Math.sin(r) * a * 6 + a * a * 18, j ? E.color : E.hi, a < 0.5 ? 2 : 1, 1); }
        }
      });
    } else if (age < 330) {                                              // burza: łamany piorun po torze + odnogi
      if (age > 140 && Math.floor(age / 50) % 2) continue;
      const q = pts.map((v, i) => ({ x: v.x + (rnd(seed + i + Math.floor(t / 70) * 17) - 0.5) * 8, y: v.y + (rnd(seed + i * 2 + Math.floor(t / 70) * 29) - 0.5) * 8 }));
      for (let i = 2; i < q.length; i += 2) { line(q[i - 2].x, q[i - 2].y + 1, q[i].x, q[i].y + 1, E.lo); line(q[i - 2].x, q[i - 2].y, q[i].x, q[i].y, age < 140 ? E.hi : E.color); }
      for (let i = 3; i < q.length; i += 4) { const x = q[i].x + (rnd(seed + i + t) - 0.5) * 16, y = q[i].y + (rnd(seed + i + 1 + t) - 0.5) * 16; line(q[i].x, q[i].y, x, y, E.color); }
    }
  }
}
// ---- efekty w ziemi (koncepcja B)
function groundFx(x, y, age, E, big, seed) {
  if (age < 0 || age > 900) return;
  const fade = age > 600 ? 1 - (age - 600) / 300 : 1, n = big ? 9 : 4, step = big ? 8 : 6;
  c.globalAlpha = fade;
  if (E.key === 'fire') {
    for (let i = 0; i < n; i++) {
      const a = age - i * 45; if (a < 0) continue;
      const qx = x + i * step, qy = y + (rnd(seed + i) - 0.5) * 4;
      px(qx - 4, qy, '#120c0a', 9, 2); px(qx - 2, qy, E.lo, 5, 1);
      const h = Math.round((big ? 22 : 11) * Math.sin(clamp(a / 420) * Math.PI) * (0.6 + rnd(seed + i * 3) * 0.6));
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 5)), sx = qx + Math.sin(j * 0.6 + age / 60 + i) * 2 - w / 2; px(sx, qy - j, j < h * 0.35 ? E.hi : j < h * 0.7 ? E.color : E.lo, w, 1); }
      if (a > 200) px(qx + Math.sin(a / 90 + i) * 4, qy - 8 - (a - 200) / 14, E.color);
    }
  } else if (E.key === 'frost') {
    for (let i = 0; i < n; i++) {
      const a = age - i * 55; if (a < 0) continue;
      const qx = x + i * step, qy = y + (rnd(seed + i) - 0.5) * 5;
      const h = Math.round(clamp(a / 90) * ((big ? 8 : 5) + (big ? i * 1.8 : i)) * (0.75 + rnd(seed + i * 3) * 0.5));
      px(qx - 5, qy, E.lo, 11, 2); px(qx - 3, qy + 1, E.hi, 6, 1);
      for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 6)), sx = qx + j * 0.35 - w / 2; px(sx, qy - j, E.color, w, 1); px(sx, qy - j, E.hi, Math.max(1, w >> 1), 1); px(sx + w - 1, qy - j, E.lo); }
      for (let j = 0; j < h * 0.55; j++) px(qx - 4 - j * 0.3, qy - j, E.color, Math.max(1, Math.round((1 - j / (h * 0.55)) * 3)), 1);
    }
  } else {
    for (let b = 0; b < (big ? 5 : 3); b++) {
      let qx = x, qy = y;
      const len = Math.min(n, Math.floor(age / 35) + 1);
      for (let i = 0; i < len; i++) {
        const nx = qx + step * (b === 3 ? -0.7 : b === 4 ? 0.3 : 1) + rnd(seed + b * 31 + i) * 3, ny = qy + (rnd(seed + b * 17 + i * 5) - 0.5) * 7 + (b - 1) * 1.6;
        line(qx, qy + 1, nx, ny + 1, '#14101c', 2); line(qx, qy, nx, ny, age < 450 ? E.color : E.lo);
        if (age < 520 && rnd(seed + i + b + Math.floor(age / 70)) > 0.6) { const hx = nx + (rnd(i + age) - 0.5) * 6, hh = 4 + rnd(b + i + age) * (big ? 12 : 6); line(nx, ny, hx, ny - hh * 0.5, E.hi); line(hx, ny - hh * 0.5, hx + 3, ny - hh, E.color); }
        qx = nx; qy = ny;
      }
    }
    if (big && age < 200 && Math.floor(age / 50) !== 2) { let qx = x, qy = y; for (let i = 0; i < 9; i++) { const nx = x + (rnd(seed + i + Math.floor(age / 50)) - 0.5) * 14, ny = y - (i + 1) * 10; line(qx, qy, nx, ny, E.lo, 3); line(qx, qy, nx, ny, E.hi); qx = nx; qy = ny; } }
  }
  c.globalAlpha = 1;
}
function debris(x, y, age, n, cols, spread, seed) {
  if (age < 0 || age > 520) return;
  const t = age / 1000;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.08 + rnd(seed + i) * 0.84), v = spread * (0.4 + rnd(seed + i + 40));
    const qx = x + Math.cos(a) * v * t, qy = y + Math.sin(a) * v * t + 190 * t * t;
    if (qy < y + 5) px(qx, qy, cols[i % cols.length], i % 3 ? 1 : 2, i % 4 ? 1 : 2);
  }
}

function scene(sw, E, t) {
  const keys = DATA[sw.t], tl = TL[sw.t];
  t = Math.min(t, tl - 1);
  const s = state(keys, t), air = NAME === 'A';
  // zdarzenia: wstrząs i trafienia
  let shake = 0, hurt = false, lean = 0;
  const events = [];
  for (const k of keys) for (const ev of k.ev) {
    const at = k.t0 + (ev === 'drag' || ev === 'charge' ? 0 : k.ms * (ev === 'rip' || ev === 'tear' ? 0.3 : 0.6));
    events.push({ ev, at, age: t - at, k });
    const a = t - at;
    if (a >= 0 && (ev === 'slam' || ev === 'slam1') && a < 220) shake = Math.round(Math.sin(a / 18) * (ev === 'slam' ? 3 : 1.5) * (1 - a / 220));
    if (a >= 0 && ['cut', 'rip', 'tear', 'slam1'].includes(ev) && a < 200) { hurt = a < 70; lean = Math.round(3 * (1 - a / 200)); }
  }
  c.save(); c.translate(0, shake);
  ground(0);
  const DX = FX + (air ? 56 : 60), DY = FY;
  // efekty na ziemi pod postaciami
  for (const e of events) {
    const g = tip(state(keys, e.at), 30), x = Math.min(FX + 70, Math.max(g.x, FX + 18));
    if (e.ev === 'slam' || e.ev === 'slam1') {
      const big = e.ev === 'slam';
      if (!air) groundFx(x - 4, FY + 1, e.age, E, big, e.k.t0);
      if (e.age >= 0 && e.age < 900) { c.globalAlpha = 1 - clamp((e.age - 500) / 400); px(x - (big ? 11 : 6), FY, '#14100c', big ? 22 : 12, 2); for (let i = 0; i < (big ? 7 : 3); i++) { const r = rnd(e.k.t0 + i); line(x, FY + 1, x + (r - 0.5) * (big ? 44 : 24), FY + 1 + (rnd(i + 9) - 0.4) * 9, '#161a12'); } c.globalAlpha = 1; }
    }
  }
  dummy(DX, DY, hurt, lean);
  // cień i bohater
  c.fillStyle = 'rgba(0,0,0,.38)'; const sh = Math.max(6, 18 - s.z / 2); c.fillRect(Math.round(FX + s.x - sh / 2), FY - 1, Math.round(sh), 3);
  const g = world(s), EE = { hi: E.hi, color: E.color, lo: E.lo };
  const sword = () => { c.save(); c.beginPath(); c.rect(-20, -20, CW + 40, FY + 22); c.clip(); drawBigSword(c, sw.t, g.x, g.y, s.ang * Math.PI / 180, EE, t / 1000, s.sq); c.restore(); };
  const hands = () => {
    const h2 = s.k.hand2;
    for (const [hx, hy] of [[s.hx, s.hy], [h2[0] + s.hx - s.k.hand[0], h2[1] + s.hy - s.k.hand[1]]]) {
      const x = FX - 12 + s.x + hx, y = FY - 39 + hy - s.z;
      px(x - 1, y - 1, '#4a2620', 3, 3); px(x - 1, y - 1, '#e0a074', 2, 2); px(x - 1, y - 1, '#f4c094');
    }
  };
  smear(keys, t, E, sw.t, !air);
  if (s.k.behind) sword();
  c.drawImage(IMG.get(s.k), Math.round(FX - 12 + s.x), Math.round(FY - 39 - s.z));
  if (!s.k.behind) sword();
  if (!s.k.behind) hands();
  if (air) airFx(keys, t, E);
  // zdarzenia nad postaciami
  for (const e of events) {
    const a = e.age, st = state(keys, e.at), q = tip(st, 30);
    if (e.ev === 'cut' && a >= 0 && a < 130) { const k = 1 - a / 130, x = DX, y = DY - 24; line(x - 11 * k, y + 8 * k, x + 11 * k, y - 8 * k, '#ffffff', a < 60 ? 2 : 1); debris(x, y, a, 6, [E.hi, E.color], 60, e.k.t0); }
    if (e.ev === 'cut') debris(DX, DY - 22, a, 9, ['#d8b874', '#8a6434', E.color], 70, e.k.t0 + 3);
    if (e.ev === 'rip' && a >= 0) { debris(DX - 4, DY - 20, a, 16, ['#e8dcb0', '#b08a48', E.hi, E.color], 85, e.k.t0); if (a < 160) for (let i = -1; i <= 1; i++) line(DX + 8, DY - 24 + i * 5, DX - 10 - a / 12, DY - 20 + i * 5, i ? E.color : E.hi); }
    if (e.ev === 'tear') { debris(DX - 6, FY - 4, a, 26, ['#5c4030', '#8a6434', '#2c3a2a', E.color], 100, e.k.t0); debris(DX, DY - 20, a, 10, [E.hi, E.color], 90, e.k.t0 + 7); }
    if (e.ev === 'slam' || e.ev === 'slam1') {
      const x = Math.min(FX + 70, Math.max(q.x, FX + 18)), big = e.ev === 'slam';
      debris(x, FY, a, big ? 30 : 12, ['#7a6248', '#4a3a2a', '#a89878'], big ? 90 : 55, e.k.t0);
      if (big && a >= 0 && a < 260) { const r = 6 + a / 6; for (let i = 0; i < 40; i++) { const an = i / 40 * 6.283; if (rnd(i + e.k.t0) > a / 300) px(x + Math.cos(an) * r, FY + 1 + Math.sin(an) * r * 0.3, a < 100 ? E.hi : E.color, 2, 1); } }
      if (air && big && a >= 0) airImpact(x, FY, a, E, e.k.t0);
    }
    if (e.ev === 'drag' && a >= 0 && a < e.k.ms) {
      const gq = tip(s, 36), x = Math.max(4, gq.x);
      for (let i = 0; i < 10; i++) { const r = (a / 40 + rnd(i) * 7) % 7; px(x - r * 2 + rnd(i + 3) * 4, FY + 1 - r * rnd(i + 5) * 1.6, i % 3 === 0 ? E.hi : i % 3 === 1 ? E.color : '#8a7458'); }
      line(FX - 30, FY + 2, x, FY + 1, E.lo);
    }
    if (e.ev === 'charge' && a >= 0 && a < e.k.ms) {                     // żywioł zbiera się w klindze
      const m = tip(s, 22);
      for (let i = 0; i < 22; i++) { const u = (a / 260 + rnd(i)) % 1, an = rnd(i + 30) * 6.283, r = (1 - u) * 24; px(m.x + Math.cos(an) * r, m.y + Math.sin(an) * r * 0.75, u > 0.6 ? E.hi : E.color, u > 0.7 ? 2 : 1, 1); }
    }
    if (a >= 0 && (e.ev === 'cut' || e.ev === 'slam')) supportBurst(E.sup, DX, DY - 24, a, e.k.t0, e.ev === 'slam');
  }
  // wspomagające: lecą za klingą z opóźnieniem
  const past = tip(state(keys, Math.max(0, t - 130)), 22), past2 = tip(state(keys, Math.max(0, t - 60)), 22);
  drawSupport(c, E.sup, (past.x + past2.x) / 2, (past.y + past2.y) / 2, t / 1000);
  c.restore();
}
function airImpact(x, y, a, E, seed) {                                     // finisher A: mała fontanna żywiołu w miejscu uderzenia
  if (a > 420) return;
  const u = a / 420;
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 4 * (0.4 + u), h = Math.round((20 - Math.abs(i - 4) * 3) * Math.sin(clamp(u * 1.2) * Math.PI) * (0.6 + rnd(seed + i)));
    if (h < 1) continue;
    if (E.key === 'storm') { line(x + dx, y, x + dx * 1.3 + (rnd(i + Math.floor(a / 60)) - 0.5) * 8, y - h, E.color); px(x + dx, y - h, E.hi, 1, 2); }
    else if (E.key === 'frost') for (let j = 0; j < h; j++) px(x + dx + dx * j / 40, y - j, j > h * 0.6 ? E.hi : E.color, Math.max(1, Math.round(3 * (1 - j / h))), 1);
    else { px(x + dx, y - h, E.color, 2, h); px(x + dx, y - h * 0.5, E.hi, 2, Math.ceil(h * 0.5)); }
  }
}
function supportBurst(kind, x, y, a, seed, big) {
  if (a > (big ? 900 : 450)) return;
  const n = big ? 22 : 9, u = a / (big ? 900 : 450);
  c.globalAlpha = 1 - clamp((u - 0.6) / 0.4);
  for (let i = 0; i < n; i++) {
    const an = rnd(seed + i) * 6.283, v = 12 + rnd(seed + i + 20) * (big ? 26 : 16), e = 1 - (1 - u) ** 2;
    let qx = x + Math.cos(an) * v * e, qy = y + Math.sin(an) * v * e * 0.7;
    if (kind === 'sakura') { qy += u * u * 16; px(qx, qy, '#ffc4d8', 2, 1); px(qx + (i % 2), qy + 1, '#e46ea0', 2, 1); }
    else if (kind === 'piora') { qy += u * u * 30 - (big ? 12 * (1 - u) : 0); qx += Math.sin(u * 9 + i) * 4; line(qx - 3, qy + 1, qx + 3, qy - 1, '#382c54', 2); line(qx - 3, qy + 1, qx + 3, qy - 1, '#8470ba'); px(qx - 4, qy + 2, '#d6ceec'); }
    else if (i % 2 === 0) { const f = Math.floor(a / 70 + i) % 2; qy -= u * 10; const w = f ? 2 : 1; for (const m of [-1, 1]) { px(qx + m * w, qy - 2, '#be82ff'); px(qx + m, qy - 1, '#dcbeff'); px(qx + m * w, qy - 1, '#be82ff'); px(qx + m, qy, '#7850dc'); } px(qx, qy - 2, '#1e1028', 1, 3); }
  }
  c.globalAlpha = 1;
}

window.frame = (t) => {
  o.imageSmoothingEnabled = false;
  SW.forEach((sw, r) => ELEMS.forEach((E, col) => {
    scene(sw, E, t);
    o.drawImage(cell, col * CW * S, r * CH * S, CW * S, CH * S);
    o.font = 'bold 18px monospace'; o.fillStyle = '#e8dcc0'; o.fillText(`${sw.name} · ${E.name}`, col * CW * S + 10, r * CH * S + 24);
    o.fillStyle = '#0c0a10'; o.fillRect(col * CW * S, r * CH * S, 2, CH * S); o.fillRect(col * CW * S, r * CH * S, CW * S, 2);
  }));
  return out.toDataURL('image/png');
};
window.ready = true;
