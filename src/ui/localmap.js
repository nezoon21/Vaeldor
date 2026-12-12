// Karta „Okolica”: ilustrowana mapa bieżącej lokacji GENEROWANA Z DANYCH MAPY (data/maps/<id>.json + manifest).
// Styl „Kronika”: pergamin z tuszem w duchu drzeworytu z Kroniki Norymberskiej (domy z przodu, strome czerwone dachy, mur z blankami, wieże).
// Zmiana mapy (nowy budynek, płot, mur) sama trafia na kartę. Rysujemy w pikselach świata (16 px = kafel), skala 1:1.
const T = 16;

function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const rnd = (a, b = 0, s = 0) => hash(Math.floor(a), Math.floor(b), s);

// ---------------------------------------------------------------- analiza danych mapy
import { WALLS, CORNERS, GATES } from '../world/gates.js';
const BUILD = new Set(['tavern', 'house', 'smithy', 'shop', 'farmhouse', 'guardhouse']);
const isTree = (s) => /^(oak|pine|birch|tree)/.test(s);
const isWall = (s) => /^(fence_|pal_)/.test(s);

export function analyze(mj, spr) {
  const W = mj.w, H = mj.h;
  const a = { W, H, builds: [], trees: [], fences: [], pal: [], props: [], pens: [], path: [], decor: mj.decor || [], areas: [], gates: [], labels: [] };
  for (let y = 0; y < H; y++) { a.path.push([]); for (let x = 0; x < W; x++) a.path[y].push(mj.legend[mj.ground[y][x]] === 'path'); }
  const wall = Array.from({ length: H }, () => new Array(W).fill(false));
  const mark = (o, b) => {
    const cx = o.at[0] + (b ? b[0] + b[2] / 2 : 0), cy = o.at[1] + (b ? b[1] + b[3] / 2 : -2);
    const tx = Math.floor(cx / T), ty = Math.floor(cy / T);
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) wall[ty][tx] = true;
  };
  for (const o of mj.objects) {
    const sp = o.sprite, s = spr[sp], b = s && s.base;
    const e = { sp, x: o.at[0], y: o.at[1], b: b || [-4, -3, 8, 3], name: o.name };
    if (BUILD.has(sp)) a.builds.push(e);
    else if (isTree(sp)) a.trees.push(e);
    else if (/^fence_/.test(sp)) { a.fences.push(e); mark(o, b); }
    else if (/^pal_/.test(sp)) { a.pal.push(e); if (sp !== 'pal_beam' && sp !== 'pal_tower') mark(o, b); }
    else if (/^pen_(coop|sty|stable)/.test(sp)) a.pens.push(e);
    else a.props.push(e);
  }
  // bramki w płotach (przerwa do 3 kafelków) nie otwierają zagrody przy wykrywaniu pól
  const rows = {};
  for (const f of a.fences) if (f.sp === 'fence_h') (rows[f.y] = rows[f.y] || []).push(f.x);
  for (const [y, xs] of Object.entries(rows)) {
    xs.sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > T && xs[i] - xs[i - 1] <= 3 * T) for (let x = xs[i - 1] + T; x < xs[i]; x += T) mark({ at: [x, Number(y)] }, a.fences[0].b);
  }
  // zamknięte zagrody/pola: obszary, do których nie da się dojść z krawędzi mapy bez przejścia przez płot lub mur
  const seen = Array.from({ length: H }, () => new Array(W).fill(0));
  const q = [];
  const push = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H && !seen[y][x] && !wall[y][x]) { seen[y][x] = 1; q.push([x, y]); } };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (q.length) { const [x, y] = q.pop(); push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (seen[y][x] || wall[y][x]) continue;
    const tiles = [], st = [[x, y]];
    seen[y][x] = 2;
    while (st.length) {
      const [cx, cy] = st.pop(); tiles.push([cx, cy]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[ny][nx] && !wall[ny][nx]) { seen[ny][nx] = 2; st.push([nx, ny]); }
      }
    }
    if (tiles.length > 2 && tiles.length <= 420) {
      const hasPen = a.pens.some((p) => tiles.some(([tx, ty]) => Math.floor(p.x / T) === tx && Math.floor((p.y - 4) / T) === ty));
      a.areas.push({ tiles, kind: hasPen ? 'pen' : 'field' });
    }
  }
  for (const p of a.pal) if (p.sp === 'pal_postL') a.gates.push(p);
  return a;
}

