// Efekty pogody rysowane pikselami w buforze gry: deszcz (2 warstwy + pluski), śnieg, mgła (dither Bayera),
// liście/płatki niesione wiatrem i dym z kominów. Dym idzie w warstwie świata (przed światłem), reszta po świetle.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
const rnd = (a, b) => a + Math.random() * (b - a);

const LEAF = {
  autumn: ['#c8641e', '#a02a1a', '#d8a02a', '#6a3a1a', '#8a4a1a'],
  spring: ['#f0d0d8', '#e8b0c0', '#9acb6a'],
  summer: ['#e8e0b0', '#c8d890'],
  winter: [],
};

// Kafel mgły 128x64: szum wartości zawijany na brzegach, progowany z ditheringiem Bayera
function makeFogTile() {
  const W = 128, H = 64, G = 8;
  const grid = Array.from({ length: G * G }, () => Math.random());
  const val = (x, y) => {
    const fx = (x / W) * G, fy = (y / H) * G, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const g = (i, j) => grid[((j + G) % G) * G + ((i + G) % G)];
    return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
  };
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = val(x, y) * 0.8 + val(x * 2, y * 2 + 11) * 0.2;
    const on = n + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * 0.16 > 0.5;
    const p = (y * W + x) * 4;
    img.data[p] = 158; img.data[p + 1] = 168; img.data[p + 2] = 184; img.data[p + 3] = on ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export class WeatherFx {
  constructor() {
    this.drops = []; this.splashes = []; this.flakes = []; this.leaves = []; this.puffs = [];
    this.fog = makeFogTile();
    this.puffTimer = new Map();
    this.t = 0;
    this.density = 1;
    this.motes = [];
  }

  // Dym z kominów (współrzędne świata); wołać z efektów świata, czyli przed światłem
  drawSmoke(ctx, dt, emitters, w, season, darkness, camX, camY, viewW, viewH) {
    const cold = { winter: 1, autumn: 0.8, spring: 0.55, summer: 0.3 }[season] + darkness * 0.25;
    for (const e of emitters) {
      if (e.x < camX - 40 || e.x > camX + viewW + 40 || e.y < camY - 60 || e.y > camY + viewH + 60) continue;
      let timer = (this.puffTimer.get(e.id) ?? 0) - dt;
      if (timer <= 0) {
        timer = rnd(0.35, 0.65) / cold;
        this.puffs.push({ x: e.x + rnd(-1, 1), y: e.y, age: 0, life: rnd(3.2, 4.4), vy: rnd(-12, -8), ph: rnd(0, 6) });
      }
      this.puffTimer.set(e.id, timer);
    }
    const lift = 1 - darkness * 0.55;
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age > p.life) { this.puffs.splice(i, 1); continue; }
      const k = p.age / p.life;
      p.y += p.vy * dt * (1 - k * 0.5);
      p.x += (w.dir * (3 + Math.min(w.strength, 0.9) * 26) * (0.25 + k * 0.8) + Math.sin(this.t * 2 + p.ph) * 1.5) * dt;
      const s = k < 0.2 ? 4 : k < 0.5 ? 6 : 8;
      const a = Math.min(1, k * 6) * (1 - k) * 0.8;
      const sx = Math.round(p.x - s / 2), sy = Math.round(p.y - s / 2);
      ctx.globalAlpha = a;
      ctx.fillStyle = `rgb(${Math.round(186 * lift)},${Math.round(190 * lift)},${Math.round(204 * lift)})`;
      ctx.fillRect(sx + 1, sy, s - 2, s); ctx.fillRect(sx, sy + 1, s, s - 2);      // zaokrąglona kępa
      ctx.fillStyle = `rgb(${Math.round(226 * lift)},${Math.round(228 * lift)},${Math.round(238 * lift)})`;
      ctx.fillRect(sx + 1, sy + 1, Math.max(1, s - 4), 1); ctx.fillRect(sx + 1, sy + 1, 1, Math.max(1, s - 4));       // światło z lewej-góry
      ctx.globalAlpha = 1;
    }
  }

  // Opady, mgła i liście w całym widoku (po świetle). camX/camY dają paralaksę przy ruchu kamery.
  draw(ctx, dt, w, viewW, viewH, camX, camY, season, darkness) {
    this.t += dt;
    const area = (viewW * viewH) / (320 * 180) * this.density;
    this.rain(ctx, dt, w, viewW, viewH, area);
    this.snow(ctx, dt, w, viewW, viewH, area);
    this.leavesFx(ctx, dt, w, viewW, viewH, camX, camY, season, darkness);
    this.fogFx(ctx, w, viewW, viewH, camX, camY, darkness);
    if (w.heat > 0.05 && darkness < 0.5) this.heatFx(ctx, dt, w, viewW, viewH, area); else this.motes.length = 0;
    if (w.snow > 1.05) {              // śnieżyca: biała zasłona
      ctx.fillStyle = `rgba(200,212,232,${Math.min(0.2, (w.snow - 1) * 0.3) * (darkness > 0.5 ? 0.4 : 1)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (w.storm > 0.05) {                                  // burza: chłodne przyciemnienie i miękki błysk
      ctx.fillStyle = `rgba(14,18,36,${0.22 * w.storm})`; ctx.fillRect(0, 0, viewW, viewH);
      if (w.flash > 0) { ctx.fillStyle = `rgba(214,226,255,${0.32 * w.flash * w.flash})`; ctx.fillRect(0, 0, viewW, viewH); }
    }
  }

  // Upał: ciepły nalot i pył wolno unoszący się nad ziemią
  heatFx(ctx, dt, w, vw, vh, area) {
    ctx.fillStyle = `rgba(255,190,90,${0.09 * w.heat})`; ctx.fillRect(0, 0, vw, vh);
    const want = Math.round(28 * w.heat * area);
    while (this.motes.length < want) this.motes.push({ x: rnd(0, vw), y: rnd(0, vh), ph: rnd(0, 6), vy: rnd(4, 11) });
    if (this.motes.length > want) this.motes.length = want;
    ctx.fillStyle = 'rgba(255,232,170,.6)';
    for (const m of this.motes) {
      m.y -= m.vy * dt; m.x += Math.sin(this.t * 1.3 + m.ph) * 5 * dt;
      if (m.y < -2) { m.y = vh + 2; m.x = rnd(0, vw); }
      ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
    }
  }

  rain(ctx, dt, w, vw, vh, area) {
    const want = Math.min(600, Math.round(w.rain * 230 * area));
    while (this.drops.length < want) {
      const near = Math.random() < 0.45;
      this.drops.push({ x: rnd(-40, vw + 40), y: rnd(-20, vh), near, vy: near ? rnd(210, 260) : rnd(150, 190), endY: rnd(vh * 0.18, vh) });
    }
    if (this.drops.length > want) this.drops.length = want;      // bez zapasu: po deszczu nic nie zostaje
    const slant = w.dir * (0.18 + w.strength * 0.45);
    for (const d of this.drops) {                 // ruch i pluski
      d.y += d.vy * dt;
      d.x += d.vy * slant * dt;
      if (d.y >= d.endY) {
        if (d.near) this.splashes.push({ x: Math.round(d.x), y: Math.round(d.y), age: 0 });
        d.y = rnd(-30, -2); d.x = rnd(-40, vw + 40); d.endY = rnd(vh * 0.18, vh);
      }
    }
    // rysunek grupami stylu: kropla to 2 kreski zamiast 3-5 pikseli (dolna i górna połowa ze skosem)
    for (const near of [false, true]) {
      ctx.fillStyle = near ? 'rgba(214,228,244,.78)' : 'rgba(160,180,206,.5)';
      const len = near ? 5 : 3, h1 = near ? 3 : 2, sh = Math.round(h1 * slant);
      for (const d of this.drops) {
        if (d.near !== near) continue;
        const x0 = Math.round(d.x), y0 = Math.round(d.y);
        ctx.fillRect(x0, y0 - h1 + 1, 1, h1);                         // dolna część (czubek na dole)
        ctx.fillRect(x0 - sh, y0 - len + 1, 1, len - h1);              // górna część przesunięta o skos
      }
    }
    ctx.fillStyle = 'rgba(246,250,255,.8)';                           // jasny czubek bliskich kropel
    for (const d of this.drops) if (d.near) ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1);
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.age += dt;
      if (s.age > 0.22) this.splashes.splice(i, 1);
    }
    ctx.fillStyle = 'rgba(214,228,244,.65)';
    for (const s of this.splashes) {
      if (s.age < 0.1) { ctx.fillRect(s.x - 1, s.y, 3, 1); } else { ctx.fillRect(s.x - 2, s.y, 1, 1); ctx.fillRect(s.x + 2, s.y, 1, 1); ctx.fillRect(s.x, s.y - 1, 1, 1); }
    }
  }

  snow(ctx, dt, w, vw, vh, area) {
    const want = Math.min(750, Math.round(w.snow * 300 * area));   // limit: śnieżyca na dużym oknie
    while (this.flakes.length < want) {
      this.flakes.push({ x: rnd(-30, vw + 30), y: rnd(-10, vh), near: Math.random() < 0.4, ph: rnd(0, 6), vy: rnd(16, 34) });
    }
    if (this.flakes.length > want) this.flakes.length = want;
    const fl = this.flakes;
    for (const f of fl) {                       // ruch
      f.y += f.vy * (f.near ? 1.35 : 1) * dt;
      f.x += (Math.sin(this.t * 1.6 + f.ph) * 9 + w.dir * w.strength * 46) * dt;
      if (f.y > vh + 3) { f.y = -3; f.x = rnd(-30, vw + 30); }
      if (f.x > vw + 30) f.x = -30; else if (f.x < -30) f.x = vw + 30;
    }
    ctx.fillStyle = 'rgba(214,224,244,.7)';     // rysunek grupami (jedna zmiana stylu na grupę zamiast na każdy płatek)
    for (const f of fl) if (!f.near) ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    ctx.fillStyle = 'rgba(244,247,255,.92)';
    for (const f of fl) if (f.near) ctx.fillRect(Math.round(f.x), Math.round(f.y), 2, 2);
    ctx.fillStyle = 'rgba(200,212,236,.8)';
    for (const f of fl) if (f.near) ctx.fillRect(Math.round(f.x) + 1, Math.round(f.y) + 1, 1, 1);
  }

  leavesFx(ctx, dt, w, vw, vh, camX, camY, season, darkness) {
    const pal = LEAF[season];
    const drift = season === 'autumn' ? 2.5 : 0;         // jesienią liście lecą nawet bez wiatru
    if (pal.length && (drift || w.strength > 0.3) && w.rain < 0.6 && w.snow < 0.1) {
      this.leafAcc = (this.leafAcc || 0) + dt * (drift + Math.max(0, w.strength - 0.25) * 16);
      while (this.leafAcc >= 1) {
        this.leafAcc -= 1;
        const fromLeft = w.dir > 0;
        this.leaves.push({ x: fromLeft ? -6 : vw + 6, y: rnd(vh * 0.05, vh * 0.9), ph: rnd(0, 6), c: pal[(Math.random() * pal.length) | 0], sp: rnd(0.8, 1.3) });
      }
    }
    const dim = 1 - darkness * 0.5;
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const l = this.leaves[i];
      l.x += w.dir * (28 + w.strength * 70) * l.sp * dt;
      l.y += (Math.sin(this.t * 4 + l.ph) * 14 + 9 + w.strength * 6) * dt;
      if (l.x < -12 || l.x > vw + 12 || l.y > vh + 6) { this.leaves.splice(i, 1); continue; }
      const x = Math.round(l.x), y = Math.round(l.y), f = Math.floor((this.t * 6 + l.ph) % 3);
      ctx.globalAlpha = dim;
      ctx.fillStyle = l.c;
      // liść w obrocie: 3 fazy, ciemniejszy brzeg od prawej-dołu
      if (f === 0) { ctx.fillRect(x, y, 3, 2); ctx.fillStyle = 'rgba(30,14,6,.55)'; ctx.fillRect(x + 2, y + 1, 1, 1); }
      else if (f === 1) { ctx.fillRect(x, y, 4, 1); ctx.fillRect(x + 1, y + 1, 2, 1); }
      else { ctx.fillRect(x, y, 2, 3); ctx.fillStyle = 'rgba(30,14,6,.55)'; ctx.fillRect(x + 1, y + 2, 1, 1); }
      ctx.globalAlpha = 1;
    }
  }

  fogFx(ctx, w, vw, vh, camX, camY, darkness) {
    const f = Math.max(w.fog, w.rain * 0.18, w.snow * 0.12);
    if (f < 0.02) return;
    const tint = darkness > 0.5 ? 0.45 : 1;
    ctx.fillStyle = `rgba(${Math.round(108 * tint)},${Math.round(118 * tint)},${Math.round(136 * tint)},${f * 0.2})`;
    ctx.fillRect(0, 0, vw, vh);
    const layers = [[0.25, 0.85, 14, 0.3], [0.5, 0.7, 28, 0.22], [0.8, 0.9, 46, 0.16]];
    layers.forEach(([par, alpha, speed, scale], i) => {
      ctx.globalAlpha = Math.min(0.3, f * alpha * 0.3) * tint;
      const ox = Math.round(-camX * par + this.t * speed * w.dir * (0.4 + w.strength) + i * 37);
      const oy = Math.round(-camY * par * 0.6 + i * 19 + Math.sin(this.t * 0.2 + i) * 3);
      const x0 = ((ox % 128) + 128) % 128 - 128, y0 = ((oy % 64) + 64) % 64 - 64;
      for (let y = y0; y < vh; y += 64) for (let x = x0; x < vw; x += 128) ctx.drawImage(this.fog, x, y);
    });
    ctx.globalAlpha = 1;
  }
}

// Kołysanie drzew i krzewów: obraz rysowany pasami po 2 px, przesunięcie rośnie ku koronie (pasy dają „gięcie” w pikselach)
export function drawSway(ctx, img, x, y, amp, phase, t, kind) {
  const h = img.height, w = img.width;
  const wave = Math.sin(t * 2.2 + phase) * 0.55 + Math.sin(t * 5.1 + phase * 2) * 0.2 + 0.45;
  const a = amp * wave * (kind === 1 ? 1.7 : 0.9);
  if (Math.abs(a) < 0.35) { ctx.drawImage(img, x, y); return; }
  const rows = 2;
  for (let r = 0; r < h; r += rows) {
    const k = Math.pow(Math.max(0, 1 - r / (h * (kind === 1 ? 0.8 : 1))), 1.5);
    const off = Math.round(a * k);
    ctx.drawImage(img, 0, r, w, Math.min(rows, h - r), x + off, y + r, w, Math.min(rows, h - r));
  }
}
