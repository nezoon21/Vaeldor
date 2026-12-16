// Oprawa Sieci Zasłony: gwiezdne tło, ramy węzłów i animacja odblokowania.
import { treeIcon, iconFor } from './treeicons.js';
import { pixelText, wrap } from './pixelfont.js';

export const SIZE = { start: 30, small: 16, active: 30, mod: 23, key: 34, bridge: 24, mastery: 32, spec: 36, notable: 30, great: 38, title: 48 };
const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- niebo
let neb = null;
function nebula() {
  if (neb) return neb;
  neb = document.createElement('canvas'); neb.width = neb.height = 512;
  const g = neb.getContext('2d');
  const cols = ['96,52,150', '34,74,150', '24,110,120', '130,44,90', '70,40,120'];
  for (let i = 0; i < 60; i++) {
    const x = rnd(i, 2) * 512, y = rnd(i, 3) * 512, r = 30 + rnd(i, 4) * 110, c = cols[i % cols.length];
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {          // kafel bez szwów
      if (x + ox + r < 0 || x + ox - r > 512 || y + oy + r < 0 || y + oy - r > 512) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, `rgba(${c},.13)`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  return neb;
}
export function sky(g, W, H, cam, z, now) {
  const bg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * .75);
  bg.addColorStop(0, '#171129'); bg.addColorStop(1, '#05040b');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  const n = nebula(), S = 1024, ox = ((-cam.x * z * .12) % S + S) % S, oy = ((-cam.y * z * .12) % S + S) % S;
  for (let x = ox - S; x < W; x += S) for (let y = oy - S; y < H; y += S) g.drawImage(n, x, y, S, S);
  g.imageSmoothingEnabled = false;
  const T = 1400;
  for (const [layer, count, par, size] of [[1, 420, .08, 1], [2, 200, .22, 2], [3, 60, .45, 2]]) {
    for (let i = 0; i < count; i++) {
      const x0 = ((rnd(i, layer) * T - cam.x * z * par) % T + T) % T, y0 = ((rnd(i, layer + 9) * T - cam.y * z * par) % T + T) % T;
      if (x0 > W && x0 - T < -4) continue;
      const tw = .55 + .45 * Math.sin(now * (.8 + rnd(i, 5) * 2) + i);
      g.globalAlpha = (layer === 1 ? .5 : .85) * tw;
      g.fillStyle = ['#ffffff', '#bcd0ff', '#ffe2b0', '#c8b0ff'][i % 4];
      for (const x of [x0, x0 - T]) for (const y of [y0, y0 - T]) {
        if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
        g.fillRect(x | 0, y | 0, size, size);
        if (layer === 3 && i % 4 === 0) { const k = 2 + tw * 4; g.fillRect((x - k) | 0, y | 0, k * 2 + 2, 1); g.fillRect((x + 1) | 0, (y - k) | 0, 1, k * 2 + 2); }
      }
    }
  }
  // spadająca gwiazda co kilka sekund
  const cyc = Math.floor(now / 7), ph = (now % 7) / .9;
  if (ph < 1) {
    const sx = rnd(cyc, 21) * W, sy = rnd(cyc, 22) * H * .5;
    for (let i = 0; i < 26; i++) { const k = ph * 340 - i * 5; if (k < 0) break; g.globalAlpha = (1 - i / 26) * (1 - ph); g.fillStyle = '#e8f0ff'; g.fillRect(sx + k, sy + k * .45, 3, 2); }
  }
  g.globalAlpha = 1;
}

// ---- węzeł: rama + ikona, rysowane raz w rozdzielczości pikselowej
const SH = {
  circle: (x, y) => Math.hypot(x, y), square: (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * .58),
  octagon: (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * .72), diamond: (x, y) => (Math.abs(x) + Math.abs(y)) * .74,
  arch: (x, y) => (y < 0 ? Math.hypot(x, y) : Math.max(Math.abs(x), y)),
};
const FRAME = { start: 'octagon', small: 'circle', notable: 'circle', active: 'square', mod: 'circle', key: 'octagon', bridge: 'arch', mastery: 'octagon', spec: 'octagon', great: 'square', title: 'octagon' };
const METAL = { own: ['#2a1606', '#fff4c0', '#ecb640', '#8a5614'], can: ['#1a1008', '#e8c884', '#a67c34', '#553718'], locked: ['#09070c', '#b0a8c4', '#716988', '#3c354c'] };
const DOT = { hpPct: '#e0485a', manaPct: '#4ea0f0', staPct: '#6fd05a', atkPct: '#ff8a34', def: '#b8c4e0', crit: '#f6d84a', carry: '#c89460', resFire: '#ff6a2a', resFrost: '#8ee8ff', resStorm: '#b08aff', resEarth: '#b8a048' };
const art = new Map();
export function nodeArt(n, state) {
  const small = n.t === 'small', icon = small ? null : iconFor(n);
  const key = `${n.t}|${state}|${small ? Object.keys(n.stats || {})[0] : icon}|${n.t === 'mod' ? 'm' : ''}`;
  if (art.has(key)) return art.get(key);
  const N = small ? 13 : 32, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), f = SH[FRAME[n.t]], R = N / 2 - .2, m = METAL[state];
  if (!small) g.drawImage(treeIcon(icon), 4, 4);
  const d = g.getImageData(0, 0, N, N), p = d.data;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const set = (i, c) => { [p[i], p[i + 1], p[i + 2]] = hex(c); p[i + 3] = 255; };
  const ring = small ? 3.1 : 4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, u = x + .5 - N / 2, v = y + .5 - N / 2, depth = R - f(u, v), lit = (-u - v) / N;
    if (depth < 0) { p[i + 3] = 0; continue; }
    if (depth < 1) set(i, m[0]);
    else if (depth < ring - 1) set(i, lit > .16 ? m[1] : lit < -.16 ? m[3] : m[2]);
    else if (depth < ring) set(i, m[0]);
    else if (small) {
      const c = DOT[Object.keys(n.stats || {})[0]] || '#8fd8e0';
      set(i, state === 'locked' ? '#1a1524' : lit > .12 ? '#ffffff' : c);
      if (state === 'can' && lit <= .12) for (let k = 0; k < 3; k++) p[i + k] *= .6;
    } else if (state !== 'own') {
      if (!p[i + 3]) set(i, '#140f1c');
      const gray = p[i] * .3 + p[i + 1] * .5 + p[i + 2] * .2, keep = state === 'can' ? .85 : .5, dim = state === 'can' ? .92 : .72;
      for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] * keep + gray * (1 - keep)) * dim + (state === 'locked' ? [6, 4, 14][k] : 0);
    } else if (!p[i + 3]) set(i, '#1c1420');
  }
  g.putImageData(d, 0, 0);
  if (n.t === 'mod') { g.fillStyle = m[0]; g.fillRect(21, 21, 11, 11); g.fillStyle = m[2]; g.fillRect(22, 22, 9, 9); g.fillStyle = m[0]; g.fillRect(23, 25, 7, 3); g.fillRect(25, 23, 3, 7); }
  art.set(key, cv);
  return cv;
}