// ---------------------------------------------------------------- narzędzia rysowania
function blob(c, x, y, r, n, seed, wob = 0.18) {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const ang = (i / n) * Math.PI * 2, rr = r * (1 + (rnd(x + i, y, seed) - 0.5) * 2 * wob);
    const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
}
function wobLine(c, x1, y1, x2, y2, seed, amp = 1.2) {
  const mx = (x1 + x2) / 2 + (rnd(x1, y1, seed) - 0.5) * amp * 2, my = (y1 + y2) / 2 + (rnd(x2, y2, seed + 1) - 0.5) * amp * 2;
  c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function newCv(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }

const BCOL = {
  tavern:     { roof: '#8a3a30', wall: '#c9b48a', trim: '#4a2418' },
  house:      { roof: '#6a4a36', wall: '#bba684', trim: '#3a2a1c' },
  smithy:     { roof: '#4d5a70', wall: '#8c8f94', trim: '#252a36' },
  shop:       { roof: '#9a5a2e', wall: '#cdb78c', trim: '#4a2c16' },
  farmhouse:  { roof: '#b99a48', wall: '#d2bf92', trim: '#5a4420' },
  guardhouse: { roof: '#56606c', wall: '#9aa0a6', trim: '#262c34' },
};

// ================================================================= STYL: KRONIKA (pergamin z tuszem)
const INK = '#33200f', WASH = { grass: '#cbb67c', path: '#dcc08a' };
const C = {
  base(c, a) {
    const WW = a.W * T, HH = a.H * T;
    c.fillStyle = '#d9c391'; c.fillRect(0, 0, WW, HH);
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(150,110,50,.05)' : 'rgba(255,240,190,.07)'; blob(c, rnd(i, 1, 6) * WW, rnd(i, 2, 6) * HH, 20 + rnd(i, 3, 6) * 70, 14, i, 0.4); c.fill(); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(120,80,30,.10)'; c.lineWidth = 2; c.beginPath(); c.arc(rnd(i, 4, 8) * WW, rnd(i, 5, 8) * HH, 20 + rnd(i, 6, 8) * 40, 0, 7); c.stroke(); }
    // źdźbła trawy tuszem
    c.strokeStyle = 'rgba(90,100,40,.55)'; c.lineWidth = 1;
    for (let i = 0; i < a.W * a.H * 0.7; i++) {
      const x = rnd(i, 9, 21) * WW, y = rnd(i, 8, 21) * HH, tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (a.path[Math.min(a.H - 1, ty)][Math.min(a.W - 1, tx)]) continue;
      c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x, y - 3); c.lineTo(x + 2, y); c.moveTo(x, y); c.lineTo(x, y - 2); c.stroke();
    }
    // drogi: lawowanie + przerywany rant
    const rects = new Path2D();
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) if (a.path[y][x]) rects.rect(x * T, y * T, T, T);
    c.fillStyle = '#e2c892'; c.fill(rects);
    c.strokeStyle = INK; c.lineWidth = 1.3; c.setLineDash([5, 3]);
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) {
      if (!a.path[y][x]) continue;
      const P = (xx, yy) => (xx < 0 || yy < 0 || xx >= a.W || yy >= a.H) ? true : a.path[yy][xx];
      if (!P(x, y - 1)) wobLine(c, x * T, y * T, x * T + T, y * T, x + y * 3);
      if (!P(x, y + 1)) wobLine(c, x * T, y * T + T, x * T + T, y * T + T, x + y * 5);
      if (!P(x - 1, y)) wobLine(c, x * T, y * T, x * T, y * T + T, x * 2 + y);
      if (!P(x + 1, y)) wobLine(c, x * T + T, y * T, x * T + T, y * T + T, x * 7 + y);
    }
    c.setLineDash([]);
    c.fillStyle = 'rgba(110,80,40,.55)';
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) if (a.path[y][x] && rnd(x, y, 3) > 0.55) c.fillRect(x * T + rnd(x, y, 4) * 12, y * T + rnd(x, y, 5) * 12, 1.5, 1.5);
    // pola: grządki z warzywami i zbożem, strach na wróble; zagrody: wydeptana ziemia i słoma
    const fields = a.areas.filter((ar) => ar.kind === 'field');
    const big = fields.reduce((m, ar) => (ar.tiles.length > (m ? m.tiles.length : 30) ? ar : m), null);
    for (const ar of a.areas) {
      const set = new Set(ar.tiles.map(([x, y]) => `${x},${y}`)), has = (x, y) => set.has(`${x},${y}`);
      if (ar.kind === 'pen') {
        c.fillStyle = 'rgba(150,105,55,.34)';
        for (const [tx, ty] of ar.tiles) c.fillRect(tx * T, ty * T, T, T);
        c.strokeStyle = 'rgba(150,110,30,.85)'; c.lineWidth = 1;
        for (const [tx, ty] of ar.tiles) for (let k = 0; k < 2; k++) { const x = tx * T + rnd(tx, ty, 70 + k) * 12, y = ty * T + 3 + rnd(tx, ty, 80 + k) * 11; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y - 2 + k * 3); c.stroke(); }
        continue;
      }
      c.fillStyle = 'rgba(120,140,60,.24)';
      for (const [tx, ty] of ar.tiles) c.fillRect(tx * T, ty * T, T, T);
      const y0 = Math.min(...ar.tiles.map((t) => t[1]));
      for (const [tx, ty] of ar.tiles) {
        const x = tx * T, y = ty * T, row = ty - y0, l = has(tx - 1, ty), r = has(tx + 1, ty);
        if (!l || !r) continue;                                   // miedza przy płocie
        c.fillStyle = '#b08a52'; c.fillRect(x, y + 4, T, 9);
        c.fillStyle = 'rgba(70,45,20,.75)'; c.fillRect(x, y + 4, T, 1.2); c.fillRect(x, y + 12, T, 1.6);
        c.fillStyle = 'rgba(240,215,160,.5)'; c.fillRect(x, y + 6, T, 1);
        const crop = Math.floor(row / 1) % 4;
        for (const px of [x + 4, x + 12]) {
          const py = y + 9;
          c.lineWidth = 0.9; c.strokeStyle = INK;
          if (crop === 0) { c.fillStyle = '#8fae54'; c.beginPath(); c.arc(px, py - 1, 3.2, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(px, py - 1, 1.3, 2.5, 6); c.stroke(); }
          else if (crop === 1) { c.strokeStyle = '#8a6418'; for (const d of [-2, 1]) { c.beginPath(); c.moveTo(px + d, py + 2); c.lineTo(px + d + 1, py - 6); c.stroke(); c.fillStyle = '#e8c04c'; c.fillRect(px + d, py - 8, 2.4, 4); } }
          else if (crop === 2) { c.strokeStyle = '#4e6a28'; for (const d of [-3, 0, 3]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + d, py - 6); c.stroke(); } c.fillStyle = '#c8682a'; c.fillRect(px - 1.2, py - 0.5, 2.4, 2.6); }
          else { c.fillStyle = '#d88a2c'; c.beginPath(); c.ellipse(px, py, 3.6, 2.8, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(px, py - 2.8); c.lineTo(px + 1.5, py - 5); c.stroke(); }
        }
      }
    }
    if (big) {                                                    // strach na wróble pośrodku największego pola
      const x = big.tiles.reduce((n, t) => n + t[0], 0) / big.tiles.length * T + 8, y = big.tiles.reduce((n, t) => n + t[1], 0) / big.tiles.length * T + 18;
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 20); c.moveTo(x - 9, y - 14); c.lineTo(x + 9, y - 14); c.stroke();
      c.lineWidth = 1.2; c.fillStyle = '#a5432f'; c.beginPath(); c.moveTo(x - 6, y - 16); c.lineTo(x + 6, y - 16); c.lineTo(x + 4, y - 6); c.lineTo(x - 4, y - 6); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#eadbb0'; c.beginPath(); c.arc(x, y - 20, 3.6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#b99a48'; c.beginPath(); c.moveTo(x - 7, y - 22); c.lineTo(x + 7, y - 22); c.lineTo(x, y - 29); c.closePath(); c.fill(); c.stroke();
    }
  },
  land(c, mj) {
    for (let y = 0; y < mj.h; y++) for (let x = 0; x < mj.w; x++) {
      const k = mj.legend[mj.ground[y][x]], px = x * T, py = y * T;
      if (k === 'water' || k === 'bridge') {
        c.fillStyle = '#8fb4bc'; c.fillRect(px, py, T, T); c.strokeStyle = 'rgba(40,80,100,.7)'; c.lineWidth = 1; c.beginPath(); c.arc(px + 8, py + 6, 4, 0.3, 2.8); c.stroke();
        if (k === 'bridge') { c.fillStyle = '#c49a5c'; c.fillRect(px, py, T, T); c.strokeStyle = INK; for (let i = 0; i <= T; i += 5) { c.beginPath(); c.moveTo(px + i, py); c.lineTo(px + i, py + T); c.stroke(); } }
      } else if (k && k.startsWith('field_')) {
        c.fillStyle = { field_wheat: '#dcc070', field_greens: '#a8b868', field_pumpkin: '#cc9a58' }[k]; c.fillRect(px, py, T, T);
        c.strokeStyle = 'rgba(70,45,20,.6)'; c.lineWidth = 1; for (let i = 3; i < T; i += 6) { c.beginPath(); c.moveTo(px + i, py); c.lineTo(px + i, py + T); c.stroke(); }
      }
    }
  },
  rampart(c, w) {
    const [x, y, wd, h] = w.axis === 'x' ? [w.from, w.line - 7, w.to - w.from, 14] : [w.line - 7, w.from, 14, w.to - w.from];
    c.fillStyle = '#b8a888'; c.fillRect(x, y, wd, h); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(x, y, wd, h);
    c.lineWidth = 1; if (w.axis === 'x') for (let i = 6; i < wd; i += 9) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); } else for (let i = 6; i < h; i += 9) { c.beginPath(); c.moveTo(x, y + i); c.lineTo(x + wd, y + i); c.stroke(); }
  },
  turret(c, x, y) {
    c.fillStyle = '#d2c298'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(x - 12, y - 16, 24, 26); c.strokeRect(x - 12, y - 16, 24, 26);
    c.fillStyle = '#b4503a'; c.beginPath(); c.moveTo(x - 14, y - 16); c.lineTo(x, y - 36); c.lineTo(x + 14, y - 16); c.closePath(); c.fill(); c.stroke();
  },
  tree(c, e) {
    const k = e.sp[0], x = e.x, y = e.y;
    c.strokeStyle = 'rgba(70,45,20,.45)'; c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + 4 + i * 3, y - 1); c.lineTo(x + 1 + i * 3, y + 4); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 1.6; c.lineJoin = 'round';
    if (k === 'p') {
      for (let i = 0; i < 3; i++) {
        const ty = y - 8 - i * 9, hw = 11 - i * 2.5;
        c.fillStyle = i % 2 ? '#7f9a58' : '#6e8c4e';
        c.beginPath(); c.moveTo(x, ty - 11); c.lineTo(x + hw, ty); c.lineTo(x - hw, ty); c.closePath(); c.fill(); c.stroke();
      }
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 6); c.stroke();
    } else {
      const r = k === 'o' ? 14 : 11, cy = y - r - 5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 6); c.stroke();
      c.fillStyle = k === 'o' ? '#8fa65e' : '#b2c070';
      c.beginPath();
      const n = 7; for (let i = 0; i < n; i++) { const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2; c.arc(x + Math.cos((a1 + a2) / 2) * r * 0.62, cy + Math.sin((a1 + a2) / 2) * r * 0.62, r * 0.5, a1 - 1.5, a2 + 1.5); }
      c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(51,32,15,.55)'; c.lineWidth = 1; c.beginPath(); c.arc(x - 2, cy - 1, r * 0.35, 3.4, 5.6); c.stroke();
      if (k === 'b') { c.strokeStyle = INK; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 4 + i * 4, y - 3); c.lineTo(x - 4 + i * 4, y - 6); c.stroke(); } }
    }
  },
  fence(c, e) {                                                    // słupki i dwie żerdzie, jak w grze
    const v = e.sp === 'fence_v', x = e.x, y = e.y;
    const rail = (x1, y1, x2, y2) => { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = '#c49a5c'; c.lineWidth = 1.2; c.stroke(); };
    const post = (px, py) => { c.fillStyle = '#a8763e'; c.fillRect(px - 2, py - 9, 4, 9); c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(px - 2, py - 9, 4, 9); c.fillStyle = '#e0c088'; c.fillRect(px - 1.4, py - 8.4, 2.8, 1.6); };
    if (v) { rail(x - 1, y - 20, x - 1, y - 4); post(x, y - 8); post(x, y); }
    else { rail(x - 8, y - 6, x + 8, y - 6); rail(x - 8, y - 2.5, x + 8, y - 2.5); post(x - 7, y); post(x + 8, y); }
  },
  pen(c, e) {                                                      // kurnik, chlew, obora
    const x = e.x, y = e.y, kind = e.sp.slice(4);
    const box = (bx, by, w, h, fill) => { c.fillStyle = fill; c.fillRect(bx, by, w, h); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(bx, by, w, h); };
    const roof = (w, top, h, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x - w / 2 - 3, top + 1); c.lineTo(x - w / 2 + 6, top - h); c.lineTo(x + w / 2 - 6, top - h); c.lineTo(x + w / 2 + 3, top + 1); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); c.lineWidth = 0.8; for (let i = -w / 2 + 6; i < w / 2 - 2; i += 6) { c.beginPath(); c.moveTo(x + i, top - h + 1); c.lineTo(x + i - 2, top); c.stroke(); } };
    const dot = (px, py, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); };
    c.fillStyle = 'rgba(51,32,15,.25)'; c.beginPath(); c.ellipse(x + 3, y + 1, kind === 'stable' ? 30 : 20, 4, 0, 0, 7); c.fill();
    if (kind === 'coop') {
      c.strokeStyle = INK; c.lineWidth = 1.6; for (const d of [-9, 9]) { c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + d, y - 6); c.stroke(); }
      box(x - 12, y - 19, 24, 13, '#e3cc96'); roof(24, y - 19, 11, '#b4503a');
      c.fillStyle = INK; c.beginPath(); c.arc(x - 3, y - 11, 4, Math.PI, 0); c.fill(); c.fillRect(x - 7, y - 11, 8, 5);
      c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 5, y - 6); c.lineTo(x - 12, y + 1); c.moveTo(x, y - 6); c.lineTo(x - 7, y + 1); c.stroke();
      for (const [hx, hy] of [[16, -3], [23, 1]]) { dot(x + hx, y + hy, 3.2, '#f4ecd4'); dot(x + hx + 2.6, y + hy - 3, 1.8, '#f4ecd4'); c.fillStyle = '#a5432f'; c.fillRect(x + hx + 2, y + hy - 6, 2, 2); c.fillStyle = '#d88a2c'; c.fillRect(x + hx + 4.2, y + hy - 3, 2, 1.4); }
    } else if (kind === 'sty') {
      box(x - 18, y - 13, 36, 13, '#c9b080'); roof(36, y - 13, 10, '#8a6a3a');
      box(x - 12, y - 9, 12, 9, '#3a2614');
      dot(x + 9, y - 3, 6, '#e0a890'); dot(x + 15, y - 5, 4, '#e0a890'); dot(x + 18, y - 4.5, 1.7, '#c47c68'); c.fillStyle = INK; c.fillRect(x + 14.5, y - 7, 1.4, 1.4);
      c.strokeStyle = INK; c.beginPath(); c.moveTo(x + 13, y - 9); c.lineTo(x + 12, y - 12); c.lineTo(x + 16, y - 9); c.stroke();
    } else {
      box(x - 26, y - 24, 52, 24, '#b46a48'); c.strokeStyle = 'rgba(51,32,15,.5)'; c.lineWidth = 1; for (let i = -20; i < 26; i += 6) { c.beginPath(); c.moveTo(x + i, y - 24); c.lineTo(x + i, y); c.stroke(); }
      roof(52, y - 24, 18, '#6e4a2a');
      box(x - 10, y - 17, 20, 17, '#e3cc96'); c.beginPath(); c.moveTo(x - 10, y - 17); c.lineTo(x, y); c.lineTo(x + 10, y - 17); c.moveTo(x - 10, y); c.lineTo(x, y - 17); c.lineTo(x + 10, y); c.moveTo(x, y - 17); c.lineTo(x, y); c.stroke();
      box(x - 4, y - 37, 8, 7, '#e8c04c');
    }
  },
  pal(c, e) {
    const sp = e.sp, x = e.x, y = e.y;
    const seg = (px, py, w, h) => { c.fillStyle = '#b8a888'; c.fillRect(px, py, w, h); c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(px, py, w, h); c.strokeStyle = 'rgba(51,32,15,.5)'; c.lineWidth = 1; if (w > h) for (let i = 4; i < w; i += 4) { c.beginPath(); c.moveTo(px + i, py); c.lineTo(px + i, py + h); c.stroke(); } else for (let i = 4; i < h; i += 4) { c.beginPath(); c.moveTo(px, py + i); c.lineTo(px + w, py + i); c.stroke(); } };
    if (sp === 'pal_front') { seg(x - 8, y - 12, 16, 11); c.fillStyle = '#e0d2a8'; for (const mx of [-8, -1]) { c.fillRect(x + mx, y - 16, 6, 4); c.strokeRect(x + mx, y - 16, 6, 4); } }
    else if (/pal_side/.test(sp)) seg(x - 3, y - 16, 6, 16);
    else if (sp === 'pal_end') seg(x - 6, y - 8, 12, 8);
    else if (/pal_post/.test(sp)) { c.fillStyle = '#e9d6a6'; c.fillRect(x - 6, y - 12, 12, 12); c.strokeStyle = INK; c.lineWidth = 1.8; c.strokeRect(x - 6, y - 12, 12, 12); c.beginPath(); c.moveTo(x - 6, y - 12); c.lineTo(x + 6, y); c.moveTo(x + 6, y - 12); c.lineTo(x - 6, y); c.stroke(); }
    else if (sp === 'pal_tower') {
      const cx = x, yb = y; // wieża w rzucie z przodu: kamienny trzon, blanki, stożkowy czerwony dach
      c.strokeStyle = 'rgba(51,32,15,.55)'; c.lineWidth = 1; for (let i = 0; i < 18; i += 4) { c.beginPath(); c.moveTo(cx + 12 + i, yb); c.lineTo(cx + 8 + i, yb + 5); c.stroke(); }
      c.fillStyle = '#d2c298'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(cx - 12, yb - 44, 24, 44); c.strokeRect(cx - 12, yb - 44, 24, 44);
      c.fillStyle = 'rgba(51,32,15,.28)'; for (let r = 0; r < 44; r += 6) for (let k = (r / 6) % 2 ? 0 : 6; k < 24; k += 12) c.fillRect(cx - 12 + k, yb - 44 + r, 6, 1);
      c.fillStyle = INK; c.fillRect(cx - 2, yb - 32, 4, 9); c.fillRect(cx - 2, yb - 14, 4, 9);
      c.fillStyle = '#d2c298'; c.fillRect(cx - 15, yb - 50, 30, 7); c.strokeRect(cx - 15, yb - 50, 30, 7);
      for (let i = 0; i < 4; i++) { c.fillRect(cx - 15 + i * 8.5, yb - 56, 5, 6); c.strokeRect(cx - 15 + i * 8.5, yb - 56, 5, 6); }
      c.beginPath(); c.moveTo(cx - 12, yb - 56); c.lineTo(cx, yb - 82); c.lineTo(cx + 12, yb - 56); c.closePath(); c.fillStyle = '#b4503a'; c.fill(); c.stroke();
      c.strokeStyle = 'rgba(51,32,15,.6)'; c.lineWidth = 1; for (let i = -9; i <= 9; i += 4) { c.beginPath(); c.moveTo(cx + i, yb - 57); c.lineTo(cx + i * 0.2, yb - 80); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx, yb - 82); c.lineTo(cx, yb - 92); c.stroke(); c.fillStyle = '#a5432f'; c.beginPath(); c.moveTo(cx, yb - 92); c.lineTo(cx + 8, yb - 89); c.lineTo(cx, yb - 86); c.fill();
    }
  },
  prop(c, e) {
    const sp = e.sp, x = e.x, y = e.y;
    c.strokeStyle = INK; c.lineWidth = 1.6; c.lineJoin = 'round';
    if (sp === 'well') {
      c.fillStyle = '#c4d2d6'; c.beginPath(); c.arc(x, y - 8, 9, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#7ea2b4'; c.beginPath(); c.arc(x, y - 8, 5, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 12, y - 8); c.lineTo(x + 12, y - 8); c.stroke();
    } else if (sp === 'lamp' || sp === 'pa_torch') {
      c.fillStyle = '#e0a830'; c.beginPath(); c.arc(x, y - 6, 2.4, 0, 7); c.fill(); c.lineWidth = 1; c.stroke();
      for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(an) * 4, y - 6 + Math.sin(an) * 4); c.lineTo(x + Math.cos(an) * 6.5, y - 6 + Math.sin(an) * 6.5); c.stroke(); }
    } else if (sp === 'signpost') {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 14); c.stroke(); c.fillStyle = '#e9d6a6'; c.beginPath(); c.moveTo(x - 7, y - 14); c.lineTo(x + 6, y - 14); c.lineTo(x + 10, y - 11); c.lineTo(x + 6, y - 8); c.lineTo(x - 7, y - 8); c.closePath(); c.fill(); c.lineWidth = 1.2; c.stroke();
    } else if (sp === 'cart') {
      c.fillStyle = '#d6bc80'; c.fillRect(x - 12, y - 14, 24, 11); c.strokeRect(x - 12, y - 14, 24, 11);
      for (const wx of [-8, 8]) { c.beginPath(); c.arc(x + wx, y - 3, 3.5, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(x + 12, y - 9); c.lineTo(x + 22, y - 9); c.stroke();
    } else if (/^rock/.test(sp)) {
      c.fillStyle = '#b4ac98'; blob(c, x, y - 4, 5, 7, x, 0.2); c.fill(); c.lineWidth = 1.2; c.stroke();
    } else if (/^bush/.test(sp)) {
      c.fillStyle = '#9aae64'; c.beginPath(); c.arc(x - 3, y - 6, 4, Math.PI, 0); c.arc(x + 3, y - 6, 4, Math.PI, 0); c.lineTo(x + 7, y - 2); c.lineTo(x - 7, y - 2); c.closePath(); c.fill(); c.lineWidth = 1.2; c.stroke();
    } else if (/^pen_trough/.test(sp)) { c.strokeRect(x - 8, y - 7, 16, 5); }
    else if (/^pen_bale/.test(sp)) { c.fillStyle = '#e0c474'; c.fillRect(x - 6, y - 9, 12, 8); c.lineWidth = 1.2; c.strokeRect(x - 6, y - 9, 12, 8); c.beginPath(); c.moveTo(x - 6, y - 5); c.lineTo(x + 6, y - 5); c.stroke(); }
    else if (/^log/.test(sp)) { c.fillStyle = '#b89a62'; c.fillRect(x - 12, y - 8, 24, 6); c.lineWidth = 1.2; c.strokeRect(x - 12, y - 8, 24, 6); }
    else if (/^(sack|pa_|barrel)/.test(sp)) { c.fillStyle = '#c9a868'; c.fillRect(x - 4, y - 8, 8, 7); c.lineWidth = 1; c.strokeRect(x - 4, y - 8, 8, 7); }
  },
  decor(c, d) {
    const x = d.at[0], y = d.at[1], s = d.sprite;
    if (/^flowers/.test(s)) { c.fillStyle = { r: '#b0443a', y: '#c89a28', b: '#4a6aa0', w: '#f4efe0' }[s[8]] || '#fff'; c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y - 2, 1.6, 0, 7); c.fill(); c.stroke(); }
  },
  // drzeworyt w stylu kronik: dom w rzucie z przodu, stromy czerwony dach z kreskowanym gontem, komin, okna, drzwi
  building(c, e) {
    const col = BCOL[e.sp], b = e.b, x0 = e.x + b[0], w = b[2], h = b[3], yb = e.y + b[1] + h; // yb = linia stóp
    const wallH = Math.round(h * 0.5), roofH = Math.round(h * 0.95), ytop = yb - wallH, ex = 5;
    c.strokeStyle = 'rgba(51,32,15,.55)'; c.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { c.beginPath(); c.moveTo(x0 + 8 + i, yb + 1); c.lineTo(x0 + 3 + i, yb + 6); c.stroke(); }
    // ściana
    c.fillStyle = '#eadbb0'; c.fillRect(x0, ytop, w, wallH); c.strokeStyle = INK; c.lineWidth = 1.8; c.strokeRect(x0, ytop, w, wallH);
    if (e.sp === 'tavern' || e.sp === 'house' || e.sp === 'farmhouse') { c.lineWidth = 1.1; for (let i = 14; i < w; i += 18) { c.beginPath(); c.moveTo(x0 + i, ytop); c.lineTo(x0 + i, yb); c.stroke(); } c.beginPath(); c.moveTo(x0, ytop + wallH * 0.45); c.lineTo(x0 + w, ytop + wallH * 0.45); c.stroke(); }
    if (e.sp === 'smithy' || e.sp === 'guardhouse') { c.fillStyle = 'rgba(51,32,15,.25)'; for (let r = 0; r < wallH; r += 6) for (let k = (r / 6) % 2 ? 0 : 5; k < w; k += 10) c.fillRect(x0 + k, ytop + r, 5, 1); }
    c.fillStyle = INK; c.fillRect(x0 + w / 2 - 4, yb - 13, 8, 13); c.beginPath(); c.arc(x0 + w / 2, yb - 13, 4, Math.PI, 0); c.fill();
    c.fillStyle = '#c89a28'; for (const fx of [0.2, 0.8, 0.36, 0.64]) { if (w < 100 && fx > 0.3 && fx < 0.7) continue; c.fillRect(x0 + w * fx - 3, ytop + 8, 6, 8); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x0 + w * fx - 3, ytop + 8, 6, 8); }
    // dach (trapez) z kreskowaniem
    const rt = w * 0.62, rx0 = x0 - ex, rx1 = x0 + w + ex, tx0 = x0 + (w - rt) / 2, tx1 = tx0 + rt, yt = ytop - roofH;
    if (e.sp === 'guardhouse') {
      c.fillStyle = '#c8bda0'; c.fillRect(x0 - 2, ytop - 12, w + 4, 12); c.strokeRect(x0 - 2, ytop - 12, w + 4, 12);
      for (let i = 0; i < w + 4; i += 10) { c.fillStyle = '#eadbb0'; c.fillRect(x0 - 2 + i, ytop - 18, 6, 6); c.strokeRect(x0 - 2 + i, ytop - 18, 6, 6); }
      c.strokeStyle = INK; c.beginPath(); c.moveTo(x0 + w - 8, ytop - 18); c.lineTo(x0 + w - 8, ytop - 38); c.stroke(); c.fillStyle = '#a5432f'; c.beginPath(); c.moveTo(x0 + w - 8, ytop - 38); c.lineTo(x0 + w + 4, ytop - 33); c.lineTo(x0 + w - 8, ytop - 28); c.fill(); c.stroke();
      return;
    }
    const shape = () => { c.beginPath(); c.moveTo(rx0, ytop + 2); c.lineTo(tx0, yt); c.lineTo(tx1, yt); c.lineTo(rx1, ytop + 2); c.closePath(); };
    shape(); c.fillStyle = col.roof; c.globalAlpha = 0.78; c.fill(); c.globalAlpha = 1;
    c.save(); shape(); c.clip();
    c.strokeStyle = 'rgba(51,32,15,.6)'; c.lineWidth = 1;
    for (let y = yt + 4; y < ytop + 2; y += 4) { c.beginPath(); c.moveTo(rx0, y); c.lineTo(rx1, y); c.stroke(); for (let x = rx0 + ((y / 4) % 2) * 3; x < rx1; x += 6) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 4); c.stroke(); } }
    c.fillStyle = 'rgba(255,240,200,.22)'; c.fillRect(rx0, yt, (rx1 - rx0) * 0.4, roofH + 4);
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 2.2; shape(); c.stroke();
    c.fillStyle = '#b8a888'; c.lineWidth = 1.6; const kx = x0 + w * 0.72; c.fillRect(kx, yt - 7, 7, 14); c.strokeRect(kx, yt - 7, 7, 14);
    if (e.sp === 'shop') { c.lineWidth = 1.2; for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f0e6c8' : '#a5432f'; c.fillRect(x0 + 3 + i * ((w - 6) / 8), ytop + 2, (w - 6) / 8, 7); c.strokeRect(x0 + 3 + i * ((w - 6) / 8), ytop + 2, (w - 6) / 8, 7); } }
    if (e.sp === 'tavern') { c.fillStyle = '#d8a040'; c.fillRect(x0 + w / 2 + 14, ytop + 12, 10, 8); c.lineWidth = 1.2; c.strokeRect(x0 + w / 2 + 14, ytop + 12, 10, 8); }
  },
  finish(c, a) {
    const WW = a.W * T, HH = a.H * T;
    const g = c.createRadialGradient(WW / 2, HH / 2, HH * 0.3, WW / 2, HH / 2, HH * 0.95);
    g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(90,50,14,.5)');
    c.fillStyle = g; c.fillRect(0, 0, WW, HH);
    c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(7, 7, WW - 14, HH - 14); c.lineWidth = 1.2; c.strokeRect(14, 14, WW - 28, HH - 28);
    for (const [x, y, sx, sy] of [[14, 14, 1, 1], [WW - 14, 14, -1, 1], [14, HH - 14, 1, -1], [WW - 14, HH - 14, -1, -1]]) {
      c.fillStyle = '#a5432f'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 * sx, y); c.lineTo(x, y + 16 * sy); c.closePath(); c.fill(); c.lineWidth = 1.5; c.stroke();
    }
    // róża wiatrów
    const x = WW - 72, y = HH - 72;
    c.save(); c.translate(x, y);
    c.strokeStyle = INK; c.lineWidth = 1.4; c.fillStyle = 'rgba(233,217,174,.8)'; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 0, 25, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) {
      c.save(); c.rotate(i * Math.PI / 4); const L = i % 2 ? 17 : 29;
      c.fillStyle = i === 0 ? '#a5432f' : i % 2 ? '#e9d9ae' : '#33200f';
      c.beginPath(); c.moveTo(0, -L); c.lineTo(4, 0); c.lineTo(-4, 0); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    c.fillStyle = INK; c.font = 'bold 13px Grenze, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', 0, -39);
    c.restore();
  },
  ink: '#2a1a0c', ink2: '#4a321a',
};

