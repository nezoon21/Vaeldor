import { AuraFx } from './aura_fx.js';
// Efekty walki: smear (biały łuk) i broń w ręce, iskry, krew na ziemi, błysk trafienia, cyfry obrażeń,
// drgnięcie ekranu, czerwony błysk przy ranie. Wszystko rysowane pikselowo (1 px = 1 px świata).
// Broń i smuga rysują się na płótnie sprite'a (compose), więc sortują się razem z postacią.

import { ELEMS } from '../world/elements.js';
import { drawBigSword, drawSupport, BIG_LEN } from './big_swords.js';
import { GreatFx } from './great.js';

const FACE = { right: 0, down: 90, left: 180, up: 270 };
export const HIT_P = 0.3;               // w którym momencie zamachu (0..1) pada cios
export const MARGIN = 30;               // zapas płótna wokół sprite'a na broń i smugę

// Kształty broni: arc = zakres kąta względem kierunku patrzenia (stopnie), dur = czas zamachu (s),
// reach = zasięg ciosu (px), len = długość klingi, smear = promień wewnętrzny/zewnętrzny łuku
export const WEAPONS = {
  fist:    { dur: 0.26, reach: 15, len: 0,  arc: [-45, 45], smear: [9, 15],  head: '#ffffff', tail: '#c8d4f0', stamina: 4 },
  knife:   { dur: 0.22, reach: 18, len: 8,  arc: [-55, 55], smear: [10, 17], head: '#ffffff', tail: '#cfe0ff', stamina: 5, blade: ['#2c2a36', '#7a8094', '#c4cada', '#f0f4fc'], grip: ['#241a1c', '#573830'] },
  sword:   { dur: 0.30, reach: 23, len: 15, arc: [-85, 75], smear: [11, 24], head: '#ffffff', tail: '#bcd0ff', stamina: 7, blade: ['#2c2a38', '#7e8296', '#c8ccd8', '#f4f6fc'], grip: ['#241a1c', '#573830'] },
  club:    { dur: 0.36, reach: 21, len: 12, arc: [-80, 60], smear: [11, 21], head: '#fff2d6', tail: '#e0b88a', stamina: 8, blade: ['#2a1a1c', '#5c3a2c', '#8a5a3c', '#b07c50'], grip: ['#241618', '#43282a'], thick: true },
  spear:   { dur: 0.34, reach: 38, len: 32, arc: [-7, 7], bigArc: [-80, 80], smear: [16, 31], head: '#ffffff', tail: '#bcd0ff', stamina: 8, blade: ['#2c2a38', '#7e8296', '#c8ccd8', '#f4f6fc'], grip: ['#241a1c', '#573830'], shaft: ['#2e1e10', '#6e4a28', '#9a7240'], spear: true },
  klinga:  { dur: 0.36, reach: 28, len: BIG_LEN, arc: [-80, 70], smear: [31, 41], head: '#ffffff', tail: '#bcd0ff', stamina: 9, big: 'A' },
  kiel:    { dur: 0.34, reach: 28, len: BIG_LEN, arc: [-85, 75], smear: [31, 41], head: '#ffffff', tail: '#e8dcc0', stamina: 9, big: 'B' },
  katana:  { dur: 0.26, reach: 25, len: 17, arc: [-80, 70], smear: [11, 25], head: '#ffffff', tail: '#cdbfff', stamina: 6, blade: ['#2a2438', '#8a8ca8', '#d8dcec', '#ffffff'], grip: ['#2a1020', '#a02838'], katana: true },
  axe:     { dur: 0.42, reach: 21, len: 14, arc: [-82, 62], smear: [10, 22], head: '#fff2d6', tail: '#e0b88a', stamina: 9, blade: ['#2c2a38', '#7e8296', '#c8ccd8', '#f4f6fc'], grip: ['#241a1c', '#573830'], shaft: ['#2e1e10', '#6e4a28', '#9a7240'], axe: true },
  // tylko do trzymania w dłoni po wyjęciu (cios łukiem, kosturem i totemem rysuje nóż lub pałkę)
  staff:   { dur: 0.3, len: 26, pole: true },
  bow:     { dur: 0.3, len: 16, held: true },
  totem:   { dur: 0.3, len: 9, fetish: true },
  cleaver: { dur: 0.46, reach: 19, len: 11, arc: [-80, 65], smear: [9, 20],  head: '#ffd8d0', tail: '#c07070', stamina: 0, blade: ['#3a3234', '#8a7a78', '#c4b0a4', '#ece0d0'], grip: ['#1e1416', '#3c2420'] },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lerpHex = (a, b, t) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

// Kopia sprite'a w jednolitym kolorze (biały błysk trafienia, czerwony błysk rany, bursztyn zapowiedzi ataku)
const silCache = new WeakMap();
export function silhouette(img, color) {
  let m = silCache.get(img);
  if (!m) { m = new Map(); silCache.set(img, m); }
  if (!m.has(color)) {
    const c = canvasOf(img.width, img.height), x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    m.set(color, c);
  }
  return m.get(color);
}

// Kąt broni w czasie zamachu p (0..1): lekki zamach w tył, szybkie cięcie (ease-out), utrzymanie.
export function angleAt(kind, p, sign, big = false) {
  const w = WEAPONS[kind], k = big ? 1.4 : 1;
  const arc = big && w.bigArc ? w.bigArc : w.arc, kk = big && w.bigArc ? 1 : k;
  const a0 = (sign > 0 ? arc[0] : arc[1]) * kk, a1 = (sign > 0 ? arc[1] : arc[0]) * kk;
  const back = a0 - Math.sign(a1 - a0) * 16;
  if (p < 0.24) { const u = p / 0.24; return a0 + (back - a0) * u; }
  if (p < 0.52) { const u = (p - 0.24) / 0.28, e = 1 - Math.pow(1 - u, 3); return back + (a1 - back) * e; }
  return a1;
}

// Włócznia: pchnięcie = dłoń cofa się, potem wypada do przodu (px wzdłuż kierunku). Szeroki zamach (big) bez wypadu.
export function thrustOff(p) {
  if (p < 0.24) return -3.5 * (p / 0.24);
  if (p < 0.52) { const u = (p - 0.24) / 0.28; return -3.5 + 11 * (1 - Math.pow(1 - u, 3)); }
  return 7.5 - 2.5 * Math.min(1, (p - 0.52) / 0.3);
}

// Piksele łuku smugi: [{x, y, t}] od ogona (t=0) do czoła (t=1), sylwetka półksiężyca
function smearPixels(kind, facing, p, sign, cx, cy, big) {
  const w = WEAPONS[kind];
  const pHead = Math.min(p, 0.52), pTail = Math.max(0.2, pHead - (big ? 0.26 : 0.18));
  const th1 = angleAt(kind, pHead, sign, big), th0 = angleAt(kind, pTail, sign, big);
  if (Math.abs(th1 - th0) < 3) return [];
  const r0 = w.smear[0] - (big ? 4 : 0), r1 = w.smear[1] + (big ? 4 : 0), base = FACE[facing];
  const seen = new Map();
  const steps = Math.ceil(Math.abs(th1 - th0) / 1.4);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, th = (base + th0 + (th1 - th0) * t) * Math.PI / 180;
    const inner = r0 + (r1 - r0) * (1 - Math.pow(t, 0.7)) * 0.85;     // ogon cienki przy zewnętrznej krawędzi
    for (let r = inner; r <= r1; r += 0.5) {
      const x = Math.round(cx + Math.cos(th) * r), y = Math.round(cy + Math.sin(th) * r * 0.85);
      const k = x * 1000 + y;
      if (!seen.has(k) || seen.get(k).t < t) seen.set(k, { x, y, t });
    }
  }
  return [...seen.values()];
}

