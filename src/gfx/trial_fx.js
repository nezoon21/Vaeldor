// 20 efektów „na próbę” (docs/ikony_kamieni.md). Rysowane w układzie klingi (od jelca B do czubka T) w klatce bohatera,
// więc trzymają się broni pod każdym kątem i w zamachu. Tylko pełne piksele (billboard odcina półprzezroczyste), mgiełki = dithering.
export const TRIAL = ['miod', 'wrzos', 'dmuchawiec', 'zniwa', 'deszcz', 'mgla', 'swiece', 'lancuch', 'runy', 'grzyby', 'pajeczyna', 'sol', 'piasek', 'wstegi', 'karty', 'kosci', 'gwiazdy', 'cien', 'krysztaly', 'dzwonki'];
export const TRIAL_COL = { miod: '#e8a828', wrzos: '#a878b8', dmuchawiec: '#e8e8dc', zniwa: '#d8b050', deszcz: '#80b0d8', mgla: '#a8c0b0', swiece: '#f0c060', lancuch: '#a8b4c4', runy: '#e09040', grzyby: '#80c8a8',
  pajeczyna: '#d0d4dc', sol: '#e8f0f0', piasek: '#d0a860', wstegi: '#b85048', karty: '#d8c490', kosci: '#d8ccb0', gwiazdy: '#a8b8f0', cien: '#6a5a8a', krysztaly: '#78c8c0', dzwonki: '#c8d0dc' };
export const isTrial = (k) => !!TRIAL_COL[k];

const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const O = '#140c14';
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const line = (c, x0, y0, x1, y1, col, w = 1) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) px(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col, w, w); };
// mały rysunek z mapy znaków z ciemnym obrysem, środek w (x, y)
function sprite(c, x, y, rows, pal, outline = true, flip = false) {
  const w = rows[0].length, h = rows.length, x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
  const at = (i, j) => pal[(rows[j] || '')[flip ? w - 1 - i : i]];
  if (outline) for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) px(c, x0 + i, y0 + j, O);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (at(i, j)) px(c, x0 + i, y0 + j, at(i, j));
}
// dithering: co drugi piksel w kole
function haze(c, x, y, r, col, sparse = 2) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && rnd((i + 31) * 17 + (j + 29) * 5 + sparse) < 1 / sparse) px(c, x + i, y + j, col);
}

// historia położeń klingi (cień, mgła, pajęcza nić, wstęgi ciągną się za ruchem)
let hist = [];
function past(t, A, delay) {
  if (!hist.length || t - hist[hist.length - 1].t > 0.3 || t < hist[hist.length - 1].t) hist = [];
  if (!hist.length || t > hist[hist.length - 1].t) hist.push({ t, A });
  while (hist.length > 1 && t - hist[0].t > 0.4) hist.shift();
  let best = hist[0];
  for (const e of hist) if (e.t <= t - delay) best = e;
  return best.A;
}

function axis(bx, by, tx, ty) {
  const len = Math.hypot(tx - bx, ty - by) || 1, ux = (tx - bx) / len, uy = (ty - by) / len;
  let nx = -uy, ny = ux; if (ny < 0) { nx = -nx; ny = -ny; }                       // normalna zawsze „w dół” ekranu
  return { bx, by, tx, ty, len, ux, uy, nx, ny, at: (u, v = 0) => [bx + ux * len * u + nx * v, by + uy * len * u + ny * v] };
}

const BEE = [['.ww..', 'yky..', 'ykyk.'], ['.....', 'ykyww', 'ykyk.']];
const MUSH = ['.cc.', 'cwcc', 'cccw', '.ss.', '.ss.'];
const RUNES = [['r.r', 'rrr', '.r.', '.r.', 'r.r'], ['rr.', 'r.r', 'rr.', 'r.r', 'r..'], ['.r.', 'r.r', '.r.', '.r.', 'rrr'], ['r..', 'rr.', 'r.r', 'rr.', 'r..']];
const BELL = ['.s.', 'shs', 'shss', 'sssss', '..d..'];
const BONE = [['b..b', 'bbbb', 'b..b'], ['.bb.', 'bkbb', 'bbkb', '.bb.']];
const PAGE = ['pppppp', 'pkkkpp', 'pppppp', 'pkkpkp', 'pppppp', 'pkkkpp', 'dddddd'];