const STYLES = { chart: C };

// ---------------------------------------------------------------- budowa podkładu
export function renderBase(mj, spr, style) {
  const S = STYLES[style] || C;
  const a = analyze(mj, spr);
  const cv = newCv(a.W * T, a.H * T), c = cv.getContext('2d');
  S.base(c, a);
  const items = [];
  if (mj.id === 'hollowmere') {
    S.land(c, mj);
    for (const w of [...WALLS, ...GATES.flatMap((g) => [{ axis: g.axis, line: g.line, from: g.from - 32, to: g.from }, { axis: g.axis, line: g.line, from: g.to, to: g.to + 32 }])]) items.push([w.axis === 'x' ? w.line : w.from, () => S.rampart(c, w)]);
    for (const [x, y] of CORNERS) items.push([y + 1, () => S.turret(c, x, y)]);
  }
  for (const o of a.pal) items.push([o.y, () => S.pal(c, o)]);
  for (const o of a.fences) items.push([o.y, () => S.fence(c, o)]);
  for (const o of a.props) items.push([o.y, () => S.prop(c, o)]);
  for (const o of a.pens) items.push([o.y + 40, () => S.pen(c, o)]);        // przed murem, żeby zagrody nie ginęły
  for (const o of a.builds) items.push([o.y, () => S.building(c, o)]);
  for (const o of a.trees) items.push([o.y, () => S.tree(c, o)]);
  for (const d of a.decor) S.decor(c, d);
  items.sort((p, q) => p[0] - q[0]);
  for (const [, fn] of items) fn();
  S.finish(c, a);
  // etykiety: kolizje obliczane raz (prostokąty w pikselach świata)
  return { cv, a, ink: S.ink, ink2: S.ink2, style };
}

