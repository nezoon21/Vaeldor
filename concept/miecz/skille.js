// Koncepcje skilli Q/R/G dużych mieczy (dane z tools/art/skill_concepts.py). Kolumny: Q, R, G; wiersze: żar, lód, burza. Czysta funkcja czasu.
import { drawBigSword } from '../../src/gfx/big_swords.js';

const CW = 184, CH = 112, S = 3, FX = 40, FY = 88;
const ELEMS = [
  { key: 'fire', name: 'ŻAR', hi: '#fff0b0', color: '#ff8c28', lo: '#c0341c' },
  { key: 'frost', name: 'LÓD', hi: '#f4fdff', color: '#7ad0f0', lo: '#2f6fb0' },
  { key: 'storm', name: 'BURZA', hi: '#ffffff', color: '#f4e05a', lo: '#8a5ad0' },
];
const SKILLS = { 1: { Q: 'Q · szarża i cięcie od dołu', R: 'R · obrót z poślizgiem', G: 'G · rozłam' }, 2: { Q: 'Q · wyskok i rąbnięcie', R: 'R · niski obrót po ziemi', G: 'G · wbicie i wyrwanie' } };
let DATA, N, IMG, TL, TOTAL;
const cell = Object.assign(document.createElement('canvas'), { width: CW, height: CH }), c = cell.getContext('2d');
const out = Object.assign(document.createElement('canvas'), { width: CW * S * 3, height: CH * S * 3 }), o = out.getContext('2d');

const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function line(x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) px(lerp(x0, x1, i / n), lerp(y0, y1, i / n), col, w, w);
}
const alpha = (a) => { c.globalAlpha = clamp(a); };

window.load = async (name, data) => {
  N = name; DATA = data; IMG = new Map(); TL = {};
  for (const s of ['Q', 'R', 'G']) {
    let t = 0;
    for (const k of data[s]) { k.t0 = t; t += k.ms; const im = new Image(); im.src = k.img; await im.decode(); IMG.set(k, im); }
    TL[s] = t;
  }
  TOTAL = Math.max(TL.Q, TL.R, TL.G) + 300;
  return TOTAL;
};

function state(keys, t) {
  let i = keys.findIndex((k) => t < k.t0 + k.ms);
  if (i < 0) i = keys.length - 1;
  const k = keys[i], p = keys[Math.max(0, i - 1)], u = clamp((t - k.t0) / k.ms);
  const e = k.ev.includes('drag') ? u : k.swing ? 1 - (1 - u) ** 2.2 : 1 - (1 - u) ** 3;
  const L = (a) => lerp(p[a], k[a], e);
  let ang = L('ang');
  if (Math.abs(k.ang - p.ang) > 330 && !k.swing) ang = k.ang;
  return { k, ang, hx: lerp(p.hand[0], k.hand[0], e), hy: lerp(p.hand[1], k.hand[1], e), x: L('x'), z: L('z'), sq: L('sq') };
}
const grip = (s) => ({ x: FX - 12 + s.x + s.hx, y: FY - 39 + s.hy - s.z });
const tip = (s, r = 36) => { const g = grip(s), a = s.ang * Math.PI / 180; return { x: g.x + Math.cos(a) * r * s.sq, y: g.y + Math.sin(a) * r }; };

