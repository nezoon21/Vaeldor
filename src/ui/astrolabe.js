// Rysunek koła „Astrolabium” (wariant B): mosiężna tarcza, obracająca się siatka gwiazd, wskazówka, zębata soczewka
// i ośmiokątne gniazda w łukach kategorii. Wszystko piksel po pikselu na płótnie 264x258, skalowane bez wygładzania.
export const W = 264, H = 258, CX = 132, CY = 138;
export const ORBIT = 83, POS = 12;
export const posAngle = (p) => (p / POS) * Math.PI * 2 - Math.PI / 2;
export const CAT_COL = ['#d8903c', '#c04450', '#4ca8c0'];       // zużywalne, umiejętności, dodatki
const TAU = Math.PI * 2;
const INK = '#0a070b', B0 = '#4a3418', B1 = '#6c522c', B2 = '#a48044', B3 = '#d4ac5c', B4 = '#ffe08a', FACE = '#1c1722';

const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const polar = (r, a, cx = CX, cy = CY) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
function ring(g, cx, cy, r1, r0, color) {                       // pierścień pełnymi pikselami (color: kolor albo funkcja kąta)
  for (let y = -r1; y <= r1; y++) for (let x = -r1; x <= r1; x++) {
    const d = Math.hypot(x, y);
    if (d > r1 + 0.3 || d < r0) continue;
    const c = typeof color === 'function' ? color(Math.atan2(y, x), d) : color;
    if (c) px(g, cx + x, cy + y, c);
  }
}
function poly(g, pts, fill, edge) {
  const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  g.fillStyle = fill;
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      if ((ay > y) !== (by > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
  }
  if (edge) for (let i = 0; i < pts.length; i++) line(g, pts[i], pts[(i + 1) % pts.length], edge);
}
function line(g, [ax, ay], [bx, by], c) { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1)); for (let i = 0; i <= n; i++) px(g, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, c); }
const light = (a) => Math.cos(a + Math.PI * 0.75);              // jasno od lewej góry
const brass = (a) => { const l = light(a); return l > 0.7 ? B3 : l > -0.1 ? B2 : l > -0.7 ? B1 : B0; };

let BASE = null;
function base() {                                               // nieruchoma tarcza: rysowana raz
  if (BASE) return BASE;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  ring(g, CX, CY - 126, 9, 5, (a) => brass(a)); ring(g, CX, CY - 126, 10, 9.4, INK); ring(g, CX, CY - 126, 5, 4.2, INK);
  poly(g, [[CX - 10, CY - 119], [CX + 10, CY - 119], [CX + 6, CY - 112], [CX - 6, CY - 112]], B2, INK);
  ring(g, CX, CY, 116, 0, FACE);
  ring(g, CX, CY, 116, 114, INK); ring(g, CX, CY, 114, 112, brass); ring(g, CX, CY, 112, 108, B1); ring(g, CX, CY, 108, 106, brass); ring(g, CX, CY, 106, 104.4, INK);
  for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU, big = k % 6 === 0; line(g, polar(big ? 107 : 109, a), polar(112, a), big ? B4 : B0); }
  for (let k = 0; k < 12; k++) { const [x, y] = polar(110, (k / 12) * TAU + TAU / 24); ring(g, Math.round(x), Math.round(y), 2, 0, B3); px(g, x - 1, y - 1, B4); px(g, x + 1, y + 1, B0); }
  ring(g, CX, CY, 104, 72, (a, d) => (((Math.round(a * 46) + Math.round(d)) % 9 === 0) ? '#231d2a' : null));   // lekka faktura
  ring(g, CX, CY, 71, 70, B0); ring(g, CX, CY, 103, 102.2, B0);
  return (BASE = c);
}

