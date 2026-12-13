import { drawStone, isStoneKind, STONE_COL } from './stone_fx.js';
// Duże miecze z żywiołami (szkic Anthony'ego, koncepcje: tools/art/sword_concepts.py). Kształt liczony w układzie broni
// (u wzdłuż klingi od jelca, v w poprzek), więc rysuje się pod dowolnym kątem: w ręku i w zamachu. Główny żywioł = aura
// + świecący rdzeń w przecięciu ostrza. A = rozcięta klinga (gładka aura), B = kieł (zębata aura).
const STEEL = ['#2c3044', '#565e7c', '#7e88a4', '#c4ccdc'];
const PLAIN = ['#f4f6fc', '#c8ccd8', '#7e8296'];                        // rdzeń bez żywiołu: zwykła stal
const OUT = '#1a121e';
export const BIG_LEN = 36;                                                // od jelca do czubka (px)

function shapeA(u, v) {                                                    // szeroka, prosta, przez środek otwarte przecięcie
  if (u >= 4.5 && u <= 40) {
    let w = u < 8 ? 3.8 : 3.3;
    if (u > 31) w = 3.3 - (u - 31) * 0.33;
    const a = Math.abs(v);
    if (u >= 9 && u <= 33 && a < 0.95) return 'core';
    if (u > 35 && a < (u - 35) * 0.3) return null;                          // widelec na czubku
    if (a <= w) return a > w - 1 ? (v < 0 ? 'edge_hi' : 'edge_lo') : 'mid';
  }
  if (u >= 3 && u < 5.6 && Math.abs(v) <= 6.8 - (u - 3) * 0.3) return v < -1 ? 'goldh' : 'gold';
  if (u >= 1.4 && u < 3 && Math.abs(v) >= 5.4 && Math.abs(v) <= 7) return 'gold';
  if (u >= -5 && u < 3 && Math.abs(v) <= 1.2) return Math.floor(u + 9) % 2 ? 'grip' : 'goldd';
  const r = (u + 6.2) ** 2 + v * v;
  return r <= 4.4 ? (r <= 1.4 ? 'gem' : 'gold') : null;
}
function shapeB(u, v) {                                                    // wygięty kieł: zęby na grzbiecie, pęknięcie przez środek
  if (u >= 4 && u <= 40) {
    const t = (u - 4) / 36, vv = v + 7 * t * t;
    let top = -(2 + 2.2 * Math.sin(Math.min(1, t * 1.1) * Math.PI)), bot = 1.9 + 1.5 * Math.sin(t * Math.PI);
    if (u > 30) { const k = Math.max(0, 1 - (u - 30) / 10); top *= k; bot *= k; }
    if (u >= 8 && u <= 30) top -= Math.max(0, 2.4 - ((u - 8) % 6.3) * 0.8);
    const crack = [0, 1.3, -0.4, 1, -1.2, 0.3][Math.floor(u / 3.2) % 6];
    if (u >= 8 && u <= 34 && Math.abs(vv - crack * 0.9) < 0.85) return 'core';
    if (vv >= top && vv <= bot) return vv > bot - 1.1 ? 'edge_hi' : vv < top + 1.1 ? 'edge_lo' : vv > crack ? 'mid' : 'dark';
  }
  if (u >= 2.4 && u < 5 && Math.abs(v) <= 5) return v < 0 ? 'bone' : 'boned';
  if (u >= 4.6 && u < 8 && Math.abs(v) >= 3.8 && Math.abs(v) <= 5.4 - (u - 4.6) * 0.3) return 'bone';
  if (u >= -5 && u < 2.4 && Math.abs(v) <= 1.2) return Math.floor(u + 9) % 2 ? 'grip' : 'boned';
  const r = (u + 6.6) ** 2 + v * v;
  return r < 1.6 ? 'gem' : r <= 6.8 ? 'bone' : null;
}