function ground() {
  c.fillStyle = '#20261f'; c.fillRect(0, -6, CW, CH + 12);
  c.fillStyle = '#2c3a2a'; c.fillRect(0, FY - 18, CW, CH - FY + 24);
  for (let i = 0; i < 190; i++) px(rnd(i) * CW, FY - 17 + rnd(i + 500) * (CH - FY + 16), ['#34462e', '#3c5434', '#243020', '#4a5c36'][i % 4], 1, i % 3 ? 1 : 2);
}
function dummy(x, y, lean, shield, broken, age) {
  px(x - 8, y - 1, 'rgba(0,0,0,.35)', 17, 3);
  px(x - 2 + lean, y - 12, '#4a2e1c', 4, 12);
  for (let j = 0; j < 17; j++) { const w = j < 2 || j > 14 ? 10 : 13, l = Math.round(lean * (1.4 - j / 20)); px(x - w / 2 + l, y - 29 + j, j % 5 === 0 ? '#6a4a24' : '#b08a48', w, 1); px(x - w / 2 + l, y - 29 + j, '#d8b874', 2, 1); }
  for (let j = 0; j < 9; j++) px(x - 4 + lean * 2 + (j === 0 || j === 8 ? 1 : 0), y - 39 + j, '#c09a58', j === 0 || j === 8 ? 6 : 8, 1);
  px(x - 9 + lean, y - 27, '#5a3a22', 18, 2);
  if (!shield) return;
  for (const side of [0, 1]) {                                        // tarcza: po rozbiciu dwie połówki spadają i leżą
    const t = broken ? Math.min(1, age / 420) : 0, ox = broken ? (side ? 9 : -10) * t : 0, oy = broken ? 17 * t * t - 6 * t : 0;
    for (let j = 0; j < 17; j++) {
      const half = j < 11 ? 6 : 6 - (j - 10), x0 = side ? x - 5 : x - 5 - half, yy = y - 27 + j + oy, sk = broken ? (side ? 1 : -1) * t * (j - 8) * 0.45 : 0;
      px(x0 + ox + sk, yy, side ? '#4c5a6e' : '#66788e', half, 1); px((side ? x0 + half - 1 : x0) + ox + sk, yy, '#c8b070');
      if (broken && j % 2) px((side ? x0 : x0 + half - 1) + ox + sk, yy, '#e8dcc0');
    }
  }
}
// kurz: kłęby pikseli, które puchną, unoszą się i bledną
function dust(x, y, age, n, spread, seed, life = 700) {
  if (age < 0 || age > life) return;
  const u = age / life;
  for (let i = 0; i < n; i++) {
    const d = (rnd(seed + i) - 0.5) * 2, qx = x + d * spread * (0.3 + u), qy = y - rnd(seed + i + 9) * 3 - u * (4 + rnd(seed + i + 5) * 9), r = Math.round(1 + u * 3.5);
    alpha(0.75 * (1 - u)); px(qx - r / 2, qy - r / 2, '#8a7a5e', r, r); px(qx - r / 2, qy - r / 2, '#b0a080', Math.max(1, r - 1), 1);
  }
  alpha(1);
}
// odłamki ziemi: lecą łukiem, spadają i zostają na ziemi
function chunks(x, y, age, n, v, dir, seed, cols = ['#7a6248', '#4a3a2a', '#a89878']) {
  if (age < 0 || age > 1400) return;
  alpha(1 - clamp((age - 1000) / 400));
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.12 + rnd(seed + i) * 0.76), sp = v * (0.4 + rnd(seed + i + 40)), t = age / 1000;
    const vy = Math.sin(a) * sp, land = (-vy + Math.sqrt(vy * vy + 4 * 190 * (2 + rnd(i) * 6))) / 380, tt = Math.min(t, land);
    const qx = x + (Math.cos(a) * sp + dir * 30) * tt, qy = y + vy * tt + 190 * tt * tt, sz = i % 4 === 0 ? 3 : i % 3 ? 1 : 2;
    px(qx, qy, cols[i % cols.length], sz, sz > 1 ? 2 : 1);
  }
  alpha(1);
}
// kształty żywiołów: słup ognia, kryształ, piorun
function flame(x, y, h, E, ph) { for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 5)); px(x + Math.sin(j * 0.55 + ph) * 2 - w / 2, y - j, j < h * 0.3 ? E.hi : j < h * 0.7 ? E.color : E.lo, w, 1); } }
function crystal(x, y, h, lean, E) {
  if (h < 2) return;
  for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * Math.min(7, 2 + h / 4))), sx = x + j * lean - w / 2; px(sx, y - j, E.color, w, 1); px(sx, y - j, E.hi, Math.max(1, w >> 1), 1); px(sx + w - 1, y - j, E.lo); }
}
function bolt(x0, y0, x1, y1, E, seed, jit = 7, w = 1) {
  let x = x0, y = y0; const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
  for (let i = 1; i <= n; i++) {
    const nx = i === n ? x1 : lerp(x0, x1, i / n) + (rnd(seed + i * 7) - 0.5) * jit, ny = i === n ? y1 : lerp(y0, y1, i / n) + (rnd(seed + i * 13) - 0.5) * jit;
    line(x, y + 1, nx, ny + 1, E.lo, w + 1); line(x, y, nx, ny, E.color, w); if (w > 1) line(x, y, nx, ny, E.hi);
    x = nx; y = ny;
  }
}
const fade = (age, life) => clamp((life - age) / (life * 0.35));
const rise = (age, at, peak) => Math.sin(clamp((age - at) / peak) * Math.PI);
// bryzgi żywiołu z trafienia (łagodne gaśnięcie, bez migania)
function sparks(x, y, age, E, n, seed) {
  if (age < 0 || age > 450) return;
  const t = age / 1000; alpha(fade(age, 450));
  for (let i = 0; i < n; i++) { const a = rnd(seed + i) * 6.283, v = 30 + rnd(seed + i + 3) * 60; px(x + Math.cos(a) * v * t, y + Math.sin(a) * v * t + 120 * t * t, i % 3 ? E.color : E.hi, i % 4 ? 1 : 2, 1); }
  alpha(1);
}

