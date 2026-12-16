// Bogate ikony koła szybkiego plecaka (24x24). Rysowane z brył: światło z lewej góry, na końcu ciemny obrys.
const O = '#140c12';
export const R = {                            // rampy: cień, środek, światło, błysk
  crust: ['#6e3a18', '#a8652a', '#d8984a', '#f6cf86'], cheese: ['#a86a14', '#d99a22', '#f6c838', '#fff0a0'], red: ['#6e1420', '#b0242c', '#e24a3c', '#ffb09a'],
  leaf: ['#1f4a22', '#3a7a30', '#6ab044', '#c0e488'], pear: ['#6a6a14', '#a8a828', '#d6d04a', '#f8f4a8'], plum: ['#2e1240', '#57246e', '#8440a0', '#c890e0'],
  spud: ['#5a3a1e', '#8a6030', '#b88a4c', '#e0bc80'], orange: ['#8a3408', '#c85a10', '#f08a20', '#ffd070'], bulb: ['#8a5a14', '#c08a2a', '#e8bc50', '#fbe8a0'],
  white: ['#8a86a0', '#c4c0d0', '#ece8f0', '#ffffff'], violet: ['#54204e', '#883a78', '#b8589c', '#eaa0d0'], egg: ['#9a7a58', '#d0b48c', '#f2e0bc', '#fffaea'],
  wood: ['#3e2212', '#6a3c1c', '#96602c', '#c8934e'], steel: ['#3c4256', '#6e7690', '#aab4cc', '#f4f8ff'], gold: ['#6a4410', '#a87820', '#e0b040', '#ffeaa0'],
  fire: ['#8a1a10', '#d8441a', '#ff8a24', '#ffe27a'], ice: ['#1c4a8a', '#3a86d0', '#7ed0f8', '#f0fdff'], storm: ['#2c1c66', '#5a3ab8', '#9a7af0', '#e8dcff'],
  cyan: ['#0e4a5a', '#1f8a9c', '#58d0dc', '#dcffff'], cloth: ['#5a4a38', '#8a7658', '#c0aa84', '#eee0bc'],
};

export function pad() {
  const g = Array.from({ length: 24 }, () => Array(24).fill(null));
  const P = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < 24 && y < 24) g[y][x] = c; };
  const tone = (r, l) => r[l > 0.86 ? 3 : l > 0.52 ? 2 : l > 0.14 ? 1 : 0];
  const E = (cx, cy, rx, ry, r) => {                                   // elipsoida z cieniowaniem
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v;
      if (d <= 1) P(x, y, tone(r, -u * 0.55 - v * 0.65 + Math.sqrt(1 - d) * 0.55));
    }
  };
  const F = (pts, c) => {                                             // wielokąt jednym kolorem
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) P(x, y, c);
    }
  };
  const L = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); };
  const arc = (cx, cy, rad, a0, a1, c) => { for (let a = a0; a <= a1; a += 2) P(cx + Math.cos((a * Math.PI) / 180) * rad, cy + Math.sin((a * Math.PI) / 180) * rad, c); };
  const canvas = () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 24;
    const x2 = cv.getContext('2d');
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      let c = g[y][x];
      if (!c && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== O)) c = O;
      if (c) { x2.fillStyle = c; x2.fillRect(x, y, 1, 1); }
    }
    return cv;
  };
  return { P, E, F, L, arc, canvas };
}

const blade = (k, x0, y0, x1, y1) => {                                // klinga od jelca (x0,y0) do czubka (x1,y1)
  k.L(x0, y0, x1, y1, R.steel[2]); k.L(x0 + 1, y0, x1, y1 + 1, R.steel[1]); k.L(x0, y0 - 1, x1 - 1, y1, R.steel[3]);
};

