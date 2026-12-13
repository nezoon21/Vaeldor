import { drawTrial, isTrial } from './trial_fx.js';
// Cierń (kamień ciernia): pnącze rysowane w układzie głowni (od jelca B do czubka T), więc trzyma się ostrza pod każdym kątem.
// Dwie koncepcje do wyboru: A „Oplot” (ciasno owija głownię) i B „Szpony” (kolczaste gałęzie wyrastają z jelca). ?ciern=B
export const THORN_VARIANT = typeof location !== 'undefined' && /[?&]ciern=b/i.test(location.search) ? 'B' : 'A';

const O = '#171008', D = '#3a2c18', M = '#5e5428', L = '#8a9048', TH = '#e0cfa4', TD = '#8a6a48', LF = '#4e6e30', LL = '#86a450', R = '#7a2030', RL = '#b84450';
const put = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

// łodyga po punktach [x, y, grubość, zTyłu]: najpierw obrys, potem drewno z jaśniejszym grzbietem
function stem(c, pts) {
  for (const back of [true, false]) {
    c.globalCompositeOperation = back ? 'destination-over' : 'source-over';   // tylne zwoje chowają się za klingą
    const part = pts.filter((p) => !!p[3] === back);
    const passes = [(x, y, w) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(c, x + i, y + j, O, w, w); },
      (x, y, w) => { put(c, x, y, back ? D : M, w, w); }, (x, y) => { if (!back) put(c, x, y, L); }];
    for (const draw of back ? passes.slice().reverse() : passes) for (const [x, y, w] of part) draw(x, y, w);
  }
  c.globalCompositeOperation = 'source-over';
}
// zakrzywiony kolec: nasada ciemna, czubek jasny; (nx, ny) na zewnątrz, (ux, uy) kierunek zagięcia
function thorn(c, x, y, nx, ny, ux, uy, len = 3) {
  for (let k = 1; k <= len; k++) {
    const bend = (k / len) ** 2 * 1.6, px = x + nx * k + ux * bend, py = y + ny * k + uy * bend;
    put(c, px, py + 1, O); put(c, px, py, k === len ? TH : k === 1 ? D : TD);
  }
}
const leaf = (c, x, y, d) => { put(c, x - 1, y + 1, O, 3, 1); put(c, x - 1, y, LF, 3, 1); put(c, x + (d > 0 ? 0 : -1), y - 1, LL, 2, 1); };
const bloom = (c, x, y) => { put(c, x - 1, y - 1, O, 4, 4); put(c, x, y, R, 2, 2); put(c, x, y - 1, RL); put(c, x + 1, y, RL); };

// A: dwie łodygi wychodzą z węzła na jelcu i ciasno oplatają głownię; na poziomie 3 kwitną przy zwojach
function wrap(c, B, ux, uy, len, t, lvl) {
  const nx = -uy, ny = ux, reach = [0.55, 0.75, 0.92][lvl - 1], strands = lvl >= 2 ? 2 : 1, extra = [];
  for (let s = 0; s < strands; s++) {
    const pts = [];
    for (let i = 0; i <= len * (s ? reach * 0.7 : reach); i += 0.7) {
      const ph = i * 0.3 + s * Math.PI + Math.sin(t * 0.8 + s) * 0.18, off = Math.sin(ph) * (4.6 - 2 * (i / len)), back = Math.cos(ph) < 0;
      const x = B[0] + ux * i + nx * off, y = B[1] + uy * i + ny * off, w = i < len * 0.14 ? 2 : 1;
      pts.push([x, y, w, back]);
      const k = Math.round(i / 0.7);
      if (!back && k % 8 === 4) { const d = Math.sign(off) || 1; extra.push(() => thorn(c, x, y, nx * d, ny * d, -ux, -uy, lvl >= 2 ? 3 : 2)); }
      if (k % 17 === 9) { const d = Math.sign(off) || 1; extra.push(() => leaf(c, x + nx * d * 2.5, y + ny * d * 2.5, d)); }
      if (lvl >= 3 && !back && k % 23 === 14) extra.push(() => bloom(c, x, y));
    }
    stem(c, pts);
  }
  for (const f of extra) f();
  for (const [a, b] of [[-3, -1], [0, 1], [3, 0], [-1, 2]]) { const x = B[0] + nx * a + ux * b, y = B[1] + ny * a + uy * b; put(c, x - 1, y - 1, O, 4, 4); put(c, x, y, D, 2, 2); put(c, x, y, M); }
}

