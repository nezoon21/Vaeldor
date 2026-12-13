// Efekty umiejętności Q/R/G dużych mieczy („Młot”): krater po wyskoku, wyorany krąg z wirem, skały z ziemi. Czyste funkcje wieku efektu.
import { ELEMS } from '../world/elements.js';
import { spikeHole, spikeCluster } from './spikes.js';

const VARIANT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kolce') === 'B' ? 'B' : 'A';
const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function line(c, x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) px(c, lerp(x0, x1, i / n), lerp(y0, y1, i / n), col, w, w);
}
const fade = (c, age, life) => { c.globalAlpha = clamp((life - age) / (life * 0.3)); };
const rise = (age, at, peak) => Math.sin(clamp((age - at) / peak) * Math.PI);

function dust(c, x, y, age, n, spread, seed, life = 800) {
  if (age < 0 || age > life) return;
  const u = age / life;
  for (let i = 0; i < n; i++) {
    const qx = x + (rnd(seed + i) - 0.5) * 2 * spread * (0.3 + u), qy = y - rnd(seed + i + 9) * 3 - u * (4 + rnd(seed + i + 5) * 9), r = Math.round(1 + u * 3.5);
    c.globalAlpha = 0.7 * (1 - u); px(c, qx - r / 2, qy - r / 2, '#8a7a5e', r, r); px(c, qx - r / 2, qy - r / 2, '#b0a080', Math.max(1, r - 1), 1);
  }
  c.globalAlpha = 1;
}
function chunks(c, x, y, age, n, v, seed) {
  if (age < 0 || age > 1200) return;
  c.globalAlpha = 1 - clamp((age - 900) / 300);
  const cols = ['#7a6248', '#4a3a2a', '#a89878'];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.12 + rnd(seed + i) * 0.76), sp = v * (0.4 + rnd(seed + i + 40)), vy = Math.sin(a) * sp;
    const land = (-vy + Math.sqrt(vy * vy + 4 * 190 * (2 + rnd(i) * 6))) / 380, tt = Math.min(age / 1000, land), sz = i % 4 === 0 ? 3 : i % 3 ? 1 : 2;
    px(c, x + Math.cos(a) * sp * tt, y + vy * tt + 190 * tt * tt, cols[i % 3], sz, sz > 1 ? 2 : 1);
  }
  c.globalAlpha = 1;
}
function flame(c, x, y, h, E, ph) { for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 5)); px(c, x + Math.sin(j * 0.55 + ph) * 2 - w / 2, y - j, j < h * 0.3 ? E.hi : j < h * 0.7 ? E.color : E.lo, w, 1); } }
function crystal(c, x, y, h, lean, E) {
  for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * Math.min(6, 2 + h / 4))), sx = x + j * lean - w / 2; px(c, sx, y - j, E.color, w, 1); px(c, sx, y - j, E.hi, Math.max(1, w >> 1), 1); px(c, sx + w - 1, y - j, E.lo); }
}
function bolt(c, x0, y0, x1, y1, E, seed, jit = 7, w = 1) {
  let x = x0, y = y0; const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7));
  for (let i = 1; i <= n; i++) {
    const nx = i === n ? x1 : lerp(x0, x1, i / n) + (rnd(seed + i * 7) - 0.5) * jit, ny = i === n ? y1 : lerp(y0, y1, i / n) + (rnd(seed + i * 13) - 0.5) * jit;
    line(c, x, y + 1, nx, ny + 1, E.lo, w + 1); line(c, x, y, nx, ny, E.color, w); if (w > 1) line(c, x, y, nx, ny, E.hi);
    x = nx; y = ny;
  }
}
// wachlarz skał przed postacią: trzy rzędy, coraz dalej i wyżej
function fan(f) {
  const [dx, dy] = f.dir, out = [];
  for (let i = 0; i < 7; i++) {
    const row = [0, 1, 1, 2, 2, 3, 3][i], side = [0, -1, 1, -0.45, 0.9, -1.1, 0.25][i], d = row * 13 + 2;
    const x = f.x + dx * d - dy * side * (7 + row * 2), y = f.y + dy * d * 0.8 + dx * side * (6 + row * 1.5);
    out.push({ x, y, row, i, H: 11 + row * 5 + rnd(f.seed + i) * 4, lean: dx * 0.22 + side * (dy ? 0.18 : 0.04) });
  }
  return out.sort((a, b) => a.y - b.y);                                     // bliższe widza na wierzchu
}
// wysokość skały w czasie: wyskok z przeskokiem, wyrwanie mieczem podbija, potem chowa się w ziemię
function grow(f, s) {
  const ag = f.age - s.row * 70;
  if (ag < 0) return 0;
  const u = clamp(ag / 130), back = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
  const kick = f.torn != null ? rise(f.age, f.torn + s.row * 40, 360) * 0.3 : 0;
  return (back + kick) * (1 - clamp((f.age - 1450) / 420));
}

