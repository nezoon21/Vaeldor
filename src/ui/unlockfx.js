// Animacja odblokowania w Sieci Zasłony.
// Zwykły węzeł: krótki — błyskawica po drodze, krąg run, błysk i odłamki.
// Tytuł / wielka umiejętność: światło biegnie całą zdobytą drogą, ikona unosi się na środek i ładuje runami,
// chwila bezruchu, wybuch z falą po całej sieci, nazwa wpada litera po literze, ikona wraca na swoje miejsce.
// Trzy warianty do wyboru (VARIANTS): 1 Wybuch run, 2 Cień (powstaje z mroku), 3 Gwiazdy (składa się z gwiazd). Ten sam rytm.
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
function landing(g, o, t, c1, c2) {                       // ikona ląduje na swoim węźle
  const land = t - (BACK + .45); if (land < 0) return;
  const q = land / .15; if (q < 1) glow(g, o.x, o.y, o.size * 4, '255,240,190', 1 - q);
  for (const [d, col, far] of [[0, c1, 3], [.08, c2, 2]]) { const r = (land - d) / .4; if (r > 0 && r < 1) ring(g, o.x, o.y, o.size * (.4 + out(r) * far), 6 * (1 - r), col, 1 - r); }
  shards(g, o.x, o.y, o.size, land, 16, 2.4);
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
  landing(g, o, t, '#ffe8a0', '#8ff6ff');
}