function drawSmear(ctx, kind, facing, p, sign, cx, cy, big, el = null) {
  if (p < 0.27 || p > 0.74) return;
  if (kind === 'spear' && !big) {                                          // pchnięcie: prosta smuga wzdłuż drzewca
    const th = FACE[facing] * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th) * 0.9, f = p < 0.52 ? 1 : p < 0.6 ? 0.6 : 0.3, W = WEAPONS.spear;
    const r1 = 11 + W.len + thrustOff(p) - 3;
    for (let r = 13; r <= r1; r += 0.5) {
      const t = (r - 13) / (r1 - 13 || 1);
      ctx.globalAlpha = f * (0.25 + 0.6 * t); ctx.fillStyle = t > 0.8 ? '#ffffff' : '#bcd0ff';
      ctx.fillRect(Math.round(cx + dx * r + dy * 2.2), Math.round(cy + dy * r - dx * 2.2), 1, 1);
      ctx.fillRect(Math.round(cx + dx * r - dy * 2.2), Math.round(cy + dy * r + dx * 2.2), 1, 1);
    }
    ctx.globalAlpha = 1; return;
  }
  const fade = p < 0.52 ? 1 : p < 0.6 ? 0.66 : 0.33;
  const w = WEAPONS[kind], EL = el && ELEMS[el], head = EL ? EL.hi : big ? '#fff4b8' : w.head, tail = EL ? EL.color : big ? '#ff9a3c' : w.tail;
  const pix = smearPixels(kind, facing, p, sign, cx, cy, big);
  ctx.globalAlpha = fade * 0.28;                                          // poświata: dymek wokół łuku
  ctx.fillStyle = EL ? EL.glow : big ? '#ffb050' : w.tail;
  for (const px of pix) if (px.t > 0.25) { ctx.fillRect(px.x - 1, px.y, 1, 1); ctx.fillRect(px.x + 1, px.y, 1, 1); ctx.fillRect(px.x, px.y - 1, 1, 1); ctx.fillRect(px.x, px.y + 1, 1, 1); }
  ctx.globalAlpha = fade;
  for (const px of pix) {
    ctx.fillStyle = px.t > 0.78 ? head : lerpHex(tail, head, Math.max(0, (px.t - 0.2) / 0.6));
    ctx.fillRect(px.x, px.y, 1, 1);
    if (EL && px.t > 0.15) { ctx.fillRect(px.x + 1, px.y, 1, 1); ctx.fillRect(px.x, px.y + 1, 1, 1); if (px.t > 0.6 && (px.x + px.y) % 3 === 0) { ctx.fillStyle = EL.hi; ctx.fillRect(px.x + 1, px.y + 1, 1, 1); ctx.fillRect(px.x - 2, px.y - 1, 1, 1); } }
  }
  ctx.globalAlpha = 1;
}

