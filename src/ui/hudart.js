// Grafika HUD rysowana pikselami (wersja A „Pergamin”, makieta: concept/hud/hud_wersja_A.png, źródło makiety tools/hud_mockup).
// Ramki: drawFrame na kanwie za elementem (jasne wnętrze, listwa 2 px ze skosem światła, nity w rogach); kolor i faktura listwy
// z tabeli RIM: klasa gracza, wielkość osady (wioska/miasto/stolica), kwota w sakiewce (brąz/srebro/złoto).
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BASE_D = { line: '#0a0706', fill: '#2a1c12', speck: '#34241a', shade: '#160e08' };
const BASE_A = { line: '#1a0e08', fill: '#ecdcab', speck: '#e0cc96', shade: '#d2bc82' };
export const RIM = {
  slot:    { hi: '#fff0a0', mid: '#d09a30', lo: '#7a4c10', tex: 'plain', fleck: '#fff8c0', nostud: true },
  neutral: { hi: '#e6b070', mid: '#a8682c', lo: '#5a3416', stud: ['#f0c888', '#c08038', '#6a3c18'], tex: 'grain' },
  mage:    { hi: '#a4b2f8', mid: '#4a58b8', lo: '#222a6a', stud: ['#f4f8ff', '#b8c4e0', '#6a7898'], tex: 'plain', fleck: '#e8f0ff' },
  warrior: { hi: '#f0705e', mid: '#a02a2a', lo: '#561418', stud: ['#d8dce4', '#8a90a0', '#464c5c'], tex: 'plain', fleck: '#ffb0a0' },
  archer:  { hi: '#a4d878', mid: '#4a8a38', lo: '#244a22', stud: ['#e6b070', '#a8682c', '#5a3416'], tex: 'plain', fleck: '#d8f0a8' },
  bronze:  { hi: '#f0b078', mid: '#b0702c', lo: '#5e3416', stud: ['#f8c890', '#c88038', '#6a3c18'], tex: 'plain', fleck: '#ffd8a8' },
  silver:  { hi: '#f4f8ff', mid: '#a8b6cc', lo: '#4a566c', stud: ['#ffffff', '#c8d4e4', '#6a7890'], tex: 'plain', fleck: '#ffffff' },
  gold:    { hi: '#fff2a8', mid: '#e0b030', lo: '#8a5a10', stud: ['#fffbd0', '#f0c840', '#9a6a14'], tex: 'plain', fleck: '#fff8c0', gem: '#e02a3a' },
  village: { hi: '#c89458', mid: '#8a5a2c', lo: '#3e2612', stud: ['#c8ccd4', '#7a808c', '#3a404c'], tex: 'grain' },
  town:    { hi: '#c4c4c8', mid: '#8a8c98', lo: '#464858', stud: ['#c8ccd4', '#7a808c', '#3a404c'], tex: 'brick', crenel: true },
  city:    { hi: '#f4dc88', mid: '#d09a30', lo: '#7a4c10', stud: ['#fff2a8', '#e0b030', '#8a5a10'], tex: 'brick', crenel: true, gem: '#3a7ae8' },
};

