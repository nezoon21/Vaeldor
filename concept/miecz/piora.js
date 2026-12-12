// Koncepcje piór kruka (wsparcie miecza). Czyste funkcje czasu; wybrana wersja trafi do src/gfx/big_swords.js.
import { drawBigSword, drawSupport } from '../../src/gfx/big_swords.js';

const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (x) => Math.max(0, Math.min(1, x));
const COL = { out: '#0b0712', dark: '#1d1530', mid: '#35285a', sheen: '#6a58b0', glint: '#a89ae6', quill: '#d9d0ea', quill2: '#8d80ac' };

// lotka: wygięta stosina, chorągiewka węższa z przodu, szersza z tyłu, wcięcia między promieniami, goła dudka u nasady
export function feather(c, cx, cy, ang, len, bend, face = 1, alpha = 1, fray = 0, seed = 0) {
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
export function featherA(c, mx, my, t) {
  for (let i = 0; i < 9; i++) {                                          // puch
    const ph = (t / 1.7 + rnd(i + 70)) % 1, x = mx + (rnd(i + 80 + Math.floor(t / 1.7 + rnd(i + 70)) * 9) - 0.5) * 50 + Math.sin(ph * 6 + i) * 3, y = my - 24 + ph * 46;
    c.globalAlpha = Math.sin(ph * Math.PI) * 0.8; c.fillStyle = i % 3 ? COL.sheen : COL.quill2; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const tt = t / 3.2 + i / 5, cyc = Math.floor(tt), ph = tt - cyc, sw = Math.sin(ph * 10 + i * 2.1);
    const x = mx + (rnd(i * 13 + cyc * 7) - 0.5) * 40 + sw * 7, y = my - 30 + ph * 52 - Math.abs(sw) * 3;
    const ang = 0.15 + Math.cos(ph * 10 + i * 2.1) * -0.75 + (rnd(i + cyc) < 0.5 ? Math.PI : 0);
    feather(c, x, y, ang, i % 2 ? 16 : 19, 1.7, rnd(i * 3 + cyc) < 0.5 ? 1 : -1, clamp(ph / 0.1) * clamp((1 - ph) / 0.2), 0, i + cyc);
  }
}

// B „Kruk cienia”: mały cienisty kruk krąży wokół klingi i gubi pióra, które strzępią się w fioletowy dym
const orbit = (mx, my, t) => ({ x: mx + Math.cos(t * 1.9) * 34, y: my - 18 + Math.sin(t * 1.9) * 9 + Math.sin(t * 3.8) * 2 });
const inPoly = (x, y, P) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
function crow(c, x, y, flap, left) {                                     // kruk z przodu w prawo: łeb z dziobem, klin ogona, dwa skrzydła z palczastymi lotkami
  const WING = [                                                           // skrzydło: nasada przód, łokieć, palce, nasada tył
    [[3, -1], [2, -8], [0, -15], [-2, -8], [-6, -14], [-5, -6], [-11, -10], [-7, -3], [-11, -3], [-4, 0]],
    [[3, -1], [-3, -5], [-13, -6], [-9, -3], [-14, -2], [-9, -1], [-12, 2], [-7, 1], [-8, 3], [-3, 2]],
    [[3, 1], [2, 6], [0, 13], [-2, 7], [-6, 12], [-5, 5], [-11, 8], [-7, 2], [-10, 1], [-4, 0]]][flap];
  const far = WING.map(([a, b]) => [a * 0.8 + 3, b * 0.75 - 1]);
  const SHAPES = [[far, 'dark'], [[[-5, -1], [-13, -1], [-11, 1], [-13, 3], [-4, 2]], 'mid'],
    [[[-6, 0], [-2, -2], [3, -2], [5, -4], [8, -3], [9, -1], [6, 1], [3, 3], [-3, 3]], 'out2'], [WING, 'mid'], [[[3, -1], [5, -4], [8, -4], [10, -2], [8, 0], [4, 1]], 'out2']];
  const cells = new Map();
  for (const [P, col] of SHAPES) for (let j = -15; j <= 13; j++) for (let i = -15; i <= 11; i++) if (inPoly(i + 0.5, j + 0.5, P)) cells.set(i + ',' + j, [i, j, col]);
  const ox = Math.round(x), oy = Math.round(y), put = (i, j, col) => { c.fillStyle = col; c.fillRect(ox + (left ? -i : i), oy + j, 1, 1); };
  for (const [i, j] of cells.values()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has((i + a) + ',' + (j + b))) put(i + a, j + b, b < 0 ? COL.sheen : COL.out);
  for (const [i, j, col] of cells.values()) put(i, j, col === 'out2' ? (j < -1 ? COL.mid : COL.dark) : col === 'mid' && !cells.has(i + ',' + (j - 1)) ? COL.glint : col === 'mid' && (i - j) % 3 === 0 ? COL.dark : COL[col]);
  put(9, -2, '#b7a9cf'); put(10, -2, '#b7a9cf'); put(9, -1, '#6e6488'); put(6, -3, '#ff5a5a');
}
export function featherB(c, mx, my, t) {
  for (let i = 0; i < 10; i++) {                                         // gubione pióra: rodzą się tam, gdzie kruk był
    const tt = t / 1.9 + i / 10, cyc = Math.floor(tt), age = (tt - cyc) * 1.9, ph = age / 1.9, born = orbit(mx, my, t - age);
    const x = born.x + Math.sin(age * 4 + i) * 4, y = born.y + 2 + age * 13;
    if (ph > 0.55) for (let j = 0; j < 7; j++) {                          // dym
      const u = (ph - 0.55) / 0.45;
      c.globalAlpha = 0.75 * (1 - u); c.fillStyle = j % 3 ? COL.mid : COL.sheen;
      c.fillRect(Math.round(x + Math.sin(u * 5 + j * 2) * (2 + u * 5) + (rnd(i * 7 + j) - 0.5) * 6), Math.round(y - u * (6 + j * 1.5)), j % 2 ? 2 : 1, 1);
    }
    c.globalAlpha = 1;
    if (ph < 0.82) feather(c, x, y, 1.2 + Math.sin(age * 4.5 + i) * 0.9, i % 3 ? 10 : 13, 1.1, i % 2 ? 1 : -1, clamp((0.82 - ph) / 0.2), clamp((ph - 0.4) * 2), i + cyc * 3);
  }
  for (let k = 3; k >= 1; k--) { const q = orbit(mx, my, t - k * 0.09); c.globalAlpha = 0.34 - k * 0.08; c.fillStyle = COL.mid; c.fillRect(Math.round(q.x) - 3, Math.round(q.y) - 1, 7, 3); }
  c.globalAlpha = 1;
  const q = orbit(mx, my, t);
  crow(c, q.x, q.y, [0, 1, 2, 1][Math.floor(t * 9) % 4], Math.sin(t * 1.9) > 0);
}

const CW = 132, CH = 104, S = 4;
const cell = Object.assign(document.createElement('canvas'), { width: CW, height: CH }), c = cell.getContext('2d');
const out = Object.assign(document.createElement('canvas'), { width: CW * S * 3, height: CH * S }), o = out.getContext('2d');
let hero;
window.load = async (src) => { hero = new Image(); hero.src = src; await hero.decode(); };
window.frame = (ms) => {
  const t = ms / 1000;
  o.imageSmoothingEnabled = false;
  [['Teraz', (x, y) => drawSupport(c, 'piora', x, y, t)], ['A · Lotki', (x, y) => featherA(c, x, y, t)], ['B · Kruk cienia', (x, y) => featherB(c, x, y, t)]].forEach(([name, fx], n) => {
    c.fillStyle = '#20261f'; c.fillRect(0, 0, CW, CH); c.fillStyle = '#2c3a2a'; c.fillRect(0, 66, CW, CH - 66);
    for (let i = 0; i < 90; i++) { c.fillStyle = ['#34462e', '#3c5434', '#243020'][i % 3]; c.fillRect(Math.floor(rnd(i) * CW), Math.floor(67 + rnd(i + 500) * 36), 1, 2); }
    c.fillStyle = 'rgba(0,0,0,.38)'; c.fillRect(39, 81, 18, 3);
    c.drawImage(hero, 36, 43);
    const hx = 53, hy = 66, a = -0.72;
    drawBigSword(c, 'B', hx, hy, a, { hi: '#ffffff', color: '#f4e05a', lo: '#8a5ad0' }, t);
    fx(hx + Math.cos(a) * 22, hy + Math.sin(a) * 22);
    o.drawImage(cell, n * CW * S, 0, CW * S, CH * S);
    o.font = 'bold 22px monospace'; o.fillStyle = '#e8dcc0'; o.fillText(name, n * CW * S + 12, 30);
    o.fillStyle = '#0c0a10'; o.fillRect(n * CW * S, 0, 2, CH * S);
  });
  return out.toDataURL('image/png');
};
window.ready = true;