// ---------- efekty skilli: behind = pod postaciami, front = przed nimi
const X = (keys, ev) => { const k = keys.find((q) => q.ev.includes(ev)); return k ? { k, at: k.t0 + k.ms * (ev === 'drag' || ev === 'load' ? 0 : 0.6) } : null; };
function fx(sk, keys, t, E, front, DX) {
  const f = E.key;
  if (sk === 'Q' && N === '1') {
    const d = X(keys, 'drag'), up = X(keys, 'up');
    const endDrag = up.k.t0 + up.k.ms;
    if (!front) {                                                     // bruzda wyryta przez czubek i to, co z niej zostaje
      let last = null;
      for (let tt = d.at - 120; tt < Math.min(t, endDrag); tt += 22) {
        const q = tip(state(keys, tt), 35), p = { x: Math.max(3, q.x), y: FY + 2 }, age = t - tt;
        if (last) { alpha(fade(age, 1500)); line(last.x, FY + 2, p.x, FY + 2, '#14100c', 2); line(last.x, FY + 1, p.x, FY + 1, age < 500 ? E.color : E.lo);
          const i = Math.floor(tt / 22);
          if (f === 'fire' && i % 2 === 0) { const h = Math.round((4 + rnd(i) * 8) * rise(age, 0, 620)); if (h > 0) flame(p.x, FY, h, E, i + t / 90); }
          if (f === 'frost' && i % 2 === 0) crystal(p.x, FY + 1, Math.round((3 + rnd(i) * 7) * clamp(age / 160)), -0.4, E);
          if (f === 'storm' && i % 3 === 0 && age < 420) bolt(p.x, FY, p.x - 6 + rnd(i) * 12, FY - 5 - rnd(i + 2) * 9, E, i + Math.floor(tt / 90), 6);
          alpha(1); }
        last = p;
        if (Math.floor(tt / 22) % 3 === 0) dust(p.x, FY + 1, t - tt, 2, 6, tt | 0, 550);
      }
    }
    const a = t - up.at;
    if (front && a >= 0) {                                            // cięcie od dołu wyrzuca ziemię i żywioł w górę
      const bx = DX - 12;
      chunks(bx, FY, a, 26, 95, 0.9, 11); dust(bx, FY, a, 14, 20, 12);
      alpha(fade(a, 950));
      for (let i = 0; i < 6; i++) {
        const x = bx + i * 6, h = Math.round((18 + i * 7) * clamp((a - i * 40) / 130) * (f === 'fire' ? rise(a, i * 40, 800) : 1));
        if (h < 2 || a > 950) continue;
        if (f === 'fire') { flame(x, FY, h, E, i + a / 80); flame(x + 3, FY, h * 0.6, E, i * 3 + a / 60); }
        else if (f === 'frost') crystal(x, FY + 1, h, 0.35, E);
        else if (a < 560 && i % 2) bolt(x - 4, FY, x + 8, FY - h - 14, E, i * 31 + Math.floor(a / 110), 9, i === 5 ? 2 : 1);
      }
      alpha(1); sparks(DX, FY - 24, a, E, 18, 5);
    }
  }
  if (sk === 'Q' && N === '2') {
    const j = X(keys, 'jump'), s = X(keys, 'slam'), a = t - s.at, bx = DX - 8;
    if (!front) {
      dust(FX + 6, FY, t - j.at, 10, 12, 3);
      for (let tt = j.at; tt < Math.min(t, s.at); tt += 18) {          // ślad żywiołu po łuku skoku
        const q = tip(state(keys, tt), 30), age = t - tt, i = Math.floor(tt / 18);
        if (age > 420) continue;
        alpha(fade(age, 420) * 0.9);
        if (f === 'fire') { px(q.x + (rnd(i) - 0.5) * 4, q.y - age / 40, E.color, 2, 2); if (i % 2) px(q.x, q.y - age / 22, E.lo, 1, 2); }
        else if (f === 'frost') { px(q.x, q.y + age * age / 9000, i % 2 ? E.hi : E.color, 1, 2); px(q.x + 2, q.y + 2, E.lo); }
        else if (i % 3 === 0) bolt(q.x, q.y, q.x + (rnd(i) - 0.5) * 12, q.y + (rnd(i + 4) - 0.5) * 12, E, i, 5);
        alpha(1);
      }
      if (a >= 0 && a < 1300) {                                        // krater
        alpha(fade(a, 1300));
        for (let i = 0; i < 40; i++) { const an = i / 40 * 6.283; px(bx + Math.cos(an) * 17, FY + 1 + Math.sin(an) * 5, '#14100c', 2, 2); if (i % 2) px(bx + Math.cos(an) * 14, FY + 1 + Math.sin(an) * 4, a < 600 ? E.color : E.lo); }
        for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; line(bx, FY + 1, bx + Math.cos(an) * (24 + rnd(i) * 10), FY + 1 + Math.sin(an) * 8, '#161a12'); }
        alpha(1);
      }
    }
    if (a >= 0) {
      for (let i = 0; i < 11; i++) {                                   // gwiazda: dalsze pod postacią, bliższe przed nią
        const an = i / 11 * 6.283, near = Math.sin(an) > 0;
        if (near !== front) continue;
        const qx = bx + Math.cos(an) * 19, qy = FY + 1 + Math.sin(an) * 6, g = clamp((a - 30) / 120);
        alpha(fade(a, 900));
        if (a < 900) {
          if (f === 'fire') flame(qx, qy, Math.round(20 * rise(a, 0, 850) * (0.6 + rnd(i))), E, i + a / 80);
          else if (f === 'frost') crystal(qx, qy, Math.round((10 + rnd(i) * 10) * g), Math.cos(an) * 0.6, E);
          else if (a < 500) bolt(bx, FY - 2, qx + Math.cos(an) * 8, qy, E, i * 17 + Math.floor(a / 120), 8);
        }
        alpha(1);
      }
      if (front) {
        chunks(bx, FY, a, 30, 90, 0, 21); dust(bx, FY, a, 22, 34, 22, 900); sparks(DX, FY - 24, a, E, 18, 7);
        if (f === 'storm' && a < 380) { alpha(fade(a, 380)); bolt(bx + 14, -6, bx, FY, E, 77, 12, 2); alpha(1); }
      }
    }
  }
  if (sk === 'R' && N === '1') {
    const r = X(keys, 'ring'), a = t - r.at, cx = FX - 12 + 32 + 12, sd = X(keys, 'skid');
    if (a >= 0 && a < 1100) {                                          // krąg żywiołu rozchodzi się po ziemi
      const R = 12 + 38 * (1 - (1 - clamp(a / 420)) ** 2);
      for (let i = 0; i < 22; i++) {
        const an = i / 22 * 6.283, near = Math.sin(an) > 0;
        if (near !== front) continue;
        const qx = cx + Math.cos(an) * R, qy = FY + Math.sin(an) * R * 0.32;
        alpha(fade(a, 1100));
        if (f === 'fire') { px(qx - 3, qy, '#120c0a', 7, 2); flame(qx, qy, Math.round(14 * rise(a, 0, 1000) * (0.6 + rnd(i))), E, i + a / 80); }
        else if (f === 'frost') crystal(qx, qy + 1, Math.round((6 + rnd(i) * 9) * clamp(a / 250)), Math.cos(an) * 0.7, E);
        else if (a < 650) { const an2 = (i + 1) / 22 * 6.283; bolt(qx, qy - 3, cx + Math.cos(an2) * R, FY + Math.sin(an2) * R * 0.32 - 3, E, i * 9 + Math.floor(a / 130), 7); if (i % 3 === 0) bolt(qx, qy - 3, qx + Math.cos(an) * 10, qy - 14, E, i, 6); }
        alpha(1);
      }
    }
    if (front) { for (let i = 0; i < 4; i++) dust(cx + Math.cos(i * 1.57) * 18, FY + Math.sin(i * 1.57) * 5, a - i * 60, 6, 12, i * 41); chunks(cx + 20, FY, a, 12, 55, 0.4, 31); }
    const k = t - sd.at;
    if (k >= 0 && front) { dust(FX + 46, FY + 1, k, 12, 16, 51, 800); const q = tip(state(keys, Math.min(t, sd.at + 500)), 36); alpha(fade(k, 1100)); line(FX + 52, FY + 2, q.x, FY + 2, '#14100c', 2); alpha(1); chunks(q.x, FY, k, 10, 55, 0.8, 52); }
  }
  if (sk === 'R' && N === '2') {
    const r = X(keys, 'ring'), a = t - r.at, cx = FX + 30, sc = X(keys, 'scoop'), b = t - sc.at;
    if (!front && a >= 0 && a < 1400) {                                // wyorany okrąg
      alpha(fade(a, 1400));
      for (let i = 0; i < 70; i++) { const an = i / 70 * 6.283; if (i / 70 > a / 220) break; px(cx + Math.cos(an) * 34, FY + Math.sin(an) * 9, '#14100c', 3, 2); px(cx + Math.cos(an) * 34, FY + Math.sin(an) * 9, a < 700 ? E.color : E.lo); }
      alpha(1);
    }
    if (front) for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; chunks(cx + Math.cos(an) * 30, FY + Math.sin(an) * 8, a - i * 22, 5, 55, Math.cos(an), i * 71); dust(cx + Math.cos(an) * 30, FY + Math.sin(an) * 8, a - i * 22, 4, 9, i * 73); }
    if (b >= 0 && b < 1100) {                                          // wir żywiołu w górę, gdy miecz wraca na ramię
      for (let i = 0; i < 44; i++) {
        const u = i / 44, an = u * 12 + b / 110, rr = 30 - u * 12 + b / 60, h = u * 46 * clamp(b / 320), near = Math.sin(an) > 0;
        if (near !== front) continue;
        const qx = cx + Math.cos(an) * rr, qy = FY + Math.sin(an) * rr * 0.28 - h;
        alpha(fade(b, 1100));
        if (f === 'fire') { px(qx - 1, qy - 2, E.lo, 4, 4); px(qx, qy - 1, E.color, 3, 2); px(qx, qy, E.hi, 2, 1); }
        else if (f === 'frost') { line(qx - 3, qy + 1, qx + 3, qy - 2, E.color, 2); px(qx + 2, qy - 2, E.hi, 2, 1); px(qx - 3, qy + 2, E.lo); }
        else if (i % 3 === 0 && b < 700) bolt(qx, qy, cx + Math.cos(an + 0.9) * rr, FY + Math.sin(an + 0.9) * rr * 0.28 - h - 5, E, i + Math.floor(b / 130), 6);
        alpha(1);
      }
    }
  }
  if (sk === 'G') {
    const s = X(keys, 'slam'), a = t - s.at, ld = X(keys, 'load'), l = t - ld.at;
    const x0 = Math.min(DX - 14, tip(state(keys, s.at + 30), 30).x);
    if (front && l >= 0 && l < ld.k.ms) { const m = tip(state(keys, t), 24); for (let i = 0; i < 16; i++) { const u = (l / 300 + rnd(i)) % 1, an = rnd(i + 30) * 6.283, r = (1 - u) * 20; px(m.x + Math.cos(an) * r, m.y + Math.sin(an) * r * 0.75, u > 0.6 ? E.hi : E.color, u > 0.7 ? 2 : 1, 1); } dust(FX + 36, FY + 1, l, 6, 14, 61, ld.k.ms); }
    if (a < 0) return;
    if (N === '1') {                                                   // szczelina biegnie przed siebie
      const len = Math.min(96, a / 2.4);
      if (!front && a < 1600) {
        alpha(fade(a, 1600)); let py = FY + 1;
        for (let x = x0; x < x0 + len; x += 5) { const ny = FY + 1 + (rnd(x | 0) - 0.5) * 6; line(x, py, x + 5, ny, '#0e0a08', 3); line(x, py + 1, x + 5, ny + 1, a < 800 ? E.color : E.lo); py = ny; }
        alpha(1);
      }
      if (front && a < 1200) for (let i = 0; i < 9; i++) {
        const x = x0 + 6 + i * 10, ag = a - i * 45; if (ag < 0) continue;
        const h = Math.round((12 + i * 2.6) * clamp(ag / 110) * (0.75 + rnd(i + 3) * 0.5));
        alpha(fade(a, 1200));
        if (f === 'fire') { flame(x, FY + 3, Math.round(h * rise(ag, 0, 800)), E, i + a / 80); }
        else if (f === 'frost') crystal(x, FY + 4, h, 0.3, E);
        else if (ag < 450) bolt(x, FY + 2, x + 6 - rnd(i) * 12, FY - h - 8, E, i * 23 + Math.floor(ag / 120), 9);
        chunks(x, FY + 1, ag, 3, 45, 0.3, i * 91);
        alpha(1);
      }
      if (front) { chunks(x0, FY, a, 30, 100, 0.5, 81); dust(x0, FY, a, 20, 30, 82, 900); sparks(DX - 6, FY - 20, a, E, 20, 9); if (f === 'storm' && a < 380) { alpha(fade(a, 380)); bolt(x0 - 18, -6, x0, FY, E, 5, 13, 2); alpha(1); } }
    } else {                                                           // płyty ziemi stają dęba w wachlarzu, wyrwanie wyrzuca je
      const tr = X(keys, 'tear'), b = t - tr.at;
      for (let i = 0; i < 9; i++) {
        const lane = i % 3, x = x0 + 4 + (i / 3 | 0) * 17 + lane * 5, y = FY - 5 + lane * 6, ag = a - (i / 3 | 0) * 80;
        if (ag < 0 || a > 1700 || (lane === 2) !== front) continue;
        const up = clamp(ag / 120) * (b > 0 ? 1 + Math.sin(clamp(b / 420) * Math.PI) * 1.4 : 1) * (1 - clamp((a - 1400) / 300)), h = Math.round((7 + (i / 3 | 0) * 4) * up);
        px(x - 6, y, '#0e0a08', 13, 3);
        if (f === 'fire') flame(x, y + 1, Math.round((10 + rnd(i) * 10) * rise(ag, 40, 950)), E, i + a / 80);
        else if (f === 'frost') { crystal(x - 3, y + 1, h + 4, -0.35, E); crystal(x + 4, y + 1, h, 0.45, E); }
        else if (ag < 700) bolt(x - 7, y - h - 2, x + 9, y + 1, E, i * 13 + Math.floor(ag / 140), 8);
        for (let k = 0; k < 9; k++) { const sk2 = (k - 4) * 1.1, top = y - h + Math.abs(k - 4) * 0.7 + (rnd(i * 7 + k) * 2); if (h < 3) break; px(x - 4 + k, top, '#8a7050', 1, 2); px(x - 4 + k, top + 2, k < 4 ? '#5a4632' : '#3c2e20', 1, Math.max(1, Math.round((h - 4) * 0.5 + sk2 * 0.3))); px(x - 4 + k, top - 1, '#4a5c36'); }
      }
      if (front) { chunks(x0, FY, a, 22, 85, 0.3, 83); dust(x0 + 10, FY, a, 16, 30, 84, 900); sparks(DX - 6, FY - 20, a, E, 16, 9); chunks(x0 + 12, FY - 4, b, 34, 115, -0.6, 85); dust(x0 + 12, FY, b, 18, 28, 86); sparks(x0 + 12, FY - 10, b, E, 22, 15); }
    }
  }
}