export function drawFrame(cv, w, h, rim, seed, dark) {
  const base = dark ? 'D' : 'A', B = dark ? BASE_D : BASE_A, R = RIM[rim], rnd = rng(seed || 5);
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
  const top = R.crenel ? 3 : 0;
  rect(0, top, w, h - top, B.line);
  g.clearRect(0, top, 1, 1); g.clearRect(w - 1, top, 1, 1); g.clearRect(0, h - 1, 1, 1); g.clearRect(w - 1, h - 1, 1, 1);
  if (R.crenel) {
    for (let x = 1; x < w - 1; x++) if ((x % 7) < 4) { rect(x, 0, 1, top, B.line); P(x, 1, (x % 7) === 0 ? R.hi : R.mid); P(x, 2, R.lo); if ((x % 7) === 0) P(x, 0, B.line); }
  }
  // listwa 2 px ze skosem światła z lewej-góry
  for (let y = top + 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const dT = y - (top + 1), dL = x - 1, dB = h - 2 - y, dR = w - 2 - x;
    const d = Math.min(dT, dL, dB, dR);
    if (d > 1) continue;
    let c;
    if (d === 0) c = (dT === 0 || dL === 0) ? R.hi : R.mid; else c = (dB === 1 || dR === 1) ? R.lo : R.mid;
    if (R.tex === 'grain' && rnd() < 0.2) c = R.lo;
    if (R.tex === 'brick') {
      const horiz = Math.min(dT, dB) <= Math.min(dL, dR);
      const run = horiz ? x : y;
      if ((run + (d ? 2 : 0)) % 5 === 0) c = R.lo;
    }
    if (R.fleck && d === 0 && rnd() < 0.06) c = R.fleck;
    P(x, y, c);
  }
  // wewnętrzna kreska i wypełnienie
  rect(3, top + 3, w - 6, h - top - 6, B.line);
  rect(4, top + 4, w - 8, h - top - 8, B.fill);
  for (let y = top + 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
    if (y === top + 4 || x === 4) P(x, y, B.shade);
    else if (rnd() < (base === 'A' ? 0.11 : 0.09)) P(x, y, B.speck);
  }
  // nity w rogach
  const stud = (x, y) => {
    const s = R.stud;
    rect(x, y, 3, 3, s[1]);
    P(x, y, s[0]); P(x + 1, y, s[0]); P(x, y + 1, s[0]); P(x + 2, y + 2, s[2]); P(x + 1, y + 2, s[2]); P(x + 2, y + 1, s[2]);
    if (R.gem) P(x + 1, y + 1, R.gem);
  };
  if (!R.nostud) { stud(1, top + 1); stud(w - 4, top + 1); stud(1, h - 4); stud(w - 4, h - 4); }
}