const FX = {
  miod(c, A, t, L) {
    for (let i = 0; i < 2 + L; i++) {                                     // krople nabrzmiewają na ostrzu i spadają
      const k = t / 1.8 + rnd(i), ph = k % 1, u = 0.2 + rnd(i + Math.floor(k) * 7) * 0.7, [x, y] = A.at(u, 2);
      if (ph < 0.6) { const h = 1 + Math.round(ph * 6); px(c, x, y, '#c87c10', 2, h); px(c, x, y, '#f8d060', 1, h - 1); px(c, x - 0.5, y + h - 1, '#e8a828', 3, 2); }
      else { const f = (ph - 0.6) / 0.4; sprite(c, x + 0.5, y + 6 + f * f * 18, ['.a.', 'aha', '.a.'], { a: '#e8a828', h: '#fff0a0' }); }
    }
    for (let i = 0; i < L + 1; i++) {
      const a = t * (1.7 + i * 0.3) + i * 2.4, [mx, my] = A.at(0.55), x = mx + Math.cos(a) * (13 + i * 2), y = my + Math.sin(a * 1.6) * 9 - 3;
      sprite(c, x, y, BEE[Math.floor(t * 14 + i) % 2], { y: '#f0c030', k: '#2a1c10', w: '#e8f4ff' }, true, -Math.sin(a) > 0);
    }
  },
  wrzos(c, A, t, L) {
    for (let i = 0; i < 3 + L * 2; i++) {                                 // gałązki wrzosu wyrastają od jelca
      const u = 0.04 + i * (0.55 / (3 + L * 2)), side = i % 2 ? 1 : -1, sway = Math.sin(t * 1.4 + i) * 1.2;
      const [x, y] = A.at(u, side * 2), ex = x + A.nx * side * 6 + A.ux * 4 + sway, ey = y + A.ny * side * 6 + A.uy * 4;
      line(c, x, y, ex, ey, '#4a5a30');
      for (let k = 1; k <= 4; k++) { const f = k / 4; px(c, x + (ex - x) * f - 1, y + (ey - y) * f - 1, k % 2 ? '#a878b8' : '#7a4a90', 2, 2); }
      px(c, ex, ey - 1, '#e0b8e8');
    }
    for (let i = 0; i < 6 * L; i++) { const k = t / 2.6 + rnd(i + 3), ph = k % 1, [x, y] = A.at(rnd(i * 5 + Math.floor(k))); px(c, x + Math.sin(ph * 7 + i) * 4 + ph * 6, y + ph * 14 - 3, i % 2 ? '#c898d8' : '#8a589a'); }
  },
  dmuchawiec(c, A, t, L) {
    const [hx, hy] = A.at(0.02, 4);
    haze(c, hx, hy, 4, '#f4f4e8', 2); px(c, hx - 1, hy - 1, '#c8b878', 3, 3);
    for (let i = 0; i < 4 + L * 4; i++) {                                  // nasiona odrywają się i płyną w górę
      const k = t / 3 + rnd(i + 9), ph = k % 1, [sx, sy] = A.at(0.15 + rnd(i * 3 + Math.floor(k)) * 0.85);
      const x = sx + ph * (14 + rnd(i) * 10) + Math.sin(ph * 8 + i) * 2, y = sy - ph * (12 + rnd(i + 2) * 12);
      px(c, x - 1, y, '#f4f4e8', 3, 1); px(c, x, y - 1, '#f4f4e8', 1, 3); px(c, x, y + 2, '#a89868', 1, 2);
    }
  },
  zniwa(c, A, t, L) {
    for (let i = -1; i <= 1; i++) {                                       // snopek przy jelcu
      const [x, y] = A.at(0.02), ex = x + A.nx * (6 + i) + i * 4 + Math.sin(t * 1.5 + i) * 0.8, ey = y - 9 + Math.abs(i) * 2;
      line(c, x, y + 1, ex, ey, '#b08830');
      for (let k = 0; k < 4; k++) { px(c, ex - 1, ey + k * 2 - 4, '#e8c860'); px(c, ex + 1, ey + k * 2 - 3, '#c89838'); }
      px(c, ex, ey - 5, '#f8e090', 1, 2);
    }
    const [x, y] = A.at(0.02); px(c, x - 3, y - 1, '#8a2c24', 6, 2);
    for (let i = 0; i < 8 + L * 5; i++) {
      const k = t / 1.9 + rnd(i), u = k % 1, v = Math.sin(u * 14 + i * 2) * (7 + rnd(i) * 3), [sx, sy] = A.at(0.1 + u * 0.95, v);
      if (i % 3) { const d = Math.cos(u * 14 + i); line(c, sx - 2, sy - d * 2, sx + 2, sy + d * 2, i % 2 ? '#e8c860' : '#a88028'); } else px(c, sx, sy, '#d89828', 2, 2);
    }
  },
  deszcz(c, A, t, L, ground) {
    for (let i = 0; i < 2 + L; i++) {                                     // strużki spływają po głowni ku jelcowi
      const u = 1 - ((t * 0.7 + rnd(i)) % 1), v = Math.sin(u * 9 + i * 3) * 2;
      for (let k = 0; k < 4; k++) { const [x, y] = A.at(Math.min(1, u + k * 0.04), v); px(c, x, y, k === 0 ? '#e8f8ff' : k === 1 ? '#90c0e8' : '#5080b0'); }
    }
    for (let i = 0; i < 4 + L * 3; i++) {
      const k = t / 0.9 + rnd(i + 4), ph = k % 1, [x, y] = A.at(rnd(i * 7 + Math.floor(k)), 2), gy = ground - 1 - rnd(i) * 3;
      if (ph < 0.75) { const yy = y + (gy - y) * (ph / 0.75) ** 2; if (yy < gy) { px(c, x, yy, '#a8d0f0', 1, 3); px(c, x, yy + 2, '#e8f8ff'); } }
      else { const r = 1 + Math.round((ph - 0.75) * 12); px(c, x - r, gy, '#90c0e8', 2, 1); px(c, x + r - 1, gy, '#90c0e8', 2, 1); px(c, x - r + 2, gy - 1, '#c0e0f8'); px(c, x + r - 2, gy + 1, '#c0e0f8'); }
    }
  },
  mgla(c, A, t, L) {
    const P = past(t, A, 0.18);
    for (let i = 0; i < 5 + L * 2; i++) {
      const u = (t * 0.16 + i / (5 + L * 2)) % 1, v = Math.sin(u * 8 + t + i) * 5, src = i % 3 === 0 ? P : A, [x, y] = src.at(u * 1.05, v + (i % 3 === 0 ? 3 : 0));
      const r = Math.round(2 + Math.sin(u * Math.PI) * (1 + L));
      haze(c, x, y, r, '#8aa898', 3); haze(c, x, y - 1, Math.max(1, r - 2), '#c0d8cc', 2);
    }
  },
  swiece(c, A, t, L) {
    const [mx, my] = A.at(0.55);
    for (let i = 0; i < Math.min(3, L + 1); i++) {
      const a = t * 0.9 + i * 6.283 / Math.min(3, L + 1), x = mx + Math.cos(a) * 17, y = my + Math.sin(a) * 9 - 2;
      sprite(c, x, y + 2, ['wW', 'ww', 'Ww', 'ww', 'ww'], { w: '#e8dcc0', W: '#fff8e8' });
      const f = Math.floor(t * 9 + i) % 2;
      sprite(c, x, y - 3 - f * 0.5, ['.r.', 'oyo', 'oyo', '.o.'], { r: '#d85a18', o: '#f08a28', y: '#fff0a0' }, false);
      px(c, x - 1, y, '#e8dcc0', 1, 2 + (i % 2));
      const d = (t * 0.8 + i * 0.4) % 1; px(c, x, y + 6 + d * d * 10, '#e8dcc0', 1, 2);
    }
  },
  lancuch(c, A, t, L) {
    const link = (x, y, i) => { if (i % 2) sprite(c, x, y, ['.l.', 'l.l', 'l.l', '.d.'], { l: '#c8d4e4', d: '#68748c' }); else sprite(c, x, y, ['.ll.', 'l..l', '.dd.'], { l: '#c8d4e4', d: '#68748c' }); };
    for (let i = 0; i < 3 + L; i++) { const u = i / (3 + L) * (0.2 + L * 0.12), [x, y] = A.at(u + 0.04, Math.sin(u * 22) * 4); link(x, y, i); }
    for (let s = 0; s < Math.min(2, L); s++) {                            // zwisające końce
      const [x0, y0] = A.at(0.05 + s * 0.35, 3), sw = Math.sin(t * 2 + s * 2) * 0.35;
      for (let i = 0; i < 4 + s; i++) link(x0 + Math.sin(sw) * i * 3.2, y0 + 2 + i * 3, i);
    }
  },
  runy(c, A, t, L) {
    const n = 2 + L, lit = (t * 2.2) % (n + 2);
    for (let i = 0; i < n; i++) {
      const [x, y] = A.at(0.2 + i * (0.68 / n)), on = i < lit;
      sprite(c, x, y, RUNES[i % 4], { r: on ? (i >= lit - 1 ? '#fff0b0' : '#f09030') : '#6a3418' }, true);
      if (on && L > 1) { const d = (t * 1.3 + i * 0.3) % 1; px(c, x + Math.sin(i + t * 3) * 2, y - 3 - d * 8, d < 0.5 ? '#f8b050' : '#a05020'); }
    }
  },
  grzyby(c, A, t, L) {
    const spots = [[0.03, 5, 0], [0.1, -5, 1], [0.22, 4, 2], [0.36, -4, 0], [0.5, 4, 1], [0.64, -4, 2], [0.02, -7, 1]].slice(0, 2 + L * 2 - (L === 1 ? 0 : 1));
    for (const [u, v, k] of spots) {
      const [x, y] = A.at(u, v), [x0, y0] = A.at(u, v * 0.3);
      line(c, x0, y0, x, y + 2, '#3a5a40');
      sprite(c, x, y, k === 2 ? ['ccc', 'cwc', '.s.'] : MUSH, { c: ['#58b898', '#c87858', '#8ad0b0'][k], w: '#e8fff0', s: '#d8d0b8' });
    }
    for (let i = 0; i < 5 * L; i++) { const k = t / 2.4 + rnd(i + 8), ph = k % 1, [x, y] = A.at(rnd(i * 3 + Math.floor(k)) * 0.7); px(c, x + Math.sin(ph * 6 + i) * 4, y - ph * 20, ph < 0.5 ? '#b0f8d8' : '#58a890'); }
  },
  pajeczyna(c, A, t, L) {
    const [hx, hy] = A.at(0.02), rays = [[0.3, 0], [0.55, 0], [0.8, 0]].slice(0, L), ex = hx + A.nx * 14 + 2, ey = hy + A.ny * 14;
    for (const [u] of rays) {                                             // płachta sieci między jelcem a klingą
      const [x, y] = A.at(u);
      line(c, x, y, ex, ey, '#c0c4d0');
      for (const f of [0.35, 0.65]) { const [px0, py0] = A.at(u - 0.25); line(c, x + (ex - x) * f, y + (ey - y) * f, px0 + (ex - px0) * f, py0 + (ey - py0) * f + 1, '#9aa0b0'); }
    }
    line(c, hx, hy, ex, ey, '#c0c4d0');
    const P = past(t, A, 0.2), [tx, ty] = A.at(1), [ox, oy] = P.at(1), mx = (tx + ox) / 2 - 6, my = Math.max(ty, oy) + 7 + Math.sin(t * 2) * 1.5;
    line(c, tx, ty, mx, my, '#d8dce8'); line(c, mx, my, ox - 10, oy + 6, '#a8acbc');
    for (let i = 0; i < 3 + L * 2; i++) { const [x, y] = A.at((i * 0.37) % 0.8, 3 + (i % 3) * 3); const tw = Math.floor(t * 2 + i) % 4; px(c, x, y, tw ? '#a8d0f0' : '#ffffff'); if (!tw) { px(c, x - 1, y, '#d0e8ff', 3, 1); px(c, x, y - 1, '#d0e8ff', 1, 3); } }
    sprite(c, ex, ey + 3 + Math.sin(t * 2.4) * 2, ['k.k', '.k.', 'kkk', 'k.k'], { k: '#2a2430' }, false);
  },
  sol(c, A, t, L) {
    for (let i = 0; i < 6 + L * 4; i++) {                                 // kryształy soli narastają na krawędziach
      const u = 0.1 + rnd(i + 2) * 0.82, side = i % 3 ? 1 : -1, [x, y] = A.at(u, side * (3 + rnd(i) * 1.5));
      if (i % 4 === 0) sprite(c, x, y, ['ww.', 'wab', '.bb'], { w: '#ffffff', a: '#d8ecec', b: '#8ab0b8' }); else { px(c, x, y, '#e8f4f4', 2, 2); px(c, x + 1, y + 1, '#8ab0b8'); }
    }
    for (let i = 0; i < 6 * L; i++) { const k = t / 1.3 + rnd(i + 31), ph = k % 1, [x, y] = A.at(rnd(i * 9 + Math.floor(k))); const vx = (rnd(i) - 0.5) * 18; px(c, x + vx * ph, y - Math.sin(ph * Math.PI) * 9 + ph * 8, ph < 0.5 ? '#ffffff' : '#a8d0d8', ph < 0.3 ? 2 : 1, 1); }
  },
  piasek(c, A, t, L, ground) {
    for (let i = 0; i < 18 + L * 12; i++) {                                 // strużka sypie się spiralą od czubka
      const u = 1 - ((t * 0.55 + i / (18 + L * 12)) % 1), [x, y] = A.at(u, Math.sin(u * 16 - t * 3) * 4.5);
      px(c, x, y, i % 3 === 0 ? '#f0d090' : i % 3 === 1 ? '#d0a860' : '#98743a', i % 5 === 0 ? 2 : 1, 1);
    }
    const [hx, hy] = A.at(0.04);
    sprite(c, hx + A.nx * 5, hy + A.ny * 5 + 2, ['ddddd', '.gsg.', '..s..', '.g.g.', '.sss.', 'ddddd'], { d: '#8a6a30', g: '#c8e0e8', s: '#e8c070' });
    for (let k = 0; k < 8 + L * 4; k++) { const ph = (t * 1.4 + k / (8 + L * 4)) % 1; px(c, hx + A.nx * 5 + (rnd(k) - 0.5) * 2, hy + 8 + ph * (ground - hy - 9), k % 2 ? '#d0a860' : '#f0d090'); }
    for (let j = 0; j < 3; j++) px(c, hx + A.nx * 5 - 4 + j * 1.5, ground - j, '#c09850', 9 - j * 3, 1);
  },
  wstegi(c, A, t, L) {
    const cols = [['#c85048', '#802828'], ['#d0a048', '#886020'], ['#5878b0', '#304870']].slice(0, L);
    const P = past(t, A, 0.16), [hx, hy] = A.at(0.02), [ox, oy] = P.at(0.02), vx = Math.max(-1, Math.min(1, (ox - hx) / 6)), vy = Math.max(-1, Math.min(1, (oy - hy) / 6));
    cols.forEach(([a, b], s) => {
      const [x0, y0] = A.at(0.02 + s * 0.08, 1), dir = A.ux >= 0 ? -1 : 1;
      for (let i = 0; i < 27 - s * 3; i++) {
        const f = i / 27, x = x0 + dir * i * (0.75 - s * 0.14) + vx * i + Math.sin(i * 0.55 - t * 5 + s * 2) * f * 2.5, y = y0 + i * (0.35 + s * 0.25) + vy * i + Math.sin(i * 0.6 - t * 6 + s) * f * 3;
        px(c, x, y - 1, O); px(c, x, y, a, 2, 1); px(c, x, y + 1, i % 6 < 3 ? a : b, 2, 1); px(c, x, y + 2, b, 2, 1); px(c, x, y + 3, O);
      }
    });
    const [x, y] = A.at(0.03); sprite(c, x, y, ['ggg', 'ghg', 'ggg'], { g: '#c8a048', h: '#fff0b0' });
  },
  karty(c, A, t, L) {
    const [mx, my] = A.at(0.55), n = 2 + L;
    for (let i = 0; i < n; i++) {
      const a = t * 0.8 + i * 6.283 / n, x = mx + Math.cos(a) * 18, y = my + Math.sin(a) * 11 + Math.sin(t * 2 + i) * 2, w = Math.max(2, Math.round(Math.abs(Math.cos(t * 2.2 + i * 1.7)) * 6));
      sprite(c, x, y, PAGE.map((r) => (r.slice(0, w - 1) + r[5]).slice(0, w)), { p: Math.cos(t * 2.2 + i * 1.7) > 0 ? '#e8d8a8' : '#c0a870', k: '#5a4430', d: '#a08858' });
    }
  },
  kosci(c, A, t, L) {
    const [mx, my] = A.at(0.55), n = 3 + L, cyc = t % 6, settle = cyc > 4.2 ? Math.min(1, (cyc - 4.2) * 3) * Math.min(1, (6 - cyc) * 3) : 0;
    for (let i = 0; i < n; i++) {
      const a = t * 1.1 + i * 6.283 / n, ox = mx + Math.cos(a) * 16, oy = my + Math.sin(a) * 10, [lx, ly] = A.at(0.12 + i * (0.82 / n), 8);
      sprite(c, ox + (lx - ox) * settle, oy + (ly - oy) * settle, BONE[i % 2], { b: '#e0d4b4', k: '#7a3428' });
    }
  },
  gwiazdy(c, A, t, L) {
    const P = [[0.02, 9], [0.22, -11], [0.42, 10], [0.62, -9], [0.82, 9], [1.08, -3], [0.5, -16]].slice(0, 3 + L + (L > 2 ? 1 : 0))
      .map(([u, v], i) => A.at(u + Math.sin(t * 0.5 + i) * 0.03, v + Math.cos(t * 0.6 + i * 2) * 1.5));
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 2; k < n - 1; k += 2) px(c, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, '#6878b8'); }
    P.forEach(([x, y], i) => { const big = (Math.floor(t * 1.5) + i) % P.length < 2; px(c, x - 1, y, '#b8c8ff', 3, 1); px(c, x, y - 1, '#b8c8ff', 1, 3); px(c, x, y, '#ffffff'); if (big) { px(c, x - 3, y, '#8898e0', 2, 1); px(c, x + 2, y, '#8898e0', 2, 1); px(c, x, y - 3, '#8898e0', 1, 2); px(c, x, y + 2, '#8898e0', 1, 2); } });
  },
  cien(c, A, t, L) {
    past(t, A, 0);
    for (let g = L; g >= 1; g--) {                                        // spóźnione odbicia klingi, coraz rzadsze
      const P = past(t, A, g * 0.08), off = g * (4 + Math.sin(t * 1.8 + g) * 1.5);
      c.globalCompositeOperation = 'destination-over';
      for (let i = 0; i <= P.len; i++) {
        const u = i / P.len, half = u > 0.85 ? (1 - u) / 0.15 * 3 : 3.5;
        for (let v = -half; v <= half; v++) { const [x, y] = P.at(u, v); const X = Math.round(x - off * 0.6), Y = Math.round(y + off); if ((X + Y * (g > 1 ? 2 : 1)) % (g + 1) === 0) px(c, X, Y, Math.abs(v) > half - 1 ? '#8a70b0' : g === 1 ? '#2a1c40' : '#44305c'); }
      }
      c.globalCompositeOperation = 'source-over';
    }
    for (let i = 0; i < 4 * L; i++) { const k = t / 1.6 + rnd(i + 12), ph = k % 1, [x, y] = A.at(rnd(i * 3 + Math.floor(k)), 6); px(c, x, y - ph * 12, ph < 0.5 ? '#44305c' : '#8a70b0', 1, 2); }
  },
  krysztaly(c, A, t, L) {
    const list = [[0.14, 1, 8], [0.3, -1, 6], [0.46, 1, 10], [0.62, -1, 7], [0.76, 1, 6], [0.9, -1, 5], [0.07, -1, 9]].slice(0, 3 + L + (L > 2 ? 1 : 0));
    list.forEach(([u, s, h], i) => {
      const grow = 0.85 + 0.15 * Math.sin(t * 1.2 + i), H = h * grow, [x0, y0] = A.at(u, s * 2), dx = A.nx * s + A.ux * 0.6, dy = A.ny * s + A.uy * 0.6;
      for (let k = 0; k <= H; k++) { const w = Math.max(0, Math.round((1 - k / H) * 2)); for (let j = -w - 1; j <= w + 1; j++) px(c, x0 + dx * k + A.ux * j, y0 + dy * k + A.uy * j, Math.abs(j) > w ? '#123038' : j < 0 ? '#a8ece0' : j === 0 ? '#58b8b0' : '#2e7880'); }
      if (Math.floor(t * 3 + i * 1.7) % 7 === 0) { const x = x0 + dx * H, y = y0 + dy * H; px(c, x - 1, y, '#ffffff', 3, 1); px(c, x, y - 1, '#ffffff', 1, 3); }
    });
  },
  dzwonki(c, A, t, L) {
    for (let i = 0; i < L + 1 && i < 3; i++) {
      const [x0, y0] = A.at([0.03, 0.34, 0.66][i], 2), sw = Math.sin(t * 2.6 + i * 2.1), len = 6 - i, x = x0 + sw * 2.5, y = y0 + len;
      line(c, x0, y0, x, y - 2, '#a02838');
      sprite(c, x + sw, y + 2, BELL, { s: '#c8d0dc', h: '#ffffff', d: '#606878' });
      if (Math.abs(sw) > 0.75) { const d = Math.sign(sw) * 6; px(c, x + d, y, '#e8f0ff', 1, 3); px(c, x + d * 1.5, y - 1, '#a8b8d8', 1, 5); }
    }
  },
};

export function drawTrial(c, kind, bx, by, tx, ty, t, lvl = 1, ground = null) {
  if (!FX[kind] || Math.hypot(tx - bx, ty - by) < 8) return;
  const A = axis(bx, by, tx, ty), old = c.globalAlpha;
  c.globalAlpha = 1;
  FX[kind](c, A, t, Math.max(1, Math.min(3, lvl)), ground ?? Math.max(by, ty) + 14);
  c.globalAlpha = old;
}