function smear(keys, t, E) {
  for (let back = 130; back >= 0; back -= 0.8) {
    const tt = t - back;
    if (tt < 0) continue;
    const s = state(keys, tt);
    if (!s.k.swing || s.k.ms > 140) continue;                          // smuga tylko przy szybkich cięciach
    const age = back / 130, g = grip(s), a = s.ang * Math.PI / 180, r0 = lerp(27, 39, age);
    for (let r = r0; r <= 41; r += 0.9) {
      const x = g.x + Math.cos(a) * r * s.sq, y = g.y + Math.sin(a) * r, edge = (r - r0) / Math.max(1, 41 - r0);
      if (y > FY + 2 || (age > 0.55 && rnd(Math.round(x) * 7 + Math.round(y)) < age - 0.45)) continue;
      px(x, y, edge > 0.8 ? E.hi : edge > 0.4 ? E.color : E.lo);
    }
  }
}

function scene(sk, E, t) {
  const keys = DATA[sk];
  t = Math.min(t, TL[sk] - 1);
  const s = state(keys, t);
  let shake = 0, lean = 0, lean2 = 0, broken = -1;
  for (const k of keys) for (const ev of k.ev) {
    const a = t - (k.t0 + k.ms * 0.6);
    if (a < 0) continue;
    if (ev === 'slam' && a < 260) shake = Math.round(Math.sin(a / 20) * 3 * (1 - a / 260));
    if (ev === 'ring' && a < 200) shake = Math.round(Math.sin(a / 20) * 1.6 * (1 - a / 200));
    if ((ev === 'cut' || ev === 'up' || ev === 'ring') && a < 320) { lean = Math.round(4 * (1 - a / 320)); lean2 = -lean; }
    if (ev === 'slam' && sk === 'G') broken = a;
  }
  const DX = sk === 'Q' ? FX + 108 : sk === 'R' ? FX + 66 : FX + 88;
  c.save(); c.translate(0, shake);
  ground();
  fx(sk, keys, t, E, false, DX);
  dummy(DX, FY - (sk === 'R' ? 2 : 0), lean, sk === 'G', broken >= 0, broken);
  if (sk === 'R') dummy(FX - 6, FY - 2, lean2, false, false, 0);
  c.fillStyle = 'rgba(0,0,0,.38)'; const sh = Math.max(6, 18 - s.z / 2); c.fillRect(Math.round(FX + s.x - sh / 2), FY - 1, Math.round(sh), 3);
  const g = grip(s);
  const sword = () => { c.save(); c.beginPath(); c.rect(-20, -40, CW + 40, FY + 43); c.clip(); drawBigSword(c, 'A', g.x, g.y, s.ang * Math.PI / 180, E, t / 1000, s.sq); c.restore(); };
  smear(keys, t, E);
  if (s.k.behind) sword();
  c.drawImage(IMG.get(s.k), Math.round(FX - 12 + s.x), Math.round(FY - 39 - s.z));
  if (!s.k.behind) {
    sword();
    for (const [hx, hy] of [[s.hx, s.hy], [s.k.hand2[0] + s.hx - s.k.hand[0], s.k.hand2[1] + s.hy - s.k.hand[1]]]) {
      const x = FX - 12 + s.x + hx, y = FY - 39 + hy - s.z;
      px(x - 1, y - 1, '#4a2620', 3, 3); px(x - 1, y - 1, '#e0a074', 2, 2); px(x - 1, y - 1, '#f4c094');
    }
  }
  fx(sk, keys, t, E, true, DX);
  c.restore();
}

window.frame = (t) => {
  o.imageSmoothingEnabled = false;
  ELEMS.forEach((E, row) => ['Q', 'R', 'G'].forEach((sk, col) => {
    scene(sk, E, t);
    const x = col * CW * S, y = row * CH * S;
    o.drawImage(cell, x, y, CW * S, CH * S);
    o.font = 'bold 17px monospace'; o.fillStyle = '#e8dcc0'; o.fillText(`${SKILLS[N][sk]} · ${E.name}`, x + 10, y + 24);
    o.fillStyle = '#0c0a10'; o.fillRect(x, y, 2, CH * S); o.fillRect(x, y, CW * S, 2);
  }));
  return out.toDataURL('image/png');
};
window.ready = true;
