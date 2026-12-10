// Karta gracza w układzie HUD 2 (?uklad=2): portret na żywo (głowa bohatera wycięta z jego bieżącego sprite'a,
// więc sama zmienia się z fryzurą, hełmem i rasą), spokojniejszy pergamin i pasek kondycji pod kartą.
import { RIM } from './hudart.js';

const FS = 25, FC = 12.5, WELL = 9.6;       // kanwa portretu, środek, promień wnęki

// Spokojny pergamin: ta sama listwa i nity co drawFrame, ale gładkie wnętrze z rzadkimi plamkami
export function calmFrame(rimOf) {
  return (cv, w, h) => {
    const R = RIM[rimOf()] || RIM.neutral;
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    const rect = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
    rect(0, 0, w, h, '#1a0e08');
    for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) g.clearRect(x, y, 1, 1);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const dT = y - 1, dL = x - 1, dB = h - 2 - y, dR = w - 2 - x, d = Math.min(dT, dL, dB, dR);
      if (d > 1) continue;
      P(x, y, d === 0 ? ((dT === 0 || dL === 0) ? R.hi : R.mid) : ((dB === 1 || dR === 1) ? R.lo : R.mid));
    }
    rect(3, 3, w - 6, h - 6, '#1a0e08');
    rect(4, 4, w - 8, h - 8, '#e8d6a2');
    rect(4, 4, w - 8, 1, '#cdb67c'); rect(4, 4, 1, h - 8, '#cdb67c');       // wnęka: cień od góry i lewej
    rect(4, h - 5, w - 8, 1, '#f2e4bc');
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let y = 6; y < h - 6; y++) for (let x = 6; x < w - 6; x++) if (rnd() < 0.025) P(x, y, '#dcc890');
    if (R.stud) {
      const st = (x, y) => { rect(x, y, 3, 3, R.stud[1]); P(x, y, R.stud[0]); P(x + 1, y, R.stud[0]); P(x, y + 1, R.stud[0]); P(x + 2, y + 2, R.stud[2]); P(x + 1, y + 2, R.stud[2]); P(x + 2, y + 1, R.stud[2]); };
      st(1, 1); st(w - 4, 1); st(1, h - 4); st(w - 4, h - 4);
    }
  };
}

export class HeroFace {
  constructor(cv) {
    this.cv = cv; cv.width = FS; cv.height = FS;
    this.g = cv.getContext('2d');
    this.ring = null; this.rim = null;
    this.tmp = document.createElement('canvas'); this.tmp.width = FS; this.tmp.height = FS;
    this.t = 0; this.last = null; this.hurt = 0;
  }

  // Oprawa: pierścień w kolorze klasy (jak medalion), ciemna wnęka z miękkim światłem od góry
  buildRing(rim) {
    const R = RIM[rim] || RIM.neutral;
    const c = document.createElement('canvas'); c.width = FS; c.height = FS;
    const g = c.getContext('2d');
    const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
      const dx = x + 0.5 - FC, dy = y + 0.5 - FC, d = Math.hypot(dx, dy);
      if (d > 12.5) continue;
      const lit = (-dx - dy) / (d || 1);
      if (d > 11.5) P(x, y, '#1a0e08');
      else if (d > 10.5) P(x, y, lit > 0.2 ? R.hi : lit > -0.5 ? R.mid : R.lo);
      else if (d > WELL + 0.4) P(x, y, lit > 0.2 ? R.lo : R.mid);
      else if (d > WELL) P(x, y, '#1a0e08');
    }
    return c;
  }

  // player: obiekt gracza z main.js (hero.anims). Rysujemy klatkę „idle w dół” w rytmie oddechu.
  draw(dt, player, rim, hurt) {
    this.t += dt;
    if (rim !== this.rim) { this.rim = rim; this.ring = this.buildRing(rim); }
    if (hurt) this.hurt = 0.35;
    this.hurt = Math.max(0, this.hurt - dt);
    const list = player && player.hero && player.hero.anims && player.hero.anims.down && player.hero.anims.down.idle;
    const frame = list && list[Math.floor(this.t / 0.5) % list.length];
    const key = `${frame && list.indexOf(frame)}|${rim}|${this.hurt > 0}|${player && player.hero && player.hero.ver}`;
    if (key === this.last && frame) return;
    this.last = key;
    const g = this.g;
    g.clearRect(0, 0, FS, FS);
    const t = this.tmp.getContext('2d');
    t.clearRect(0, 0, FS, FS);
    // tło wnęki: ciemny fiolet Zasłony z jaśniejszym środkiem
    for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
      const d = Math.hypot(x + 0.5 - FC, y + 0.5 - FC);
      if (d > WELL) continue;
      t.fillStyle = d < 5 ? '#4a3a5a' : d < 8 ? '#3a2c48' : '#2a2036';
      t.fillRect(x, y, 1, 1);
    }
    if (frame) {
      const top = this.topRow(frame);
      // popiersie: głowa w górnej części wnęki, ramiona ucięte dołem pierścienia
      t.drawImage(frame, Math.round(FC - frame.width / 2), Math.round(FC - WELL + 2 - top));
    }
    // przycięcie do koła
    t.globalCompositeOperation = 'destination-in';
    t.beginPath(); t.arc(FC, FC, WELL, 0, Math.PI * 2); t.fill();
    t.globalCompositeOperation = 'source-over';
    if (this.hurt > 0) { t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(220,40,40,.45)'; t.fillRect(0, 0, FS, FS); t.globalCompositeOperation = 'source-over'; }
    g.drawImage(this.tmp, 0, 0);
    g.drawImage(this.ring, 0, 0);
  }

  // Najwyższy nieprzezroczysty wiersz klatki (czubek głowy / hełmu), liczony raz na klatkę
  topRow(frame) {
    if (frame._top !== undefined) return frame._top;
    const c = document.createElement('canvas'); c.width = frame.width; c.height = frame.height;
    const g = c.getContext('2d'); g.drawImage(frame, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let top = 0;
    outer: for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) { top = y; break outer; }
    frame._top = top;
    return top;
  }
}

