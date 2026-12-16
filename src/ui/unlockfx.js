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

// ---- wariant 2: Cień — mrok wylewa się od dołu, z kałuży cienia wstaje ikona, płomienie
function flame(g, x, y, w, h, t, seed, col) {             // jęzor ognia: falujący płomień z jaśniejszym rdzeniem i iskrami
  if (h < 3) return;
  const beat = .78 + .22 * Math.sin(t * 13 + seed * 2.3), top = h * beat;
  for (const [sw, sh, c, a] of [[1, 1, col, .8], [.55, .66, col, .9], [.26, .42, '#e6dcff', .75]]) {
    const n = 8, sway = (k) => Math.sin(k * 5 - t * 9 + seed) * w * .5 * k, half = (k) => w * .75 * sw * Math.sin(Math.PI * (.18 + k * .82));
    g.globalAlpha = a; g.fillStyle = c; g.beginPath();
    for (let i = 0; i <= n; i++) { const k = i / n; g.lineTo(x + sway(k) - half(k), y - top * sh * k); }
    for (let i = n; i >= 0; i--) { const k = i / n; g.lineTo(x + sway(k) + half(k), y - top * sh * k); }
    g.fill();
  }
  for (let i = 0; i < 4; i++) { const p = (t * (1.1 + rnd(seed, 2)) + rnd(i, seed)) % 1; g.globalAlpha = 1 - p; sq(g, x + Math.sin(p * 7 + i) * w, y - h * (.6 + p), 3, col); }
  g.globalAlpha = 1;
}
function smoke(g, o, t, level) {                           // fale cienia przy dolnej krawędzi
  for (let j = 0; j < 3; j++) {
    g.fillStyle = ['rgba(34,12,70,.75)', 'rgba(16,6,40,.85)', 'rgba(4,1,12,.95)'][j]; g.beginPath(); g.moveTo(-40, o.H + 40);
    for (let x = -40; x <= o.W + 48; x += 24) g.lineTo(x, o.H - level * (1 - j * .24) * o.H - Math.sin(x * .019 + t * (2 + j) + j * 2) * 16 - rnd(Math.floor(x / 24), j + 3) * 22);
    g.lineTo(o.W + 48, o.H + 40); g.fill();
  }
}
function shadow(g, o, t) {
  const cx = o.W / 2, cy = o.H * .4, big = Math.min(HERO, o.H * .26), pool = cy + big * .62;
  const dim = clamp(t / .5) * clamp((END - .15 - t) / .5), back_ = inOut(clamp((t - BACK) / .45));
  g.fillStyle = `rgba(3,1,9,${.9 * dim})`; g.fillRect(-40, -40, o.W + 80, o.H + 80);
  if (t < RUN + .3) {                                       // ciemna żyła pełznie drogą
    const n = o.path.length - 1, head = inOut(clamp(t / RUN)) * n;
    for (let i = 1; i <= n && i - 1 < head; i++) { const a = o.path[i - 1], b = o.path[i], k = clamp(head - i + 1); g.globalAlpha = clamp((RUN + .3 - t) / .3); bolt(g, a.x, a.y, lerp(a.x, b.x, k), lerp(a.y, b.y, k), i + Math.floor(t * 20), 12, '#5a22b8'); bolt(g, a.x, a.y, lerp(a.x, b.x, k), lerp(a.y, b.y, k), i + Math.floor(t * 20), 3, '#c9a8ff'); g.globalAlpha = 1; flame(g, b.x, b.y, o.size * .5, o.size * 1.4, t, i + 5, '#8a4ae0'); }
  }
  const fade = clamp((BACK + .35 - t) / .4);
  g.globalAlpha = fade; smoke(g, o, t, .05 + .2 * inOut(clamp((t - .3) / 1.4)) + (t > BOOM ? .1 * Math.exp(-(t - BOOM) * 3) : 0)); g.globalAlpha = 1;
  const grow = out(clamp((t - .45) / .6)) * fade;
  if (grow > 0) {                                           // kałuża cienia
    g.save(); g.translate(cx, pool); g.scale(1, .24); glow(g, 0, 0, big * 2.2 * grow, '130,60,255', .85);
    g.fillStyle = '#020008'; g.beginPath(); g.arc(0, 0, big * .95 * grow, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) ring(g, 0, 0, big * (.95 + ((t * .9 + i / 3) % 1) * .8) * grow, 6, '#7a3ad8', 1 - ((t * .9 + i / 3) % 1));
    g.restore();
    for (let i = 0; i < 46; i++) { const p = (t * (.4 + rnd(i, 31) * .7) + rnd(i, 32)) % 1; g.globalAlpha = (1 - p) * grow; sq(g, cx + (rnd(i, 33) - .5) * big * 2.4, pool - p * p * o.H * .5 - p * 40, i % 5 ? 3 : 6, i % 3 ? '#9a5cff' : '#000000'); g.globalAlpha = 1; }
  }
  const k = t - BOOM;
  if (k > 0 && fade > 0) {                                  // słup cienia i ściana płomieni
    const w = big * (1.5 - clamp(k / 1.2)) * 1.1, gr = g.createLinearGradient(cx - w, 0, cx + w, 0);
    gr.addColorStop(0, 'rgba(90,30,200,0)'); gr.addColorStop(.5, `rgba(190,140,255,${.8 * Math.exp(-k * 1.6) * fade})`); gr.addColorStop(1, 'rgba(90,30,200,0)');
    g.fillStyle = gr; g.fillRect(cx - w, -40, w * 2, pool + 40);
    for (let i = 0; i < 22; i++) { const x = cx + (i - 10.5) * big * .17, h = big * (1.7 - Math.abs(i - 10.5) * .11) * (.5 + .8 * Math.exp(-k * 1.5)) * fade; flame(g, x, pool + 6, big * .14, h, t, i + 40, i % 3 ? '#6a28d0' : '#3ad8ff'); }
    for (let i = 0; i < 3; i++) { const q = (k - i * .12) / .7; if (q > 0 && q < 1) { g.save(); g.translate(cx, pool); g.scale(1, .3); ring(g, 0, 0, out(q) * o.W * .6, 30 * (1 - q), i % 2 ? '#c9a8ff' : '#6a28d0', 1 - q); g.restore(); } }
    for (const [i, p] of o.stars.entries()) { const q = (k - rnd(i, 91) * .9) / 1.1; if (q > 0 && q < 1) flame(g, p.x, p.y, 9, 34 * (1 - q), t, i, '#7a3ad8'); }   // cała sieć staje w cieniu
  }
  // ikona: wynurza się z kałuży jako czarny kształt, przy wybuchu się zapala
  const rise = inOut(clamp((t - .9) / (BOOM - .9)));
  if (t > .9 && t < END - .45) {
    const s = lerp(big * (t >= BOOM ? 1 + .45 * Math.exp(-k * 7) * Math.cos(k * 16) : .95), o.size, back_);
    const x = lerp(cx, o.x, back_), y = lerp(lerp(pool + big * .55, cy, rise), o.y, back_), jit = t < BOOM ? rise * 4 : 0;
    g.save(); if (t < BOOM) { g.beginPath(); g.rect(-40, -40, o.W + 80, pool + 40); g.clip(); }
    g.drawImage(o.art(t >= BOOM ? 'own' : 'locked'), x - s / 2 + Math.sin(t * 70) * jit, y - s / 2, s, s);
    if (t < BOOM) { g.globalAlpha = .75 * (1 - rise * .5); g.fillStyle = '#05010f'; g.beginPath(); g.arc(x, y, s * .47, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.restore();
    if (t > HOLD && t < BACK) for (const e of [-1, 1]) {     // oczy w mroku
      const a = clamp((t - HOLD) / .08) * clamp((BOOM + .25 - t) / .2); if (a <= 0) continue;
      g.globalAlpha = a; glow(g, cx + e * big * .16, y - big * .04, big * .2, '120,230,255', .9); g.fillStyle = '#e8fdff'; g.fillRect(cx + e * big * .16 - 9, y - big * .04 - 2, 18, 4); g.globalAlpha = 1;
    }
  }
  if (k >= 0 && k < .3) { g.fillStyle = `rgba(190,150,255,${.75 * (1 - k / .3) ** 2})`; g.fillRect(-40, -40, o.W + 80, o.H + 80); }
  const q = t - BOOM - .35;                                 // nazwa płonie błękitnym ogniem
  if (q > 0 && t < BACK + .2) {
    const a = clamp((BACK + .2 - t) / .3), lines = wrap(o.name, 18), px = Math.max(2, Math.min(7, Math.floor((o.W - 60) / (Math.max(...lines.map((l) => l.length)) * 6)))), y0 = pool + big * .32 + px * 6;
    g.globalAlpha = a * clamp(q / .3); label(g, o.head, cx, y0 - px * 6, 2, '#ffffff', '#9a6cff'); g.globalAlpha = 1;
    lines.forEach((l, j) => {
      const full = l.length * 6 * px, ly = y0 + 8 + j * px * 11;
      [...l].forEach((ch, i) => {
        const x = cx - full / 2 + i * 6 * px + px * 3, p = clamp((q - .15 - (i + j * l.length) * .045) / .3); if (p <= 0 || ch === ' ') return;
        g.globalAlpha = a; flame(g, x, ly, px * 1.8, px * (10 + 14 * (1 - p)), t, i + j * 20, '#5a2ad0'); g.globalAlpha = a * p; label(g, ch, x, ly, px, '#ffffff', '#8fd8ff'); g.globalAlpha = 1;
      });
    });
    g.globalAlpha = a * clamp((q - .8) / .3); label(g, o.sub, cx, y0 + 18 + lines.length * px * 11, 2, '#c8b0ff', '#8a6ac8'); g.globalAlpha = 1;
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
function star4(g, x, y, r, col, a) { g.globalAlpha = clamp(a); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, l = i % 2 ? r * .14 : r; g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } g.fill(); g.globalAlpha = 1; }
function constellation(g, o, t) {
  const cx = o.W / 2, cy = o.H * .4, big = Math.min(HERO, o.H * .26) * 1.15, k = t - BOOM;
  const dim = clamp(t / .5) * clamp((END - .15 - t) / .5), back_ = inOut(clamp((t - BACK) / .45)), fade = clamp((BACK + .3 - t) / .4);
  g.fillStyle = `rgba(2,6,22,${.85 * dim})`; g.fillRect(-40, -40, o.W + 80, o.H + 80);
  for (let i = 0; i < 120; i++) { const x = rnd(i, 1) * o.W, y = rnd(i, 2) * o.H; g.globalAlpha = dim * (.3 + .5 * Math.abs(Math.sin(t * 2 + i))); sq(g, x, y, i % 11 ? 2 : 3, '#cfe0ff'); g.globalAlpha = 1; }
  if (t < RUN + .2) {                                       // gwiazda biegnie drogą i zostawia gwiazdozbiór
    const n = o.path.length - 1, head = inOut(clamp(t / RUN)) * n;
    g.globalAlpha = clamp((RUN + .2 - t) / .2); g.strokeStyle = '#9fc0ff'; g.lineWidth = 2;
    for (let i = 1; i <= n && i - 1 < head; i++) { const a = o.path[i - 1], b = o.path[i], q = clamp(head - i + 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(lerp(a.x, b.x, q), lerp(a.y, b.y, q)); g.stroke(); }
    g.globalAlpha = 1;
    o.path.forEach((p, i) => { if (head >= i) star4(g, p.x, p.y, o.size * .8, '#ffffff', clamp((RUN + .2 - t) / .2)); });
  }
  if (k > 0 && fade > 0) {                                  // słup światła z góry, aureola i powolne promienie
    const w = big * (.5 + .5 * out(clamp(k / .6))), gr = g.createLinearGradient(cx - w, 0, cx + w, 0);
    gr.addColorStop(0, 'rgba(255,220,140,0)'); gr.addColorStop(.5, `rgba(255,240,200,${(.22 + .6 * Math.exp(-k * 3)) * fade})`); gr.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = gr; g.fillRect(cx - w, -40, w * 2, cy + big * .7 + 40);
    g.save(); g.translate(cx, cy); g.rotate(k * .15);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); star4(g, 0, -big * (i % 2 ? .95 : 1.15), i % 2 ? 7 : 12, '#ffe8a0', fade * clamp(k / .5)); }
    for (const [r, wd] of [[.78, 3], [.86, 1], [1.32, 1]]) ring(g, 0, 0, big * r * out(clamp(k / .5)), wd, '#ffd878', fade * .9);
    g.restore();
    for (const [i, p] of o.stars.entries()) { const q = (k - Math.hypot(p.x - cx, p.y - cy) / 900) / .8; if (q > 0 && q < 1) star4(g, p.x, p.y, 16 * Math.sin(Math.PI * q), i % 3 ? '#ffffff' : '#ffe8a0', 1); }
    for (let i = 0; i < 40; i++) { const p = (k * (.18 + rnd(i, 44) * .25) + rnd(i, 45)) % 1; star4(g, rnd(i, 46) * o.W, p * o.H, 3 + rnd(i, 47) * 6, '#fff0c0', Math.sin(Math.PI * p) * fade * clamp(k / .6)); }
  }
  const art = o.art('own'), list = pixels(art), cell = big / art.width;
  if (t < BOOM) {                                           // piksele lecą po łukach i siadają na miejscu
    list.forEach((p, i) => {
      const start = RUN * .5 + rnd(i, 51) * .55, q = inOut(clamp((t - start) / (BOOM - .12 - start))); if (t < start) return;
      const tx = cx - big / 2 + p.x * cell, ty = cy - big / 2 + p.y * cell, src = o.stars.length ? o.stars[i % o.stars.length] : { x: o.x, y: o.y };
      const sx = i % 3 ? src.x : rnd(i, 52) * o.W, sy = i % 3 ? src.y : rnd(i, 53) * o.H, swirl = Math.sin(Math.PI * q) * (i % 2 ? 1 : -1) * (60 + rnd(i, 54) * 120), a = Math.atan2(ty - sy, tx - sx) + Math.PI / 2;
      const x = lerp(sx, tx, q) + Math.cos(a) * swirl, y = lerp(sy, ty, q) + Math.sin(a) * swirl;
      g.fillStyle = q > .93 ? p.col : i % 4 ? '#dfeaff' : '#ffe8a0'; const s = q > .93 ? Math.ceil(cell) : i % 13 ? 3 : 5; g.fillRect(Math.round(x), Math.round(y), s, s);
    });
    if (t > HOLD) glow(g, cx, cy, big, '255,250,230', clamp((t - HOLD) / (BOOM - HOLD)));
  } else if (t < END - .45) {
    const s = lerp(big * (1 + .18 * Math.exp(-k * 6)) * (1 + .015 * Math.sin(k * 3)), o.size, back_), x = lerp(cx, o.x, back_), y = lerp(cy, o.y, back_);
    glow(g, x, y, s * 1.1, '255,215,130', .55 * (1 - back_)); g.drawImage(art, x - s / 2, y - s / 2, s, s);
    const sh = (k - .9) / .5; if (sh > 0 && sh < 1) star4(g, x - s * .35 + s * .7 * sh, y - s * .3, s * .3 * Math.sin(Math.PI * sh), '#ffffff', 1);
  }
  if (k >= 0 && k < .5) { g.fillStyle = `rgba(255,252,235,${.85 * (1 - k / .5) ** 2})`; g.fillRect(-40, -40, o.W + 80, o.H + 80); star4(g, cx, cy, big * 3 * out(clamp(k / .5)), '#ffffff', 1 - k / .5); }
  const q = t - BOOM - .3;                                  // nazwa odsłaniana przez przelatujące światło
  if (q > 0 && t < BACK + .2) {
    const a = clamp((BACK + .2 - t) / .3), lines = wrap(o.name, 18), px = Math.max(2, Math.min(6, Math.floor((o.W - 120) / (Math.max(...lines.map((l) => l.length)) * 6)))), y0 = cy + big * .92 + 20;
    const full = Math.max(...lines.map((l) => l.length)) * 6 * px, wipe = inOut(clamp((q - .15) / .8)), left = cx - full / 2 - 20, edge = left + (full + 40) * wipe;
    for (const [dy, len] of [[-16, 1], [lines.length * px * 11 + 12, 1]]) { const w = (full / 2 + 50) * out(clamp(q / .5)) * len; const gr = g.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, 'rgba(255,216,120,0)'); gr.addColorStop(.5, `rgba(255,232,170,${a})`); gr.addColorStop(1, 'rgba(255,216,120,0)'); g.fillStyle = gr; g.fillRect(cx - w, y0 + dy, w * 2, 2); star4(g, cx, y0 + dy + 1, 9, '#fff6d0', a); }
    g.save(); g.beginPath(); g.rect(left, y0 - 14, edge - left, lines.length * px * 11 + 24); g.clip(); g.globalAlpha = a;
    lines.forEach((l, j) => label(g, l, cx, y0 + px * 4 + j * px * 11, px, '#ffffff', '#ffd878'));
    g.restore(); g.globalAlpha = 1;
    if (wipe > 0 && wipe < 1) { glow(g, edge, y0 + lines.length * px * 5, 60, '255,240,200', .9); star4(g, edge, y0 + lines.length * px * 5, 34, '#ffffff', a); }
    g.globalAlpha = a * clamp((q - .5) / .3); label(g, o.head, cx, y0 - 34, 2, '#ffffff', '#ffd878'); label(g, o.sub, cx, y0 + lines.length * px * 11 + 34, 2, '#cfe0ff', '#8aa0d0'); g.globalAlpha = 1;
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