// ---------- mapy znaków -> kanwa ----------
const PAL = {
  o: '#1a0e08', C: '#eef2f8', c: '#a0acbe', d: '#5a6478', y: '#f4d878', Y: '#fff0b0', a: '#b8801c', w: '#8a5a2c', W: '#c08a48',
  L: '#d8f4ff', l: '#4aa8e8', k: '#2a5aa8', r: '#d8342a', R: '#ff8a6a', g: '#4a8a38', G: '#8ac860', n: '#d8c8a0', p: '#5a3478', P: '#9a6ac8',
  m: '#6a3f10', s: '#e0cfa0', t: '#2a1608', u: '#f6d9a8',
};
export function sprite(map, pal = PAL) {
  const w = Math.max(...map.map((r) => r.length)), h = map.length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  map.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
function scaled(cv, s) { cv.style.width = cv.width * s + 'px'; cv.style.height = cv.height * s + 'px'; return cv; }

// emblematy klas 13x13
const EMB = {
  mage: [
    '......o......', '.....oLo.....', '....oLCLo....', '....okLlo....', '.....oko.....', '....oyYyo....', '.....owo.....',
    '.....oWo.....', '.....owo.....', '.....oWo.....', '.....owo.....', '.....owo.....', '......o......'],
  warrior: [
    '......o......', '.....oCo.....', '....oCCco....', '....oCCco....', '....oCCco....', '....oCCco....', '....oCCco....',
    '..ooooooooo..', '..oYyyyyyao..', '..ooooooooo..', '.....owo.....', '.....oWo.....', '....oyYyo....'],
  axe: [
    '..oo..o..oo..', '.oCCo.o.oCCo.', 'oCCCCoWoCCCCo', 'oCCcCoWoCcCCo', 'oCcCCowoCCcCo', '.oCcCowoCcCo.', '..ooCowoCoo..',
    '....oowoo....', '.....oWo.....', '.....owo.....', '.....oWo.....', '.....owo.....', '.....ooo.....'],
  archer: [
    '.....ooo.....', '....owWo.n...', '...owWo..n...', '..owWo...n...', '..owo....n...', '.owWo....n...', '.owWo--->n...'.replace(/->/g, 'nn').slice(0, 13),
    '.owWo....n...', '..owo....n...', '..owWo...n...', '...owWo..n...', '....owWo.n...', '.....ooo.....'],
};
// łuk ma być łukiem, nie kreską: rysuję programowo
function bowSprite() {
  const c = document.createElement('canvas'); c.width = 13; c.height = 13;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 13; y++) {
    const t = (y - 6) / 6, x = Math.round(9 - 6 * (1 - t * t) ** 1.0);   // łuk: łuk wygięty w lewo
    P(x - 1, y, '#1a0e08'); P(x, y, y < 6 ? '#c08a48' : '#8a5a2c'); P(x + 1, y, '#1a0e08');
    P(10, y, '#e8dcc0');
  }
  for (let x = 2; x <= 11; x++) P(x, 6, x > 9 ? '#d8d8e0' : '#a06a30');   // strzała
  P(12, 6, '#eef2f8'); P(11, 5, '#c8ccd4'); P(11, 7, '#c8ccd4'); P(2, 5, '#d8342a'); P(2, 7, '#d8342a');
  return c;
}
EMB.archer = null;
function ringSprite() {   // neutralny: pierścień Zasłony z przerwą u góry (lore: uśpiony w Zasłonie Próżni)
  const c = document.createElement('canvas'); c.width = 13; c.height = 13;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const d = Math.hypot(x - 6, y - 6.2);
    if (y <= 2 && Math.abs(x - 6) <= 1) continue;
    if (d > 5.9 && d <= 6.6) P(x, y, '#1a0e08');
    else if (d > 3.2 && d <= 5.9) P(x, y, d > 4.6 ? ((x + y < 12) ? '#f4ecd4' : '#c8b88c') : ((x + y < 12) ? '#d8c8a0' : '#8a7a54'));
  }
  P(6, 6, '#c8a0ff'); P(5, 6, '#8a5ac8'); P(7, 6, '#8a5ac8'); P(6, 5, '#8a5ac8'); P(6, 7, '#8a5ac8');
  return c;
}
export function emblem(cls) {
  if (cls === 'archer') return bowSprite();
  if (cls === 'neutral') return ringSprite();
  return sprite(EMB[cls === 'axe' ? 'axe' : cls]);
}
// medalion 19x19: tarcza klasy z emblematem
export function medal(cls, rimKey, big) {
  const R = RIM[rimKey || cls];
  const c = document.createElement('canvas'); c.width = 19; c.height = 19;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
    const d = Math.hypot(x - 9, y - 9);
    if (d > 9.4) continue;
    if (d > 8.4) P(x, y, '#1a0e08');
    else if (d > 6.4) P(x, y, (x + y < 18) ? (d > 7.4 ? R.hi : R.mid) : (d > 7.4 ? R.mid : R.lo));
    else if (d > 5.6) P(x, y, '#1a0e08');
    else P(x, y, d > 4 ? '#2a1c1a' : '#3a2824');
  }
  g.drawImage(emblem(cls), 3, 3);
  return c;
}
// tarcza herbowa 11x13 z godłem kontynentu
export const CONT = {
  ardenmark: { field: '#2f5a3a', hi: '#4a8a58', charge: ['..nnn..', '.nnnnn.', 'nnnnnnn', '.nnnnn.', '...w...', '...w...'], cc: { n: '#c8e0b0', w: '#8a5a2c' } },
  vinterhald: { field: '#2a4a7a', hi: '#4a7ab0', charge: ['...n...', '.n.n.n.', '..nnn..', 'nnnnnnn', '..nnn..', '.n.n.n.', '...n...'], cc: { n: '#e8f4ff' } },
};
export function crest(key, rimKey) {
  const C = CONT[key], R = RIM[rimKey];
  const c = document.createElement('canvas'); c.width = 13; c.height = 15;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 15; y++) for (let x = 0; x < 13; x++) {
    const half = y < 9 ? 6.4 : 6.4 - (y - 8) * 1.0;
    const dx = Math.abs(x - 6);
    if (dx > half) continue;
    const edge = dx > half - 1 || y === 0 || (y > 8 && dx > half - 1.6);
    if (edge) P(x, y, '#1a0e08');
    else if (dx > half - 2.2 || y === 1) P(x, y, x + y < 14 ? R.hi : R.mid);
    else P(x, y, (x < 6 && y < 7) ? C.hi : C.field);
  }
  const ch = C.charge, ox = 3, oy = 3;
  ch.forEach((row, y) => [...row].forEach((chr, x) => { if (C.cc[chr]) P(ox + x, oy + y, C.cc[chr]); }));
  return c;
}