const mix = (a, b, m) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  return '#' + [16, 8, 0].map((s) => Math.round(((A >> s) & 255) * (1 - m) + ((B >> s) & 255) * m).toString(16).padStart(2, '0')).join('');
};
const alpha = (c, a) => c + Math.round(a).toString(16).padStart(2, '0');

// type 'A'|'B'; (cx, cy) = dłoń; th = kąt klingi w radianach; E = { hi, color, lo } żywiołu albo null; time w sekundach
export function drawBigSword(ctx, type, cx, cy, th, E, time, sq = 1) {      // sq < 1: skrót perspektywiczny klingi (cięcia poziome)
  const shape = type === 'B' ? shapeB : shapeA, dx = Math.cos(th), dy = Math.sin(th), W = ctx.canvas.width, H = ctx.canvas.height;
  const uv = (x, y) => { const px = x + 0.5 - cx, py = y + 0.5 - cy; return [(px * dx + py * dy) / sq, -px * dy + py * dx]; };
  const cells = new Map(), R = 52;
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, cx + R); x++) {
    const [u, v] = uv(x, y), k = shape(u, v);
    if (k) cells.set(y * W + x, { x, y, u, v, k });
  }
  const put = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  if (E) {                                                                // aura: odległość od klingi (stemplowana z pikseli ostrza)
    const dist = new Map(), RA = 6;
    for (const c of cells.values()) {
      if (c.u <= 4.5) continue;
      for (let j = -RA; j <= RA; j++) for (let i = -RA; i <= RA; i++) {
        const d = Math.hypot(i, j), x = c.x + i, y = c.y + j, key = y * W + x;
        if (d <= RA && x >= 0 && x < W && y >= 0 && y < H && !(dist.get(key) <= d)) dist.set(key, d);
      }
    }
    const f = time * 9;
    for (const [key, d] of dist) {
      if (cells.has(key)) continue;
      const x = key % W, y = Math.floor(key / W), u = uv(x, y)[0];
      if (u < 3) continue;
      if (type === 'B') {                                                 // zębata
        const saw = ((((u - f * 0.9) % 5.4) + 5.4) % 5.4) / 5.4, T = 1.2 + 3 * saw;
        if (d <= 1.5) put(x, y, alpha(E.color, 220));
        else if (d <= T - 0.9) put(x, y, alpha(E.lo, 115));
        else if (d <= T + 0.25) put(x, y, saw > 0.55 ? E.hi : E.color);
      } else {                                                            // gładka z płomykami
        const n = Math.sin(x * 1.3 + f * 1.25) * Math.sin(y * 0.9 + f * 1.9);
        if (d <= 1.5) put(x, y, alpha(E.hi, 225));
        else if (d <= 2.4) put(x, y, alpha(E.color, 185));
        else if (d <= 3.3 + n * 1.2) put(x, y, alpha(E.color, 80));
        else if (d <= 4.8 + n) put(x, y, alpha(E.lo, 45));
      }
    }
  }
  const cols = { edge_hi: STEEL[3], edge_lo: STEEL[1], mid: STEEL[2], dark: STEEL[0], gold: '#be8a30', goldh: '#f6d06e', goldd: '#785424',
    grip: '#563228', bone: '#dacca0', boned: '#8c7a64', gem: E ? E.color : '#c83040' };
  for (const c of cells.values()) {                                        // obrys, potem ostrze
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + ox, y = c.y + oy;
      if (!cells.has(y * W + x)) put(x, y, c.u <= 4.5 ? OUT : E ? mix(E.lo, E.color, 0.66) : OUT);
    }
  }
  const f = time * 9;
  for (const c of cells.values()) {
    let col;
    if (c.k === 'core') {
      const band = ((((c.u - f * 4) % 40) + 40) % 40) < 5, [hi, mid, lo] = E ? [E.hi, E.color, E.lo] : PLAIN;
      col = band || (type !== 'B' && Math.abs(c.v) < 0.55) ? hi : E ? mid : lo;
    } else {
      col = cols[c.k];
      if (E && c.u > 4.5) col = mix(col, E.color, c.k.startsWith('edge') ? 0.5 : 0.22);
    }
    put(c.x, c.y, col);
  }
}

