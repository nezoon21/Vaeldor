// Efekty kamieni wspomagających (docs/kamienie_efektow.md): 9 motywów krain wokół broni, rozsyp po ciosie i efekt finiszera (poziom 3).
// drawStone(ctx, kind, mx, my, t, lvl, axis): (mx,my) = środek klingi, lvl 1-3 gęstość, axis = {dx,dy} od jelca do czubka (dla pnączy).
// Stonowane kolory, drobne światło, nic nie błyska.

import { drawThorn } from './thorn_fx.js';
import { drawTrial, isTrial, TRIAL_COL } from './trial_fx.js';
export const STONE_COL = { klon: '#c9742e', swietlik: '#e0c060', ciern: '#6f8a4a', iskra: '#e08a3a', popiol: '#9a948e', szron: '#a8d0e8', cma: '#c8c4d8', korona: '#d8c88a' };
export const isStoneKind = (k) => !!STONE_COL[k];
Object.assign(STONE_COL, TRIAL_COL);

const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const clamp = (x) => Math.max(0, Math.min(1, x));
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function stamp(c, x, y, rows, pal, flip) {
  x = Math.round(x - rows[0].length / 2); y = Math.round(y - rows.length / 2);
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const col = pal[flip ? rows[j][rows[j].length - 1 - i] : rows[j][i]];
    if (col) px(c, x + i, y + j, col);
  }
}

const LEAF = [                                                       // liść klonu: płasko, bokiem, z krawędzi
  ['...o...', '.o.a.o.', '.oaAao.', 'oaaAaao', '.oaAao.', '..oso..', '...s...'],
  ['..o..', '.oAo.', 'oaAo.', '.oaao', '..os.', '...s.'],
  ['...o', '..ao', '.aA.', 'oa..', 's...'],
];
const LEAF_PAL = [{ o: '#5a2414', a: '#a84a22', A: '#d07a30', s: '#5a3a1c' }, { o: '#6a3a12', a: '#c07a28', A: '#e0a648', s: '#5a3a1c' }];
const CRYSTAL = [['.w.', 'wbd', 'wbd', 'bbd', '.d.'], ['.w.', 'wbd', '.d.']];
const CRYSTAL_PAL = { w: '#e8f6ff', b: '#9cc8e4', d: '#4a7098' };
const MOTH = [['oo...oo', 'oWo.oWo', 'oWWkWWo', '.oWkWo.', '..okko.', '...o...'], ['.......', '..o.o..', '.oWkWo.', '.oWkWo.', '..oko..', '...o...']];
const MOTH_PAL = { o: '#4a4660', W: '#d6d2e4', k: '#8a86a4' };
const CROWN = ['g.....g.....g', 'gg...ggg...gg', 'ggg.gg.gg.ggg', 'g.ggg...ggg.g', 'ggggggggggggg', 'dhdddhhhddhdd', 'ggggggggggggg'];
const CROWN_PAL = { g: '#cbb470', d: '#8a764a', h: '#f2e8c0' };

const COUNT = { klon: [8, 12, 16], swietlik: [6, 9, 13], iskra: [14, 22, 30], popiol: [16, 26, 36], szron: [8, 13, 18], cma: [3, 4, 5], korona: [3, 6, 10], ciern: [1, 1, 2] };

function glow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2), Math.ceil(r * 2));
}

