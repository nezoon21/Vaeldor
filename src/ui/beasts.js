// Bestie towarzysze z prologu (kreator, zakładka Więź): sześć młodych bestii rysowanych z brył w siatce 32x26, twarzą w prawo.
// Każda część ma rampę 4 tonów; światło pada z lewej-góry, cieniowanie warstwowe (ostre pasma, bez gradientów), obrys ciemny.
// Dwa tryby: sylweta (we mgle) i pełny kolor. Oczy świecą osobno (EYES), żeby bestia patrzyła na gracza także w mgle.
export const BW = 34, BH = 28;                   // z marginesem 1 px na obrys
const R = (a) => a.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const E = (cx, cy, rx, ry, r, o) => ({ k: 'e', cx, cy, rx, ry, r, ...o });
const P = (pts, r, o) => ({ k: 'p', pts, r, ...o });
const X = (x, y, r, i = 2) => ({ k: 'x', x, y, r, i });   // pojedynczy piksel w rampie

export const BEASTS = {
  predator: {   // Iskrowilk: smukły wilk o stalowej sierści, na grzbiecie żar iskier
    eye: '#ff9a2a', eyes: [[26, 10]], out: '#161420',
    ramps: { b: R(['#262c3c', '#414c64', '#66789a', '#9fb2d0']), l: R(['#403f52', '#747a90', '#a6aebf', '#dde2ec']), a: R(['#8a2c0c', '#e0701a', '#ffb43a', '#fff2a8']) },
    parts: [
      P([[12, 18], [15, 18], [15, 25], [12, 25]], 'b', { far: 1 }), P([[16, 18], [19, 18], [19, 25], [16, 25]], 'b', { far: 1 }),
      P([[7, 16], [3, 11], [0, 13], [2, 17], [9, 20]], 'b'), E(1.6, 12.4, 1.4, 1.6, 'a'),
      E(14, 15.5, 8.5, 5, 'b'), E(14, 19, 6, 2, 'l'),
      P([[7, 18], [11, 18], [11, 25], [7, 25]], 'b'), P([[19, 18], [23, 18], [23, 25], [19, 25]], 'b'),
      E(21, 14.5, 4.5, 4.6, 'b'), E(24.5, 10, 5.2, 4.3, 'b'), E(28.8, 12.2, 3.4, 2.1, 'l'),
      P([[20, 8], [21, 1], [25, 6]], 'b'), P([[24, 6], [27, 0], [29, 7]], 'b'), P([[21.5, 7], [21.8, 3.6], [23.6, 6.2]], 'l'),
      X(31, 11, 'b', 0), X(10, 10, 'a', 2), X(13, 9, 'a', 3), X(16, 10, 'a', 2), X(19, 11, 'a', 1), X(4, 9, 'a', 3), X(2, 10, 'a', 2), X(21, 22, 'a', 1),
    ],
  },
  guardian: {   // Kamienny Niedźwiadek: przysadzisty, z płytami skały na grzbiecie
    eye: '#d8c060', eyes: [[26, 10]], out: '#1a1612',
    ramps: { f: R(['#3c2c1e', '#6a4c30', '#9a7448', '#c8a272']), s: R(['#2e2a28', '#54504a', '#807a70', '#aaa292']), a: R(['#22402a', '#3e7436', '#6ca844', '#aadc6c']), l: R(['#5a4430', '#8a6c48', '#b89468', '#e2c898']) },
    parts: [
      P([[9, 17], [13, 17], [13, 25], [9, 25]], 'f', { far: 1 }), P([[17, 17], [21, 17], [21, 25], [17, 25]], 'f', { far: 1 }),
      E(14.5, 14, 10, 7.5, 'f'), E(14, 19.5, 7, 2.5, 'l'),
      E(10, 9.2, 3.6, 2.4, 's'), E(15.2, 7.6, 3.8, 2.6, 's'), E(20, 8.8, 3.4, 2.4, 's'), X(9, 8, 'a', 2), X(15, 6, 'a', 3), X(17, 7, 'a', 1), X(21, 8, 'a', 2),
      P([[5, 16], [11, 16], [11, 25], [5, 25]], 'f'), P([[19, 16], [25, 16], [25, 25], [19, 25]], 'f'),
      X(7, 24, 's', 1), X(8, 24, 's', 1), X(21, 24, 's', 1), X(22, 24, 's', 1),
      E(25, 11, 5.4, 4.8, 'f'), E(22, 6.2, 2, 2, 'f'), E(28, 6.2, 2, 2, 'f'), E(29, 13.2, 3, 2.2, 'l'), X(31, 12, 'f', 0),
      E(25, 6.6, 3.6, 1.5, 's'), X(24, 6, 'a', 2),
    ],
  },
  scout: {   // Mgłosowa: sowa z mgły, wielkie oczy
    eye: '#7af0ff', eyes: [[13, 9], [14, 9], [19, 9], [20, 9]], out: '#141828',
    ramps: { b: R(['#262e4a', '#44567c', '#7890b8', '#b4c8e8']), f: R(['#56668a', '#98a8c8', '#cddaf0', '#f2f8ff']), a: R(['#7a5a1c', '#c09a2c', '#eecc58', '#fff0a8']), w: R(['#1e2640', '#344466', '#566a94', '#8aa0c8']) },
    parts: [
      P([[6, 12], [9, 11], [10, 22], [7, 24]], 'w'), P([[26, 12], [23, 11], [22, 22], [25, 24]], 'w'),
      E(16.5, 16, 7, 8.6, 'b'), E(16.5, 18.4, 3.8, 5.2, 'f'),
      E(9.4, 17, 3.2, 6, 'w'), E(23.6, 17, 3.2, 6, 'w'),
      E(16.5, 9, 8.2, 6.2, 'b'),
      P([[9, 7], [8, 0], [13, 5]], 'b'), P([[20, 5], [25, 0], [24, 7]], 'b'),
      E(13, 9, 3.4, 3.2, 'f'), E(20, 9, 3.4, 3.2, 'f'), P([[15.4, 10], [17.6, 10], [16.5, 13.6]], 'a'),
      X(13, 24, 'a', 1), X(14, 24, 'a', 1), X(19, 24, 'a', 1), X(20, 24, 'a', 1), X(12, 25, 'w', 1), X(21, 25, 'w', 1),
    ],
  },
  trickster: {   // Mglisty Lis: liliowy lis z puszystym ogonem o jasnej końcówce
    eye: '#ffd24a', eyes: [[26, 12]], out: '#1a1226',
    ramps: { b: R(['#2c1c3c', '#5a3a6c', '#8c62a0', '#c098d0']), l: R(['#58406c', '#9478a8', '#c8b4d8', '#f2eaf8']), d: R(['#14101c', '#241c34', '#38304c', '#52486c']) },
    parts: [
      P([[12, 19], [15, 19], [15, 25], [12, 25]], 'd', { far: 1 }), P([[17, 19], [20, 19], [20, 25], [17, 25]], 'd', { far: 1 }),
      E(6, 14, 5, 6.2, 'b'), P([[8, 14], [2, 21], [0, 17]], 'b'), E(2.7, 17.4, 2.5, 3.1, 'l'),
      E(14.5, 17, 7.6, 4.2, 'b'), E(14, 20, 5, 1.7, 'l'),
      P([[8, 20], [11, 20], [11, 25], [8, 25]], 'd'), P([[19, 20], [22, 20], [22, 25], [19, 25]], 'd'),
      E(21, 16, 4, 4, 'b'), E(24.5, 12, 4.8, 4, 'b'), E(28.6, 14, 3.6, 1.9, 'l'), X(31, 13, 'd', 1),
      P([[20, 10], [21, 2], [25, 8]], 'b'), P([[24, 8], [27, 1], [29, 9]], 'b'), P([[21.6, 8.6], [21.9, 4.6], [23.8, 7.8]], 'd'),
      X(25, 16, 'l', 3), X(24, 17, 'l', 3),
    ],
  },
  healer: {   // Źródlana Wydra: długa, ciepłobrązowa z wodnym odcieniem, nad łapami unosi się kropla
    eye: '#7ad8f0', eyes: [[27, 11]], out: '#10202a',
    ramps: { b: R(['#243238', '#3c5a60', '#5e8c90', '#8cc0b8']), l: R(['#58665c', '#92a088', '#c4cca8', '#ecf0d4']), a: R(['#14507a', '#3496c0', '#78d0e8', '#dcf8ff']) },
    parts: [
      P([[14, 20], [17, 20], [17, 25], [14, 25]], 'b', { far: 1 }), P([[20, 20], [23, 20], [23, 25], [20, 25]], 'b', { far: 1 }),
      P([[9, 16], [1, 20], [0, 24], [4, 24], [11, 21]], 'b'),
      E(14.5, 17.4, 10.5, 4.4, 'b'), E(14.5, 20.2, 8, 1.8, 'l'),
      P([[9, 20], [12, 20], [12, 25], [9, 25]], 'b'), P([[22, 19], [26, 19], [26, 25], [22, 25]], 'b'),
      E(23.5, 14.8, 4, 4.4, 'b'), E(26, 11.6, 4.6, 4.2, 'b'), E(29.4, 13.6, 2.7, 2, 'l'), X(31, 12, 'l', 0),
      E(22.6, 8, 1.6, 1.6, 'b'), E(28.2, 8.2, 1.4, 1.4, 'b'),
      E(26, 15.6, 2.6, 2, 'l'),
      X(28, 4, 'a', 3), X(28, 5, 'a', 2), X(27, 5, 'a', 2), X(29, 5, 'a', 2), X(28, 6, 'a', 1), X(6, 9, 'a', 2), X(6, 10, 'a', 1), X(12, 6, 'a', 3),
    ],
  },
  seeker: {   // Kryształowa Wiewiórka: wielki zakręcony ogon, w łapkach kryształ
    eye: '#ff9ae8', eyes: [[24, 9]], out: '#1c1024',
    ramps: { b: R(['#3a2236', '#6a3c4a', '#a0645c', '#d4a07c']), l: R(['#6a4a48', '#a47e68', '#d4b496', '#f4e4c8']), c: R(['#4a2a86', '#8458d0', '#c496f8', '#f6e4ff']) },
    parts: [
      E(8.5, 11.5, 5.8, 10, 'b'), E(11.5, 4, 3.6, 3.2, 'b'), E(5.6, 17, 3.2, 4, 'l'),
      E(15.5, 18, 6.6, 5.6, 'b'), E(17, 20, 3.8, 3.4, 'l'),
      P([[12, 21], [16, 21], [16, 25], [12, 25]], 'b'), P([[19, 21], [23, 21], [23, 25], [19, 25]], 'b'),
      E(22, 11, 4.4, 4, 'b'), E(26, 12.6, 2.6, 2, 'l'), X(28, 11, 'b', 0),
      P([[19, 8], [19.4, 2], [22.6, 7]], 'b'), P([[22, 7], [25, 2], [26, 9]], 'b'), X(19, 2, 'b', 0), X(25, 1, 'b', 0), X(19, 1, 'b', 3), X(25, 0, 'b', 3),
      E(21.6, 17.8, 2.2, 2, 'b'),
      P([[24, 18], [26.5, 14], [29, 18], [26.5, 23]], 'c'), X(26, 16, 'c', 3),
      X(5, 4, 'c', 2), X(4, 5, 'c', 3), X(4, 6, 'c', 1), X(2, 12, 'c', 2), X(2, 13, 'c', 3), X(3, 13, 'c', 1),
    ],
  },
};