export function drawNode(g, n, state, x, y, size, now) {
  const can = state === 'can', big = n.t === 'title' || n.t === 'great' || n.t === 'spec';
  if (can || (state === 'own' && big)) {                                     // poświata
    const r = size * (.95 + .08 * Math.sin(now * 3 + n.x)), gr = g.createRadialGradient(x, y, size * .3, x, y, r);
    gr.addColorStop(0, can ? 'rgba(255,210,110,.45)' : 'rgba(255,190,90,.35)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (n.t === 'title' || n.t === 'spec') {                                   // promienie wokół tytułu
    g.save(); g.translate(x, y); g.rotate(now * (state === 'own' ? .35 : .08));
    g.fillStyle = state === 'own' ? '#e8b040' : state === 'can' ? '#8a6a34' : '#3a3350';
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const len = size * (i % 2 ? .66 : .8); g.beginPath(); g.moveTo(-size * .08, -size * .4); g.lineTo(0, -len); g.lineTo(size * .08, -size * .4); g.fill(); }
    g.restore();
  }
  const a = nodeArt(n, state);
  g.imageSmoothingEnabled = size < a.width;
  g.drawImage(a, Math.round(x - size / 2), Math.round(y - size / 2), Math.round(size), Math.round(size));
  g.imageSmoothingEnabled = false;
}

