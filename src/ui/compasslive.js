// Kompas „na żywo” (układ HUD 2): tarcza z gotowych klatek compassart.js (igła usunięta: dla każdego piksela wartość,
// którą mają co najmniej dwie z czterech klatek), a igła rysowana co klatkę pod dowolnym kątem. Igła obraca się
// na sprężynie (z lekkim przechyłem i dobiciem), w marszu delikatnie drga. Po złotej obręczy wędrują słońce i księżyc
// (naprzeciw siebie): południe u góry, północ nocy na dole.
import { COMPASS } from './compassart.js';
import { Player } from '../entities/player.js';

const ANG = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
const RED = ['#ff9a7a', '#e8402a', '#a01c14'], BLUE = ['#a8c8ff', '#2f62c8', '#1c3a8a'];
const OUT = '#1e0c08';

function dialOf() {
  const d = COMPASS.A, F = d.frames, h = F.up.length, w = F.up[0].length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = F.up[y][x], r = F.right[y][x], dn = F.down[y][x], l = F.left[y][x];
    const ch = l === r ? l : u === dn ? u : l;
    if (d.pal[ch]) { g.fillStyle = d.pal[ch]; g.fillRect(x, y, 1, 1); }
  }
  // środek róży pod piastą: jasne złoto (klatki mają tu igłę)
  const C = Math.floor(w / 2);
  g.fillStyle = '#d9a83c'; g.fillRect(C - 1, C - 1, 3, 3);
  g.fillStyle = '#9a6a1e'; g.fillRect(C, C + 1, 2, 1); g.fillRect(C + 1, C, 1, 1);
  return c;
}

export class LiveCompass {
  constructor(cv) {
    this.cv = cv;
    this.dial = dialOf();
    // 2 px marginesu wokół tarczy: słońce i księżyc siedzą na samej obręczy i nie zasłaniają liter
    this.M = 2;
    cv.width = this.dial.width + 4; cv.height = this.dial.height + 4;
    const st = document.documentElement.style;
    st.setProperty('--cw', cv.width); st.setProperty('--ch', cv.height); st.setProperty('--cy', cv.height / 2);
    this.g = cv.getContext('2d');
    this.img = this.g.createImageData(cv.width, cv.height);
    this.a = 0; this.va = 0; this.t = 0; this.inited = false;
  }

  update(dt, facing, hour, moving) {
    this.t += dt;
    let target = Player.camFree ? -Player.viewYaw : ANG[facing] ?? 0;   // kamera myszą: igła = kierunek patrzenia
    if (!this.inited) { this.a = target; this.inited = true; }
    let diff = target - this.a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    // sprężyna z tłumieniem: szybki obrót, małe dobicie i powrót
    this.va += (diff * 60 - this.va * 9) * dt;
    this.a += this.va * dt;
    const wob = moving ? Math.sin(this.t * 11) * 0.05 + Math.sin(this.t * 4.3) * 0.04 : Math.sin(this.t * 0.9) * 0.015;
    this.draw(this.a + wob, hour);
  }

  draw(a, hour) {
    const W = this.cv.width, H = this.cv.height, C = Math.floor(W / 2) + 0.5;
    const g = this.g;
    g.clearRect(0, 0, W, H);
    g.drawImage(this.dial, this.M, this.M);
    const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    // słońce i księżyc na obręczy (promień 16.5)
    const sa = Math.PI - (hour / 24) * Math.PI * 2;       // 12:00 u góry, wschód (6:00) po prawej, zachód po lewej
    const orb = (ang, sun) => {
      const cx = C - 0.5 + Math.sin(ang) * 17.6, cy = C - 0.5 - Math.cos(ang) * 17.6;
      const x0 = Math.round(cx), y0 = Math.round(cy);
      const day = hour >= 6 && hour < 19, lit = sun ? day : !day;
      const ramp = sun ? (lit ? ['#ffffff', '#fff2a0', '#f8c040', '#c07818'] : ['#f0d090', '#d0a050', '#9a6a24', '#5a3a14'])
                       : (lit ? ['#ffffff', '#e8eeff', '#a8b4d8', '#5a6488'] : ['#c8ccdc', '#9aa0b8', '#6a7088', '#3a3e54']);
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
        const d = Math.hypot(x, y);
        if (d > 2.6) continue;
        if (d > 1.7) { P(x0 + x, y0 + y, OUT); continue; }
        if (!sun && Math.hypot(x - 1, y - 0.6) < 1.5) { P(x0 + x, y0 + y, '#2a2238'); continue; }   // sierp księżyca
        const t = (x + y) / 2.8;                                                                   // światło z lewej-góry
        P(x0 + x, y0 + y, ramp[t < -0.55 ? 0 : t < 0 ? 1 : t < 0.55 ? 2 : 3]);
      }
      if (sun && lit && Math.floor(this.t * 1.6) % 2 === 0) {
        const ray = '#ffe58a';
        P(x0, y0 - 4, ray); P(x0, y0 + 4, ray); P(x0 - 4, y0, ray); P(x0 + 4, y0, ray);
      }
    };
    orb(sa, true); orb(sa + Math.PI, false);
    // igła: romb długości 2*L+1, szerokość do W, czerwony grot w stronę patrzenia
    const L = 6.6, Wd = 1.6, sx = Math.sin(a), sy = -Math.cos(a);
    const cells = new Map();
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
      const px = x, py = y;
      const k = px * sx + py * sy, w = px * -sy + py * sx;
      if (Math.abs(k) > L) continue;
      const half = Wd * (1 - Math.abs(k) / (L + 0.6));
      if (Math.abs(w) > half + 0.15) continue;
      cells.set(`${x},${y}`, [k, w]);
    }
    const ox = Math.floor(C), oy = Math.floor(C);
    for (const key of cells.keys()) {
      const [x, y] = key.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!cells.has(`${x + dx},${y + dy}`)) P(ox + x + dx, oy + y + dy, OUT);
    }
    // jasna strona: ta, której normalna patrzy w lewo-górę
    const lightSign = Math.sign((-sy) * -1 + sx * -1) || 1;
    for (const [key, [k, w]] of cells) {
      const [x, y] = key.split(',').map(Number);
      const R = k > 0 ? RED : BLUE;
      const side = Math.abs(w) < 0.35 ? 1 : (Math.sign(w) === lightSign ? 0 : 2);
      P(ox + x, oy + y, Math.abs(k) < 0.8 ? '#fff0a0' : R[side]);
    }
    P(ox, oy, '#fff6c0'); P(ox - 1, oy - 1, '#ffffff');
  }
}
