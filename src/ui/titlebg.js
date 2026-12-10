// Animowane tło ekranu tytułowego i wczytywania: warstwy PNG (assets/title, generuje tools/art/title_a2.py export),
// paralaksa (mysz + powolny dryf), płynące chmury i mgła, migoczące gwiazdy i okna, świetliki, błysk na logo.
// Cała animacja jest funkcją czasu (performance.now), więc ekran wczytywania i tytułowy zgrywają się bez skoku.
const W = 480, H = 270;
const AMP = { sky: 0.4, moon: 1, clouds: 1.5, peaks: 2.2, hills: 3, castle: 4, valley: 5.5, pines_b: 8, pines_f: 12, logo: 0.6 };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

let cache = null;
// Logo: domyślnie łuk (D) + medalion (O); ?logo=1 napis z sierpami, ?logo=3 sam medalion
const LOGO = { 1: 'logo', 3: 'logo_med' }[new URLSearchParams(location.search).get('logo')] || 'logo_bow';
export function loadTitleAssets() {
  if (!cache) cache = (async () => {
    const j = await fetch('assets/title/title.json').then((r) => r.json());
    const imgs = {};
    await Promise.all([...j.order, LOGO].map((n) => new Promise((res) => {
      const im = new Image(); im.onload = res; im.onerror = res; im.src = `assets/title/${n}.png`; imgs[n] = im;
    })));
    imgs.logo = imgs[LOGO]; if (j[LOGO]) j.logo = j[LOGO];
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    // mgła: kafel okresowy w poziomie (zapętla się bez szwu), dither Bayera
    const mist = (yc, th, col, seed, str) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); const id = g.createImageData(W, H); const c = hex(col);
      for (let y = Math.max(0, yc - th); y < Math.min(H, yc + th); y++) {
        const prof = 1 - Math.abs(y - yc) / th;
        for (let x = 0; x < W; x++) {
          const a = 2 * Math.PI * x / W;
          const n = 0.5 + 0.28 * Math.sin(3 * a + seed) + 0.22 * Math.sin(7 * a + seed * 2.3 + y * 0.05);
          const v = prof * (0.4 + 0.6 * n) * str;
          if (v > BAYER[y % 4][x % 4] / 16 * 0.9 + 0.14) { const o = (y * W + x) * 4; id.data[o] = c[0]; id.data[o + 1] = c[1]; id.data[o + 2] = c[2]; id.data[o + 3] = 255; }
        }
      }
      g.putImageData(id, 0, 0); return cv;
    };
    const mists = { m1: mist(228, 12, j.fog[0], 1.3, 0.55), m2: mist(250, 12, j.fog[1], 4.1, 0.6), m3: mist(196, 10, j.fog[0], 2.2, 0.45) };
    const vig = document.createElement('canvas'); vig.width = W; vig.height = H;
    const vg = vig.getContext('2d'); const gr = vg.createRadialGradient(W / 2, H * 0.46, H * 0.35, W / 2, H * 0.5, W * 0.62);
    gr.addColorStop(0, 'rgba(4,5,16,0)'); gr.addColorStop(1, 'rgba(4,5,16,.55)'); vg.fillStyle = gr; vg.fillRect(0, 0, W, H);
    return { j, imgs, mists, vig, tmp: Object.assign(document.createElement('canvas'), { width: W, height: H }) };
  })();
  return cache;
}