export function drawStone(ctx, kind, mx, my, t, lvl = 1, axis = null) {
  if (!STONE_COL[kind]) return;
  if (isTrial(kind)) { const a = axis || { dx: 18, dy: -24 }; drawTrial(ctx, kind, mx - a.dx / 2, my - a.dy / 2, mx + a.dx / 2, my + a.dy / 2, t, lvl); return; }
  const L = Math.max(1, Math.min(3, lvl)), n = COUNT[kind][L - 1], old = ctx.globalAlpha;
  if (kind === 'ciern') { const a = axis || { dx: 18, dy: -24 }; drawThorn(ctx, mx - a.dx / 2, my - a.dy / 2, mx + a.dx / 2, my + a.dy / 2, t, L); }
  else if (kind === 'klon') {
    for (let i = 0; i < n; i++) {
      const k = t / 2.6 + rnd(i + 1), cyc = Math.floor(k), ph = k - cyc;
      const sw = ph * 9 + i * 2.4 + t * 0.6, x = mx + Math.cos(sw) * (10 + rnd(i * 5 + cyc) * 14), y = my - 24 + ph * 46 + Math.sin(sw) * 4;
      const f = Math.floor(t * 4 + i) % 4;
      ctx.globalAlpha = clamp(ph / 0.12) * clamp((1 - ph) / 0.22);
      stamp(ctx, x, y, LEAF[i % 3 === 2 ? 2 : f === 3 ? 2 : f % 2], LEAF_PAL[i % 2], f === 2);
    }
  } else if (kind === 'swietlik') {
    for (let i = 0; i < n; i++) {
      const sp = 0.35 + rnd(i + 3) * 0.4, x = mx + Math.sin(t * sp + i * 1.9) * (14 + rnd(i) * 12) + Math.sin(t * 1.7 + i) * 3, y = my + Math.cos(t * sp * 1.3 + i * 4.1) * (10 + rnd(i + 9) * 12);
      const b = 0.55 + 0.45 * Math.sin(t * 1.6 + i * 2.3);
      ctx.globalAlpha = 1; glow(ctx, x, y, 6, '224,184,88', 0.45 * b);
      ctx.globalAlpha = 0.35 + 0.65 * b; px(ctx, x, y, '#f8e498', 2, 1); px(ctx, x, y + 1, '#c89a40', 2, 1);
      ctx.globalAlpha = 0.6; px(ctx, x - 1, y - 1, '#3a3420');
    }
  } else if (kind === 'iskra') {
    for (let i = 0; i < n; i++) {
      const T = 0.9 + rnd(i) * 0.5, k = t / T + rnd(i + 2), cyc = Math.floor(k), ph = k - cyc, dir = rnd(i * 3 + cyc) < 0.5 ? -1 : 1;
      const x = mx + (rnd(i * 11 + cyc) - 0.5) * 22 + dir * ph * (4 + rnd(i + cyc) * 9), y = my - 6 + (rnd(i * 7 + cyc) - 0.5) * 14 - Math.sin(ph * 2.4) * 7 + ph * ph * 30;
      ctx.globalAlpha = clamp((1 - ph) / 0.35);
      const grit = i % 5 === 4, col = grit ? '#8a8690' : ph < 0.25 ? '#f8d890' : ph < 0.6 ? '#e08a3a' : '#a0421e';
      px(ctx, x, y, col); if (!grit && ph < 0.45) px(ctx, x - dir, y - 1, '#c0602a');
    }
  } else if (kind === 'popiol') {
    for (let i = 0; i < n; i++) {
      const k = t / (2.4 + rnd(i) * 1.4) + rnd(i + 4), cyc = Math.floor(k), ph = k - cyc;
      const x = mx + (rnd(i * 13 + cyc) - 0.5) * 34 + Math.sin(ph * 6 + i) * 4, y = my + 18 - ph * 42;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
      if (i % 6 === 0) { glow(ctx, x, y, 3, '210,110,50', 0.3); px(ctx, x, y, '#d8743a'); }
      else if (i % 3 === 0) { px(ctx, x, y, '#8a847e', 2, 1); px(ctx, x + 1, y + 1, '#55504e'); }
      else px(ctx, x, y, i % 2 ? '#b4aea6' : '#6e6864');
    }
  } else if (kind === 'szron') {
    for (let i = 0; i < n; i++) {
      const k = t / (2.8 + rnd(i) * 1.2) + rnd(i + 6), cyc = Math.floor(k), ph = k - cyc;
      const x = mx + (rnd(i * 17 + cyc) - 0.5) * 36 + Math.sin(ph * 4 + i) * 2, y = my + 14 - ph * 34;
      ctx.globalAlpha = Math.sin(ph * Math.PI);
      if (i % 3 === 2) { px(ctx, x, y - 1, '#cfe8f8', 1, 3); px(ctx, x - 1, y, '#cfe8f8', 3, 1); }
      else stamp(ctx, x, y, CRYSTAL[i % 3], CRYSTAL_PAL);
    }
    for (let i = 0; i < n; i++) { const ph = (t * 0.6 + rnd(i + 40)) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.5; px(ctx, mx + (rnd(i + 41) - 0.5) * 30, my + 16 - ph * 8, '#dff0fc'); }
  } else if (kind === 'cma') {
    for (let i = 0; i < n; i++) {
      const sp = 0.45 + i * 0.09, a = t * sp * (i % 2 ? -1 : 1) + i * 2.1, r = 8 + rnd(i + 8) * 9 + Math.sin(t * 0.8 + i) * 3;
      const x = mx + Math.cos(a) * r, y = my + Math.sin(a * 1.4) * r * 0.9;
      ctx.globalAlpha = 1; glow(ctx, x, y, 6, '190,186,220', 0.16);
      for (let k = 1; k <= 2; k++) { ctx.globalAlpha = 0.45 / k; px(ctx, mx + Math.cos(a - k * 0.2 * (i % 2 ? -1 : 1)) * r, my + Math.sin((a - k * 0.2 * (i % 2 ? -1 : 1)) * 1.4) * r * 0.9 + 2, '#c8c4d8'); }
      ctx.globalAlpha = 0.88;
      stamp(ctx, x, y, MOTH[Math.floor(t * 3.5 + i * 0.7) % 3 === 0 ? 1 : 0], MOTH_PAL);
    }
  } else if (kind === 'korona') {
    const x = mx + Math.sin(t * 13) * (Math.sin(t * 2.3) > 0.6 ? 0.8 : 0.2), y = my - 24 + Math.sin(t * 1.2) * 1.5;
    ctx.globalAlpha = 1; glow(ctx, x, y, 13, '216,196,130', 0.14 + 0.04 * L);
    ctx.globalAlpha = 0.45 + 0.1 * L + 0.07 * Math.sin(t * 3.1);
    stamp(ctx, x, y, CROWN, CROWN_PAL);
    for (let i = 0; i < n; i++) { const ph = (t / 2.4 + rnd(i + 2)) % 1; ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.7; px(ctx, x + (rnd(i * 9 + Math.floor(t / 2.4 + rnd(i + 2))) - 0.5) * 18, y + 4 + ph * 22, i % 2 ? '#e8dcae' : '#a89460'); }
  }
  ctx.globalAlpha = old;
}

