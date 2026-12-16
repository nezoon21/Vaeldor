// Animacja odblokowania w Sieci Zasłony.
// Zwykły węzeł: krótki — błyskawica po drodze, krąg run, błysk i odłamki.
// Tytuł / wielka umiejętność: światło biegnie całą zdobytą drogą, ikona unosi się na środek i ładuje runami,
// chwila bezruchu, wybuch z falą po całej sieci, nazwa wpada litera po literze, ikona wraca na swoje miejsce.
// o = {x,y,size,px,py,W,H,art,head,name,sub,big, path:[punkty od startu do węzła], stars:[punkty widocznych węzłów]}
import { label } from './treefx.js';
import { wrap, pixelText } from './pixelfont.js';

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

const inOut = (k) => (k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a, b, k) => a + (b - a) * k;

// ---- zwykły węzeł
const TRAVEL = .38, POP = TRAVEL + .34;
function small(g, o, t) {
  if (t < TRAVEL) {
    const k = t / TRAVEL, mx = lerp(o.px, o.x, k), my = lerp(o.py, o.y, k), seed = Math.floor(t * 30);
    bolt(g, o.px, o.py, mx, my, seed, 9, 'rgba(130,80,255,.45)'); bolt(g, o.px, o.py, mx, my, seed, 3, '#7ff2ff'); bolt(g, o.px, o.py, mx, my, seed + 5, 1, '#ffffff');
    glow(g, mx, my, o.size * 1.2, '150,230,255', .9);
    for (let i = 0; i < 8; i++) sq(g, mx + (rnd(i, seed) - .5) * o.size, my + (rnd(i, seed + 2) - .5) * o.size, 3, i % 2 ? '#8ff6ff' : '#b990ff');
  } else if (t < POP) {
    const k = (t - TRAVEL) / (POP - TRAVEL), r = o.size * 2.4 * (1 - k * k * .75);
    ring(g, o.x, o.y, r, 2, '#5ac8ff', k * .7); ring(g, o.x, o.y, r * .86, 1, '#a070ff', k * .5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t * 2 + k * k * 4; if (i / 8 < k * 1.6) rune(g, o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, i, 2, i % 2 ? '#dffcff' : '#8fd8ff'); }
    glow(g, o.x, o.y, o.size * (1 + k), '190,240,255', k * .85);
  } else {
    const k = t - POP;
    if (k < .25) glow(g, o.x, o.y, o.size * (2 + k * 22), '235,250,255', 1 - k / .25);
    for (const [d, col, far] of [[0, '#8ff6ff', 4.5], [.1, '#b990ff', 3.5]]) { const q = (k - d) / .65; if (q > 0 && q < 1) ring(g, o.x, o.y, o.size * (.5 + out(q) * far), 6 * (1 - q), col, 1 - q); }
    shards(g, o.x, o.y, o.size, k, 14, 2.2);
    if (k < 1.1) { g.globalAlpha = clamp((1.1 - k) / .35); label(g, o.name, o.x, o.y - o.size - 18 - out(clamp(k)) * 22, 2, '#e8fdff', '#6fd8f0'); g.globalAlpha = 1; }
  }
}
function shards(g, x, y, size, k, n, far) {
  for (let i = 0; i < n; i++) {
    const life = .5 + rnd(i, 21) * .7, q = k / life; if (q < 0 || q >= 1) continue;
    const a = rnd(i, 22) * 6.283, v = size * (1.2 + rnd(i, 23) * far) * out(q), s = size * (.08 + rnd(i, 24) * .16) * (1 - q);
    g.save(); g.translate(x + Math.cos(a) * v, y + Math.sin(a) * v + q * q * size); g.rotate(rnd(i, 25) * 6 + k * 8); g.globalAlpha = 1 - q * q;
    g.fillStyle = ['#8ff6ff', '#b990ff', '#ffffff', '#ffd060'][i % 4]; g.beginPath(); g.moveTo(0, -s * 1.8); g.lineTo(s * .7, s); g.lineTo(-s * .7, s * .5); g.fill(); g.restore(); g.globalAlpha = 1;
  }
}