// ---------- Paski pod kartą jako pixel art (kanwa w skali --px): obrys, złote okucia na końcach, rampa 4 tonów,
// połysk w górnym wierszu, jasne czoło (menisk) z cieniem za nim, ślad rany, przebiegający blask, bicie przy niskiej wartości.
const RAMPS = {
  hp:    ['#ffb49c', '#f0604c', '#c42c2a', '#7c1420', '#4a0a14'],
  mana:  ['#c8e6ff', '#6eaef2', '#3474d0', '#1c3e8e', '#101e52'],
  sta:   ['#e4fab0', '#9cd864', '#5ea23a', '#30601e', '#1a3612'],
  xp:    ['#fff6c8', '#f8d468', '#d89a2a', '#9a6414', '#5a360a'],
  tired: ['#fff0b8', '#f8c060', '#d08a28', '#8a5414', '#4a2c0a'],
};
const LAG = ['#fff4d8', '#f0d8a4', '#d8b878', '#a8865a'];
const TRACK = ['#0c0605', '#1e120c', '#24160e', '#2c1c12'];
const INK = '#1a0e08', CAP = ['#fff0a0', '#e0a838', '#a8701c', '#5a3410'];

export class PixBar {
  constructor(host, kind) {
    this.host = host; this.kind = kind;
    this.cv = document.createElement('canvas'); host.appendChild(this.cv);
    this.g = this.cv.getContext('2d');
    this.v = 1; this.lag = 1; this.hold = 0; this.flash = 0; this.shake = 0; this.sweep = -1; this.t = Math.random() * 3; this.w = 0;
  }
  px() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || 3; }

  update(dt, v, opts = {}) {
    this.t += dt;
    const prev = this.v;
    if (v < prev - 0.002) { this.flash = 0.12; this.shake = 0.22; this.flashFrom = prev; }
    if (v > prev + 0.01 && this.sweep < 0) this.sweep = 0;             // przyrost (leczenie, regeneracja skokowa): blask przebiega po pasku
    if (this.kind === 'mana' && this.sweep < 0 && (this.t % 3.2) < dt) this.sweep = 0;   // mana mieni się sama co kilka sekund
    this.v = v;
    if (v < this.lag) { this.hold += dt; if (this.hold > 0.45) this.lag = Math.max(v, this.lag - dt * 0.45); } else { this.lag = v; this.hold = 0; }
    this.flash = Math.max(0, this.flash - dt); this.shake = Math.max(0, this.shake - dt);
    if (this.sweep >= 0) { this.sweep += dt / 0.6; if (this.sweep > 1.25) this.sweep = -1; }
    this.host.style.transform = this.shake > 0 ? `translateX(${Math.round(Math.sin(this.t * 90) * 1) * this.px()}px)` : '';
    this.draw(opts);
  }

  levelUp() { this.flash = 0.5; this.flashFrom = 1; this.sweep = 0; this.v = 0; }
  draw({ tired = false, low = false }) {
    const s = this.px(), W = Math.max(12, Math.round(this.host.offsetWidth / s)), H = 6;
    if (this.cv.width !== W) { this.cv.width = W; this.cv.height = H; }
    const g = this.g, P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    const R = RAMPS[this.kind === 'sta' && tired ? 'tired' : this.kind];
    g.clearRect(0, 0, W, H);
    g.fillStyle = INK; g.fillRect(1, 0, W - 2, H); g.fillRect(0, 1, 1, H - 2); g.fillRect(W - 1, 1, 1, H - 2);
    const x0 = 3, x1 = W - 4, n = x1 - x0 + 1;            // wnętrze między okuciami
    const fe = x0 + Math.round(n * this.v) - 1, le = x0 + Math.round(n * this.lag) - 1;
    const fl = this.flash > 0 ? x0 + Math.round(n * this.flashFrom) - 1 : -1;
    // bicie serca przy niskiej wartości: dwa uderzenia co 1.1 s
    const ph = this.t % 1.1, beat = low && (ph < 0.08 || (ph > 0.18 && ph < 0.26));
    for (let x = x0; x <= x1; x++) {
      for (let y = 1; y <= 4; y++) {
        let c;
        if (x <= fe) {
          c = R[y - 1 + (y >= 3 ? 1 : 0)];                  // wiersze: światło, jasny, (pominięty środek dla kontrastu) ciemny, cień
          if (y === 2) c = R[1];
          if (y === 3) c = R[2];
          if (y === 4) c = R[3];
          if (y === 1) c = ((x - x0) > n * 0.06 && (x - x0) < Math.max(4, (fe - x0) * 0.5)) ? R[0] : R[1];   // połysk na górze
          if (beat && y <= 2) c = R[0];
          if (x === fe && fe < x1) c = y <= 2 ? R[0] : R[1];          // jasne czoło
        } else if (x <= fl) c = y <= 2 ? '#ffffff' : '#ffe8e0';
        else if (this.kind === 'hp' && x <= le) c = LAG[y - 1];
        else c = (this.kind === 'xp' && [0.25, 0.5, 0.75].some(q => x === x0 + Math.round(n * q))) ? (y === 1 ? '#4a3420' : '#3a2616') : TRACK[y - 1];
        if (this.kind === 'xp' && x <= fe && [0.25, 0.5, 0.75].some(q => x === x0 + Math.round(n * q)) && x !== fe) c = y === 1 ? R[0] : R[2];
        if (x === fe + 1 && x <= x1 && x > le) c = TRACK[0];           // cień tuż za czołem
        P(x, y, c);
      }
    }
    // przebiegający blask: ukośny pas 2 px po wypełnionej części
    if (this.sweep >= 0) {
      const sx = x0 + Math.round((fe - x0 + 6) * this.sweep) - 3;
      for (let y = 1; y <= 4; y++) for (const dx of [0, 1]) {
        const x = sx + dx - y; if (x >= x0 && x <= fe) P(x, y, dx ? R[0] : '#ffffff');
      }
    }
    // złote okucia na końcach (2 px), z nitem
    for (const cx of [1, W - 3]) {
      for (let y = 1; y <= 4; y++) { P(cx, y, y === 1 ? CAP[0] : y === 4 ? CAP[3] : CAP[1]); P(cx + 1, y, y === 1 ? CAP[1] : y === 4 ? CAP[3] : CAP[2]); }
    }
  }
}

