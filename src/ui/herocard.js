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