export function skillGround(c, f) {
  if (f.type === 'gslam') {
    fade(c, f.age, 1900);
    let prev = [f.x, f.y];
    for (const s of fan(f).slice().sort((a, b) => a.row - b.row)) {
      if (f.age < s.row * 70) continue;
      line(c, prev[0], prev[1] + 1, s.x, s.y + 1, '#120d0a', 2); line(c, prev[0], prev[1], s.x, s.y, f.age < 800 ? f.E.color : f.E.lo);
      spikeHole(c, s.x, s.y + 1, 5 + s.row * 1.5, f.seed + s.i * 17); prev = [s.x, s.y];
    }
    c.globalAlpha = 1;
  } else if (f.type === 'qslam') {
    fade(c, f.age, 1400);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; px(c, f.x + Math.cos(a) * 17, f.y + Math.sin(a) * 7, '#14100c', 2, 2); if (i % 2) px(c, f.x + Math.cos(a) * 14, f.y + Math.sin(a) * 5.5, f.age < 600 ? f.E.color : f.E.lo); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3, r = 24 + rnd(f.seed + i) * 10; line(c, f.x, f.y, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.45, '#161a12'); }
    c.globalAlpha = 1;
  } else if (f.type === 'ring360') {
    fade(c, f.age, 1400);
    for (let i = 0; i < 90 && i / 90 <= f.age / 220; i++) { const a = i / 90 * 6.283; px(c, f.x + Math.cos(a) * 32, f.y + Math.sin(a) * 13, '#14100c', 3, 2); px(c, f.x + Math.cos(a) * 32, f.y + Math.sin(a) * 13, f.age < 700 ? f.E.color : f.E.lo); }
    c.globalAlpha = 1;
  }
}