// ---------- Sloty w układzie 2: medalion z prawdziwym cieniowaniem (pierścień 4 tonów wg kąta światła, blik, wgłębiona
// wnęka z cieniem od lewej-góry), pas skórzany z fakturą i nitami, plakietka klawisza jako pixel art.
const MT = {
  gold:  ['#fff6c0', '#f0c850', '#c89028', '#8a5a14', '#4e300a'],
  blood: ['#ffd0bc', '#ec6a4c', '#b83a2a', '#7a1e18', '#40100c'],
};
export function slotMedal2(tint = 'gold', empty = () => false) {
  return (cv, w, h) => {
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), T = MT[tint];
    const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    const c = Math.min(w, h) / 2, cx0 = w / 2, cy0 = h / 2, E = empty();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx0, dy = y + 0.5 - cy0, d = Math.hypot(dx, dy);
      if (d > c) continue;
      const lit = (-dx - dy) / ((d || 1) * 1.414);           // 1 = zwrócone do światła (lewa-góra)
      if (d > c - 1) P(x, y, '#0a0706');
      else if (d > c - 4) {                                    // pierścień: wypukły, środek pasa najjaśniejszy
        const band = (d - (c - 4)) / 3;                       // 0 = wewnątrz, 1 = zewnątrz
        const edge = band > 0.66 ? 0.12 : band < 0.33 ? -0.1 : 0.04;   // zewnętrzna faza łapie światło, wewnętrzna w cieniu
        const v = 0.56 + lit * 0.34 + edge;
        P(x, y, T[v > 0.86 ? 0 : v > 0.6 ? 1 : v > 0.36 ? 2 : v > 0.2 ? 3 : 4]);
      } else if (d > c - 5) P(x, y, '#0a0706');
      else {                                                   // wnęka: cień rzucany przez pierścień od lewej-góry
        const inner = c - 5, rim = d / inner;
        let col = E ? '#c8b07a' : '#ecdcab';
        if (rim > 0.72 && lit > 0.15) col = E ? '#a89060' : '#cdb67c';
        else if (rim > 0.78 && lit < -0.35) col = E ? '#d8c494' : '#f6ead0';
        else if (!E && (x * 7 + y * 13) % 11 === 0) col = '#e2d0a0';
        P(x, y, col);
      }
    }
    // nacięcia na pierścieniu w 4 kierunkach i blik
    const ccx = Math.floor(cx0), ccy = Math.floor(cy0);
    for (const [x, y] of [[ccx, Math.round(cy0 - c) + 1], [ccx, Math.round(cy0 + c) - 2], [Math.round(cx0 - c) + 1, ccy], [Math.round(cx0 + c) - 2, ccy]]) P(x, y, T[3]);
    P(Math.round(cx0 - (c - 2.5) * 0.7) - 1, Math.round(cy0 - (c - 2.5) * 0.7) - 1, '#ffffff');
  };
}
export function slotBelt2(cv, w, h) {
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const R = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
  R(0, 0, w, h, '#1a0e08');
  const rows = ['#e0a868', '#b8783a', '#a06630', '#a06630', '#94592a', '#7a4820', '#5a3416'];
  for (let y = 1; y < h - 1; y++) R(1, y, w - 2, 1, rows[Math.min(rows.length - 1, Math.round((y - 1) / (h - 3) * (rows.length - 1)))]);
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 3; y < h - 3; y++) for (let x = 2; x < w - 2; x++) if (rnd() < 0.06) P(x, y, rnd() < 0.5 ? '#8a5226' : '#b07440');   // faktura skóry
  for (let x = 3; x < w - 3; x += 3) { P(x, 3, '#5a3416'); P(x + 1, 3, '#d09050'); P(x, h - 4, '#5a3416'); P(x + 1, h - 4, '#c08040'); }   // przeszycie z cieniem
  for (const x of [3, w - 6]) {                                                                             // nity
    const y = Math.floor(h / 2) - 1;
    R(x, y, 3, 3, '#a8acb8'); P(x, y, '#ffffff'); P(x + 1, y, '#d8dce4'); P(x, y + 1, '#d8dce4'); P(x + 2, y + 2, '#4a4e5c'); P(x + 1, y + 2, '#6a6e7c'); P(x + 2, y + 1, '#6a6e7c');
    P(x + 1, y + 3, '#3a2010'); P(x + 2, y + 3, '#3a2010');
  }
}
// Plakietka klawisza 9x9: złoty krążek z fazą; tło dla .sk (data URL, raz)
export function keyBadgeURL(tint = 'gold') {
  const c = document.createElement('canvas'); c.width = c.height = 9;
  const g = c.getContext('2d'), T = MT[tint];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const dx = x + 0.5 - 4.5, dy = y + 0.5 - 4.5, d = Math.hypot(dx, dy);
    if (d > 4.5) continue;
    const lit = (-dx - dy) / ((d || 1) * 1.414);
    g.fillStyle = d > 3.6 ? '#0a0706' : d > 2.7 ? (lit > 0.3 ? T[0] : lit > -0.3 ? T[1] : T[3]) : (lit > 0.4 && d > 1.6 ? T[1] : T[2]);
    g.fillRect(x, y, 1, 1);
  }
  return c.toDataURL();
}