const ART = {
  bread(k) { k.E(11.5, 13, 9.5, 6.6, R.crust); for (const x of [6, 11, 16]) { k.F([[x, 7], [x + 2, 7], [x + 5, 14], [x + 3, 14]], R.crust[3]); k.L(x - 1, 8, x + 2, 14, R.crust[0]); } k.arc(11.5, 8, 11, 45, 135, R.crust[0]); },
  cheese(k) {
    k.F([[2, 11], [15, 4], [22, 11]], R.cheese[2]); k.F([[2, 11], [22, 11], [22, 19], [2, 19]], R.cheese[1]); k.L(3, 11, 15, 5, R.cheese[3]); k.L(2, 11, 21, 11, R.cheese[3]);
    for (const [x, y, r] of [[7, 15, 1.7], [15, 16, 1.3], [19, 13, 1], [13, 8, 1.2]]) k.E(x, y, r, r, [R.cheese[0], R.cheese[0], R.cheese[0], R.cheese[1]]);
  },
  apple(k) { k.E(9, 13, 6.4, 7.4, R.red); k.E(14.5, 13, 6.4, 7.4, R.red); k.L(12, 7, 13, 3, R.wood[1]); k.E(16.5, 4.5, 3.4, 2, R.leaf); k.P(7, 10, R.red[3]); k.P(7, 11, R.red[3]); },
  pear(k) { k.E(11.5, 15, 7, 6.4, R.pear); k.E(11.5, 9, 3.6, 4.6, R.pear); k.L(12, 5, 13, 2, R.wood[1]); k.E(15.5, 3.5, 2.8, 1.6, R.leaf); },
  plum(k) { k.E(11.5, 13.5, 7.2, 8, R.plum); k.arc(20, 13, 10, 145, 215, R.plum[0]); k.L(12, 6, 14, 3, R.wood[1]); },
  potato(k) { k.E(11, 13, 9, 6.6, R.spud); k.E(15, 11, 6, 5, R.spud); for (const [x, y] of [[7, 12], [13, 15], [16, 10]]) { k.P(x, y, R.spud[0]); k.P(x + 1, y, R.spud[3]); } },
  carrot(k) { k.F([[13, 6], [19, 11], [3, 22]], R.orange[2]); k.F([[19, 11], [3, 22], [16, 12]], R.orange[1]); k.L(13, 7, 5, 20, R.orange[3]); for (const [x, y] of [[13, 11], [10, 15], [7, 18]]) k.L(x, y, x + 3, y + 1, R.orange[0]); k.E(17, 4, 2, 3.2, R.leaf); k.E(20.5, 7, 3, 2, R.leaf); k.E(20, 3.5, 2, 2, R.leaf); },
  cabbage(k) { k.E(11.5, 13, 9, 8.4, R.leaf); k.E(12, 11.5, 5.5, 5, [R.leaf[1], R.leaf[2], R.leaf[3], R.leaf[3]]); k.arc(12, 14, 7, 20, 160, R.leaf[0]); k.arc(6, 10, 7, -20, 80, R.leaf[0]); k.L(12, 20, 12, 12, R.leaf[3]); },
  onion(k) { k.E(11.5, 14, 8, 7, R.bulb); k.F([[8, 9], [15, 9], [12, 2]], R.bulb[2]); k.arc(18, 13, 10, 140, 215, R.bulb[0]); k.arc(5, 13, 10, -35, 40, R.bulb[0]); for (const x of [9, 12, 14]) k.L(x, 21, x - 1, 23, R.cloth[2]); },
  pumpkin(k) { k.E(6.5, 14, 4.8, 6.6, R.orange); k.E(16.5, 14, 4.8, 6.6, R.orange); k.E(11.5, 14, 5.4, 7.6, R.orange); k.L(11, 6, 13, 3, R.leaf[1]); k.L(12, 6, 14, 3, R.leaf[0]); k.E(15.5, 5.5, 2.6, 1.4, R.leaf); },
  turnip(k) { k.E(11.5, 14.5, 7.4, 6.4, R.white); k.E(11.5, 11, 6.4, 3.4, R.violet); k.L(11, 21, 12, 23, R.white[1]); k.E(8, 5, 2.4, 4, R.leaf); k.E(15, 5, 2.4, 4, R.leaf); k.L(11, 8, 11, 3, R.leaf[1]); },
  egg(k) { k.E(11.5, 13, 6.4, 8.4, R.egg); k.P(9, 8, R.egg[3]); k.P(9, 9, R.egg[3]); },
  preserves(k) {
    k.F([[5, 9], [19, 9], [20, 21], [4, 21]], R.red[1]); k.F([[14, 9], [19, 9], [20, 21], [14, 21]], R.red[0]);
    for (const [x, y] of [[7, 17], [11, 19], [16, 18], [9, 11], [15, 11]]) k.E(x, y, 1.6, 1.6, R.red); k.L(6, 10, 6, 20, R.red[3]);
    k.F([[7, 13], [17, 13], [17, 16], [7, 16]], R.cloth[3]); k.L(9, 14, 15, 14, R.cloth[1]);
    k.F([[4, 4], [20, 4], [21, 9], [3, 9]], R.cloth[2]); for (const x of [6, 10, 14, 18]) k.L(x, 4, x, 8, R.red[1]); k.L(5, 7, 19, 7, R.wood[1]);
  },
  ale(k) {
    k.F([[4, 8], [16, 8], [15, 21], [5, 21]], R.wood[2]); k.F([[12, 8], [16, 8], [15, 21], [12, 21]], R.wood[1]); for (const x of [7, 10, 13]) k.L(x, 8, x, 20, R.wood[0]); k.L(5, 9, 5, 19, R.wood[3]);
    for (const y of [11, 18]) { k.L(4, y, 16, y, R.steel[2]); k.L(4, y + 1, 16, y + 1, R.steel[0]); }
    k.arc(16, 14, 4.6, -80, 80, R.wood[2]); k.arc(16, 14, 3.6, -80, 80, R.wood[1]);
    k.E(7, 6.5, 3.4, 2.8, R.white); k.E(11, 5.5, 3.6, 3.2, R.white); k.E(14.5, 7, 2.8, 2.4, R.white); k.L(16, 8, 16, 11, R.white[2]);
  },
  javelin(k) {
    k.L(2, 21, 16, 7, R.wood[2]); k.L(3, 21, 17, 7, R.wood[1]);
    k.F([[22, 1], [21, 9], [16, 8]], R.steel[1]); k.F([[22, 1], [14, 3], [16, 8]], R.steel[2]); k.L(16, 7, 21, 2, R.steel[3]);
    k.L(13, 8, 16, 11, R.red[2]); k.L(12, 9, 15, 12, R.red[1]); k.L(11, 13, 9, 18, R.red[2]); k.L(2, 21, 4, 19, R.steel[1]);
  },
  ember_shard(k) { crystal(k, R.fire); k.E(11, 14, 2.4, 3.6, [R.fire[2], R.fire[3], R.fire[3], '#ffffff']); k.P(11, 9, R.fire[3]); k.P(5, 5, R.fire[2]); k.P(19, 6, R.fire[3]); k.P(20, 3, R.fire[1]); },
  frost_shard(k) {
    const sp = (x, y, tx, ty, w) => { k.F([[x - w, y], [tx, ty], [x, y]], R.ice[2]); k.F([[x, y], [tx, ty], [x + w, y]], R.ice[1]); k.L(x, y - 1, tx, ty, R.ice[3]); };
    sp(8, 19, 3, 8, 4); sp(16, 19, 21, 7, 4); sp(12, 20, 12, 1, 5); k.E(12, 20, 8, 2.4, R.ice); k.P(4, 4, R.ice[3]); k.P(20, 3, R.ice[3]);
  },
  storm_shard(k) { crystal(k, R.storm); k.F([[14, 4], [8, 13], [11, 13], [8, 21], [17, 10], [13, 10], [17, 4]], R.gold[3]); k.L(14, 5, 9, 12, '#ffffff'); },
  dash(k) {
    for (const [x, y, n] of [[1, 9, 7], [2, 14, 9], [5, 19, 7]]) { k.L(x, y, x + n, y - 3, R.cyan[1]); k.L(x + 3, y - 1, x + n, y - 3, R.cyan[3]); }
    blade(k, 9, 16, 21, 3); k.L(6, 13, 12, 19, R.gold[2]); k.L(7, 13, 12, 18, R.gold[3]); k.L(8, 17, 5, 21, R.wood[2]); k.L(9, 17, 6, 21, R.wood[1]); k.E(5, 21, 1.6, 1.6, R.gold);
  },
  whirl(k) {
    for (let i = 0; i < 2; i++) {
      const s = i * 180;
      for (let a = 0; a <= 150; a += 3) { const t = ((s + a) * Math.PI) / 180, w = 1 + Math.round((a / 150) * 2.4); for (let j = 0; j < w; j++) k.P(11.5 + Math.cos(t) * (10 - j), 11.5 + Math.sin(t) * (10 - j), a > 110 ? R.steel[3] : a > 55 ? R.cyan[2] : R.cyan[1]); }
    }
    blade(k, 8, 16, 16, 7); k.L(7, 13, 11, 17, R.gold[2]); k.L(8, 16, 6, 18, R.wood[2]); k.P(11.5, 11.5, R.steel[3]);
  },
  smash(k) {
    k.F([[1, 19], [8, 16], [12, 18], [16, 16], [23, 19], [23, 22], [1, 22]], R.spud[1]); k.L(1, 19, 8, 16, R.spud[3]); k.L(16, 16, 22, 19, R.spud[2]);
    for (const [a, b, c, d] of [[12, 18, 8, 22], [12, 18, 16, 22], [8, 20, 4, 21], [15, 20, 19, 21]]) k.L(a, b, c, d, R.fire[2]);
    k.L(12, 1, 12, 6, R.wood[2]); k.L(11, 1, 11, 6, R.wood[3]); k.L(10, 1, 13, 1, R.gold[2]); k.F([[7, 6], [17, 6], [18, 13], [6, 13]], R.steel[1]); k.F([[7, 6], [17, 6], [16, 8], [8, 8]], R.steel[2]); k.L(8, 7, 8, 12, R.steel[3]); k.L(6, 11, 18, 11, R.gold[2]); k.E(12, 9, 1.6, 1.6, R.red);
    for (const [x, y] of [[3, 13], [2, 9], [20, 14], [21, 9], [5, 16], [19, 17]]) k.E(x, y, 1.4, 1.4, R.spud);
  },
  throw(k) { ART.javelin(k); k.arc(4, 8, 9, 0, 70, R.cyan[2]); k.arc(4, 8, 6, 5, 65, R.cyan[1]); k.arc(17, 22, 6, 200, 265, R.cyan[3]); },
  elem_fire(k) {
    k.E(11.5, 15, 7.4, 6.8, R.fire); k.F([[5, 13], [8, 3], [11, 9], [14, 1], [18, 12]], R.fire[2]);
    k.E(11.5, 16.5, 4, 4.6, [R.fire[2], R.fire[3], R.fire[3], '#fffbe0']); k.F([[9, 15], [12, 8], [15, 15]], R.fire[3]); k.P(4, 6, R.fire[3]); k.P(20, 5, R.fire[2]);
  },
  elem_frost(k) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2, x = 11.5 + Math.cos(a) * 10, y = 11.5 + Math.sin(a) * 10, mx = 11.5 + Math.cos(a) * 6, my = 11.5 + Math.sin(a) * 6;
      k.L(11.5, 11.5, x, y, R.ice[2]); for (const s of [-0.7, 0.7]) k.L(mx, my, mx + Math.cos(a + s) * 3.6, my + Math.sin(a + s) * 3.6, R.ice[1]); k.P(x, y, R.ice[3]);
    }
    k.E(11.5, 11.5, 2.8, 2.8, R.ice);
  },
  elem_storm(k) { k.F([[15, 1], [5, 13], [10, 13], [6, 23], [19, 9], [13, 9], [19, 1]], R.gold[2]); k.L(15, 2, 7, 12, R.gold[3]); k.L(10, 14, 8, 20, R.gold[3]); k.arc(11.5, 12, 11, 200, 245, R.storm[2]); k.arc(11.5, 12, 11, 20, 65, R.storm[2]); },
  stance(k) {
    k.E(10, 5, 3, 3.2, R.egg); k.L(7, 3, 13, 3, R.wood[1]); k.L(8, 2, 12, 2, R.wood[2]);
    k.F([[6, 9], [14, 9], [13, 16], [7, 16]], R.red[1]); k.F([[6, 9], [10, 9], [10, 16], [7, 16]], R.red[2]); k.L(7, 14, 13, 14, R.gold[2]);
    k.L(8, 16, 5, 22, R.wood[1]); k.L(9, 16, 6, 22, R.wood[2]); k.L(12, 16, 15, 22, R.wood[1]); k.L(11, 16, 14, 22, R.wood[0]);
    k.L(13, 11, 16, 13, R.egg[1]); blade(k, 17, 12, 22, 2); k.L(15, 11, 19, 15, R.gold[3]);
  },
};
function crystal(k, r) {
  k.F([[12, 1], [5, 9], [9, 12]], r[2]); k.F([[12, 1], [9, 12], [15, 12]], r[3]); k.F([[12, 1], [15, 12], [19, 9]], r[1]);
  k.F([[5, 9], [9, 12], [12, 22]], r[1]); k.F([[9, 12], [15, 12], [12, 22]], r[2]); k.F([[15, 12], [19, 9], [12, 22]], r[0]);
}

const cache = {};
// name: id przedmiotu, umiejętności, 'elem_<żywioł>' albo 'stance'; null = brak własnego rysunku
export function richIcon(name) {
  if (!ART[name]) return null;
  if (!cache[name]) { const k = pad(); ART[name](k); cache[name] = k.canvas(); }
  return cache[name];
}