// B: głownia zostaje czysta; z jelca wyrastają kolczaste gałęzie o zawiniętych końcach, kołyszą się jak szpony
function claws(c, B, ux, uy, len, t, lvl) {
  const nx = -uy, ny = ux, list = [[1, 0.6, 7], [-1, 0.48, 8], [1, 0.3, 11], [-1, 0.22, 12]].slice(0, lvl + 1), extra = [];
  list.forEach(([side, frac, spread], b) => {
    const pts = [], L0 = len * frac * (lvl === 1 ? 0.9 : 1.1), sway = Math.sin(t * 1.3 + b * 1.7) * 1.4;
    for (let i = 0; i <= L0; i += 0.6) {
      const u = i / L0, curl = u > 0.72 ? ((u - 0.72) / 0.28) ** 2 : 0;
      const off = side * (2 + Math.sin(u * Math.PI * 0.75) * spread - curl * spread * 0.7) + sway * u * u, fwd = i - curl * 4;
      const x = B[0] + ux * fwd + nx * off, y = B[1] + uy * fwd + ny * off;
      pts.push([x, y, u < 0.25 ? 2 : 1, false]);
      const k = Math.round(i / 0.6);
      if (k % 7 === 5 && u < 0.85) extra.push(() => thorn(c, x, y, nx * side, ny * side, -ux, -uy, u < 0.45 ? 3 : 2));
      if (k % 19 === 11) extra.push(() => leaf(c, x - nx * side * 2, y - ny * side * 2, -side));
    }
    stem(c, pts);
    if (lvl >= 3 && b < 2) { const [x, y] = pts[Math.floor(pts.length * 0.62)]; extra.push(() => { bloom(c, x, y); }); }
  });
  for (const f of extra) f();
  for (let i = -5; i <= 1; i++) {                                       // korzeń owinięty na rękojeści
    const off = Math.sin(i * 1.7) * 2; put(c, B[0] + ux * i + nx * off - 1, B[1] + uy * i + ny * off - 1, O, 3, 3); put(c, B[0] + ux * i + nx * off, B[1] + uy * i + ny * off, i % 2 ? D : M);
  }
}

export function drawThorn(c, bx, by, tx, ty, t, lvl = 1, variant = THORN_VARIANT) {
  const len = Math.hypot(tx - bx, ty - by);
  if (len < 8) return;
  (variant === 'B' ? claws : wrap)(c, [bx, by], (tx - bx) / len, (ty - by) / len, len, t, Math.max(1, Math.min(3, lvl)));
}

// Dorysowuje efekt na klindze (cierń i kamienie próbne) w klatce bohatera (billboard), więc nie rozjeżdża się z ostrzem w widoku 2.5D.
// Klatka jest poszerzona o PAD, żeby efekt nie był ucięty; kanwy z puli, bez nowych tekstur.
export const PAD = 24;
export const onSprite = (kind) => kind === 'ciern' || isTrial(kind);
const pool = new Map();
export function weaponFrame(img, kind, t, lvl, foot) {
  const b = img.blade, w = img.width + PAD * 2, h = img.height + PAD * 2, key = `${w}x${h}`;
  let cv = pool.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; pool.set(key, cv); }
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.drawImage(img, PAD, PAD);
  if (kind === 'ciern') drawThorn(c, b.bx + PAD, b.by + PAD, b.tx + PAD, b.ty + PAD, t, lvl);
  else drawTrial(c, kind, b.bx + PAD, b.by + PAD, b.tx + PAD, b.ty + PAD, t, lvl, foot + PAD, true);
  return cv;
}