// ---------- kompas 23x23: jasna tarcza, róża wiatrów, N/E/S/W, igła czerwono-niebieska, złota oprawa ----------
const F35 = {
  N: ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X'], E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  S: ['.XX', 'X..', '.X.', '..X', 'XX.'], W: ['X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'],
};
export function compass(facing) {
  const c = document.createElement('canvas'); c.width = 23; c.height = 23;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 23; y++) for (let x = 0; x < 23; x++) {
    const d = Math.hypot(x - 11, y - 11);
    if (d > 11.5) continue;
    if (d > 10.5) P(x, y, '#1a0e08');
    else if (d > 8.9) P(x, y, (x + y < 21) ? (d > 9.9 ? '#fff0a0' : '#f0c040') : (d > 9.9 ? '#d79a2c' : '#a8701c'));
    else if (d > 8.2) P(x, y, '#6a3f10');
    else P(x, y, d > 4.6 ? '#f3e8c6' : '#fbf4de');
  }
  // róża wiatrów: ramiona kardynalne (długie) i diagonalne (krótkie)
  const rose = '#d9b45a', roseD = '#b88a30';
  for (let k = 1; k <= 3; k++) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(11 + dx * k, 11 + dy * k, k > 2 ? roseD : rose); }
  for (let k = 1; k <= 3; k++) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) P(11 + dx * k, 11 + dy * k, k === 3 ? roseD : rose);
  // litery
  const letter = (ch, x0, y0, col) => F35[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === 'X') P(x0 + i, y0 + j, col); }));
  letter('N', 9, 3, '#c01c1c'); letter('S', 10, 15, '#2a1608'); letter('W', 3, 9, '#2a1608'); letter('E', 17, 9, '#2a1608');
  // igła: czerwony grot w stronę patrzenia, niebieski ogon
  const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[facing];
  const [dx, dy] = V;
  for (let k = 0; k <= 3; k++) {
    const half = k < 2 ? 1 : 0;
    for (let w = -half; w <= half; w++) {
      const x = 11 + dx * k + (dx ? 0 : w), y = 11 + dy * k + (dy ? 0 : w);
      P(x, y, k < 2 ? '#e8402a' : '#ff6a4a');
      if (w === half && half) P(x, y, '#a01c14');
    }
    if (k >= 1) for (let w = -(k < 2 ? 1 : 0); w <= (k < 2 ? 1 : 0); w++) {
      const x = 11 - dx * k + (dx ? 0 : w), y = 11 - dy * k + (dy ? 0 : w);
      P(x, y, k < 2 ? '#2a5cc0' : '#5a90f0');
    }
  }
  P(11, 11, '#fff0a0'); P(10, 11, '#d79a2c'); P(12, 11, '#d79a2c'); P(11, 10, '#d79a2c'); P(11, 12, '#a8701c');
  return c;
}

export const SILVER_NEW = [
  '..........', '...oooo...', '..oHHhmo..', '.oHhhhhmdo', '.oHhvhvmdo', '.oHhhvhmdo', '.ohhhhmmdo', '..ohmmddo.', '...oooo...', '..........'];
export const COINPAL = { o: '#1c2636', H: '#ffffff', h: '#d6e4f2', m: '#9db2c8', d: '#6a819c', v: '#3a5478' };
// ---------- klawisz E i popupy ----------
export function keycap(style = 'A') {
  const c = document.createElement('canvas'); c.width = 13; c.height = 14;
  const g = c.getContext('2d');
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const pal = style === 'A' ? { line: '#1a0e08', hi: '#fff4d0', face: '#ecdcab', lo: '#b8a068', side: '#8a6a30', ch: '#6a1622' }
                            : { line: '#0a0706', hi: '#5a5e6c', face: '#2a2622', lo: '#1a1612', side: '#7a5a1c', ch: '#f0c050' };
  rect(0, 1, 13, 13, pal.line); g.clearRect(0, 1, 1, 1); g.clearRect(12, 1, 1, 1);
  rect(1, 2, 11, 10, pal.face);
  rect(1, 2, 11, 1, pal.hi); rect(1, 2, 1, 10, pal.hi);
  rect(1, 11, 11, 1, pal.lo); rect(11, 2, 1, 10, pal.lo);
  rect(1, 12, 11, 1, pal.side);
  F35.E.forEach((row, j) => [...row].forEach((v, i) => { if (v === 'X') P(5 + i, 4 + j, pal.ch); }));
  return c;
}

// Podpina ramkę pod element: kanwa za treścią, przerysowywana przy zmianie rozmiaru. rim = klucz z RIM.
export function attachFrame(host, rim, o = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'pbg';
  host.prepend(cv);
  const state = { rim, seed: o.seed || 5 };
  const px = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || 3;
  const draw = () => {
    const s = px();
    const w = Math.max(8, Math.ceil(host.offsetWidth / s)), h = Math.max(8, Math.ceil(host.offsetHeight / s));
    if (o.fn) o.fn(cv, w, h); else drawFrame(cv, w, h, state.rim, state.seed, o.dark);
  };
  new ResizeObserver(draw).observe(host);
  state.setRim = (r) => { if (r !== state.rim) { state.rim = r; draw(); } };
  state.draw = draw;
  return state;
}