const inPoly = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

function raster(def) {
  const g = new Array(BW * BH).fill(null);
  def.parts.forEach((p, pi) => {
    let cx, cy, hw, hh, hit;
    if (p.k === 'x') { const x = p.x + 1, y = p.y + 1; if (x >= 0 && x < BW && y >= 0 && y < BH) g[y * BW + x] = { r: p.r, i: p.i, part: pi, px: 1 }; return; }
    if (p.k === 'e') { cx = p.cx + 1; cy = p.cy + 1; hw = p.rx; hh = p.ry; hit = (x, y) => ((x - cx) / hw) ** 2 + ((y - cy) / hh) ** 2 <= 1; }
    else {
      const pts = p.pts.map(([x, y]) => [x + 1, y + 1]), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      cx = (Math.min(...xs) + Math.max(...xs)) / 2; cy = (Math.min(...ys) + Math.max(...ys)) / 2; hw = (Math.max(...xs) - Math.min(...xs)) / 2 || 1; hh = (Math.max(...ys) - Math.min(...ys)) / 2 || 1;
      hit = (x, y) => inPoly(pts, x, y);
    }
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      if (!hit(x + 0.5, y + 0.5)) continue;
      const u = (x + 0.5 - cx) / hw, v = (y + 0.5 - cy) / hh, r2 = Math.min(1, u * u + v * v);
      const s = -(0.55 * u + 0.85 * v) * 0.8 + 0.42 * (1 - r2) - 0.15;
      let i = s > 0.5 ? 3 : s > 0.08 ? 2 : s > -0.4 ? 1 : 0;
      if (p.far) i = Math.max(0, i - 1);
      g[y * BW + x] = { r: p.r, i, part: pi };
    }
  });
  return g;
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cache = {};
// Zwraca { full, sil, eyes:[[x,y]...], eyeCol, w, h } (kanwy BW x BH).
export function beastArt(id) {
  if (cache[id]) return cache[id];
  const def = BEASTS[id], g = raster(def), out = hex(def.out);
  const mk = () => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; return c; };
  const full = mk(), sil = mk(), fx = full.getContext('2d'), sx = sil.getContext('2d');
  const fi = fx.createImageData(BW, BH), si = sx.createImageData(BW, BH);
  const put = (im, i, c, a = 255) => { im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = a; };
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const i = y * BW + x, c = g[i];
    if (c) {
      put(fi, i, def.ramps[c.r][c.i]);
      put(si, i, c.i >= 3 ? [46, 46, 84] : c.i === 2 ? [34, 34, 66] : [24, 24, 50]);
    } else {
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < BW && yy < BH && g[yy * BW + xx]; });
      if (nb) { put(fi, i, out); put(si, i, [12, 10, 28]); }
    }
  }
  // wewnętrzny obrys: pixel części leżącej z tyłu, przy którym zaczyna się część z przodu o innej rampie, dostaje najciemniejszy ton
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const c = g[y * BW + x]; if (!c || c.px) continue;
    const front = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; const n = xx >= 0 && yy >= 0 && xx < BW && yy < BH ? g[yy * BW + xx] : null; return n && !n.px && n.part > c.part && n.r !== c.r; });
    if (front) { const k = (y * BW + x) * 4, d = def.ramps[c.r][0]; fi.data[k] = d[0]; fi.data[k + 1] = d[1]; fi.data[k + 2] = d[2]; }
  }
  fx.putImageData(fi, 0, 0); sx.putImageData(si, 0, 0);
  return (cache[id] = { full, sil, eyes: def.eyes.map(([x, y]) => [x + 1, y + 1]), eyeCol: def.eye, w: BW, h: BH });
}
