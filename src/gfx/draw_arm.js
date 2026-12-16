// Wyjmowanie i chowanie broni ręką: skąd dłoń bierze broń (tam, gdzie pokazuje ją sprite z gear.js) i sama ręka
// rysowana w locie, więc działa z każdym strojem i budową ciała bez nowych klatek.
import { MARGIN } from './combat_fx.js';

// Uchwyt przy schowanej broni: [x, y względem stóp, kąt broni w stopniach] dla każdego kierunku patrzenia
const G = {
  sword:  { down: [7, -33, 112], right: [-5, -27, 95], left: [5, -27, 85], up: [7, -33, 112] },
  pole:   { down: [6, -29, -68], right: [-6, -27, -90], left: [6, -27, -90], up: [6, -29, -68] },
  big:    { down: [6, -34, 112], right: [-3, -29, 112], left: [3, -29, 68], up: [6, -34, 112] },
  bow:    { down: [7, -23, -70], right: [-4, -26, -90], left: [4, -26, -90], up: [7, -23, -70] },
  katana: { down: [1, -15, 55], right: [1, -13, 138], left: [-1, -13, 42], up: [-3, -15, 115] },
  club:   { down: [6, -14, 85], right: [-3, -13, 110], left: [3, -13, 70], up: [-6, -14, 95] },
  knife:  { down: [-5, -13, 100], right: [-1, -13, 115], left: [1, -13, 65], up: [5, -13, 80] },
  totem:  { down: [6, -13, 90], right: [-4, -12, 90], left: [4, -12, 90], up: [-6, -12, 90] },
};
const OF = { spear: 'pole', staff: 'pole', klinga: 'big', kiel: 'big', axe: 'big', sword: 'sword', bow: 'bow', katana: 'katana', club: 'club', knife: 'knife', cleaver: 'club', totem: 'totem' };
const OFF = { sword: 2, pole: 26, big: 0, bow: 0, katana: 4, club: 2, knife: 2, totem: 0 };   // jak daleko od nasady broni łapie dłoń
const BACK = new Set(['sword', 'pole', 'big', 'bow']);

// kostur jest trzymany bliżej środka niż włócznia, więc przy plecach dłoń łapie go bliżej uchwytu
const OFF_KIND = { staff: 12 };

export const REACH = 0.4;                                  // część animacji, w której pusta dłoń idzie do broni
export const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

export function holster(kind, facing) {
  const g = OF[kind] || 'club', [x, y, ang] = G[g][facing];
  return { at: [x, y], ang, off: OFF_KIND[kind] ?? OFF[g], back: BACK.has(g) };
}

// Początek broni, gdy dłoń jest w `hand`, a chwyt leży `off` pikseli dalej wzdłuż ostrza
export function anchor(hand, ang, off) {
  const a = ang * Math.PI / 180;
  return { x: hand[0] - Math.cos(a) * off, y: hand[1] - Math.sin(a) * 0.9 * off };
}

const px = (c, x, y) => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data; return d[3] > 200 ? `rgb(${d[0]},${d[1]},${d[2]})` : null; };

// Klatka bez ręki, która właśnie się rusza (przód/tył: wycinamy rękaw z boku tułowia; bok: zamalowujemy samą dłoń),
// plus kolory rękawa i dłoni pobrane z tej samej klatki, czyli z aktualnego stroju i skóry.
export function freeArm(frame, hand, foot, facing) {
  const c = document.createElement('canvas'); c.width = frame.width; c.height = frame.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(frame, 0, 0);
  const hx = Math.floor(hand[0] + foot.x), hy = Math.floor(hand[1] + foot.y), side = facing === 'right' || facing === 'left';
  const sx = side ? hx : hx - 1, sy = hy - (side ? 6 : 5);
  const col = {
    cloth: px(g.canvas, sx, sy) || '#b4a896', shade: px(g.canvas, sx + 1, sy + 1) || '#8a7a72',
    skin: px(g.canvas, hx - 1, hy - 1) || '#d89070', skinShade: px(g.canvas, hx, hy + 1) || '#a86050', line: '#24161e',
  };
  if (side) {
    const x = hx - 2, w = 5, row = g.getImageData(x, hy - 4, w, 1);
    for (let y = hy - 2; y <= hy + 1; y++) g.putImageData(row, x, y);
  } else g.clearRect(hx - 2, hy - 6, 6, 10);
  return { img: c, col };
}

// Ręka: bark -> łokieć -> dłoń, na płótnie z compose (z marginesem). Łokieć odchyla się na zewnątrz.
export function drawArm(cv, foot, facing, rest, hand, col, back) {
  const g = cv.getContext('2d'), side = facing === 'right' ? 1 : facing === 'left' ? -1 : 0;
  const S = side ? [rest[0], rest[1] - 9] : [rest[0] - Math.sign(rest[0] || 1) * 1.3, rest[1] - 9];
  const vx = hand[0] - S[0], vy = hand[1] - S[1], d = Math.hypot(vx, vy) || 0.01;
  const bend = Math.sqrt(Math.max(0, 5 * 5 - (d / 2) ** 2));
  const out = side ? (back ? side : -side) : Math.sign(rest[0] || 1);
  let nx = -vy / d, ny = vx / d;
  if (nx * out < 0) { nx = -nx; ny = -ny; }
  // po broń przy pasie po drugiej stronie ręka idzie w dół wzdłuż boku i dopiero potem w poprzek pasa, nie skosem przez tułów
  const around = !side && hand[1] > -18 && Math.abs(hand[0] - S[0]) > 6;
  const E = around ? [rest[0], Math.min(hand[1] - 1, rest[1] - 1)] : [S[0] + vx / 2 + nx * bend, S[1] + vy / 2 + ny * bend];
  const ox = MARGIN + foot.x, oy = MARGIN + foot.y;
  const dist = (x, y, a, b) => { const ax = b[0] - a[0], ay = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ax + (y - a[1]) * ay) / (ax * ax + ay * ay || 1))); return Math.hypot(x - a[0] - ax * t, y - a[1] - ay * t); };
  const minX = Math.floor(Math.min(S[0], E[0], hand[0]) - 3), maxX = Math.ceil(Math.max(S[0], E[0], hand[0]) + 3);
  const minY = Math.floor(Math.min(S[1], E[1], hand[1]) - 3), maxY = Math.ceil(Math.max(S[1], E[1], hand[1]) + 3);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const cx = x + 0.5, cy = y + 0.5, a = Math.min(dist(cx, cy, S, E), dist(cx, cy, E, hand)), h = Math.hypot(cx - hand[0], cy - hand[1]);
    let c = null;
    if (h <= 1.45) c = cy > hand[1] + 0.4 ? col.skinShade : col.skin;
    else if (a <= 1.05) c = dist(cx, cy + 0.9, S, E) > 1.05 && dist(cx, cy + 0.9, E, hand) > 1.05 ? col.shade : col.cloth;
    else if (h <= 2.3 || a <= 1.9) c = col.line;
    if (c) { g.fillStyle = c; g.fillRect(ox + x, oy + y, 1, 1); }
  }
}