function rete(g, rot) {                                          // obracana siatka: przerywany okrąg, gwiazdy, znaki
  for (let k = 0; k < 90; k++) if (k % 3) px(g, ...pick(polar(62, rot + (k / 90) * TAU)), B1);
  for (let k = 0; k < 8; k++) {
    const a = rot + (k / 8) * TAU, [x, y] = polar(62, a);
    poly(g, [polar(70, a), polar(62, a + 0.05), polar(55, a), polar(62, a - 0.05)], k % 2 ? B1 : B2, INK); px(g, x, y, B4);
  }
  for (let k = 0; k < 24; k++) { const a = -rot * 1.6 + (k / 24) * TAU, [x, y] = polar(50, a); const s = (k * 7) % 5; px(g, x, y, B3); px(g, x + (s % 3) - 1, y + 1, B1); px(g, x + 1, y - (s % 2), B1); if (s === 0) px(g, x - 1, y - 1, B2); }
}
const pick = ([x, y]) => [x, y];

function needle(g, a) {
  const tip = polar(72, a);
  poly(g, [tip, polar(42, a - 0.13), polar(36, a), polar(42, a + 0.13)], B3, INK);
  poly(g, [tip, polar(42, a), polar(36, a), polar(42, a + 0.13)], B2);
  line(g, polar(42, a - 0.05), polar(66, a), B4);
  const b = a + Math.PI;
  poly(g, [polar(58, b), polar(40, b - 0.09), polar(36, b), polar(40, b + 0.09)], B1, INK);
  const [x, y] = polar(54, b); ring(g, Math.round(x), Math.round(y), 5, 3, B2); ring(g, Math.round(x), Math.round(y), 6, 5.3, INK);
}

function lens(g, o) {                                            // soczewka: koło zębate, pierścień z klejnotami, szkło z gwiazdami
  const R = 38;
  for (let k = 0; k < 18; k++) { const a = o.gear + (k / 18) * TAU; poly(g, [polar(R - 2, a - 0.1), polar(R + 3, a - 0.06), polar(R + 3, a + 0.06), polar(R - 2, a + 0.1)], brass(a), INK); }
  ring(g, CX, CY, R, 0, INK); ring(g, CX, CY, R - 1, R - 5, brass); ring(g, CX, CY, R - 5, R - 6, INK);
  for (let k = 0; k < 3; k++) { const a = -o.gear * 0.7 + (k / 3) * TAU, [x, y] = polar(R - 3, a); ring(g, Math.round(x), Math.round(y), 2, 0, CAT_COL[k]); px(g, x - 1, y - 1, '#ffffff'); }
  ring(g, CX, CY, 31, 0, (a, d) => (d > 27 ? '#141c30' : d > 18 ? '#1a2440' : '#222e50'));
  for (let k = 0; k < 16; k++) {                                 // gwiazdy w szkle krążą powoli, każda własnym torem
    const rad = 7 + ((k * 11) % 22), a = o.sky * (k % 2 ? 1 : 0.6) + k * 2.4, [x, y] = polar(rad, a);
    px(g, x, y, k % 5 === 0 ? '#dff0ff' : '#7f98c4'); if (k % 5 === 0) { px(g, x - 1, y, '#5a70a0'); px(g, x + 1, y, '#5a70a0'); px(g, x, y - 1, '#5a70a0'); px(g, x, y + 1, '#5a70a0'); }
  }
  if (o.icon) { const s = Math.round(48 * o.pop); g.drawImage(o.icon, CX - s / 2, CY - s / 2, s, s); }
  else { poly(g, [[CX, CY - 16], [CX + 4, CY - 4], [CX + 16, CY], [CX + 4, CY + 4], [CX, CY + 16], [CX - 4, CY + 4], [CX - 16, CY], [CX - 4, CY - 4]], B2, INK); poly(g, [[CX, CY - 16], [CX + 4, CY - 4], [CX, CY]], B4); }
  ring(g, CX, CY, 28, 26.6, (a) => (a > -2.9 && a < -1.9 ? '#9cc4ee' : a > -1.7 && a < -1.5 ? '#9cc4ee' : null));   // odblask szkła
}