// ---- tytuł / wielka umiejętność
const RUN = .7, HOLD = 1.75, BOOM = 1.9, BACK = 4.3, END = 4.9;   // bieg światła, koniec ładowania, wybuch, powrót, koniec
const HERO = 150;
function hero(o, t) {                                     // gdzie i jak duża jest ikona
  const cx = o.W / 2, cy = o.H * .4, up = inOut(clamp((t - RUN) / .5)), down = inOut(clamp((t - BACK) / .45));
  const big = Math.min(HERO, o.H * .26);
  let s = lerp(o.size, big * .82, up);
  if (t > HOLD && t < BOOM) s *= 1 - .16 * out(clamp((t - HOLD) / .15));                    // przysiad przed wybuchem
  if (t >= BOOM) s = big * (1 + .55 * Math.exp(-(t - BOOM) * 7) * Math.cos((t - BOOM) * 17));  // sprężyste odbicie
  const jitter = t > RUN && t < HOLD ? ((t - RUN) / (HOLD - RUN)) ** 3 * 5 : 0;
  return { x: lerp(lerp(o.x, cx, up), o.x, down) + Math.sin(t * 97) * jitter, y: lerp(lerp(o.y, cy, up), o.y, down) + Math.cos(t * 83) * jitter, s: lerp(s, o.size, down), cx, cy, up, down };
}
function trail(g, o, t) {                                 // światło od początku sieci; każdy mijany węzeł strzela
  const n = o.path.length - 1; if (n < 1 || t > BOOM) return;
  const head = inOut(clamp(t / RUN)) * n, fade = clamp((BOOM - t) / .6);
  g.lineCap = 'round';
  for (const [w, col] of [[16, 'rgba(140,90,255,.35)'], [7, '#ffc850'], [2.5, '#fffbe8']]) {
    g.globalAlpha = fade; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(o.path[0].x, o.path[0].y);
    for (let i = 1; i <= n && i - 1 < head; i++) { const k = clamp(head - i + 1); g.lineTo(lerp(o.path[i - 1].x, o.path[i].x, k), lerp(o.path[i - 1].y, o.path[i].y, k)); }
    g.stroke(); g.globalAlpha = 1;
  }
  g.lineCap = 'butt';
  o.path.forEach((p, i) => {
    const hit = RUN * clamp(i / n), q = (t - hit) / .35;
    if (head >= i && q >= 0 && q < 1) { glow(g, p.x, p.y, o.size * 1.4, '255,240,190', 1 - q); ring(g, p.x, p.y, o.size * (.3 + out(q) * 1.1), 4 * (1 - q), '#ffe8a0', 1 - q); }
  });
}
function charge(g, o, h, t) {                             // trzy kręgi run i pył wciągany coraz szybciej
  const k = clamp((t - RUN) / (HOLD - RUN)), a = clamp((t - RUN) / .2) * clamp((BOOM - t) / .12);
  if (a <= 0) return;
  g.globalAlpha = a;
  const squeeze = 1 - inOut(clamp((t - HOLD + .25) / .3)) * .55;
  [[2.15, 1, 3, 16], [1.6, -1.5, 3, 12], [1.15, 2.2, 2, 9]].forEach(([rad, dir, px, n], j) => {
    if (k < j * .18) return;
    const r = h.s * rad * squeeze, turn = dir * (t * 1.2 + k * k * k * 7);
    g.strokeStyle = j % 2 ? '#a070ff' : '#5ac8ff'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, r, 0, 7); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.arc(h.x, h.y, r - px * 4, 0, 7); g.stroke();
    for (let i = 0; i < n; i++) { const q = i / n * 6.283 + turn; rune(g, h.x + Math.cos(q) * (r + px * 3), h.y + Math.sin(q) * (r + px * 3), i + j * 3, px, (i + j) % 3 ? '#dffcff' : '#ffd878'); }
  });
  for (let i = 0; i < 90; i++) {                           // smugi zasysane do środka
    const q = (k * k * 4 + rnd(i, 12)) % 1, ang = rnd(i, 11) * 6.283 + q * 1.3, r0 = h.s * (.55 + 3.6 * (1 - q)), r1 = r0 + h.s * (.1 + q * .35);
    g.globalAlpha = a * q * (.3 + k * .7); g.strokeStyle = ['#8ff6ff', '#b990ff', '#ffe8a0'][i % 3]; g.lineWidth = i % 5 ? 2 : 3;
    g.beginPath(); g.moveTo(h.x + Math.cos(ang) * r0, h.y + Math.sin(ang) * r0); g.lineTo(h.x + Math.cos(ang - .05) * r1, h.y + Math.sin(ang - .05) * r1); g.stroke();
  }
  g.globalAlpha = 1;
  glow(g, h.x, h.y, h.s * (1 + k * 1.3), '190,235,255', a * (.2 + k * k * .7));
}
function boom(g, o, h, t) {
  const k = t - BOOM; if (k < 0 || t > BACK + .3) return;
  const fade = clamp((BACK + .3 - t) / .5);
  g.save(); g.translate(h.x, h.y); g.globalCompositeOperation = 'lighter';
  for (const [n, len, wid, spin, col, al] of [[14, 6, .09, .25, '255,200,90', .3], [9, 4.2, .15, -.4, '150,120,255', .28], [24, 2.6, .035, .6, '210,250,255', .4]]) {
    g.save(); g.rotate(k * spin); const L = h.s * len * out(clamp(k / .35));
    const gr = g.createRadialGradient(0, 0, h.s * .3, 0, 0, Math.max(h.s * .31, L)); gr.addColorStop(0, `rgba(${col},${al * fade})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr;
    for (let i = 0; i < n; i++) { g.rotate(6.283 / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * Math.cos(-wid), L * Math.sin(-wid)); g.lineTo(L * Math.cos(wid), L * Math.sin(wid)); g.fill(); }
    g.restore();
  }
  g.restore();
  const far = Math.hypot(o.W, o.H) * .75, wave = out(clamp(k / 1.1)) * far;                  // fala po całej sieci
  if (k < 1.1) {
    ring(g, h.x, h.y, wave, 26 * (1 - k / 1.1), 'rgba(150,120,255,.6)', 1 - k / 1.1); ring(g, h.x, h.y, wave * .98, 5 * (1 - k / 1.1), '#e8fdff', 1 - k / 1.1);
  }
  for (const p of o.stars) {                               // każdy węzeł rozbłyska, gdy mija go fala
    const d = Math.hypot(p.x - h.x, p.y - h.y); if (d > far) continue;
    const q = (k - (1 - Math.cbrt(1 - d / far)) * 1.1) / .5;
    if (q > 0 && q < 1) { glow(g, p.x, p.y, 26, '210,240,255', .9 * (1 - q)); sq(g, p.x, p.y, Math.ceil(5 * (1 - q)), '#ffffff'); }
  }
  for (const [d, col, far2] of [[.05, '#ffe8a0', 3.2], [.18, '#8ff6ff', 2.4], [.34, '#b990ff', 3.8]]) { const q = (k - d) / .6; if (q > 0 && q < 1) ring(g, h.x, h.y, h.s * (.5 + out(q) * far2), 9 * (1 - q), col, 1 - q); }
  shards(g, h.x, h.y, h.s * .6, k, 46, 5.5);
  for (let i = 0; i < 70; i++) {                            // złote iskry opadające łukiem
    const life = .8 + rnd(i, 61) * 1.1, q = k / life; if (q >= 1) continue;
    const a = rnd(i, 62) * 6.283, v = h.s * (1.5 + rnd(i, 63) * 3.5), x = h.x + Math.cos(a) * v * out(q), y = h.y + Math.sin(a) * v * out(q) + q * q * h.s * 1.6;
    g.globalAlpha = (1 - q * q) * fade; sq(g, x, y, i % 6 ? 3 : 5, ['#fff8d0', '#ffd050', '#ff9a30'][i % 3]); g.globalAlpha = 1;
  }
  for (let i = 0; i < 26; i++) {                            // unoszący się żar, dopóki widać tytuł
    const p = (k * (.35 + rnd(i, 66) * .4) + rnd(i, 67)) % 1; g.globalAlpha = Math.sin(Math.PI * p) * fade * clamp(k / .5);
    const x = h.x + (rnd(i, 68) - .5) * h.s * 4 + Math.sin(k * 2 + i) * 8, y = h.y + h.s * (1.6 - p * 3);
    sq(g, x, y, i % 4 ? 3 : 4, i % 2 ? '#ffe8a0' : '#9fe8ff'); g.globalAlpha = 1;
  }
}
function title(g, o, h, t) {                               // wstęga pod ikoną: nagłówek, potem litery wpadają jedna po drugiej
  const k = t - BOOM - .2; if (k < 0 || t > BACK + .2) return;
  const a = clamp(k / .2) * clamp((BACK + .2 - t) / .3), open = out(clamp(k / .3)), lines = wrap(o.name, 18);
  const px = Math.max(2, Math.min(6, Math.floor((o.W - 60) / (Math.max(...lines.map((l) => l.length)) * 6))));
  const y = h.cy + Math.min(HERO, o.H * .26) * .5 + 52, hh = 46 + lines.length * px * 11 + 26, w = Math.min(760, o.W - 24) * open;
  g.globalAlpha = a;
  const gr = g.createLinearGradient(o.W / 2 - w / 2, 0, o.W / 2 + w / 2, 0);
  gr.addColorStop(0, 'rgba(16,8,24,0)'); gr.addColorStop(.2, 'rgba(16,8,24,.92)'); gr.addColorStop(.8, 'rgba(16,8,24,.92)'); gr.addColorStop(1, 'rgba(16,8,24,0)');
  g.fillStyle = gr; g.fillRect(o.W / 2 - w / 2, y - 22, w, hh);
  for (const [dy, c, len] of [[-22, '#e8b040', .42], [-17, '#6a4c22', .34], [hh - 24, '#e8b040', .42], [hh - 29, '#6a4c22', .34]]) { g.fillStyle = c; g.fillRect(o.W / 2 - w * len, y + dy, w * len * 2, 2); }
  for (const dy of [-21, hh - 23]) { g.save(); g.translate(o.W / 2, y + dy); g.rotate(Math.PI / 4); g.fillStyle = '#e8b040'; g.fillRect(-7, -7, 14, 14); g.fillStyle = '#8ff6ff'; g.fillRect(-3, -3, 6, 6); g.restore(); }
  if (open > .95) label(g, o.head, o.W / 2, y, 2, '#e8fdff', '#5ac8d4');
  let n = 0;
  lines.forEach((l, j) => {
    const full = l.length * 6 * px, ly = y + 30 + j * px * 11 + px * 2;
    [...l].forEach((ch, i) => {
      const q = (k - .3 - n++ * .055) / .22; if (q <= 0 || ch === ' ') return;
      const x = o.W / 2 - full / 2 + i * 6 * px + px * 3, s = px * (1 + 1.6 * (1 - out(clamp(q))));
      g.globalAlpha = a * clamp(q * 2); label(g, ch, x, ly - (1 - out(clamp(q))) * 26, s, '#fff8d8', '#f0a828');
      if (q > .8 && q < 2.6) for (let p = 0; p < 5; p++) { const v = (q - .8) / 1.8; g.globalAlpha = a * (1 - v); sq(g, x + (rnd(p, n + 80) - .5) * px * 14 * v, ly + px * 4 - rnd(p, n + 90) * px * 9 * v + v * v * px * 8, 3, p % 2 ? '#ffd050' : '#ffffff'); }
    });
  });
  const shine = ((k - 1.5) / .5); g.globalAlpha = a;
  if (shine > 0 && shine < 1) { const x = o.W / 2 - w * .4 + w * .8 * shine, sg = g.createLinearGradient(x - 40, 0, x + 40, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,250,220,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(x - 40, y - 18, 80, hh - 8); }
  g.globalAlpha = a * clamp((k - 1) / .3); label(g, o.sub, o.W / 2, y + hh - 40, 2, '#d8ccf0', '#9a8ab8'); g.globalAlpha = 1;
}
function grand(g, o, t) {
  const h = hero(o, t);
  const dark = .78 * clamp(t / .5) * clamp((END - .2 - t) / .5);
  g.fillStyle = `rgba(5,3,14,${dark})`; g.fillRect(-40, -40, o.W + 80, o.H + 80);
  trail(g, o, t);
  charge(g, o, h, t);
  boom(g, o, h, t);
  if (t < END - .45) {                                      // ikona: szara w czasie ładowania, złota po wybuchu
    const art = o.art(t >= BOOM ? 'own' : 'can'), s = Math.round(h.s), x = Math.round(h.x - s / 2), y = Math.round(h.y - s / 2);
    if (t >= BOOM) glow(g, h.x, h.y, s * 1.3, '255,190,80', .55 * h.up * (1 - h.down));
    g.imageSmoothingEnabled = false; g.drawImage(art, x, y, s, s);
    if (t > HOLD && t < BOOM) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp((t - HOLD) / .12); for (let i = 0; i < 4; i++) g.drawImage(art, x, y, s, s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  const k = t - BOOM;
  if (k >= 0 && k < .35) { g.fillStyle = `rgba(255,248,225,${.9 * (1 - k / .35) ** 2})`; g.fillRect(-40, -40, o.W + 80, o.H + 80); }
  title(g, o, h, t);
  const land = t - (BACK + .45);                            // ikona ląduje na swoim węźle
  if (land >= 0) { const q = land / .15; if (q < 1) glow(g, o.x, o.y, o.size * 4, '255,240,190', 1 - q); for (const [d, col, far] of [[0, '#ffe8a0', 3], [.08, '#8ff6ff', 2]]) { const r = (land - d) / .4; if (r > 0 && r < 1) ring(g, o.x, o.y, o.size * (.4 + out(r) * far), 6 * (1 - r), col, 1 - r); } shards(g, o.x, o.y, o.size, land, 16, 2.4); }
}

export const FX = {
  reveal: (big) => (big ? BOOM : POP),
  end: (big) => (big ? END : POP + 1.2),
  sounds: (big) => (big
    ? [[0, 'rune1'], [.18, 'rune2'], [.36, 'rune3'], [.54, 'rune4'], [RUN, 'veil_charge'], [RUN + .5, 'veil_charge'], [HOLD, 'tick'], [BOOM, 'veil_burst'], [BOOM, 'fanfare'], [BOOM + .5, 'text'], [BOOM + .65, 'text'], [BOOM + .8, 'text'], [BOOM + .95, 'text'], [BACK + .45, 'anvil']]
    : [[0, 'tick'], [TRAVEL, 'veil_charge'], [POP, 'veil_burst']]),
  // wstrząs i „uderzenie kamerą” (przybliżenie) przy wybuchu
  shake: (t, big) => (big ? (t >= BOOM ? 16 * Math.max(0, 1 - (t - BOOM) / .5) : t > HOLD ? 0 : Math.max(0, t - RUN) * 2.5) : 4 * Math.max(0, t >= POP ? 1 - (t - POP) / .4 : 0)),
  zoom: (t, big) => (!big ? 1 : t < HOLD ? 1 + .05 * inOut(clamp((t - RUN) / (HOLD - RUN))) : t < BOOM ? 1.05 : 1 + .09 * Math.exp(-(t - BOOM) * 5)),
  draw: (g, o, t) => (o.big ? grand(g, o, t) : small(g, o, t)),
};
