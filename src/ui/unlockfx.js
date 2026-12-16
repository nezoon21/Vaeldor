// Animacje odblokowania w Sieci Zasłony — dwie koncepcje (?anim=b przełącza na drugą):
//   rift  — Rozdarcie Zasłony: błyskawica Próżni, krąg run, pęknięcie z gwiazdami i okno Systemu
//   forge — Kuźnia: płynne złoto spływa drogą, młot wykuwa węzeł, para i żelazna tablica
// draw() rysuje drogę i efekty na płótnie drzewka; o = {x,y,size,px,py,W,H,now,art,icon,head,name,sub,big}
import { label } from './treefx.js';
import { wrap } from './pixelfont.js';

const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const sq = (g, x, y, s, col) => { g.fillStyle = col; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
const glow = (g, x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
const ring = (g, x, y, r, w, col, a) => { g.globalAlpha = clamp(a); g.strokeStyle = col; g.lineWidth = Math.max(1, w); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1; };

// runy z kwadratów 3x5, żeby krąg wyglądał jak pismo, a nie jak kropki
const RUNES = ['101111101010101', '010111010010101', '111100111001111', '101101010101101', '010101111101010', '110101110101101', '001011101011001'];
function rune(g, x, y, i, k, col) {
  g.fillStyle = col;
  [...RUNES[i % RUNES.length]].forEach((b, p) => { if (b === '1') g.fillRect(Math.round(x + (p % 3 - 1.5) * k), Math.round(y + (Math.floor(p / 3) - 2.5) * k), k, k); });
}

function bolt(g, x0, y0, x1, y1, seed, w, col) {
  const n = 9, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x0, y0);
  for (let i = 1; i < n; i++) { const j = (rnd(i, seed) - .5) * Math.min(34, l * .4); g.lineTo(x0 + dx * i / n - dy / l * j, y0 + dy * i / n + dx / l * j); }
  g.lineTo(x1, y1); g.stroke();
}

// ---------------------------------------------------------------- A: Rozdarcie Zasłony
const RIFT = { travel: .38, charge: .75 };
const riftAt = (big) => RIFT.travel + (big ? RIFT.charge : RIFT.charge * .45);
function tear(g, x, y, h, w, t) {                        // poszarpana szczelina z gwiazdami w środku
  const pts = [], n = 11;
  for (const side of [1, -1]) for (let i = 0; i <= n; i++) {
    const k = side > 0 ? i / n : 1 - i / n, jag = i % n ? (rnd(i, side + 8 + Math.floor(t * 14) % 3) - .4) * w * .55 : 0;
    pts.push([x + side * (Math.sin(Math.PI * k) * w + jag) + (k - .5) * h * .16, y - h / 2 + k * h]);
  }
  const path = () => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); };
  path(); g.strokeStyle = 'rgba(120,80,230,.55)'; g.lineWidth = 12; g.stroke();
  g.fillStyle = '#07030f'; g.fill();
  g.save(); path(); g.clip();
  glow(g, x, y, h * .45, '96,60,190', .8);
  for (let i = 0; i < 40; i++) sq(g, x + (rnd(i, 4) - .5) * w * 2.6, y - h / 2 + ((rnd(i, 5) + t * (.1 + rnd(i, 6) * .2)) % 1) * h, i % 9 ? 2 : 4, i % 3 ? '#cfd8ff' : '#8ff6ff');
  g.restore();
  path(); g.strokeStyle = '#7ff2ff'; g.lineWidth = 3; g.stroke();
  path(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke();
}
function systemWindow(g, W, H, o, t, dur) {
  const open = out(clamp(t / .28)), a = clamp(Math.min(t / .15, (dur - t) / .3));
  const w = Math.min(430, W - 30), hh = 270 * open, x = W / 2 - w / 2, y = H * .5 - hh / 2;
  g.globalAlpha = a;
  g.fillStyle = 'rgba(6,14,34,.93)'; g.fillRect(x, y, w, hh);
  for (let i = 0; i < hh; i += 4) { g.fillStyle = 'rgba(90,200,255,.05)'; g.fillRect(x, y + i, w, 1); }
  g.fillStyle = 'rgba(160,240,255,.18)'; g.fillRect(x, y + ((t * 150) % Math.max(1, hh)), w, 3);      // przebiegająca linia
  g.strokeStyle = '#4fd2ff'; g.lineWidth = 2; g.strokeRect(x, y, w, hh);
  g.strokeStyle = 'rgba(79,210,255,.35)'; g.strokeRect(x + 6, y + 6, w - 12, hh - 12);
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + hh, 1, -1], [x + w, y + hh, -1, -1]]) {
    g.fillStyle = '#e8fdff'; g.fillRect(cx - 3 * sx, cy - 3 * sy, 26 * sx, 4 * sy); g.fillRect(cx - 3 * sx, cy - 3 * sy, 4 * sx, 26 * sy); sq(g, cx + 12 * sx, cy + 12 * sy, 5, '#4fd2ff');
  }
  if (open >= .98) {
    label(g, 'SYSTEM', W / 2, y + 28, 2, '#e8fdff', '#4fd2ff');
    label(g, o.head.slice(0, Math.floor((t - .28) * 40)) || ' ', W / 2, y + 56, 2, '#ffffff', '#9fd8ff');
    const s = 80 * back(clamp((t - .4) / .35)), iy = y + 120;
    if (s > 1) {
      g.save(); g.translate(W / 2, iy); g.rotate(t * .5); g.fillStyle = 'rgba(90,210,255,.16)';
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -78); g.lineTo(7, -78); g.fill(); }
      g.restore();
      for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283 - t * 1.2; rune(g, W / 2 + Math.cos(q) * 62, iy + Math.sin(q) * 56, i, 2, '#7fe0ff'); }
      g.drawImage(o.icon, W / 2 - s / 2, iy - s / 2, s, s);
    }
    const lines = wrap(o.name, 18), k = lines.length > 1 ? 3 : 4;
    if (t > .7) lines.forEach((l, i) => label(g, l, W / 2, y + 190 + i * 28, k, '#fff6d0', '#eaaa30'));
    if (t > 1) { g.fillStyle = '#4fd2ff'; g.fillRect(x + 40, y + hh - 34, (w - 80) * clamp((t - 1) / .5), 2); label(g, o.sub, W / 2, y + hh - 19, 1.5, '#cfefff', '#7fbfe0'); }
  }
  g.globalAlpha = 1;
}
const rift = {
  reveal: (big) => riftAt(big),
  end: (big) => riftAt(big) + (big ? 3.4 : 1.2),
  sounds: (big) => [[0, 'tick'], [RIFT.travel, 'veil_charge'], [riftAt(big), 'veil_burst'], ...(big ? [[riftAt(big) + .45, 'system']] : [])],
  shake: (t, big) => { const k = t - riftAt(big); if (k < 0) return big && t > RIFT.travel ? (t - RIFT.travel) * 3 : 0; return (big ? 11 : 4) * Math.max(0, 1 - k / .4); },
  under(g, o, t) {                                        // przyciemnienie i szczelina za węzłem
    const R = riftAt(o.big), k = t - R;
    const dark = (o.big ? .7 : .3) * clamp((t - RIFT.travel) / .3) * clamp((this.end(o.big) - t) / .5);
    if (dark > 0) { const gr = g.createRadialGradient(o.x, o.y, o.size, o.x, o.y, o.size * 9); gr.addColorStop(0, 'rgba(4,2,12,0)'); gr.addColorStop(1, `rgba(4,2,12,${dark})`); g.fillStyle = gr; g.fillRect(0, 0, o.W, o.H); }
    if (k > -.1 && k < .9 && o.big) { const open = k < .15 ? clamp((k + .1) / .25) : 1 - clamp((k - .5) / .4); if (open > 0) tear(g, o.x, o.y, o.size * 5.5 * out(open), o.size * .9 * open, t); }
  },
  over(g, o, t) {
    const R = riftAt(o.big), c = R - RIFT.travel;
    if (t < RIFT.travel) {                                 // błyskawica Próżni po drodze
      const k = t / RIFT.travel, mx = o.px + (o.x - o.px) * k, my = o.py + (o.y - o.py) * k, seed = Math.floor(t * 30);
      bolt(g, o.px, o.py, mx, my, seed, 9, 'rgba(130,80,255,.45)'); bolt(g, o.px, o.py, mx, my, seed, 3, '#7ff2ff'); bolt(g, o.px, o.py, mx, my, seed + 5, 1, '#ffffff');
      glow(g, mx, my, o.size * 1.2, '150,230,255', .9);
      for (let i = 0; i < 8; i++) sq(g, mx + (rnd(i, seed) - .5) * o.size, my + (rnd(i, seed + 2) - .5) * o.size, 3, i % 2 ? '#8ff6ff' : '#b990ff');
    } else if (t < R) {                                    // krąg run zacieśnia się na węźle
      const k = (t - RIFT.travel) / c, n = o.big ? 14 : 8;
      for (const [rad, dir, size] of o.big ? [[4.2, 1, 3], [2.8, -1, 2]] : [[2.4, 1, 2]]) {
        const r = o.size * rad * (1 - k * k * .75);
        ring(g, o.x, o.y, r, 2, '#5ac8ff', k * .7); ring(g, o.x, o.y, r * .86, 1, '#a070ff', k * .5);
        for (let i = 0; i < n; i++) { const a = i / n * 6.283 + dir * (t * 2 + k * k * 4); if (i / n < k * 1.6) rune(g, o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, i, size, i % 2 ? '#dffcff' : '#8fd8ff'); }
      }
      for (let i = 0; i < (o.big ? 46 : 18); i++) {        // pył zasysany do środka
        const a = rnd(i, 11) * 6.283, p = (k * 1.7 + rnd(i, 12)) % 1, r = o.size * (1 + 4.5 * (1 - p));
        g.globalAlpha = p; sq(g, o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, i % 4 ? 2 : 4, i % 3 ? '#b990ff' : '#8ff6ff'); g.globalAlpha = 1;
      }
      glow(g, o.x, o.y, o.size * (1 + k), '190,240,255', k * .85);
    } else {
      const k = t - R;
      if (k < .25) { glow(g, o.x, o.y, o.size * (2 + k * 22), '235,250,255', 1 - k / .25); if (o.big) { g.fillStyle = `rgba(220,240,255,${.55 * (1 - k / .25)})`; g.fillRect(0, 0, o.W, o.H); } }
      for (const [d, col, far] of [[0, '#8ff6ff', 4.5], [.1, '#b990ff', 3.5], [.22, '#ffffff', 6]]) { const q = (k - d) / .65; if (q > 0 && q < 1 && (o.big || far < 5)) ring(g, o.x, o.y, o.size * (.5 + out(q) * far), 6 * (1 - q), col, 1 - q); }
      for (let i = 0; i < (o.big ? 34 : 14); i++) {        // odłamki Zasłony
        const life = .5 + rnd(i, 21) * .7, q = k / life; if (q >= 1) continue;
        const a = rnd(i, 22) * 6.283, v = o.size * (1.2 + rnd(i, 23) * (o.big ? 4.5 : 2.2)) * out(q), s = o.size * (.08 + rnd(i, 24) * .16) * (1 - q), spin = rnd(i, 25) * 6 + k * 8;
        g.save(); g.translate(o.x + Math.cos(a) * v, o.y + Math.sin(a) * v); g.rotate(spin); g.globalAlpha = 1 - q * q;
        g.fillStyle = ['#8ff6ff', '#b990ff', '#ffffff', '#4a2a8a'][i % 4]; g.beginPath(); g.moveTo(0, -s * 1.8); g.lineTo(s * .7, s); g.lineTo(-s * .7, s * .5); g.fill(); g.restore(); g.globalAlpha = 1;
      }
      if (o.big) { if (k > .45) systemWindow(g, o.W, o.H, o, k - .45, this.end(o.big) - R - .45); }
      else if (k < 1.1) { g.globalAlpha = clamp((1.1 - k) / .35); label(g, o.name, o.x, o.y - o.size - 18 - out(clamp(k)) * 22, 2, '#e8fdff', '#6fd8f0'); g.globalAlpha = 1; }
    }
  },
};