// jedna drobina danego motywu (rozsyp po ciosie i przylot w panelu kamieni)
export function stoneBit(c, kind, x, y, i, t) {
  if (isTrial(kind)) { px(c, x, y, TRIAL_COL[kind], 2, 1); px(c, x + (i % 2), y - 1, i % 3 ? TRIAL_COL[kind] : '#fff4e0'); }
  else if (kind === 'klon') stamp(c, x, y, LEAF[(Math.floor(t * 8) + i) % 2 ? 2 : 1], LEAF_PAL[i % 2], i % 3 === 0);
  else if (kind === 'swietlik') { glow(c, x, y, 4, '224,184,88', 0.3); px(c, x, y, '#f4dc8c'); }
  else if (kind === 'ciern') { px(c, x, y, '#6f8a4a', 2, 1); px(c, x + 1, y - 1, '#d8c4a0'); px(c, x - 1, y + 1, '#3c4c2a'); }
  else if (kind === 'iskra') { px(c, x, y, i % 2 ? '#f8d890' : '#e08a3a'); px(c, x - 1, y - 1, '#a0421e'); }
  else if (kind === 'popiol') px(c, x, y, i % 5 ? (i % 2 ? '#b4aea6' : '#6e6864') : '#d8743a', 2, 1);
  else if (kind === 'szron') stamp(c, x, y, CRYSTAL[1], CRYSTAL_PAL);
  else if (kind === 'cma') stamp(c, x, y, MOTH[(Math.floor(t * 7) + i) % 2], MOTH_PAL);
  else if (kind === 'korona') { px(c, x, y - 1, '#f2e8c0'); px(c, x - 1, y, '#cbb470', 3, 1); }
}

// Rozsyp po ciosie (poziom 2+); finisher (big i poziom 3) dodaje motyw: krąg drobin, a dla korony znak nad celem.
export function drawStoneBurst(c, kind, x0, y0, age, dur, big, lvl, seed) {
  if (age > dur) return;
  const u = age / dur, e = 1 - (1 - u) ** 2, n = (big ? 16 : 7) + (lvl - 1) * 3, old = c.globalAlpha;
  const rise = { swietlik: -16, popiol: -20, szron: -10, cma: -14, korona: -8 }[kind] || 16;
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i) * 6.283, v = 12 + rnd(seed + i + 20) * (big ? 26 : 16);
    c.globalAlpha = 1 - clamp((u - 0.6) / 0.4);
    stoneBit(c, kind, x0 + Math.cos(a) * v * e, y0 + Math.sin(a) * v * e * 0.7 + u * u * rise, i, u);
  }
  if (big && lvl >= 3) {
    const R = 8 + e * 24;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + u * 2.2; c.globalAlpha = 1 - u; stoneBit(c, kind, x0 + Math.cos(a) * R, y0 + Math.sin(a) * R * 0.5 + 6, i, u); }
    if (kind === 'korona') { c.globalAlpha = (1 - u) * 0.8; stamp(c, x0, y0 - 14 - e * 6, CROWN, CROWN_PAL); }
  }
  c.globalAlpha = old;
}