// ---- miękkie materiały dla wariantów 2 i 3: kłęby, poświaty i nici światła zamiast płaskich kształtów
const puffs = new Map();
function puff(g, x, y, r, rgb, a) {                        // gotowy miękki kłąb (tani: jeden obrazek na barwę)
  if (a <= 0 || r <= 0) return;
  if (!puffs.has(rgb)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    for (let i = 0; i < 9; i++) glow(c, 32 + (rnd(i, 5) - .5) * 24, 32 + (rnd(i, 6) - .5) * 24, 18, rgb, .28);
    puffs.set(rgb, cv);
  }
  g.globalAlpha = Math.min(1, a); g.imageSmoothingEnabled = true; g.drawImage(puffs.get(rgb), x - r, y - r, r * 2, r * 2); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
}
const additive = (g, fn) => { g.save(); g.globalCompositeOperation = 'lighter'; fn(); g.restore(); };
function hair(g, x0, y0, x1, y1, rgb, a, w = 1) {          // nić światła gasnąca na końcach
  if (a <= 0) return;
  const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(.5, `rgba(${rgb},${Math.min(1, a)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
function softText(g, text, x, y, k, top, bottom, rgb, a) { // napis z miękką łuną zamiast twardej ramki
  if (a <= 0) return;
  additive(g, () => { g.save(); g.translate(x, y); g.scale(1, .34); glow(g, 0, 0, text.length * k * 4.2, rgb, .3 * a); g.restore(); });
  g.globalAlpha = a; label(g, text, x, y, k, top, bottom); g.globalAlpha = 1;
}
const fit = (o, lines, max) => Math.max(2, Math.min(max, Math.floor((o.W - 100) / (Math.max(...lines.map((l) => l.length)) * 6))));

// ---- wariant 2: Cień — z mroku wstaje armia, z kałuży wynurza się ikona
let soldiers = null;
function army() {                                          // trzy sylwetki 40x56: kaptur z włócznią, rogaty rycerz z mieczem, mag z kosturem
  if (soldiers) return soldiers;
  const shapes = [
    (P) => { P([14, 8, 20, 3, 26, 8, 27, 18, 20, 21, 13, 18]); P([9, 22, 31, 22, 34, 38, 31, 56, 9, 56, 6, 38]); P([33, 4, 35, 4, 35, 56, 33, 56]); P([31, 8, 34, 0, 37, 8, 34, 12]); },
    (P) => { P([13, 11, 16, 7, 24, 7, 27, 11, 26, 20, 14, 20]); P([14, 11, 7, 1, 11, 2, 17, 8]); P([26, 11, 33, 1, 29, 2, 23, 8]); P([4, 23, 15, 19, 25, 19, 36, 23, 33, 33, 29, 31, 30, 56, 10, 56, 11, 31, 7, 33]); P([2, 20, 5, 19, 9, 50, 6, 52]); P([1, 40, 13, 37, 13, 40, 2, 43]); },
    (P) => { P([20, 0, 27, 15, 30, 17, 10, 17, 13, 15]); P([14, 17, 26, 17, 25, 23, 15, 23]); P([12, 23, 28, 23, 36, 56, 4, 56]); P([4, 12, 6, 12, 7, 56, 5, 56]); P([2, 9, 5, 5, 8, 9, 5, 13]); },
  ];
  soldiers = shapes.map((draw) => {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 56; const c = cv.getContext('2d');
    draw((pts) => { c.fillStyle = '#000'; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.fill(); });
    const im = c.getImageData(0, 0, 40, 56), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < 40 && y < 56 && d[(y * 40 + x) * 4 + 3] > 120;
    const solid = []; for (let y = 0; y < 56; y++) for (let x = 0; x < 40; x++) solid.push(on(x, y));
    for (let y = 0; y < 56; y++) for (let x = 0; x < 40; x++) {
      const i = (y * 40 + x) * 4, at = (a, b) => a >= 0 && a < 40 && b >= 0 && solid[b * 40 + a];
      if (!solid[y * 40 + x]) { d[i + 3] = 0; continue; }
      const rim = !at(x - 1, y) || !at(x, y - 1), rim2 = !at(x + 1, y), deep = rnd(x + y * 41, 3);
      const col = rim ? [132, 92, 220] : rim2 ? [58, 34, 110] : deep > .9 ? [30, 16, 60] : [9, 4, 22];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0); return cv;
  });
  return soldiers;
}
function legion(g, o, t, big, fade) {                      // trzy szeregi w głębi, między nimi mgła
  const art = army(), cx = o.W / 2, up = fade * clamp((t - .8) / 1);
  const back = g.createLinearGradient(0, o.H * .52, 0, o.H); back.addColorStop(0, 'rgba(60,30,140,0)'); back.addColorStop(.45, `rgba(92,56,196,${.75 * up})`); back.addColorStop(1, `rgba(34,16,86,${.9 * up})`);
  g.fillStyle = back; g.fillRect(-40, o.H * .52, o.W + 80, o.H * .5 + 40);
  for (const [row, n, hh, base, start] of [[0, 15, .2, .8, .95], [1, 11, .27, .9, 1.2], [2, 8, .36, 1.04, 1.45]]) {
    for (let i = 0; i < n; i++) {
      const id = row * 20 + i, k = inOut(clamp((t - start - rnd(id, 2) * .45) / 1.1)); if (k <= 0) continue;
      const h = o.H * hh * (.9 + rnd(id, 3) * .2), w = h * 40 / 56, x = (i + .5 + (rnd(id, 4) - .5) * .5) / n * (o.W + 80) - 40;
      const y = o.H * base + h * .75 * (1 - k) + Math.sin(t * 1.3 + id) * 2 - (t > BOOM ? 6 * Math.exp(-(t - BOOM) * 3) : 0);
      if (row === 2 && Math.abs(x - cx) < big * 1.7) continue;                                   // środek zostaje dla nazwy
      g.globalAlpha = fade * k * (.62 + row * .19); g.drawImage(art[(id * 7) % 3], Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h));
      const lit = clamp((t - BOOM + .25 - rnd(id, 6) * .5) / .15);                               // oczy zapalają się kolejno
      if (lit > 0) additive(g, () => { const ey = y - h * (.74 + ((id * 7) % 3 === 2 ? -.06 : 0)); for (const e of [-1, 1]) { glow(g, x + e * w * .07, ey, w * .13, '110,200,255', .8 * lit * fade); g.globalAlpha = lit * fade; sq(g, x + e * w * .07, ey, Math.max(2, Math.round(w / 34)), '#e8fbff'); } });
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 10; i++) puff(g, ((i / 10 + t * .02 * (row % 2 ? 1 : -1) + rnd(i, row)) % 1) * (o.W + 200) - 100, o.H * (base - .02) + Math.sin(t + i) * 8, o.H * (.08 + row * .02), '70,40,150', fade * .45 * clamp((t - .4) / .8));
  }
}
function tendril(g, x0, y0, x1, y1, w, t, seed, a) {       // macka cienia: zwęża się ku końcowi, z fioletową krawędzią
  if (a <= 0) return;
  const n = 18, pt = (k) => [lerp(x0, x1, k) + Math.sin(k * 6 + t * 3 + seed) * w * 2.2 * k * (1 - k * .5), lerp(y0, y1, k) - Math.sin(k * Math.PI) * w * 2];
  g.lineCap = 'round';
  for (const [extra, col] of [[3, `rgba(130,80,230,${.55 * a})`], [0, `rgba(5,1,14,${a})`]]) {
    for (let i = 0; i < n; i++) { const [ax, ay] = pt(i / n), [bx, by] = pt((i + 1) / n); g.strokeStyle = col; g.lineWidth = w * (1 - i / n) + 1 + extra; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  }
  g.lineCap = 'butt';
}
function shadow(g, o, t) {
  const cx = o.W / 2, cy = o.H * .34, big = Math.min(HERO, o.H * .24), pool = cy + big * .74, k = t - BOOM;
  const dim = clamp(t / .6) * clamp((END - .15 - t) / .5), back_ = inOut(clamp((t - BACK) / .45)), fade = clamp((BACK + .35 - t) / .45);
  g.fillStyle = `rgba(3,1,10,${.94 * dim})`; g.fillRect(-40, -40, o.W + 80, o.H + 80);
  for (let i = 0; i < 14; i++) puff(g, ((rnd(i, 1) + t * .015 * (i % 2 ? 1 : -1)) % 1) * o.W, rnd(i, 2) * o.H * .7, o.H * (.18 + rnd(i, 3) * .2), i % 3 ? '46,20,96' : '18,40,86', dim * .34);
  if (t < RUN + .45) {                                      // cień pełznie zdobytą drogą: smuga dymu z jasnym czubem
    const n = o.path.length - 1, head = inOut(clamp(t / (RUN + .1))) * n, a = clamp((RUN + .45 - t) / .35);
    for (let j = 0; j <= head * 6; j++) { const u = j / 6, i = Math.min(n - 1, Math.floor(u)), p = o.path[i] || o.path[0], q = o.path[i + 1] || p, x = lerp(p.x, q.x, u - i), y = lerp(p.y, q.y, u - i); puff(g, x + Math.sin(u * 9 + t * 8) * 4, y - Math.max(0, t - u * .1) * 14 * rnd(j, 8), o.size * (.6 + rnd(j, 9) * .5), '96,44,190', a * .5); if (j > head * 6 - 2) additive(g, () => glow(g, x, y, o.size * 1.3, '190,150,255', a)); }
  }
  legion(g, o, t, big, fade);
  const grow = out(clamp((t - .4) / .8)) * fade;
  if (grow > 0) {                                           // kałuża: wir cienia z jasnymi włóknami
    g.save(); g.translate(cx, pool); g.scale(1, .26);
    additive(g, () => glow(g, 0, 0, big * 2.6 * grow, '104,52,220', .7));
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, big * 1.15 * grow + 1); gr.addColorStop(0, '#000003'); gr.addColorStop(.72, '#04010c'); gr.addColorStop(1, 'rgba(20,6,50,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, big * 1.15 * grow, 0, 7); g.fill();
    for (let i = 0; i < 26; i++) { const r = big * (.2 + rnd(i, 14) * .95) * grow, a0 = rnd(i, 15) * 6.283 + t * (.7 + (1 - r / (big * 1.2)) * 2.2); g.strokeStyle = `rgba(${i % 4 ? '124,84,230' : '110,200,255'},${.2 + rnd(i, 16) * .45})`; g.lineWidth = 2 + rnd(i, 17) * 4; g.beginPath(); g.arc(0, 0, r, a0, a0 + .5 + rnd(i, 18) * 1.2); g.stroke(); }
    g.restore();
    for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, reach = out(clamp((t - .8 - i * .07) / .7)) * (k > 0 ? Math.max(0, 1 - k * 2.2) : 1); if (reach <= 0) continue; const x0 = cx + side * big * (.45 + rnd(i, 19) * .65); tendril(g, x0, pool + big * .08, lerp(x0, cx + side * big * .28, reach), pool - big * (.25 + rnd(i, 20) * 1.15) * reach, big * .1, t, i * 2, fade); }
  }
  if (k > 0 && fade > 0) {                                  // erupcja: miękki słup, kłęby na boki i żar lecący w górę
    additive(g, () => {
      for (let i = 0; i < 26; i++) { const p = i / 26, w = big * (.55 + p * .5) * (1 - clamp(k / 1.6) * .55); puff(g, cx + Math.sin(i * 2.4 + t * 5) * w * .35, pool - p * (pool + 60) * out(clamp(k / .35)), w, i % 4 ? '108,50,220' : '60,130,235', (.75 * Math.exp(-k * 1.7) + .08) * fade); }
      for (let i = 0; i < 120; i++) { const q = (k * (.25 + rnd(i, 24) * .6) + rnd(i, 25) * .5) % 1; const x = cx + (rnd(i, 26) - .5) * big * (2 + q * 4) + Math.sin(k * 3 + i) * 10, y = pool - q * (pool + 20); hair(g, x, y + 4 + rnd(i, 27) * 16, x, y - 4, i % 3 ? '170,120,255' : '140,220,255', (1 - q) * fade * clamp(k / .2), 2); }
    });
    for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, q = out(clamp(k / (1 + rnd(i, 28)))); puff(g, cx + side * q * o.W * (.15 + rnd(i, 29) * .45), pool + 14 - rnd(i, 30) * 40 * q, big * (.3 + q * .8), '40,16,88', (1 - q) * fade * .5); }
    for (const [i, p] of o.stars.entries()) { const q = (k - rnd(i, 91) * .9) / 1.3; if (q > 0 && q < 1) puff(g, p.x, p.y - q * 34, o.size * (.5 + q * .6), '96,44,190', Math.sin(Math.PI * q) * .55); }
  }
  // ikona: czarna bryła wynurza się z kałuży i kapie cieniem, przy wybuchu zrzuca skorupę
  const rise = inOut(clamp((t - .9) / (BOOM - .9)));
  if (t > .9 && t < END - .45) {
    const s = lerp(big * (t >= BOOM ? 1 + .28 * Math.exp(-k * 6) * Math.cos(k * 13) : .94), o.size, back_);
    const x = lerp(cx, o.x, back_), y = lerp(lerp(pool + big * .55, cy + (t > BOOM ? Math.sin(k * 2) * 4 : 0), rise), o.y, back_);
    if (t >= BOOM) additive(g, () => { puff(g, x, y, s * 1.25, '120,70,230', .8 * fade); glow(g, x, y, s * .9, '190,150,255', .35 * (1 - back_)); });
    g.save(); if (t < BOOM) { g.beginPath(); g.rect(-40, -40, o.W + 80, pool + 40); g.clip(); }
    g.drawImage(o.art(t >= BOOM ? 'own' : 'locked'), x - s / 2 + Math.sin(t * 70) * rise * (t < BOOM ? 3 : 0), y - s / 2, s, s);
    if (t < BOOM) { g.globalAlpha = .8 * (1 - rise * .45); g.fillStyle = '#05010f'; g.beginPath(); g.arc(x, y, s * .47, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.restore();
    if (t < BOOM + .2) for (let i = 0; i < 12; i++) { const p = (t * (1 + rnd(i, 35)) + rnd(i, 36)) % 1, px = x + (rnd(i, 37) - .5) * s * .85, py = y + s * .38 + p * p * (pool - y); if (py < pool) { g.fillStyle = `rgba(6,2,16,${1 - p * .4})`; g.fillRect(Math.round(px), Math.round(py), 4, 6 + Math.round(10 * (1 - p))); } }
    if (t > HOLD - .1 && t < BOOM + .25) for (const e of [-1, 1]) { const a = clamp((t - HOLD + .1) / .15) * clamp((BOOM + .25 - t) / .2), ex = x + e * s * .14, ey = y - s * .02; additive(g, () => { glow(g, ex, ey, s * .2, '110,210,255', a); hair(g, ex - s * .2, ey, ex + s * .2, ey, '220,250,255', a, 3); }); }
  }
  if (k >= 0 && k < .5) additive(g, () => { g.fillStyle = `rgba(130,90,240,${.6 * (1 - k / .5) ** 2})`; g.fillRect(-40, -40, o.W + 80, o.H + 80); });
  const q = t - BOOM - .3;                                  // nazwa zagęszcza się z dymu
  if (q > 0 && t < BACK + .2) {
    const a = clamp((BACK + .2 - t) / .3), lines = wrap(o.name, 18), px = fit(o, lines, 7), y0 = pool + big * .34 + px * 6;
    for (let i = 0; i < 9; i++) puff(g, cx + (i - 4) * px * 11, y0 + lines.length * px * 5, px * 17, '8,2,22', a * clamp(q / .4));
    additive(g, () => { hair(g, cx - o.W * .34 * out(clamp(q / .7)), y0 - px * 6 + 16, cx + o.W * .34 * out(clamp(q / .7)), y0 - px * 6 + 16, '150,110,255', a, 2); });
    softText(g, o.head, cx, y0 - px * 6, 2, '#efe6ff', '#a88cff', '130,80,240', a * clamp(q / .3));
    lines.forEach((l, j) => {
      const full = l.length * 6 * px, ly = y0 + 10 + j * px * 11;
      [...l].forEach((ch, i) => {
        const x = cx - full / 2 + i * 6 * px + px * 3, p = clamp((q - .2 - (i + j * l.length) * .05) / .55); if (p <= 0 || ch === ' ') return;
        puff(g, x, ly - (1 - p) * 26, px * (4 + 7 * (1 - p)), '96,46,200', a * (1 - p * .72));
        g.globalAlpha = a * p * p; label(g, ch, x, ly - (1 - out(p)) * 12, px, '#f4f0ff', '#9a86e8'); g.globalAlpha = 1;
      });
    });
    softText(g, o.sub, cx, y0 + 24 + lines.length * px * 11, 2, '#c8b8f0', '#8a74c8', '90,50,190', a * clamp((q - 1) / .4));
  }
  landing(g, o, t, '#c9a8ff', '#6a28d0');
}

// ---- wariant 3: Gwiazdy — punkty z całej sieci zlatują się i piksel po pikselu składają ikonę
const dots = new WeakMap();
function pixels(img) {
  if (!dots.has(img)) {
    const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, list = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) list.push({ x: (i / 4) % img.width, y: Math.floor(i / 4 / img.width), col: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` });
    dots.set(img, list);
  }
  return dots.get(img);
}
function star(g, x, y, r, rgb, a) {                        // gwiazda: miękka łuna i cienkie promienie dyfrakcyjne
  if (a <= 0) return;
  glow(g, x, y, r * 1.6, rgb, a * .8); hair(g, x - r * 3, y, x + r * 3, y, rgb, a); hair(g, x, y - r * 3, x, y + r * 3, rgb, a);
  g.globalAlpha = Math.min(1, a); sq(g, x, y, Math.max(2, Math.round(r / 3)), '#ffffff'); g.globalAlpha = 1;
}
function astrolabe(g, x, y, R, t, a) {                     // obracające się pierścienie z podziałką i gwiazdozbiorem
  if (a <= 0 || R < 4) return;
  g.save(); g.translate(x, y);
  for (const [r, spin, n, len] of [[1, .12, 72, 5], [1.34, -.08, 120, 3], [1.72, .05, 36, 9]]) {
    g.save(); g.rotate(t * spin); g.strokeStyle = `rgba(214,190,130,${.5 * a})`; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.stroke();
    for (let i = 0; i < n; i++) { const q = i / n * 6.283, l = i % 6 ? len : len * 2.2; g.beginPath(); g.moveTo(Math.cos(q) * R * r, Math.sin(q) * R * r); g.lineTo(Math.cos(q) * (R * r + l), Math.sin(q) * (R * r + l)); g.stroke(); }
    g.restore();
  }
  g.rotate(-t * .1);
  const pts = Array.from({ length: 11 }, (_, i) => { const q = i / 11 * 6.283 + rnd(i, 71) * .4, r = R * (1.12 + rnd(i, 72) * .75); return [Math.cos(q) * r, Math.sin(q) * r]; });
  const drawn = clamp((t - BOOM - .15) / 1.3) * pts.length;
  g.strokeStyle = `rgba(170,200,255,${.55 * a})`; g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i <= pts.length && i - 1 < drawn; i++) { const p = pts[i % pts.length], b = pts[i - 1], u = clamp(drawn - i + 1); g.lineTo(lerp(b[0], p[0], u), lerp(b[1], p[1], u)); }
  g.stroke();
  pts.forEach((p, i) => { if (i < drawn) star(g, p[0], p[1], 4 + rnd(i, 73) * 4, i % 3 ? '190,210,255' : '255,225,160', a * (.65 + .35 * Math.sin(t * 3 + i))); });
  g.restore();
}
function constellation(g, o, t) {
  const cx = o.W / 2, cy = o.H * .38, big = Math.min(HERO, o.H * .25), k = t - BOOM;
  const dim = clamp(t / .6) * clamp((END - .15 - t) / .5), back_ = inOut(clamp((t - BACK) / .45)), fade = clamp((BACK + .3 - t) / .4);
  g.fillStyle = `rgba(2,5,18,${.93 * dim})`; g.fillRect(-40, -40, o.W + 80, o.H + 80);
  for (let i = 0; i < 26; i++) {                            // droga mleczna po skosie
    const u = i / 25, x = lerp(-60, o.W + 60, u) + Math.sin(t * .2 + i) * 14, y = lerp(o.H * .85, o.H * .05, u) + (rnd(i, 3) - .5) * o.H * .28;
    puff(g, x, y, o.H * (.14 + rnd(i, 4) * .18), ['38,56,130', '70,42,118', '28,86,120', '116,82,70'][i % 4], dim * .36);
  }
  for (let i = 0; i < 260; i++) { const depth = rnd(i, 7), x = (rnd(i, 1) * o.W + (cx - rnd(i, 1) * o.W) * -t * .012 * depth), y = rnd(i, 2) * o.H + (rnd(i, 2) * o.H - cy) * t * .012 * depth; g.globalAlpha = dim * (.2 + depth * .6) * (.7 + .3 * Math.sin(t * 2 + i)); sq(g, x, y, depth > .93 ? 3 : depth > .6 ? 2 : 1, i % 5 ? '#dce6ff' : '#ffe6c0'); g.globalAlpha = 1; }
  if (t < RUN + .25) {                                      // spadająca gwiazda biegnie drogą i zostawia gwiazdozbiór
    const n = o.path.length - 1, head = inOut(clamp(t / RUN)) * n, a = clamp((RUN + .25 - t) / .25);
    additive(g, () => {
      for (let i = 1; i <= n && i - 1 < head; i++) { const p = o.path[i - 1], q = o.path[i], u = clamp(head - i + 1); hair(g, p.x, p.y, lerp(p.x, q.x, u), lerp(p.y, q.y, u), '170,200,255', a, 3); }
      o.path.forEach((p, i) => { if (head >= i) star(g, p.x, p.y, 6, '190,210,255', a * (1 - clamp((head - i) / 9))); });
      const i = Math.min(n - 1, Math.floor(head)), p = o.path[Math.max(0, i)], q = o.path[i + 1] || p; if (p) star(g, lerp(p.x, q.x, head - i), lerp(p.y, q.y, head - i), 14, '255,240,210', a);
    });
  }
  const art = o.art('own'), list = pixels(art), size = big * 1.05, cell = size / art.width;
  if (k > 0) additive(g, () => {                            // promienie zza ikony, pierścienie i gwiazdozbiór
    g.save(); g.translate(cx, cy); g.rotate(t * .06);
    for (let i = 0; i < 40; i++) { const q = i / 40 * 6.283 + rnd(i, 81), L = big * (2 + rnd(i, 82) * 3.4) * out(clamp(k / .9)) * (.85 + .15 * Math.sin(t * 2 + i)); hair(g, Math.cos(q) * big * .2, Math.sin(q) * big * .2, Math.cos(q) * L, Math.sin(q) * L, i % 3 ? '255,220,160' : '170,200,255', .2 * fade, 2 + rnd(i, 83) * 7); }
    g.restore();
    puff(g, cx, cy, big * 2.1, '150,110,60', .6 * fade);
    astrolabe(g, cx, cy, big * .72 * out(clamp(k / .8)), t, fade * clamp(k / .3));
    for (const [i, p] of o.stars.entries()) { const q = (k - Math.hypot(p.x - cx, p.y - cy) / 750) / 1.1; if (q > 0 && q < 1) star(g, p.x, p.y, 3 + 5 * Math.sin(Math.PI * q), i % 3 ? '190,210,255' : '255,225,160', Math.sin(Math.PI * q) * fade); }
    for (let i = 0; i < 70; i++) { const q = (k * (.12 + rnd(i, 44) * .2) + rnd(i, 45)) % 1, x = rnd(i, 46) * o.W + Math.sin(k + i) * 12, y = q * o.H; glow(g, x, y, 3 + rnd(i, 47) * 5, '255,232,180', Math.sin(Math.PI * q) * fade * clamp(k / .8)); }
  });
  if (t < BOOM) {                                           // pył z całej sieci leci po łukach, z ogonami, i siada piksel po pikselu
    const at = (i, p, time) => {
      const start = RUN * .5 + rnd(i, 51) * .55, q = inOut(clamp((time - start) / (BOOM - .12 - start)));
      const tx = cx - size / 2 + p.x * cell, ty = cy - size / 2 + p.y * cell, src = o.stars.length ? o.stars[i % o.stars.length] : { x: o.x, y: o.y };
      const sx = i % 3 ? src.x : rnd(i, 52) * o.W, sy = i % 3 ? src.y : rnd(i, 53) * o.H, swirl = Math.sin(Math.PI * q) * (70 + rnd(i, 54) * 130), a = Math.atan2(ty - sy, tx - sx) + Math.PI / 2;
      return { x: lerp(sx, tx, q) + Math.cos(a) * swirl, y: lerp(sy, ty, q) + Math.sin(a) * swirl, q, on: time >= start };
    };
    additive(g, () => list.forEach((p, i) => { if (i % 3) return; const a = at(i, p, t), b = at(i, p, t - .09); if (a.on && a.q < .93) hair(g, b.x, b.y, a.x, a.y, i % 4 ? '170,200,255' : '255,225,170', .8, 2); }));
    list.forEach((p, i) => { const a = at(i, p, t); if (!a.on) return; const set = a.q > .93; g.fillStyle = set ? p.col : i % 4 ? '#cfdcff' : '#ffe8b0'; const s = set ? Math.ceil(cell) : i % 11 ? 2 : 4; g.fillRect(Math.round(a.x), Math.round(a.y), s, s); });
    if (t > HOLD - .2) additive(g, () => { const u = clamp((t - HOLD + .2) / (BOOM - HOLD + .2)); puff(g, cx, cy, big * (1.6 - u), '255,240,210', u); star(g, cx, cy, big * .25 * u, '255,240,215', u); });
  } else if (t < END - .45) {
    const s = lerp(size * (1 + .1 * Math.exp(-k * 4)) * (1 + .012 * Math.sin(k * 2.4)), o.size, back_), x = lerp(cx, o.x, back_), y = lerp(cy + Math.sin(k * 1.8) * 4, o.y, back_);
    additive(g, () => glow(g, x, y, s * 1.05, '255,214,140', .5 * (1 - back_)));
    g.drawImage(art, x - s / 2, y - s / 2, s, s);
    additive(g, () => { const sh = (k - 1) / .7; if (sh > 0 && sh < 1) star(g, x - s * .34 + s * .68 * sh, y - s * .32 + s * .05 * sh, s * .09 * Math.sin(Math.PI * sh), '255,250,235', Math.sin(Math.PI * sh)); });
  }
  if (k >= 0 && k < .9) additive(g, () => {                 // błysk jak z obiektywu: poziomy promień zamiast białego ekranu
    const u = 1 - k / .9; glow(g, cx, cy, big * (1.2 + k * 4), '255,244,220', u * u);
    g.save(); g.translate(cx, cy); g.scale(1, .025); glow(g, 0, 0, o.W * (.35 + out(clamp(k / .5)) * .35), '190,215,255', u); g.restore();
    ring(g, cx, cy, big * (.6 + out(k / .9) * 4.5), 2, '#cfe0ff', u * .8);
  });
  const q = t - BOOM - .35;                                 // nazwa: litery wyłaniają się z gwiezdnego pyłu
  if (q > 0 && t < BACK + .2) {
    const a = clamp((BACK + .2 - t) / .3), lines = wrap(o.name, 18), px = fit(o, lines, 6), y0 = cy + big * 1.45;
    for (let i = 0; i < 9; i++) puff(g, cx + (i - 4) * px * 11, y0 + lines.length * px * 4, px * 17, '3,6,20', a * clamp(q / .4));
    const w = o.W * .3 * out(clamp(q / .9));
    additive(g, () => { for (const dy of [-18, lines.length * px * 11 + 6]) { hair(g, cx - w, y0 + dy, cx + w, y0 + dy, '255,222,160', a, 2); star(g, cx, y0 + dy, 5, '255,232,180', a * clamp(q / .6)); } });
    softText(g, o.head, cx, y0 - 36, 2, '#fff8ea', '#e8c888', '255,214,140', a * clamp(q / .4));
    let n = 0;
    lines.forEach((l, j) => {
      const full = l.length * 6 * px, ly = y0 + px * 4 + j * px * 11;
      [...l].forEach((ch, i) => {
        const x = cx - full / 2 + i * 6 * px + px * 3, p = clamp((q - .1 - n++ * .06) / .5); if (p <= 0 || ch === ' ') return;
        g.globalAlpha = a * p; label(g, ch, x, ly, px, '#ffffff', '#e8cc90'); g.globalAlpha = 1;
        if (p < 1) additive(g, () => star(g, x, ly, px * 2.4 * Math.sin(Math.PI * p), '255,236,200', a * Math.sin(Math.PI * p)));
      });
    });
    softText(g, o.sub, cx, y0 + lines.length * px * 11 + 28, 2, '#d4def8', '#8a9cc8', '120,150,230', a * clamp((q - 1) / .4));
  }
  landing(g, o, t, '#ffe8a0', '#cfe0ff');
}