// ---------- sloty szybkiego dostępu: dwie bryły (ciemne wnętrza) ----------
const cvp = (cv, w, h) => { cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.clearRect(0, 0, w, h); return { g, P: (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); }, R: (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); } }; };
// Wersja 1: kamienna wnęka w żelaznej oprawie, złote narożniki, wpuszczone dno (cień u góry i z lewej, odblask z prawej-dołu)
export function slotNiche(cv, w, h) {
  const { P, R } = cvp(cv, w, h);
  R(0, 0, w, h, '#0a0706');
  R(1, 1, w - 2, h - 2, '#464b58');                        // żelazna oprawa
  R(1, 1, w - 2, 1, '#8a909e'); R(1, 1, 1, h - 2, '#8a909e');
  R(1, h - 2, w - 2, 1, '#262a33'); R(w - 2, 1, 1, h - 2, '#262a33');
  R(3, 3, w - 6, h - 6, '#0a0706');                        // wnęka
  R(4, 4, w - 8, h - 8, '#2a1c12');
  R(4, 4, w - 8, 2, '#160e08'); R(4, 4, 2, h - 8, '#160e08');   // cień od góry i lewej
  R(w - 5, 6, 1, h - 10, '#4a3424'); R(6, h - 5, w - 10, 1, '#4a3424'); // odblask dołu
  let r = 7;
  for (let y = 6; y < h - 6; y++) for (let x = 6; x < w - 6; x++) { r = (x * 7 + y * 13) % 11; if (r === 0) P(x, y, '#34241a'); }
  const br = (x, y, dx, dy) => {                            // złoty narożnik w kształcie L
    for (let i = 0; i < 4; i++) { P(x + dx * i, y, i ? '#d09a30' : '#fff0a0'); P(x, y + dy * i, i ? '#d09a30' : '#fff0a0'); }
    P(x + dx, y + dy, '#7a4c10');
  };
  br(0, 0, 1, 1); br(w - 1, 0, -1, 1); br(0, h - 1, 1, -1); br(w - 1, h - 1, -1, -1);
}
// Wersja 2: okrągły medalion (jak medaliony atrybutów i klasy): złoty pierścień, ciemny dysk
const MEDAL_TINT = {
  gold: ['#fff0a0', '#e0b030', '#d09a30', '#8a5a10'],
  blood: ['#ffc0a8', '#e0583c', '#b03a28', '#5a1a14'],    // umiejętności walki: ten sam medalion, ale czerwony pierścień
};
export function slotMedal(cv, w, h, tint = 'gold') {
  const { P } = cvp(cv, w, h);
  const c = (w - 1) / 2, T = MEDAL_TINT[tint];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot(x - c, y - c);
    if (d > c + 0.5) continue;
    if (d > c - 1) P(x, y, '#0a0706');
    else if (d > c - 3) P(x, y, (x + y < w) ? (d > c - 2 ? T[0] : T[1]) : (d > c - 2 ? T[2] : T[3]));
    else if (d > c - 4) P(x, y, '#0a0706');
    else P(x, y, (x + y < w - 1 && d > c - 5.5) ? '#d2bc82' : ((x * 7 + y * 13) % 9 === 0 ? '#e0cc96' : '#ecdcab'));   // pergamin jak w panelach
  }
}
// Pas: skórzana taśma z żelaznymi nitami i przeszyciem, na której wiszą medaliony
export function slotBelt(cv, w, h) {
  const { P, R } = cvp(cv, w, h);
  R(0, 0, w, h, '#1a0e08');
  R(1, 1, w - 2, h - 2, '#a8682c');                        // brąz jak listwa paneli
  R(1, 1, w - 2, 1, '#e6b070'); R(1, 2, w - 2, 1, '#c08038');
  R(1, h - 3, w - 2, 1, '#7a4c1c'); R(1, h - 2, w - 2, 1, '#5a3416');
  for (let x = 3; x < w - 3; x += 2) { P(x, 4, '#7a4c1c'); P(x, h - 5, '#7a4c1c'); }   // przeszycie
  for (const x of [3, w - 4]) { R(x - 1, Math.floor(h / 2) - 1, 3, 3, '#e6b070'); P(x - 1, Math.floor(h / 2) - 1, '#fff0a0'); P(x + 1, Math.floor(h / 2) + 1, '#7a4c10'); }
}