// ---------------------------------------------------------------- plakietki zamiast pełnych nazw
// Każde miejsce z nazwą dostaje małą plakietkę z ikoną (kufel, kowadło, waga...). Pełna nazwa: dymek po najechaniu i legenda,
// więc w dużych miastach nic na siebie nie nachodzi.
export function plaques(a, style) {
  const chart = style === 'chart', out = [];
  for (const e of a.builds) if (e.name) out.push({ key: e.name, kind: e.sp, x: e.x, y: (chart ? e.y - 1.45 * e.b[3] : e.y - e.b[3]) - 18 });
  for (const e of a.props) if (e.name && e.sp === 'well') out.push({ key: e.name, kind: 'well', x: e.x, y: e.y - 34 });
  return out;
}

export function drawIcon(c, kind, x, y, r, col) {
  c.save(); c.translate(x, y); c.scale(r / 10, r / 10);
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.8; c.lineJoin = 'round'; c.lineCap = 'round';
  switch (kind) {
    case 'tavern': // kufel z pianą
      c.fillRect(-5, -3, 9, 10); c.beginPath(); c.arc(-2, -4, 3, Math.PI, 0); c.arc(2, -4, 3, Math.PI, 0); c.fill();
      c.beginPath(); c.arc(5, 2, 3.5, -1.2, 1.2); c.stroke(); break;
    case 'smithy': // kowadło
      c.beginPath(); c.moveTo(-8, -4); c.lineTo(5, -4); c.lineTo(9, -6); c.lineTo(9, -2); c.lineTo(3, 0); c.lineTo(3, 3); c.lineTo(6, 7); c.lineTo(-6, 7); c.lineTo(-3, 3); c.lineTo(-3, 0); c.lineTo(-8, -1); c.closePath(); c.fill(); break;
    case 'shop': // waga
      c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 7); c.moveTo(-4, 7); c.lineTo(4, 7); c.moveTo(-8, -5); c.lineTo(8, -5); c.stroke();
      for (const sx of [-8, 8]) { c.beginPath(); c.moveTo(sx, -5); c.lineTo(sx - 3.5, 1); c.moveTo(sx, -5); c.lineTo(sx + 3.5, 1); c.stroke(); c.beginPath(); c.arc(sx, 1, 3.5, 0, Math.PI); c.fill(); } break;
    case 'farmhouse': // kłos
      c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -8); c.stroke();
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 3, -5 + k * 4.5, 1.9, 3.2, d * 0.7, 0, 7); c.fill(); }
      break;
    case 'guardhouse': // tarcza
      c.beginPath(); c.moveTo(-7, -8); c.lineTo(7, -8); c.lineTo(7, 0); c.quadraticCurveTo(7, 6, 0, 9); c.quadraticCurveTo(-7, 6, -7, 0); c.closePath(); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.fillRect(-1, -6, 2, 12); c.fillRect(-4.5, -2, 9, 2); break;
    case 'well': // kropla
      c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(8, 1, 0, 8); c.quadraticCurveTo(-8, 1, 0, -9); c.fill(); break;
    default: // dom
      c.beginPath(); c.moveTo(-9, -1); c.lineTo(0, -9); c.lineTo(9, -1); c.lineTo(6, -1); c.lineTo(6, 8); c.lineTo(-6, 8); c.lineTo(-6, -1); c.closePath(); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.fillRect(-2, 2, 4, 6);
  }
  c.restore();
}

export function drawPlaque(c, p, chart, hot) {
  const r = hot ? 22 : 19;
  c.save();
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(p.x + 2, p.y + 3, r, 0, 7); c.fill();
  c.fillStyle = chart ? '#ead9a8' : '#1d1612'; c.strokeStyle = chart ? '#33200f' : '#e0a838'; c.lineWidth = 3;
  c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill(); c.stroke();
  c.lineWidth = 1; c.strokeStyle = chart ? '#a5432f' : '#6a4a20'; c.beginPath(); c.arc(p.x, p.y, r - 3.5, 0, 7); c.stroke();
  c.fillStyle = chart ? '#33200f' : '#ffe296';
  // ikona rysowana na osobnej warstwie, bo część ikon wycina otwory
  const t = document.createElement('canvas'); t.width = t.height = 40;
  drawIcon(t.getContext('2d'), p.kind, 20, 20, 10, chart ? '#33200f' : '#ffe296');
  c.drawImage(t, p.x - r * 1.22, p.y - r * 1.22, r * 2.44, r * 2.44);
  c.restore();
}