export const VARIANTS = [grand, shadow, constellation];
export const VARIANT_NAMES = ['Wybuch run', 'Cień', 'Gwiazdy'];
export const TIMES = { RUN, HOLD, BOOM, BACK, END };

export const FX = {
  reveal: (big) => (big ? BOOM : POP),
  end: (big) => (big ? END : POP + 1.2),
  sounds: (big) => (big
    ? [[0, 'run'], [RUN, 'charge'], [HOLD, 'hold'], [BOOM, 'boom'], [BOOM + .5, 'letters'], [BACK + .45, 'land']]
    : [[0, 'tick'], [TRAVEL, 'veil_charge'], [POP, 'veil_burst']]),
  // wstrząs i „uderzenie kamerą” (przybliżenie) przy wybuchu
  shake: (t, big) => (big ? (t >= BOOM ? 16 * Math.max(0, 1 - (t - BOOM) / .5) : t > HOLD ? 0 : Math.max(0, t - RUN) * 2.5) : 4 * Math.max(0, t >= POP ? 1 - (t - POP) / .4 : 0)),
  zoom: (t, big) => (!big ? 1 : t < HOLD ? 1 + .05 * inOut(clamp((t - RUN) / (HOLD - RUN))) : t < BOOM ? 1.05 : 1 + .09 * Math.exp(-(t - BOOM) * 5)),
  draw: (g, o, t, variant = 0) => (o.big ? VARIANTS[variant](g, o, t) : small(g, o, t)),
};