export class TitleBg {
  constructor(canvas) {
    this.cv = canvas; canvas.width = W; canvas.height = H;
    this.g = canvas.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.mx = 0; this.my = 0; this.tx = 0; this.ty = 0; this.run = false; this.d = null;
    this.onMove = (e) => { this.tx = (e.clientX / innerWidth) * 2 - 1; this.ty = (e.clientY / innerHeight) * 2 - 1; };
    loadTitleAssets().then((d) => { this.d = d; });
  }
  start() {
    if (this.run) return; this.run = true;
    addEventListener('mousemove', this.onMove);
    const loop = () => { if (!this.run) return; this.frame(performance.now()); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  stop() { this.run = false; removeEventListener('mousemove', this.onMove); }

  frame(t) {
    const d = this.d; const g = this.g;
    g.fillStyle = '#0a0e28'; g.fillRect(0, 0, W, H);
    if (!d) return;
    this.mx += (this.tx - this.mx) * 0.06; this.my += (this.ty - this.my) * 0.06;
    const sway = Math.sin(t / 7000) * 0.45, swy = Math.sin(t / 9500 + 1) * 0.2;
    this.px = this.mx + sway; this.py = this.my * 0.5 + swy;
    const ox = (k) => Math.round(-this.px * AMP[k]);
    const oy = (k) => Math.round(-this.py * AMP[k] * 0.4);
    const L = (k, dx = 0) => { const im = d.imgs[k]; if (im && im.complete) g.drawImage(im, ox(k) + dx, oy(k)); };
    L('sky');
    // gwiazdy: powolne migotanie (poza księżycem, który je zasłania)
    d.j.stars.forEach((s, i) => {
      const a = 0.45 + 0.55 * Math.sin(t * 0.0012 * (1 + (i % 5) * 0.35) + i * 1.7);
      g.globalAlpha = Math.max(0.12, a); g.fillStyle = s[2];
      const x = s[0] + ox('sky'), y = s[1] + oy('sky'); g.fillRect(x, y, 1, 1);
      if (s[3]) { g.globalAlpha *= 0.5; g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); }
    });
    g.globalAlpha = 1;
    L('moon');
    const drift = Math.floor((t * 0.006) % W);   // chmury płyną w prawo, pętla bez szwu (brzegi puste)
    L('clouds', drift); L('clouds', drift - W);
    L('peaks');
    this.mist(d.mists.m3, t, 0.004, 'peaks');
    L('hills'); L('castle');
    this.windows(t, true); L('valley'); this.windows(t, false);
    this.mist(d.mists.m1, t, -0.006, 'valley');
    L('pines_b');
    this.flies(t, 0, 'pines_b');
    this.mist(d.mists.m2, t, 0.009, 'pines_b');
    L('pines_f');
    this.flies(t, 1, 'pines_f');
    g.drawImage(d.vig, 0, 0);
    this.logo(t);
  }

  mist(cv, t, speed, layer) {
    const dx = Math.floor((t * speed) % W + W) % W; const x = Math.round(-this.px * AMP[layer]);
    this.g.drawImage(cv, dx + x, 0); this.g.drawImage(cv, dx + x - W, 0);
  }

  windows(t, castle) {
    const g = this.g; const k = castle ? 'castle' : 'valley'; const ox = Math.round(-this.px * AMP[k]); const oy = Math.round(-this.py * AMP[k] * 0.4);
    const [c0, c1] = this.d.j.glow;
    this.d.j.windows.forEach((w, i) => {
      const isCastle = w[0] > 340 && w[1] < 200;
      if (isCastle !== castle) return;
      const f = 0.5 + 0.5 * Math.sin(t * 0.0021 * (0.6 + (i % 4) * 0.3) + i * 2.1) + (Math.sin(t * 0.017 + i * 7) > 0.96 ? 0.3 : 0);
      const r = w[2] >= 3 ? 3 : 2;
      g.globalAlpha = 0.10 + 0.14 * f; g.fillStyle = c1;
      g.fillRect(w[0] + ox - r, w[1] + oy - r, r * 2 + 1, r * 2 + 1);
      g.globalAlpha = 0.45 + 0.45 * f; g.fillStyle = c0; g.fillRect(w[0] + ox, w[1] + oy, 1, 1);
    });
    g.globalAlpha = 1;
  }

  flies(t, front, layer) {
    const g = this.g; const n = 18; const [a, b, c] = this.d.j.fly;
    const ox = Math.round(-this.px * (AMP[layer] + (front ? 3 : 1))); const oy = Math.round(-this.py * AMP[layer] * 0.4);
    for (let i = 0; i < n; i++) {
      const s = i + front * 40;
      const bx = (s * 97 + 31) % 480, by = 150 + (s * 53) % 110;
      const x = Math.round(bx + 16 * Math.sin(t * 0.00031 * (1 + (s % 3) * 0.4) + s) + ox);
      const y = Math.round(by + 9 * Math.sin(t * 0.00047 * (1 + (s % 4) * 0.3) + s * 2) + oy);
      const bl = Math.sin(t * 0.0018 * (0.6 + (s % 5) * 0.2) + s * 3);
      if (bl < -0.15) continue;
      const al = Math.min(1, 0.35 + bl);
      g.globalAlpha = al * 0.35; g.fillStyle = c; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
      g.globalAlpha = al; g.fillStyle = s % 2 ? a : b; g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
  }

  logo(t) {
    const d = this.d; const im = d.imgs.logo; if (!im || !im.complete) return;
    const g = this.g; const x = Math.round(-this.px * AMP.logo), y = Math.round(-this.py * AMP.logo * 0.4);
    const ph = (t % 7000) / 1000;   // błysk co 7 s, trwa 1,3 s
    if (ph > 1.3) { g.drawImage(im, x, y); return; }
    const tg = d.tmp.getContext('2d'); tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H);
    tg.drawImage(im, 0, 0); tg.globalCompositeOperation = 'source-atop';
    const [y0, y1] = d.j.logo; const cx = 60 + ph / 1.3 * 380;
    const gr = tg.createLinearGradient(cx - 22, y0, cx + 22, y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,248,220,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    tg.fillStyle = gr; tg.fillRect(0, 0, W, H);
    g.drawImage(d.tmp, x, y);
  }
}

// Dopasowanie do ekranu jak object-fit: cover: zwraca px linii menu (ok. 58% wysokości obrazu)
export function menuLineY() {
  const s = Math.max(innerWidth / W, innerHeight / H); const offy = (innerHeight - H * s) / 2;
  return Math.max(120, Math.round(offy + 150 * s));
}