// ---------------------------------------------------------------- B: Kuźnia
const POUR = .55;
const blows = (big) => (big ? [POUR + .55, POUR + 1.0, POUR + 1.55] : [POUR + .3]);
let hammerArt = null;
function hammer() {                                        // młot kowalski 48x48; punkt obrotu na końcu trzonka (40,44)
  if (hammerArt) return hammerArt;
  const cv = document.createElement('canvas'); cv.width = cv.height = 48;
  const g = cv.getContext('2d'), R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#14080a', 20, 14, 10, 34); R('#7a4a26', 22, 14, 6, 32); R('#a86c38', 22, 14, 2, 32); R('#4e2c16', 26, 14, 2, 32);
  for (let y = 30; y < 44; y += 4) { R('#3a1c14', 21, y, 8, 2); R('#8a3a28', 21, y + 1, 8, 1); }
  R('#c8923a', 21, 45, 8, 3); R('#ffe0a0', 22, 45, 3, 1);
  R('#0c0a10', 4, 0, 42, 20); R('#6d6a80', 6, 2, 38, 16); R('#a9a6bc', 6, 2, 38, 4); R('#e8e6f4', 8, 3, 30, 1); R('#46445a', 6, 13, 38, 5);
  R('#0c0a10', 12, 2, 2, 16); R('#0c0a10', 36, 2, 2, 16); R('#8a86a0', 14, 6, 4, 7);
  R('#8a5c1e', 19, 1, 12, 18); R('#e0a840', 20, 2, 10, 16); R('#ffe8a8', 20, 2, 3, 16); R('#8a5c1e', 28, 2, 2, 16);
  R('#0c3a44', 23, 6, 4, 8); R('#8ff6ff', 24, 7, 2, 6); R('#8ff6ff', 23, 9, 4, 1);
  return (hammerArt = cv);
}
function swing(g, o, t) {
  const hits = blows(o.big), first = hits[0], last = hits[hits.length - 1];
  if (t < first - .4 || t > last + .5) return;
  const next = hits.find((h) => t <= h), prev = [...hits].reverse().find((h) => t > h);
  let lift;                                                // 0 = młot na węźle, 1 = w górze
  if (next !== undefined && next - t < .11) lift = ((next - t) / .11) ** .5;
  else lift = prev === undefined ? 1 : out(clamp((t - prev) / .22));
  const s = Math.max(2.6, o.size / 18), a = clamp((t - first + .4) / .15) * clamp((last + .5 - t) / .2);
  g.save(); g.globalAlpha = a;
  g.translate(o.x + s * 28, o.y - s * 19 - o.size * .12);   // przy uderzeniu obuch ląduje na węźle
  g.rotate(-Math.PI / 2 + lift * 1.35);
  g.drawImage(hammer(), -24 * s, -46 * s + s * 8, 48 * s, 48 * s);
  g.restore(); g.globalAlpha = 1;
}
function sparks(g, x, y, size, k, seed, n) {
  for (let i = 0; i < n; i++) {
    const life = .35 + rnd(i, seed) * .65, q = k / life; if (q >= 1) continue;
    const a = -Math.PI / 2 + (rnd(i, seed + 1) - .5) * 4.4, v = size * (3 + rnd(i, seed + 2) * 8);
    const px = (tt) => x + Math.cos(a) * v * tt, py = (tt) => y + Math.sin(a) * v * tt + size * 11 * tt * tt;
    g.strokeStyle = ['#fff8d0', '#ffd050', '#ff8a28', '#ff5018'][Math.min(3, Math.floor(q * 4))]; g.lineWidth = i % 5 ? 2 : 4; g.globalAlpha = 1 - q * q;
    g.beginPath(); g.moveTo(px(k), py(k)); g.lineTo(px(Math.max(0, k - .045)), py(Math.max(0, k - .045))); g.stroke(); g.globalAlpha = 1;
  }
}
function plaque(g, W, H, o, t, dur) {                      // żelazna tablica na łańcuchach, litery wybijane jedna po drugiej
  const drop = back(clamp(t / .45)), a = clamp((dur - t) / .35), w = Math.min(470, W - 30), hh = 150, x = W / 2 - w / 2, y = -hh + (hh + 34) * drop;
  g.globalAlpha = a;
  for (const cx of [x + 40, x + w - 40]) for (let cy = -6, i = 0; cy < y + 4; cy += 9, i++) { g.strokeStyle = i % 2 ? '#8a86a0' : '#56526a'; g.lineWidth = 3; g.strokeRect(cx - (i % 2 ? 2 : 5), cy, i % 2 ? 4 : 10, 11); }
  g.fillStyle = '#0c0a10'; g.fillRect(x - 5, y - 5, w + 10, hh + 10);
  const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, '#4a4658'); gr.addColorStop(.5, '#2a2634'); gr.addColorStop(1, '#1a1622'); g.fillStyle = gr; g.fillRect(x, y, w, hh);
  for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.25)'; g.fillRect(x + rnd(i, 41) * (w - 6), y + rnd(i, 42) * (hh - 3), 2 + rnd(i, 43) * 5, 2); }
  g.strokeStyle = '#c8923a'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, hh - 14); g.strokeStyle = '#5a3f1c'; g.lineWidth = 2; g.strokeRect(x + 13, y + 13, w - 26, hh - 26);
  for (const rx of [x + 10, x + w - 10, x + w / 2]) for (const ry of [y + 10, y + hh - 10]) { sq(g, rx, ry, 11, '#0c0a10'); sq(g, rx, ry, 7, '#e0a840'); sq(g, rx - 1, ry - 1, 3, '#fff0c0'); }
  for (const ix of [x + 28, x + w - 92]) { g.fillStyle = '#0c0a10'; g.fillRect(ix - 4, y + 41, 72, 72); g.drawImage(o.icon, ix, y + 45, 64, 64); g.strokeStyle = '#e0a840'; g.lineWidth = 2; g.strokeRect(ix - 2, y + 43, 68, 68); }
  label(g, o.head, W / 2, y + 36, 2, '#ffe8b0', '#d89030');
  const lines = wrap(o.name, 14), k = Math.min(4, Math.floor((w - 200) / (Math.max(...lines.map((l) => l.length)) * 6))); let done = 0;
  lines.forEach((l, i) => {
    const show = l.slice(0, Math.max(0, Math.floor((t - .5) * 22) - done)); done += l.length;
    if (show) label(g, show.padEnd(l.length, ' '), W / 2, y + (lines.length > 1 ? 66 + i * 30 : 80), k, '#fff8d8', '#ffa828');
  });
  label(g, o.sub, W / 2, y + hh - 30, 1.5, '#e8dcc0', '#a89878');
  g.globalAlpha = 1;
}
const forge = {
  reveal: (big) => blows(big).at(-1),
  end: (big) => blows(big).at(-1) + (big ? 3.2 : 1.3),
  sounds: (big) => [[0, 'pour'], ...blows(big).map((h) => [h, 'anvil']), ...(big ? [[blows(big).at(-1) + .3, 'system']] : [])],
  shake: (t, big) => Math.max(0, ...blows(big).map((h, i, all) => (t < h ? 0 : (big ? 5 + i * 3 : 3) * Math.max(0, 1 - (t - h) / .25)))),
  under(g, o, t) {
    const last = blows(o.big).at(-1), dark = (o.big ? .66 : .3) * clamp(t / .4) * clamp((this.end(o.big) - t) / .5);
    const gr = g.createRadialGradient(o.x, o.y, o.size, o.x, o.y, o.size * 9); gr.addColorStop(0, 'rgba(20,6,2,0)'); gr.addColorStop(1, `rgba(14,4,2,${dark})`); g.fillStyle = gr; g.fillRect(0, 0, o.W, o.H);
    glow(g, o.x, o.y, o.size * 3.2, '255,120,30', .5 * clamp((t - POUR * .6) / .5) * clamp((last + 1 - t) / .8));
  },
  over(g, o, t) {
    const hits = blows(o.big), last = hits.at(-1), k = clamp(t / POUR);
    if (t < last) {                                        // strumień płynnego złota i kapiące krople
      const mx = o.px + (o.x - o.px) * k, my = o.py + (o.y - o.py) * k, wob = (q) => Math.sin(q * 18 - t * 22) * 2;
      for (const [w, col] of [[13, 'rgba(255,90,20,.45)'], [8, '#ff9a20'], [3, '#ffe890']]) {
        g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(o.px, o.py);
        for (let i = 1; i <= 12; i++) { const q = i / 12 * k; g.lineTo(o.px + (o.x - o.px) * q + wob(q), o.py + (o.y - o.py) * q + wob(q + .3)); }
        g.stroke(); g.lineCap = 'butt';
      }
      for (let i = 0; i < 16; i++) { const q = (i + .5) / 16; if (q > k) break; const p = (t * 1.8 + rnd(i, 51)) % 1; g.globalAlpha = 1 - p; sq(g, o.px + (o.x - o.px) * q + (rnd(i, 52) - .5) * 8, o.py + (o.y - o.py) * q + p * p * o.size * 1.4, i % 3 ? 3 : 4, p < .4 ? '#ffd860' : '#d85818'); g.globalAlpha = 1; }
      glow(g, mx, my, o.size * .9, '255,200,80', .9);
      const fill = clamp((t - POUR * .8) / (hits[0] - POUR * .8));          // metal wypełnia węzeł od dołu
      if (fill > 0) {
        const s = o.size * .92, top = o.y + s / 2 - s * fill;
        g.save(); g.beginPath(); g.rect(o.x - s / 2, top, s, s * fill); g.clip(); g.beginPath(); g.arc(o.x, o.y, s / 2, 0, 7); g.clip();
        g.fillStyle = 'rgba(255,130,20,.72)'; g.fillRect(o.x - s / 2, top, s, s); g.fillStyle = '#fff0a0';
        for (let i = 0; i < 8; i++) g.fillRect(o.x - s / 2 + i * s / 8, top + Math.sin(t * 14 + i * 1.7) * 2, s / 8 + 1, 3);
        for (let i = 0; i < 6; i++) sq(g, o.x + (rnd(i, 53) - .5) * s * .8, o.y + s / 2 - ((t * .9 + rnd(i, 54)) % 1) * s * fill, 3, '#ffe890');
        g.restore();
      }
    }
    hits.forEach((h, i) => {
      const q = t - h; if (q < 0) return;
      const final = i === hits.length - 1;
      if (q < .16) glow(g, o.x, o.y, o.size * (final ? 4 : 2.2), '255,240,190', 1 - q / .16);
      if (q < .5) ring(g, o.x, o.y, o.size * (.5 + out(q / .5) * (final ? 4.5 : 2)), 6 * (1 - q / .5), final ? '#ffe8a0' : '#ff9a30', 1 - q / .5);
      sparks(g, o.x, o.y, o.size * (final ? 1 : .7), q, 60 + i * 5, final ? (o.big ? 90 : 34) : 30);
    });
    const c = t - last;
    if (c > 0) {                                           // stygnięcie: żar i para
      if (c < .9) { g.globalAlpha = .7 * (1 - c / .9); g.fillStyle = '#ff7a18'; g.beginPath(); g.arc(o.x, o.y, o.size * .46, 0, 7); g.fill(); g.globalAlpha = 1; }
      for (let i = 0; i < 16; i++) { const p = c * .8 - rnd(i, 71) * .5; if (p <= 0 || p >= 1) continue; g.globalAlpha = .3 * (1 - p); g.fillStyle = '#d8d0e0'; const s = o.size * (.15 + p * .4); g.beginPath(); g.arc(o.x + (rnd(i, 72) - .5) * o.size * 1.4 + Math.sin(p * 6 + i) * 6, o.y - p * o.size * 2.4, s / 2, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    swing(g, o, t);
    if (o.big && c > .35) plaque(g, o.W, o.H, o, c - .35, this.end(o.big) - last - .35);
    else if (!o.big && c > 0 && c < 1.2) { g.globalAlpha = clamp((1.2 - c) / .35); label(g, o.name, o.x, o.y - o.size - 18 - out(clamp(c)) * 22, 2, '#fff6d0', '#eaaa30'); g.globalAlpha = 1; }
  },
};

export const FX = { rift, forge };
export const fxStyle = () => (new URLSearchParams(location.search).get('anim') === 'b' ? 'forge' : 'rift');