// zwraca true, jeśli typ należy do umiejętności
export function skillFx(c, f) {
  const E = f.E, el = f.elem, a = f.age;
  if (f.type === 'dust') dust(c, f.x, f.y, a, f.n, f.spread, f.seed);
  else if (f.type === 'load') {                                             // żywioł zbiera się w klindze, kurz spod nóg
    for (let i = 0; i < 16; i++) { const u = (a / 300 + rnd(i)) % 1, an = rnd(i + 30) * 6.283, r = (1 - u) * 20; px(c, f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.75, u > 0.6 ? E.hi : E.color, u > 0.7 ? 2 : 1, 1); }
    dust(c, f.fx, f.fy, a, 6, 14, f.seed, 340);
  } else if (f.type === 'qslam') {
    for (let i = 0; i < 11; i++) {
      const an = i / 11 * 6.283, qx = f.x + Math.cos(an) * 19, qy = f.y + Math.sin(an) * 8;
      fade(c, a, 900);
      if (el && a < 900) {
        if (el === 'fire') flame(c, qx, qy, Math.round(20 * rise(a, 0, 850) * (0.6 + rnd(i))), E, i + a / 80);
        else if (el === 'frost') crystal(c, qx, qy, Math.round((9 + rnd(i) * 9) * clamp((a - 30) / 120)), Math.cos(an) * 0.6, E);
        else if (a < 500) bolt(c, f.x, f.y - 3, qx + Math.cos(an) * 8, qy, E, i * 17 + Math.floor(a / 120), 8);
      }
      c.globalAlpha = 1;
    }
    chunks(c, f.x, f.y, a, 30, 90, f.seed); dust(c, f.x, f.y, a, 22, 34, f.seed + 1, 900);
    if (el === 'storm' && a < 380) { fade(c, a, 380); bolt(c, f.x + 14, f.y - 100, f.x, f.y, E, 77, 12, 2); c.globalAlpha = 1; }
  } else if (f.type === 'ring360') {
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283, qx = f.x + Math.cos(an) * 30, qy = f.y + Math.sin(an) * 12; chunks(c, qx, qy, a - i * 22, 5, 55, i * 71); dust(c, qx, qy, a - i * 22, 4, 9, i * 73); }
  } else if (f.type === 'scoop') {                                          // wir żywiołu pnie się w górę wokół postaci
    for (let i = 0; el && i < 44; i++) {
      const u = i / 44, an = u * 12 + a / 110, rr = 30 - u * 12 + a / 60, h = u * 46 * clamp(a / 320);
      const qx = f.x + Math.cos(an) * rr, qy = f.y + Math.sin(an) * rr * 0.38 - h;
      if (Math.sin(an) < 0 && Math.abs(qx - f.x) < 9) continue;              // tył wiru chowa się za postacią
      fade(c, a, 1100);
      if (el === 'fire') { px(c, qx - 1, qy - 2, E.lo, 4, 4); px(c, qx, qy - 1, E.color, 3, 2); px(c, qx, qy, E.hi, 2, 1); }
      else if (el === 'frost') { line(c, qx - 3, qy + 1, qx + 3, qy - 2, E.color, 2); px(c, qx + 2, qy - 2, E.hi, 2, 1); px(c, qx - 3, qy + 2, E.lo); }
      else if (i % 3 === 0 && a < 700) bolt(c, qx, qy, f.x + Math.cos(an + 0.9) * rr, f.y + Math.sin(an + 0.9) * rr * 0.38 - h - 5, E, i + Math.floor(a / 130), 6);
      c.globalAlpha = 1;
    }
  } else if (f.type === 'gslam') {
    for (const s of fan(f)) {
      const k = grow(f, s);
      if (k <= 0) continue;
      const ag = a - s.row * 70;
      spikeCluster(c, VARIANT, s.x, s.y, s.H, s.lean, f.seed + s.i * 29, k);
      if (el === 'fire') { const h = Math.round((8 + rnd(s.i) * 8) * rise(ag, 60, 1100)); if (h > 0) { flame(c, s.x - 7, s.y + 3, h, E, s.i + a / 80); flame(c, s.x + 8, s.y + 2, h * 0.7, E, s.i * 3 + a / 70); } }
      else if (el === 'frost') { const h = Math.round(s.H * 0.5 * Math.min(1, k)); crystal(c, s.x - 7, s.y + 3, h, -0.35, E); crystal(c, s.x + 8, s.y + 3, h * 0.7, 0.4, E); px(c, s.x + s.lean * s.H * k, s.y - 2 - s.H * k, E.hi, 2, 2); }
      else if (el === 'storm' && ag < 650) bolt(c, s.x - 8, s.y, s.x + s.lean * s.H, s.y - s.H * k - 3, E, s.i * 13 + Math.floor(ag / 140), 8);
      chunks(c, s.x, s.y, ag, 4, 45, f.seed + s.i * 91); dust(c, s.x, s.y + 2, ag, 4, 9, f.seed + s.i * 7, 700);
    }
    if (el === 'storm' && a < 380) { fade(c, a, 380); bolt(c, f.x - 18, f.y - 100, f.x, f.y, E, 5, 13, 2); c.globalAlpha = 1; }
  } else if (f.type === 'gtear') {
    const x = f.x + f.dir[0] * 14, y = f.y + f.dir[1] * 11;
    chunks(c, x, y, a, 30, 115, f.seed); dust(c, x, y, a, 18, 28, f.seed + 3);
  } else return false;
  c.globalAlpha = 1;
  return true;
}