// Broń w dłoni: klinga wzdłuż kąta zamachu, jaśniejszy brzeg od strony światła (lewa-góra), jelec i głowica
let lastBlade = null;                     // oś klingi ostatnio narysowanej broni (współrzędne płótna): aura żywiołu w postawie
function drawWeapon(ctx, kind, facing, p, sign, cx, cy, big, rel = null, el = null) {
  const w = WEAPONS[kind];
  if (!w || !w.len) return;
  const th = (FACE[facing] + (rel ?? angleAt(kind, p, sign, big))) * Math.PI / 180;
  const dx = Math.cos(th), dy = Math.sin(th) * 0.9, nx = -dy, ny = dx;
  if (w.spear && !big) { const o = thrustOff(p); cx += dx * o; cy += dy * o; }     // normalna do klingi
  lastBlade = { bx: cx + dx * 5, by: cy + dy * 5, tx: cx + dx * (5 + w.len), ty: cy + dy * (5 + w.len), big: !!w.big };
  if (w.big) { drawBigSword(ctx, w.big, cx, cy, th, el ? ELEMS[el] : null, performance.now() / 1000); return; }
  const lightSide = (nx + ny) < 0 ? 1 : -1;                                   // po której stronie jest światło
  const put = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const EL = el && ELEMS[el];
  const glint = (r0, r1) => {                                                  // żywioł: żarzące się/oszronione/iskrzące piksele wzdłuż klingi
    if (!EL) return;
    for (let r = r0; r <= r1; r += 1) {
      const ph = (Math.floor(p * 36) + Math.floor(r)) % 3;
      put(cx + dx * r + nx * 1.4, cy + dy * r + ny * 1.4, ph === 0 ? EL.hi : ph === 1 ? EL.color : EL.lo);
      if (ph !== 2) put(cx + dx * r - nx * 1.4, cy + dy * r - ny * 1.4, ph === 0 ? EL.color : EL.glow);
    }
    put(cx + dx * (r1 + 2), cy + dy * (r1 + 2), EL.hi); put(cx + dx * (r1 + 3), cy + dy * (r1 + 3), EL.color);
  };
  if (w.pole) {                                                                                               // kostur: długie drzewce, ciemna głowica z czerwonym okiem
    for (let r = -12; r <= 16; r += 0.5) { const x = cx + dx * r, y = cy + dy * r; put(x, y, '#8a5a3c'); put(x - nx * lightSide * 0.9, y - ny * lightSide * 0.9, '#3a2420'); }
    for (const [a, b] of [[17, -1], [17, 0], [17, 1], [18, -2], [18, -1], [18, 1], [18, 2], [19, -2], [19, 2], [20, -1], [20, 0], [20, 1]]) put(cx + dx * a + nx * b, cy + dy * a + ny * b, '#241a28');
    put(cx + dx * 18.5, cy + dy * 18.5, '#d8304a'); put(cx + dx * 19, cy + dy * 19, '#ff7080');
    return;
  }
  if (w.held) {                                                                                               // łuk: wygięte ramiona i cięciwa, trzymany w połowie
    for (let r = -10; r <= 10; r += 0.5) {
      const bend = 4 * (1 - (r / 10) ** 2) - 0.5, x = cx + dx * r + nx * bend, y = cy + dy * r + ny * bend;
      put(x, y, Math.abs(r) < 2 ? '#4a2c24' : '#a8724a'); put(x - nx * 0.8, y - ny * 0.8, '#4a2c24');
      put(cx + dx * r - nx * 0.6, cy + dy * r - ny * 0.6, '#d8d4c4');
    }
    return;
  }
  if (w.fetish) {                                                                                             // totem: rzeźbiony kołek z główką i piórem
    for (let r = -2; r <= 6; r += 0.5) { put(cx + dx * r, cy + dy * r, '#8a8494'); put(cx + dx * r - nx * lightSide, cy + dy * r - ny * lightSide, '#3c3846'); }
    for (const [a, b] of [[7, -1], [7, 0], [7, 1], [8, -1], [8, 1], [9, 0]]) put(cx + dx * a + nx * b, cy + dy * a + ny * b, '#b8b2c0');
    put(cx + dx * 8, cy + dy * 8, '#2a2030');
    for (const [a, b] of [[5, 2], [4, 2.6], [3, 3]]) put(cx + dx * a + nx * b, cy + dy * a + ny * b, '#c0303c');
    return;
  }
  for (let r = 0; r <= 4; r += 0.5) put(cx + dx * r, cy + dy * r, w.grip[r > 2 ? 1 : 0]);               // rękojeść
  if (w.spear) {                                                                                              // włócznia: drzewiec + liściasty grot
    const head = 7, shaftEnd = 4.5 + w.len - head;
    for (let r = 4.5; r <= shaftEnd; r += 0.5) { const x = cx + dx * r, y = cy + dy * r; put(x, y, w.shaft[2]); put(x - nx * lightSide * 0.9, y - ny * lightSide * 0.9, w.shaft[0]); }
    for (let r = shaftEnd; r <= 4.5 + w.len; r += 0.5) {
      const f = (r - shaftEnd) / head, x = cx + dx * r, y = cy + dy * r, wid = 1.6 * Math.sin(Math.min(1, f * 0.9 + 0.2) * Math.PI) * (1 - f * 0.4);
      put(x, y, w.blade[2]); put(x + nx * wid * lightSide, y + ny * wid * lightSide, w.blade[3]); put(x - nx * wid * lightSide, y - ny * wid * lightSide, w.blade[1]);
    }
    put(cx + dx * (5.5 + w.len), cy + dy * (5.5 + w.len), w.blade[3]);
    return;
  }
  if (w.katana) {                                                                                             // katana: smukła, lekko wygięta klinga, owinięta rękojeść, okrągła tsuba
    for (let r = 0; r <= 6; r += 0.5) {
      const x = cx + dx * r, y = cy + dy * r, on = Math.floor(r) % 2 === 0;
      put(x, y, on ? w.grip[1] : w.grip[0]);
      if (on && r > 0.5 && r < 6) put(x + nx * 0.7, y + ny * 0.7, w.grip[0]);
    }
    put(cx - dx, cy - dy, '#d89a30');                                                                        // głowica
    for (const [a, b, c] of [[-1.6, 0, '#3a2a20'], [1.6, 0, '#3a2a20'], [-1, 0.6, '#d89a30'], [1, 0.6, '#d89a30'], [0, 0.6, '#3a2a20'], [-1, -0.4, '#3a2a20'], [1, -0.4, '#3a2a20']]) put(cx + dx * (6.5 + b) + nx * a, cy + dy * (6.5 + b) + ny * a, c);   // tsuba
    for (let r = 7; r <= 7 + w.len; r += 0.5) {
      const f = (r - 7) / w.len, bend = f * f * 2.6 * -lightSide;                                          // krzywizna ku tyłowi klingi
      const x = cx + dx * r + nx * bend, y = cy + dy * r + ny * bend;
      put(x, y, w.blade[2]);
      put(x + nx * lightSide * 0.8, y + ny * lightSide * 0.8, w.blade[3]);                                // jasna krawędź (hamon)
      put(x - nx * lightSide * 0.8, y - ny * lightSide * 0.8, f > 0.12 ? w.blade[1] : w.blade[0]);
    }
    put(cx + dx * (7.6 + w.len) + nx * 2.6 * -lightSide, cy + dy * (7.6 + w.len) + ny * 2.6 * -lightSide, w.blade[3]);   // czubek
    glint(8, 5 + w.len);
    return;
  }
  if (w.axe) {                                                                                                // topór: drzewce i szerokie ostrze z grzbietem
    for (let r = 0; r <= 4.5 + w.len; r += 0.5) { const x = cx + dx * r, y = cy + dy * r; put(x, y, w.shaft[1]); put(x - nx * lightSide * 0.8, y - ny * lightSide * 0.8, w.shaft[0]); }
    const h0 = 4.5 + w.len - 7.5;
    for (let r = h0; r <= 4.5 + w.len + 0.5; r += 0.5) {
      const f = (r - h0) / 8, x = cx + dx * r, y = cy + dy * r, wid = 6 * Math.sin(Math.min(1, f) * Math.PI * 0.85 + 0.25);
      for (let k = 0; k <= wid; k += 0.5) put(x + nx * k * lightSide, y + ny * k * lightSide, k > wid - 1 ? w.blade[3] : k > wid * 0.5 ? w.blade[2] : w.blade[1]);   // ostrze po stronie światła
      put(x - nx * lightSide * 1.2, y - ny * lightSide * 1.2, w.blade[0]);                                  // grzbiet
    }
    put(cx + dx * (6 + w.len), cy + dy * (6 + w.len), w.blade[3]);
    return;
  }
  const guard = w.thick ? 0 : 1.6;
  if (guard) for (const s of [-1, 1]) put(cx + dx * 4.5 + nx * guard * s, cy + dy * 4.5 + ny * guard * s, '#d89a30');   // złoty jelec
  for (let r = 4.5; r <= 4.5 + w.len; r += 0.5) {
    const f = (r - 4.5) / w.len, x = cx + dx * r, y = cy + dy * r;
    const wid = w.thick ? 1.2 + f * 1.4 : 0.6;
    put(x, y, w.blade[2]);
    put(x + nx * wid * lightSide * 0.9, y + ny * wid * lightSide * 0.9, w.blade[3]);
    put(x - nx * wid * lightSide * 0.9, y - ny * wid * lightSide * 0.9, w.blade[1]);
    if (w.thick && f > 0.4) put(x - nx * (wid + 1) * lightSide, y - ny * (wid + 1) * lightSide, w.blade[0]);
  }
  put(cx + dx * (5.5 + w.len), cy + dy * (5.5 + w.len), w.blade[3]);                                        // czubek
  glint(5.5, 3.5 + w.len);
}

// Poza ciała w zamachu (antycypacja -> cios -> wybrzmienie): pochylenie tułowia (lean, większe przy głowie), wypad (shift)
// i przysiad (drop). p to postęp zamachu 0..1, big = finisher.
export function swingPose(p, big) {
  const k = big ? 1.2 : 1;
  if (p < 0.24) { const u = p / 0.24; return { lean: -5 * u, shift: -2 * u, drop: 1.4 * u }; }
  if (p < 0.52) { const u = (p - 0.24) / 0.28, e = 1 - Math.pow(1 - u, 3); return { lean: -5 + 11.5 * k * e, shift: -2 + 7 * k * e, drop: 1.4 * (1 - e) }; }
  const u = Math.min(1, (p - 0.52) / 0.3);
  return { lean: 6.5 * k * (1 - u * u), shift: 5 * k * (1 - u), drop: 0 };
}