function socket(g, c, sel) {                                     // c: {x, y, r, icon, locked, empty, spent, worn, count, col}
  const { x, y, r } = c;
  const oct = (k) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(Math.PI / 8 + (i * Math.PI) / 4) * r * k, y + Math.sin(Math.PI / 8 + (i * Math.PI) / 4) * r * k]);
  poly(g, oct(1.02).map(([a, b]) => [a + 1, b + 3]), 'rgba(0,0,0,.55)');
  poly(g, oct(1), sel ? B4 : c.locked ? B1 : B2, INK);
  const o = oct(1); line(g, o[4], o[5], sel ? '#ffffff' : B3); line(g, o[5], o[6], sel ? '#ffffff' : B3); line(g, o[0], o[1], B0); line(g, o[1], o[2], B0);
  poly(g, oct(0.82), c.locked ? '#140f16' : '#120c12', c.worn ? '#58c8c0' : sel ? B2 : '#46321e');
  if (c.locked) {                                                // zamknięta migawka
    const inner = oct(0.72);
    for (let i = 0; i < 8; i++) line(g, [x, y], inner[i], B1);
    ring(g, x, y, 3, 0, B2); px(g, x - 1, y - 1, B3); px(g, x, y, INK); px(g, x, y + 1, INK);
    return;
  }
  if (c.empty) { for (let i = 0; i < 16; i += 2) px(g, ...pick(polar(r * 0.45, (i / 16) * TAU, x, y)), B1); return; }
  if (c.icon) { const s = sel && r > 17 ? 28 : 24; g.drawImage(c.icon, x - s / 2, y - s / 2, s, s); }
  if (c.spent) poly(g, oct(0.8), 'rgba(14,10,14,.68)');
}

// st: { cells:[12], sel, needle, gear, sky, rete, pop, lensIcon, arcs:[{from,to,cat}], bloom, pulse }
export function drawAstrolabe(g, st) {
  g.clearRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  g.drawImage(base(), 0, 0);
  for (const a of st.arcs) {                                     // łuk kategorii z klejnotem na początku
    const a0 = posAngle(a.from) - TAU / 24 + 0.04, a1 = posAngle(a.to) + TAU / 24 - 0.04;
    for (let t = a0; t <= a1; t += 0.008) { for (let r = 102; r <= 104; r++) px(g, ...pick(polar(r, t)), CAT_COL[a.cat]); px(g, ...pick(polar(100, t)), 'rgba(0,0,0,.5)'); }
    const [x, y] = polar(103, a0);
    poly(g, [[x, y - 5], [x + 4, y], [x, y + 5], [x - 4, y]], CAT_COL[a.cat], INK); px(g, x - 1, y - 2, '#ffffff');
  }
  rete(g, st.rete);
  if (st.needle !== null) needle(g, st.needle);
  lens(g, { gear: st.gear, sky: st.sky, icon: st.lensIcon, pop: st.pop });
  st.cells.forEach((c, p) => {
    const [x, y] = polar(ORBIT * st.bloom[p], posAngle(p));
    const at = { ...c, x: Math.round(x), y: Math.round(y), r: 17 + c.grow * 4 };
    if (c.grow > 0.05) ring(g, at.x, at.y, Math.round(at.r + 4), at.r + 2, (a) => (Math.round(a * 14) % 2 ? `rgba(255,208,96,${0.55 * c.grow})` : `rgba(255,224,138,${0.3 * c.grow})`));
    socket(g, at, p === st.sel);
    if (c.count !== null && !c.locked && !c.empty) tag(g, at.x + 8, at.y + 9, String(c.count));
  });
  if (st.pulse && st.sel >= 0) {                                 // jeden miękki krąg po wybraniu
    const [x, y] = polar(ORBIT, posAngle(st.sel)), k = st.pulse;
    ring(g, Math.round(x), Math.round(y), Math.round(20 + 10 * (1 - k)), 19 + 10 * (1 - k), `rgba(255,224,138,${0.6 * k})`);
  }
}
const DIGITS = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };
function tag(g, x, y, s) {                                       // ilość na małej pergaminowej zawieszce
  const w = s.length * 4 + 3;
  px(g, x - 1, y - 1, INK, w + 2, 9); px(g, x, y, '#ecdfc4', w, 7);
  [...s].forEach((d, i) => { const m = DIGITS[d]; if (m) for (let k = 0; k < 15; k++) if (m[k] === '1') px(g, x + 2 + i * 4 + (k % 3), y + 1 + Math.floor(k / 3), '#2a1a14'); });
}