// ---- wspomagający żywioł: efekty wokół klingi w świecie (motyle, płatki sakury, pióra kruka)
const FLY = [['oo.....oo', 'oAao.oaAo', 'oAwAkAwAo', '.oaAkAao.', '..oakao..', '.oaokoao.', '.oo...oo.'],
  ['..oo.oo..', '.oAAoAAo.', '.oAwkwAo.', '.oaAkAao.', '..oakao..', '..oaoao..', '...o.o...']];
const PETAL = [['.PP', 'pPp', 'pp.'], ['pP.', '.pp']];
const PAL = {
  motyle: { o: '#281442', A: '#be82ff', a: '#7850dc', w: '#ffecff', k: '#1e1028' },
  sakura: { p: '#e46ea0', P: '#ffc4d8' },
  piora: { o: '#120c1c', B: '#382c54', L: '#8470ba', s: '#d6ceec' },
};
export const SUPPORT_COL = { motyle: '#be82ff', sakura: '#ff9ac0', piora: '#8470ba', ...STONE_COL };

function stamp(ctx, x, y, rows, pal, flip) {
  x = Math.round(x); y = Math.round(y);
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = pal[flip ? row[row.length - 1 - i] : row[i]]; if (col) { ctx.fillStyle = col; ctx.fillRect(x + i, y + j, 1, 1); } } });
}
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// pióra kruka: długie lotki (concept/miecz/piora.js, wersja A)
const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (x) => Math.max(0, Math.min(1, x));
const COL = { out: '#0b0712', dark: '#1d1530', mid: '#35285a', sheen: '#6a58b0', glint: '#a89ae6', quill: '#d9d0ea', quill2: '#8d80ac' };

// lotka: wygięta stosina, chorągiewka węższa z przodu, szersza z tyłu, wcięcia między promieniami, goła dudka u nasady
function feather(c, cx, cy, ang, len, bend, face = 1, alpha = 1, fray = 0, seed = 0) {
  const cells = new Map(), dx = Math.cos(ang), dy = Math.sin(ang), R = Math.ceil(len / 2) + 3;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const px = x + 0.5 - cx, py = y + 0.5 - cy, u = (px * dx + py * dy) / len + 0.5;      // 0 = dudka, 1 = czubek
    if (u < 0 || u > 1) continue;
    const v = (-px * dy + py * dx) * face - bend * Math.sin(u * Math.PI);
    const s = clamp((u - 0.2) / 0.8), w = Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.87);
    const top = -w * len * 0.085, bot = w * len * 0.16;
    let k = null;
    if (u < 0.24 && Math.abs(v) < 0.55) k = 'quill';
    else if (u >= 0.2 && u < 0.9 && Math.abs(v) < 0.5) k = u < 0.6 ? 'quill' : 'quill2';
    else if (u >= 0.2 && v >= top && v <= bot) {
      const notch = v > bot * 0.3 && ((u * 6.1 - v * 0.16 + seed * 0.37) % 1) < 0.2 && u > 0.35 && u < 0.85;
      if (!notch) k = v < 0 ? (v < top + 1 ? 'mid' : 'sheen') : v > bot - 1.2 ? 'dark' : ((u * len + v) % 3 < 1.1 ? 'dark' : 'mid');
      if (k === 'sheen' && u > 0.55 && u < 0.7) k = 'glint';
    }
    if (k && fray && rnd(x * 13 + y * 7 + seed) < fray * (1.15 - u)) k = null;
    if (k) cells.set(x + ',' + y, [x, y, k]);
  }
  c.globalAlpha = alpha;
  c.fillStyle = COL.out;
  for (const [x, y, k] of cells.values()) if (k !== 'quill') for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has((x + ox) + ',' + (y + oy))) c.fillRect(x + ox, y + oy, 1, 1);
  for (const [x, y, k] of cells.values()) { c.fillStyle = COL[k]; c.fillRect(x, y, 1, 1); }
  c.globalAlpha = 1;
}