// Ciało ze ścięciem wierszy: im wyżej, tym mocniejsze przesunięcie (ciężar broni czuć w tułowiu)
function posedBody(img, facing, sign, pose) {
  const w = img.width, h = img.height, t = canvasOf(w + 20, h), tx = t.getContext('2d');
  tx.imageSmoothingEnabled = false;
  const side = facing === 'right' ? 1 : facing === 'left' ? -1 : 0, dir = side || sign * 0.7;
  for (let y = 0; y < h; y++) {
    const wt = Math.pow(1 - y / h, 1.3);
    tx.drawImage(img, 0, y, w, 1, 10 + Math.round(pose.lean * dir * wt + (side ? pose.shift * dir : 0)), y, w, 1);
  }
  return t;
}

// Skleja klatkę sprite'a z bronią i smugą na większym płótnie.
// opts: {foot:{x,y}, facing, atk:{kind,p,sign,big}|null, pose:{lean,shift,drop}|null, lunge:[dx,dy], tint, tintMix}
export function compose(img, opts) {
  const w = img.width + MARGIN * 2, h = img.height + MARGIN * 2;
  const c = canvasOf(w, h), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const a = opts.atk, behind = a && opts.facing === 'up';
  const pose = opts.pose || (a && !opts.hand ? swingPose(a.p, a.big) : null);
  const side = opts.facing === 'right' ? 1 : opts.facing === 'left' ? -1 : 0;
  const lx = Math.round(opts.lunge && !pose ? opts.lunge[0] : 0), ly = Math.round(opts.lunge && !pose ? opts.lunge[1] : 0);
  let body = img, bx = MARGIN + lx, by = MARGIN + ly, dw = img.width, dh = img.height;
  if (pose) {
    body = posedBody(img, opts.facing, a ? a.sign : 1, pose);
    bx = MARGIN - 10 + lx;
    if (!side) {                                                              // przodem/tyłem: wypad i przysiad jako rozciągnięcie w pionie
      const sy = 1 + (opts.facing === 'down' ? pose.shift : -pose.shift) * 0.008 - pose.drop * 0.03;
      dh = Math.round(img.height * sy); dw = body.width;
      by = MARGIN + img.height - dh + (opts.facing === 'down' ? 1 : -1) * Math.round(pose.shift * 0.5);
    } else { dw = body.width; by = MARGIN + Math.round(pose.drop * 0.5); }
  } else dw = img.width;
  const fx = MARGIN + opts.foot.x + lx + (pose ? Math.round(side * pose.shift) : 0), fy = MARGIN + opts.foot.y + ly;
  let hx = fx + side * 3 + Math.round(pose ? side * pose.lean * 0.5 : 0), hy = fy - 21 + (pose ? Math.round(pose.drop) : 0);
  if (opts.hand) { hx = MARGIN + lx + Math.round(opts.hand.x); hy = MARGIN + ly + Math.round(opts.hand.y); }   // broń wychodzi z narysowanej dłoni
  if (opts.hold && opts.hold.at && !opts.hand) { hx = fx + opts.hold.at.x; hy = fy + opts.hold.at.y; }   // broń schowana: punkt zaczepienia względem stóp
  lastBlade = null;
  const hold = !a && opts.hold && WEAPONS[opts.hold.kind] ? opts.hold : null;   // postawa: broń w dłoni pod stałym kątem (hero_stance.py)
  if (hold && hold.behind) drawWeapon(ctx, hold.kind, opts.facing, 0, 1, hx, hy, false, hold.ang, opts.elem);
  if (a && behind) { drawSmear(ctx, a.kind, opts.facing, a.p, a.sign, hx, hy, a.big, a.elem); drawWeapon(ctx, a.kind, opts.facing, a.p, a.sign, hx, hy, a.big, null, a.elem); }
  const solid = opts.tint && !(opts.tintMix && opts.tintMix < 1);
  const src = solid ? silhouette(body, opts.tint) : body;
  ctx.drawImage(src, 0, 0, src.width, src.height, bx, by, dw, dh);
  if (opts.tint && !solid) { ctx.globalAlpha = opts.tintMix; const sl = silhouette(body, opts.tint); ctx.drawImage(sl, 0, 0, sl.width, sl.height, bx, by, dw, dh); ctx.globalAlpha = 1; }
  if (a && !behind) { drawWeapon(ctx, a.kind, opts.facing, a.p, a.sign, hx, hy, a.big, null, a.elem); drawSmear(ctx, a.kind, opts.facing, a.p, a.sign, hx, hy, a.big, a.elem); }
  if (hold && !hold.behind) drawWeapon(ctx, hold.kind, opts.facing, 0, 1, hx, hy, false, hold.ang, opts.elem);
  if ((hold || a) && lastBlade) c.blade = lastBlade;
  return c;
}

// Upadek martwego wroga: obrót wokół stóp (kąt w radianach), na płótnie z zapasem
export function topple(img, foot, ang, tint) {
  const c = canvasOf(img.width + MARGIN * 2 + 20, img.height + MARGIN * 2), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(c.width / 2), MARGIN + foot.y);
  ctx.rotate(ang);
  ctx.drawImage(tint ? silhouette(img, tint) : img, -foot.x, -foot.y);
  return c;
}

// Przewrót w uniku: sprite obraca się wokół środka tułowia (kierunek zgodny z ruchem), lekko ściśnięty
export function tumble(img, foot, ang) {
  const c = canvasOf(img.width + MARGIN * 2, img.height + MARGIN * 2), ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(MARGIN + foot.x, MARGIN + foot.y - 15);
  ctx.rotate(ang);
  ctx.scale(0.88, 0.88);
  ctx.drawImage(img, -foot.x, -foot.y + 15);
  return c;
}