export function label(g, text, x, y, k, top, bottom) {
  const c = pixelText(text, top, bottom);
  g.imageSmoothingEnabled = k < 1;
  g.drawImage(c, Math.round(x - c.width * k / 2), Math.round(y - c.height * k / 2), Math.round(c.width * k), Math.round(c.height * k));
  g.imageSmoothingEnabled = false;
}

// ---- odblokowanie: światło biegnie drogą (TRAVEL), potem rozbłysk, fale i iskry; wielkie węzły dostają wstęgę
export const TRAVEL = .32;
export function burst(g, x, y, size, t, big) {                               // t: sekundy od dotarcia światła
  if (t < 0) return;
  if (t < .35) {
    const r = size * (.6 + t * 4), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,252,220,${.95 * (1 - t / .35)})`); gr.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const [delay, col] of [[0, '255,224,140'], [.14, '130,230,240'], ...(big ? [[.3, '200,150,255']] : [])]) {
    const k = (t - delay) / .7;
    if (k <= 0 || k >= 1) continue;
    g.strokeStyle = `rgba(${col},${1 - k})`; g.lineWidth = Math.max(1, 5 * (1 - k));
    g.beginPath(); g.arc(x, y, size * (.5 + k * (big ? 4.5 : 2.4)), 0, 7); g.stroke();
  }
  if (big && t < 1.6) {
    g.save(); g.translate(x, y); g.rotate(t * .7); g.globalAlpha = .4 * Math.sin(Math.PI * t / 1.6); g.fillStyle = '#ffd878';
    for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-size * .22, -size * 4); g.lineTo(size * .22, -size * 4); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  const n = big ? 60 : 28;
  for (let i = 0; i < n; i++) {
    const life = .6 + rnd(i, 31) * .7, k = t / life;
    if (k >= 1) continue;
    const a = rnd(i, 32) * 6.283, v = size * (1.2 + rnd(i, 33) * (big ? 4 : 2.6)), e = 1 - (1 - k) * (1 - k);
    const px = x + Math.cos(a) * v * e, py = y + Math.sin(a) * v * e + k * k * size, s = Math.max(1, Math.round((1 - k) * (big ? 5 : 4)));
    g.fillStyle = ['#fff8d0', '#ffcc50', '#ff8a30', '#8ff0f4'][i % 4]; g.globalAlpha = 1 - k * k;
    g.fillRect(px | 0, py | 0, s, s);
  }
  g.globalAlpha = 1;
}
export function banner(g, W, H, head, name, icon, t, dur) {
  if (t < 0 || t > dur) return;
  const a = Math.min(1, t / .25, (dur - t) / .35), y = H * .17, open = Math.min(1, t / .3);
  g.globalAlpha = a;
  const w = Math.min(640, W - 40) * open, gr = g.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
  gr.addColorStop(0, 'rgba(20,10,24,0)'); gr.addColorStop(.18, 'rgba(20,10,24,.94)'); gr.addColorStop(.82, 'rgba(20,10,24,.94)'); gr.addColorStop(1, 'rgba(20,10,24,0)');
  g.fillStyle = gr; g.fillRect(W / 2 - w / 2, y - 46, w, 100);
  for (const dy of [-46, 52]) { g.fillStyle = '#c8923a'; g.fillRect(W / 2 - w * .36, y + dy, w * .72, 2); g.fillStyle = '#5a3f1c'; g.fillRect(W / 2 - w * .32, y + dy + (dy < 0 ? 4 : -3), w * .64, 1); }
  if (open >= 1) {
    label(g, head, W / 2, y - 26, 2, '#dffcff', '#5ac8d4');
    const lines = wrap(name, 24);
    lines.forEach((l, i) => label(g, l, W / 2, y + 6 + i * 30, lines.length > 1 ? 3 : 4, '#fff6d0', '#eaaa30'));
    if (icon) { const s = 56, x = W / 2 - w * .42 - s / 2 + 10; g.drawImage(icon, x, y - s / 2 + 4, s, s); g.drawImage(icon, W - x - s, y - s / 2 + 4, s, s); }
  }
  g.globalAlpha = 1;
}