// A „Lotki”: długie pióra kołyszą się jak liście, raz pokazują połysk, raz spód; kilka drobnych puchów w tle
function ravenFeathers(c, mx, my, t, n = 5) {
  for (let i = 0; i < 9; i++) {                                          // puch
    const ph = (t / 1.7 + rnd(i + 70)) % 1, x = mx + (rnd(i + 80 + Math.floor(t / 1.7 + rnd(i + 70)) * 9) - 0.5) * 50 + Math.sin(ph * 6 + i) * 3, y = my - 24 + ph * 46;
    c.globalAlpha = Math.sin(ph * Math.PI) * 0.8; c.fillStyle = i % 3 ? COL.sheen : COL.quill2; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const tt = t / 3.2 + i / n, cyc = Math.floor(tt), ph = tt - cyc, sw = Math.sin(ph * 10 + i * 2.1);
    const x = mx + (rnd(i * 13 + cyc * 7) - 0.5) * 34 + sw * 5, y = my - 26 + ph * 46 - Math.abs(sw) * 2;
    const ang = 0.15 + Math.cos(ph * 10 + i * 2.1) * -0.75 + (rnd(i + cyc) < 0.5 ? Math.PI : 0);
    feather(c, x, y, ang, i % 2 ? 10 : 12, 1.1, rnd(i * 3 + cyc) < 0.5 ? 1 : -1, clamp(ph / 0.1) * clamp((1 - ph) / 0.2), 0, i + cyc);
  }
}

// (mx, my) = środek klingi (wygładzony, więc w zamachu efekty ciągną się za ostrzem)
export function drawSupport(ctx, kind, mx, my, time, lvl = 1, axis = null) {
  if (isStoneKind(kind)) { drawStone(ctx, kind, mx, my, time, lvl, axis); return; }
  const pal = PAL[kind], L = Math.max(1, Math.min(3, lvl)) - 1;
  if (!pal) return;
  if (kind === 'motyle') {
    [[18, 13, 0.3], [15, 16, 2.5], [21, 9, 4.4], [13, 8, 5.6], [24, 15, 1.4]].slice(0, 3 + L).forEach(([rx, ry, off], i) => {
      const a = time * (1.5 + i * 0.25) + off, x = mx + Math.cos(a) * rx - 4, y = my + Math.sin(a) * ry - 3;
      for (let k = 1; k < 4; k++) {                                        // pyłek za motylem
        const b = a - k * 0.22;
        ctx.globalAlpha = 0.9 - k * 0.22; ctx.fillStyle = '#dcbeff'; ctx.fillRect(Math.round(mx + Math.cos(b) * rx), Math.round(my + Math.sin(b) * ry + k), 1, 1);
      }
      ctx.globalAlpha = 1; stamp(ctx, x, y, FLY[(Math.floor(time * 8) + i) % 2], pal);
    });
    return;
  }
  if (kind === 'piora') { ravenFeathers(ctx, mx, my, time, [5, 6, 8][L]); return; }
  // płatki: spadają z góry, na dole znikają i rodzą się nowe u góry w innym miejscu
  if (kind !== 'sakura') return;
  for (let i = 0; i < [18, 26, 34][L]; i++) {
    const t = time / 1.9 + hash(i + 1), cyc = Math.floor(t), ph = t - cyc;
    const x = mx + (hash(i * 13 + cyc * 7) - 0.5) * 46 + Math.sin(ph * 7 + i) * 3, y = my - 28 + ph * 48;
    ctx.globalAlpha = ph < 0.12 ? ph / 0.12 : ph > 0.82 ? (1 - ph) / 0.18 : 1;
    stamp(ctx, x, y, PETAL[Math.floor(time * 7 + i) % 2], pal, hash(i + cyc) < 0.5);
  }
  ctx.globalAlpha = 1;
}