// ---- mała czcionka cyfr 3x5 na obrażenia i PD
const GLYPH = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111',
  '+': '000010111010000', '-': '000000111000000', '!': '010010010000010',
};
function drawText(ctx, text, x, y, color, scale = 1) {
  const w = text.length * 4 * scale;
  let cx = Math.round(x - w / 2), cy = Math.round(y);
  const dots = [];
  for (const ch of text) {
    const g = GLYPH[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') dots.push([cx + (i % 3) * scale, cy + Math.floor(i / 3) * scale]);
    cx += 4 * scale;
  }
  ctx.fillStyle = '#1a0e14';                                                      // ciemny obrys
  for (const [dx, dy] of dots) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillRect(dx + ox, dy + oy, scale, scale);
  ctx.fillStyle = color;
  for (const [dx, dy] of dots) ctx.fillRect(dx, dy, scale, scale);
}

// ---- cząsteczki i efekty świata
export class CombatFx {
  constructor() {
    this.aura = new AuraFx();                                                  // aura mistrzostwa (aura_fx.js)
    this.great = new GreatFx(); this.great.onShake = (m) => this.shake(m);   // efekty dużych mieczy (great.js)
    this.sparks = []; this.stains = []; this.numbers = []; this.stars = []; this.rings = [];
    this.shakeMag = 0; this.hurt = 0; this.lowPulse = 0; this.white = 0; this.slashes = []; this.waves = [];
    this.cueS = null; this.cueU = 0; this.cueCharge = -1; this.cx = 0; this.cy = 0; this.cueT = 0; this.cueFx = []; this.novas = []; this.arcs = []; this.blade = null; this.spikes = []; this.bolts = []; this.sweeps = []; this.boost = 0; this.bArcs = []; this.bT = 0;
  }
  // Aura miecza w spoczynku: oś klingi w świecie (z main), żywioł główny i wsparcie; boost = rozbłysk po umiejętności
  setBlade(b) {
    this.blade = b;
    if (!b) { this.sx = null; return; }
    const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;                   // efekty wspomagające gonią klingę z opóźnieniem
    if (this.sx == null || Math.hypot(mx - this.sx, my - this.sy) > 80) { this.sx = mx; this.sy = my; }
    else { this.sx += (mx - this.sx) * 0.18; this.sy += (my - this.sy) * 0.18; }
  }

  // Pierścień rytmu pod stopami gracza (stan z main): close = zbliża się, open = zapalony „w punkt”, late = gaśnie,
  // stumble = szary, rozerwany; charge = ładowanie Rozbicia (u 0..1)
  setCue(x, y, state, u, charge = -1) { this.cx = x; this.cy = y; this.cueS = state; this.cueU = u; this.cueCharge = charge; }
  cue(x, y, kind) { this.cueFx.push({ x, y, kind, age: 0 }); }
  drawCue(ctx) {
    const dot = (x, y, a, col) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const ring = (x, y, r, a, col, step = 16, gap = 0) => { for (let i = 0; i < step; i++) { if (gap && i % gap === 0) continue; const th = i * Math.PI * 2 / step; dot(x + Math.cos(th) * r, y + Math.sin(th) * r * 0.5, a, col); } };
    this.cueT += 1 / 60;
    const x = this.cx, y = this.cy;
    if (this.cueS === 'close') { const r = 20 - 10 * this.cueU; ring(x, y, r, 0.25 + 0.35 * this.cueU, '#e8c870', 20); }
    else if (this.cueS === 'open') { const pul = 0.75 + 0.25 * Math.sin(this.cueT * 30); ring(x, y, 10, pul, '#fff0a0', 20); ring(x, y, 11.5, 0.5 * pul, '#ffc040', 24); }
    else if (this.cueS === 'late') ring(x, y, 11, 0.4, '#c8a860', 18, 3);
    else if (this.cueS === 'stumble') ring(x, y, 10, 0.55, '#8a90a8', 16, 2);
    if (this.cueCharge >= 0) { const u = Math.min(1, this.cueCharge); ring(x, y, 24 - 12 * u, 0.3 + 0.5 * u, u > 0.7 ? '#ff6a30' : '#ffb050', 24); }
    for (const c of this.cueFx) {
      c.age += 1 / 60;
      const t = c.age / (c.kind === 'whirl' ? 0.3 : 0.3);
      if (c.kind === 'ping') { ring(c.x, c.y, 10 + t * 12, 0.9 * (1 - t), '#fff4b8', 24); ring(c.x, c.y, 8 + t * 8, 0.6 * (1 - t), '#ffc040', 18); }
      else if (c.kind === 'stumble') { ring(c.x, c.y, 8 + t * 5, 0.7 * (1 - t), '#9aa0b8', 12, 2); }
      else if (c.kind === 'whirl') {                                  // Wir: dwa rozszerzające się pierścienie cięcia, jasny front
        const r = 8 + t * 26;
        for (const [k, a, col] of [[0, 1, '#ffffff'], [1, 0.95, '#ffffff'], [2, 0.8, '#bcd0ff'], [3.5, 0.55, '#6a8ad8']]) ring(c.x, c.y, r - k, a * (1 - t * t), col, 90); ring(c.x, c.y, r * 0.7, 0.5 * (1 - t), '#ffc860', 60);
      }
      else if (c.kind === 'charge') { ring(c.x, c.y, 26 - t * 18, 0.8 * (1 - t), '#ffb050', 24); }
    }
    this.cueFx = this.cueFx.filter((c) => c.age < 0.3);
    ctx.globalAlpha = 1;
  }

  // Trafienie: gwiazda uderzenia, iskry w stronę przeciwną do ciosu, kilka kropli krwi
  hit(x, y, dx, dy, { crit = false, blood = true } = {}) {
    this.stars.push({ x, y, age: 0, big: crit });
    const n = crit ? 14 : 7, base = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const a = base + rnd(-0.9, 0.9), sp = rnd(40, crit ? 120 : 90);
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 14, g: 150, age: 0, life: rnd(0.26, crit ? 0.6 : 0.45), kind: 'spark', big: Math.random() < 0.45 });
    }
    if (blood) for (let i = 0; i < (crit ? 6 : 3); i++) {
      const a = base + rnd(-0.6, 0.6), sp = rnd(30, 80);
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24, g: 260, age: 0, life: 0.6, kind: 'blood', ground: y + rnd(-1, 10) });
    }
  }

  // Rozcięcie: biała kreska w poprzek wroga (kierunek ciosu), błysk ekranu przy mocnych trafieniach, fala uderzeniowa
  slash(x, y, dx, dy, big) { this.slashes.push({ x, y, dx: -dy, dy: dx, age: 0, big }); }
  flashWhite(a = 0.35) { this.white = Math.max(this.white, a); }
  wave(x, y, big) { this.waves.push({ x, y, age: 0, big }); }
  pool(x, y) { for (let i = 0; i < 14; i++) this.stains.push({ x: Math.round(x + rnd(-6, 6)), y: Math.round(y + rnd(-2, 3)), age: -2, s: Math.random() < 0.4 ? 2 : 1 }); }
  splat(x, y, dx, dy, n = 8) { for (let i = 0; i < n; i++) { const d = rnd(3, 20); this.stains.push({ x: Math.round(x + dx * d + rnd(-2, 2)), y: Math.round(y + dy * d * 0.5 + rnd(-2, 2) + 6), age: -1, s: Math.random() < 0.3 ? 2 : 1 }); } }

  burst(x, y, color = 'dust', n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(10, 50);
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 10, g: 60, age: 0, life: rnd(0.3, 0.6), kind: color });
    }
    this.rings.push({ x, y, age: 0 });
  }

  // Żywioły: iskry statusów, fala umiejętności, łuk błyskawicy
  eSpark(x, y, kind, n = 6, sz = 0) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(4, kind === 'storm' ? 60 : 24);
      const v = { fire: [Math.cos(a) * sp * 0.5, -rnd(14, 34), -26, 0.35, 0.7], frost: [Math.cos(a) * sp, -rnd(4, 14), 22, 0.5, 0.9], storm: [Math.cos(a) * sp, Math.sin(a) * sp * 0.7, 0, 0.12, 0.3], steam: [Math.cos(a) * sp * 0.5, -rnd(10, 26), -14, 0.5, 0.9] }[kind];
      this.sparks.push({ x, y, vx: v[0], vy: v[1], g: v[2], age: 0, life: rnd(v[3], v[4]) * (sz > 1 ? 1.4 : 1), kind: 'e_' + kind, big: Math.random() < 0.3, sz });
    }
  }
  // Umiejętność do przodu: fala ognia / lodowe kolce (dir = wersor), pioruny z nieba robi eBolt
  eSweep(x, y, dx, dy, elem) { this.sweeps.push({ x, y, dx, dy, elem, age: 0, life: 0.55, speed: 165, acc: 0 }); this.shake(3); this.boost = 1; }
  eBolt(x, y) {
    const pts = [[x + rnd(-6, 6), y - 130]]; let px = pts[0][0], py = y - 130;
    while (py < y - 4) { py += rnd(9, 15); px += rnd(-7, 7) + (x - px) * 0.18; pts.push([px, Math.min(py, y)]); }
    pts.push([x, y]);
    this.bolts.push({ pts, age: 0, life: 0.34 }); this.eSpark(x, y, 'storm', 22, 2); this.flashWhite(0.28); this.shake(3.5);
  }
  // Eksplozja żywiołu na trafieniu: ogień kula iskier i płomieni, mróz odłamki lodu, burza rozbiegające się błyskawice
  eBlast(x, y, elem) {
    if (elem === 'fire') { this.eSpark(x, y, 'fire', 22, 3); this.eSpark(x, y - 4, 'fire', 10, 2); }
    else if (elem === 'frost') { for (let i = 0; i < 14; i++) { const a = rnd(0, Math.PI * 2), sp = rnd(30, 75); this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 24, g: 120, age: 0, life: rnd(0.4, 0.8), kind: 'e_frost', sz: 3 }); } }
    else if (elem === 'storm') { for (let i = 0; i < 5; i++) { const a = rnd(0, Math.PI * 2), L = rnd(14, 26); this.eArc(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.7, 'storm', 0, true); } this.eSpark(x, y, 'storm', 14, 2); }
    this.flashWhite(0.12);
  }
  eNova(x, y, elem, R) {
    this.novas.push({ x, y, elem, R, age: 0, life: 0.6 }); this.boost = 1;
    if (this.blade) { x = this.blade.x1; y = this.blade.y1; }                  // fala wychodzi z czubka klingi, bez kół na ziemi
    const fa = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[this.faceDir || 'right'];
    for (let i = 0; i < 46; i++) { const a = fa + (i / 45 - 0.5) * 2.3 + (Math.random() - 0.5) * 0.15; this.sparks.push({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 2, vx: Math.cos(a) * R * (1.4 + (i % 3) * 0.5), vy: Math.sin(a) * R * 0.9 - 6, g: elem === 'fire' ? -30 : 10, age: 0, life: rnd(0.25, 0.5), kind: 'e_' + elem, big: i % 3 === 0 }); }
    this.shake(2.5);
  }
  eArc(x1, y1, x2, y2, elem, delay = 0, quiet = false) {
    const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 5)), dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, mk = () => {
      const pts = [[x1, y1]];
      for (let i = 1; i < n; i++) { const o = rnd(-4, 4); pts.push([x1 + dx * i / n - dy / d * o, y1 + dy * i / n + dx / d * o * 0.6]); }
      pts.push([x2, y2]); return pts;
    };
    this.arcs.push({ a: mk(), b: mk(), elem, age: -delay, life: 0.28 });
    if (delay <= 0 && !quiet) this.eSpark(x2, y2, 'storm', 6);
  }
  // Aura klingi: pulsująca poświata (addytywnie), żyłki w kolorze żywiołu (z wsparciem na przemian), wzbijające się płomienie/szron/iskry, rozbłysk czubka
  drawBlade(ctx) {
    if (!this.blade.elem) return;
    const B = this.blade, C = ELEMS[B.elem], C2 = ELEMS[B.sub] || C, t = this.bT, k = 1 + this.boost * 1.6;
    const dx = B.x1 - B.x0, dy = B.y1 - B.y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const pulse = 0.75 + 0.25 * Math.sin(t * 7) + 0.1 * Math.sin(t * 19);
    ctx.globalCompositeOperation = 'lighter';
    const N = Math.max(3, Math.round(L / 6));
    for (let i = 0; i <= N; i++) {
      const f = i / N, x = B.x0 + dx * f, y = B.y0 + dy * f, R = (5 + 4 * f) * k * (0.85 + 0.15 * Math.sin(t * 9 + i)), c = C;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, R);
      g.addColorStop(0, c.glow + Math.round(Math.min(255, 125 * pulse * (0.6 + 0.4 * f) * (1 + this.boost))).toString(16).padStart(2, '0')); g.addColorStop(1, c.glow + '00');
      ctx.fillStyle = g; ctx.fillRect(Math.round(x - R), Math.round(y - R), Math.ceil(R * 2), Math.ceil(R * 2));
    }
    ctx.globalCompositeOperation = 'source-over';
    const tick = Math.floor(t * 16);
    for (let r = 1; r < L; r += 1) {                                            // żyłki wzdłuż klingi: migoczące piksele po obu stronach
      const h = (tick * 7 + Math.floor(r) * 13) % 5, c = (Math.floor(r) % 2 && B.sub) ? C2 : C, f = r / L;
      if (h === 0) continue;
      ctx.globalAlpha = 0.55 + 0.4 * pulse;
      ctx.fillStyle = h === 1 ? c.hi : h === 2 ? c.color : c.lo;
      const o = (h % 2 ? 1 : -1) * (1 + (B.elem === 'fire' && h > 2 ? Math.round(f * 2) : 0));
      ctx.fillRect(Math.round(B.x0 + ux * r + nx * o), Math.round(B.y0 + uy * r + ny * o), 1, 1);
    }
    ctx.globalAlpha = 1;
    const tx = Math.round(B.x1), ty = Math.round(B.y1), s = 2 + Math.round(2 * pulse * k);                // czubek: czterokolcowy rozbłysk
    ctx.fillStyle = C.hi; ctx.fillRect(tx, ty, 1, 1);
    ctx.globalAlpha = 0.8; ctx.fillStyle = C.color;
    for (let i = 1; i <= s; i++) { ctx.fillRect(tx + i, ty, 1, 1); ctx.fillRect(tx - i, ty, 1, 1); ctx.fillRect(tx, ty + i, 1, 1); ctx.fillRect(tx, ty - i, 1, 1); }
    ctx.globalAlpha = 1;
    if (B.elem === 'storm' || B.sub === 'storm') {                              // burza: krótkie łuki odskakujące od klingi
      if (tick !== this.bArcT) {
        this.bArcT = tick; this.bArcs = [];
        for (let n = 0; n < 2 + Math.round(this.boost * 3); n++) {
          const f = Math.random(), x = B.x0 + dx * f, y = B.y0 + dy * f, side = Math.random() < 0.5 ? 1 : -1, pts = [[x, y]];
          let px = x, py = y; for (let j = 0; j < 4; j++) { px += nx * side * rnd(1, 3) + rnd(-1.5, 1.5); py += ny * side * rnd(1, 3) + rnd(-1.5, 1.5) - 0.5; pts.push([px, py]); }
          this.bArcs.push(pts);
        }
      }
      for (const pts of this.bArcs) for (let j = 0; j < pts.length - 1; j++) {
        const x0 = pts[j][0], y0 = pts[j][1], x1 = pts[j + 1][0], y1 = pts[j + 1][1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
        for (let q = 0; q <= n; q++) { ctx.fillStyle = q % 2 ? ELEMS.storm.hi : ELEMS.storm.lo; ctx.fillRect(Math.round(x0 + (x1 - x0) * q / n), Math.round(y0 + (y1 - y0) * q / n), 1, 1); }
      }
    }
  }
  number(x, y, text, color = '#ffffff', big = false) { this.numbers.push({ x, y, text, color, big, age: 0, dx: rnd(-4, 4) }); }
  shake(m) { this.shakeMag = Math.max(this.shakeMag, m); }
  flashHurt() { this.hurt = 1; }
  shakeOffset() { return this.shakeMag > 0.2 ? [Math.round(rnd(-1, 1) * this.shakeMag), Math.round(rnd(-1, 1) * this.shakeMag)] : [0, 0]; }

  // Chwilowe światła od trafień (dla renderera: oświetlają otoczenie w półmroku i nocą)
  lights() {
    const L = this.stars.map((st) => ({ x: st.x, y: st.y, r: st.big ? 74 : 50, strength: (st.big ? 1.5 : 1.05) * (1 - st.age / 0.14) }));
    if (this.blade && this.blade.elem) L.push({ x: this.blade.x1, y: this.blade.y1, r: 44 + 30 * this.boost, strength: (0.55 + 0.25 * Math.sin(this.bT * 7) + this.boost) });
    for (const w of this.sweeps) if (w.age < w.life) { const d = w.speed * w.age; L.push({ x: w.x + w.dx * d, y: w.y + w.dy * d - 6, r: 60, strength: 1.4 }); }
    for (const b of this.bolts) { const e = b.pts[b.pts.length - 1]; L.push({ x: e[0], y: e[1] - 20, r: 90, strength: 2 * (1 - b.age / b.life) }); }
    for (const n of this.novas) L.push({ x: n.x, y: n.y - 6, r: n.R * 1.4, strength: 1.3 * (1 - n.age / n.life) });
    for (const a of this.arcs) if (a.age >= 0) { const e = a.a[a.a.length - 1]; L.push({ x: e[0], y: e[1], r: 40, strength: 1.2 * (1 - a.age / a.life) }); }
    return [...L, ...this.great.lights()];
  }

  update(dt) {
    this.great.update(dt); this.aura.update(dt);
    for (const s of this.sparks) {
      s.age += dt; s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.kind === 'blood' && s.y >= s.ground && !s.landed) { s.landed = true; this.stains.push({ x: Math.round(s.x), y: Math.round(s.ground), age: 0, s: Math.random() < 0.3 ? 2 : 1 }); s.age = s.life; }
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life);
    for (const n of this.numbers) n.age += dt;
    this.numbers = this.numbers.filter((n) => n.age < 0.9);
    for (const s of this.stars) s.age += dt;
    this.stars = this.stars.filter((s) => s.age < 0.14);
    for (const sl of this.slashes) sl.age += dt;
    this.slashes = this.slashes.filter((q) => q.age < 0.16);
    for (const wv of this.waves) wv.age += dt;
    this.waves = this.waves.filter((q) => q.age < 0.28);
    this.white = Math.max(0, this.white - dt * 3);
    this.boost = Math.max(0, this.boost - dt * 1.4); this.bT += dt;
    for (const w of this.sweeps) {                                              // fala ognia/lodu biegnąca do przodu
      w.age += dt;
      const d = w.speed * Math.min(w.age, w.life), px = w.x + w.dx * d, py = w.y + w.dy * d, spread = 4 + d * 0.28;
      if (w.age < w.life) {
        if (w.elem === 'fire') for (let i = 0; i < 7; i++) { const o = rnd(-spread, spread); this.eSpark(px - w.dy * o, py + w.dx * o * 0.6, 'fire', 1, 3); }
        else if (w.elem === 'frost') {
          w.acc += dt;
          while (w.acc > 0.035) { w.acc -= 0.035; const o = rnd(-spread, spread) * 1.1; this.spikes.push({ x: Math.round(px - w.dy * o), y: Math.round(py + w.dx * o * 0.6), h: Math.round(rnd(11, 22)), w: Math.round(rnd(2, 4)), age: -rnd(0, 0.06), life: 0.75 }); this.eSpark(px - w.dy * o, py, 'frost', 2, 2); }
        }
      }
    }
    this.sweeps = this.sweeps.filter((w) => w.age < w.life + 0.8);
    for (const sp of this.spikes) sp.age += dt;
    this.spikes = this.spikes.filter((sp) => sp.age < sp.life);
    for (const b of this.bolts) b.age += dt;
    this.bolts = this.bolts.filter((b) => b.age < b.life);
    for (const nv of this.novas) nv.age += dt;
    this.novas = this.novas.filter((q) => q.age < q.life);
    for (const ar of this.arcs) ar.age += dt;
    this.arcs = this.arcs.filter((q) => q.age < q.life);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < 0.3);
    for (const s of this.stains) s.age += dt;
    this.stains = this.stains.filter((s) => s.age < 14);
    if (this.stains.length > 60) this.stains.splice(0, this.stains.length - 60);
    this.shakeMag *= Math.pow(0.002, dt);
    this.hurt = Math.max(0, this.hurt - dt * 2.4);
    this.lowPulse += dt;
  }

  // Plamy krwi leżą na ziemi (pod postaciami)
  drawGround(ctx) {
    this.great.drawGround(ctx); this.aura.drawBack(ctx);
    for (const s of this.stains) {
      ctx.globalAlpha = 0.7 * Math.min(1, (14 - Math.max(0, s.age)) / 5);
      ctx.fillStyle = s.age < 1 ? '#7a1a24' : '#4a1018';
      ctx.fillRect(s.x, s.y, s.s + 1, s.s);
    }
    ctx.globalAlpha = 1;
  }

  // Iskry, gwiazdy uderzenia, kółka kurzu i cyfry (nad postaciami)
  drawWorld(ctx) {
    this.great.draw(ctx, performance.now() / 1000); this.aura.drawFront(ctx);
    for (const r of this.rings) {
      const t = r.age / 0.3, rad = 3 + t * 9;
      ctx.globalAlpha = 0.6 * (1 - t);
      ctx.fillStyle = '#c8b090';
      for (let a = 0; a < 16; a++) { const th = a * Math.PI / 8; ctx.fillRect(Math.round(r.x + Math.cos(th) * rad), Math.round(r.y + Math.sin(th) * rad * 0.5), 1, 1); }
    }
    ctx.globalAlpha = 1;
    for (const s of this.sparks) {
      const t = s.age / s.life;
      if (s.kind === 'spark') {
        ctx.fillStyle = t < 0.25 ? '#ffffff' : t < 0.55 ? '#ffe28a' : '#e8892a';
        ctx.globalAlpha = t > 0.8 ? 0.6 : 1;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.big ? 2 : 1, s.big ? 2 : 1);
      } else if (s.kind.startsWith('e_')) {
        const k = s.kind.slice(2), big = s.sz ? (t < 0.65 ? s.sz : Math.max(1, s.sz - 1)) : s.big && t < 0.6 ? 2 : 1;
        if (k === 'steam') { ctx.globalAlpha = 0.55 * (1 - t); ctx.fillStyle = '#e8f0f8'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3); continue; }
        const C = ELEMS[k];
        ctx.globalAlpha = t > 0.8 ? 0.6 : 1; ctx.fillStyle = t < 0.3 ? C.hi : t < 0.65 ? C.color : C.lo;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), big, big);
      } else if (s.kind === 'blood') {
        ctx.globalAlpha = 1; ctx.fillStyle = '#8a1c28'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
      } else {
        ctx.globalAlpha = 0.7 * (1 - t); ctx.fillStyle = t < 0.5 ? '#b09878' : '#8a7458'; ctx.fillRect(Math.round(s.x), Math.round(s.y), t < 0.5 ? 2 : 1, t < 0.5 ? 2 : 1);
      }
    }
    ctx.globalAlpha = 1;
    for (const wv of this.waves) {                                              // pierścień fali uderzeniowej
      const t = wv.age / 0.28, rad = 4 + t * (wv.big ? 30 : 20);
      ctx.globalAlpha = 0.8 * (1 - t); ctx.fillStyle = wv.big ? '#ffe08a' : '#ffffff';
      for (let a = 0; a < 40; a++) { const th = a * Math.PI / 20; ctx.fillRect(Math.round(wv.x + Math.cos(th) * rad), Math.round(wv.y + Math.sin(th) * rad * 0.6), 1, 1); }
    }
    ctx.globalAlpha = 1;
    for (const sl of this.slashes) {                                            // rozcięcie w poprzek trafienia
      const L = (sl.big ? 13 : 9) * Math.min(1, sl.age / 0.04 + 0.3), fade = 1 - sl.age / 0.16;
      ctx.globalAlpha = Math.max(0.3, fade);
      for (let i = -L; i <= L; i += 0.5) {
        const w = Math.abs(i) / L, x = Math.round(sl.x + sl.dx * i), y = Math.round(sl.y + sl.dy * i * 0.8);
        ctx.fillStyle = w < 0.5 ? '#ffffff' : '#ffe8a8'; ctx.fillRect(x, y, 1, 1);
        if (w < 0.3) { ctx.fillRect(x + 1, y, 1, 1); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';                                    // ciepła poświata trafienia
    for (const st of this.stars) {
      const R = st.big ? 18 : 12, g = ctx.createRadialGradient(st.x, st.y, 1, st.x, st.y, R);
      g.addColorStop(0, `rgba(255,220,140,${0.55 * (1 - st.age / 0.14)})`); g.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = g; ctx.fillRect(st.x - R, st.y - R, R * 2, R * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const st of this.stars) {                                              // 4-promienna gwiazda uderzenia
      const L = (st.big ? 7 : 5) * (1 - st.age / 0.14 * 0.5), x = Math.round(st.x), y = Math.round(st.y);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 1, 3, 3);
      for (let i = 2; i <= L; i++) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x - i, y, 1, 1); ctx.fillRect(x, y + i, 1, 1); ctx.fillRect(x, y - i, 1, 1); }
      ctx.fillStyle = '#ffe28a';
      for (const [ox, oy] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) ctx.fillRect(x + ox, y + oy, 1, 1);
    }
    for (const sp of this.spikes) {                                              // lodowe kolce wyrastające z ziemi
      if (sp.age < 0) continue;
      const u = sp.age / sp.life, grow = Math.min(1, u * 4), h = Math.round(sp.h * grow), C = ELEMS.frost;
      ctx.globalAlpha = u > 0.65 ? 1 - (u - 0.65) / 0.35 : 1;
      for (let r = 0; r < h; r++) {
        const wd = Math.max(0, Math.round(sp.w * (1 - r / sp.h))), y = sp.y - r;
        ctx.fillStyle = C.lo; ctx.fillRect(sp.x - wd, y, wd * 2 + 1, 1);
        ctx.fillStyle = C.color; ctx.fillRect(sp.x - wd + 1, y, Math.max(1, wd), 1);
        ctx.fillStyle = C.hi; ctx.fillRect(sp.x - wd, y, 1, 1);
      }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sp.x, sp.y - h, 1, 1);
    }
    ctx.globalAlpha = 1;
    for (const b of this.bolts) {                                                // pioruny z nieba
      const f = 1 - b.age / b.life, C = ELEMS.storm;
      for (let i = 0; i < b.pts.length - 1; i++) {
        const [x0, y0] = b.pts[i], [x1, y1] = b.pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
        for (let q = 0; q <= n; q++) {
          const x = Math.round(x0 + (x1 - x0) * q / n), y = Math.round(y0 + (y1 - y0) * q / n);
          ctx.globalAlpha = 0.5 * f; ctx.fillStyle = C.lo; ctx.fillRect(x - 2, y, 5, 1);
          ctx.globalAlpha = f; ctx.fillStyle = C.color; ctx.fillRect(x - 1, y, 3, 1);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (this.blade) {
      if (!this.blade.big) this.drawBlade(ctx);
      if (this.blade.support) drawSupport(ctx, this.blade.support, this.sx, this.sy, this.bT, this.blade.lvl, { dx: this.blade.x1 - this.blade.x0, dy: this.blade.y1 - this.blade.y0 });
    }
    for (const ar of this.arcs) {                                              // łuk błyskawicy: rdzeń biały, obwódka w kolorze burzy
      if (ar.age < 0) continue;
      const C = ELEMS[ar.elem], pts = Math.floor(ar.age * 40) % 2 ? ar.b : ar.a, fade = 1 - ar.age / ar.life;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
        for (let k = 0; k <= L; k++) {
          const x = Math.round(x0 + (x1 - x0) * k / L), y = Math.round(y0 + (y1 - y0) * k / L);
          ctx.globalAlpha = 0.5 * fade; ctx.fillStyle = C.lo; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
          ctx.globalAlpha = fade; ctx.fillStyle = C.hi; ctx.fillRect(x, y, 2, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (!this.numbersApart) for (const n of this.numbers) this.drawNumber(ctx, n);   // przy kamerze myszą rysuje je renderer
    ctx.globalAlpha = 1;
  }

  drawNumber(ctx, n) {
    const t = n.age / 0.9, rise = Math.min(1, t * 2.2);
    ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    drawText(ctx, n.text, n.x + n.dx * rise, n.y - 4 - rise * (n.big ? 16 : 12), n.color, n.big ? (n.age < 0.09 ? 4 : n.age < 0.18 ? 3 : 2) : (n.age < 0.07 ? 2 : 1));
  }

  // Czerwony błysk po ranie i pulsujące ciemne brzegi przy niskim zdrowiu (rysowane na gotowym obrazie)
  drawPost(ctx, w, h, hpFrac) {
    const low = hpFrac < 0.3 ? (0.5 + 0.5 * Math.sin(this.lowPulse * 5)) * (0.3 - hpFrac) / 0.3 : 0;
    if (this.white > 0.01) { ctx.fillStyle = `rgba(255,248,230,${this.white})`; ctx.fillRect(0, 0, w, h); }
    const a = Math.max(this.hurt * 0.55, low * 0.5);
    if (a <= 0.01) return;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    g.addColorStop(0, 'rgba(120,10,24,0)');
    g.addColorStop(1, `rgba(140,14,28,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}
