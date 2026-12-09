// Ślady pogody na ziemi, rysowane w warstwie ziemi (przed obiektami i światłem):
//  - po deszczu ścieżki ciemnieją, a w zagłębieniach stoją kałuże odbijające niebo (podczas deszczu pierścienie na wodzie),
//  - po śniegu ziemia bieleje (kropkowane łaty, im więcej śniegu, tym gęściej), a śnieg leży, dopóki nie stopnieje.
// Stan (weather.wet i weather.cover) liczy weather.js z czasu gry.

const TILE = 16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
const hash2 = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const LEVELS = 10;
// Śnieg na ziemi: jedna nakładka na całą mapę (kafelki trawy i ścieżek), budowana PORCJAMI po kilkadziesiąt wierszy na klatkę
// i rysowana jednym drawImage widocznego okna. Wcześniej: pole szumu 760 tys. pikseli i 10 pełnych kanw liczone naraz (zacięcia)
// oraz ~500 drawImage kafelków z dużych kanw co klatkę (zrzut GPU->CPU na MacBooku).
const ROWS_PER_FRAME = 40;
function noiseRow(sn, y) {
  const { w, cell, gw, grid, field } = sn;
  const gy = y / cell, y0 = Math.floor(gy), ty = gy - y0, sy = ty * ty * (3 - 2 * ty);
  for (let x = 0; x < w; x++) {
    const gx = x / cell, x0 = Math.floor(gx), tx = gx - x0, sx = tx * tx * (3 - 2 * tx);
    const v = (grid[y0 * gw + x0] * (1 - sx) + grid[y0 * gw + x0 + 1] * sx) * (1 - sy) + (grid[(y0 + 1) * gw + x0] * (1 - sx) + grid[(y0 + 1) * gw + x0 + 1] * sx) * sy;
    field[y * w + x] = v * 0.85 + hash2(x, y, 5) * 0.15;
  }
}
function makeSnow(world) {
  const w = world.w * TILE, h = world.h * TILE, cell = 10, gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) grid[i] = hash2(i % gw, Math.floor(i / gw), 21);
  const kinds = new Uint8Array(world.w * world.h);
  for (let ty = 0; ty < world.h; ty++) for (let tx = 0; tx < world.w; tx++) { const k = world.kindAt(tx, ty); kinds[ty * world.w + tx] = k === 'grass' ? 1 : k === 'path' ? 2 : 0; }
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  return { w, h, cell, gw, grid, field: new Float32Array(w * h), noiseY: 0, kinds, tw: world.w, canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }), key: -1, job: null };
}
// Jedna porcja pracy nad nakładką dla poziomów (lg - trawa, lp - ścieżki)
function stepSnow(sn, lg, lp) {
  const key = lg * 16 + lp;
  if (!sn.job && key !== sn.key) sn.job = { key, lg, lp, y: 0, img: sn.ctx.createImageData(sn.w, sn.h) };
  const j = sn.job;
  if (!j) return;
  const y1 = Math.min(sn.h, j.y + ROWS_PER_FRAME), d = j.img.data, w = sn.w;
  while (sn.noiseY < y1) noiseRow(sn, sn.noiseY++);
  for (let y = j.y; y < y1; y++) {
    const trow = Math.floor(y / TILE) * sn.tw;
    for (let x = 0; x < w; x++) {
      const kind = sn.kinds[trow + (x >> 4)];
      if (!kind) continue;
      const cov = (kind === 1 ? j.lg : j.lp) / LEVELS;
      if (cov <= 0) continue;
      const k = sn.field[y * w + x] + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * 0.12;
      if (k >= cov * 0.95 - 0.04 + (cov > 0.85 ? 0.3 : 0)) continue;
      const p = (y * w + x) * 4, sh = hash2(x, y, 3);
      if (sh < 0.05) { d[p] = 176; d[p + 1] = 192; d[p + 2] = 214; } else if (sh < 0.3) { d[p] = 214; d[p + 1] = 225; d[p + 2] = 238; } else { d[p] = 240; d[p + 1] = 244; d[p + 2] = 250; }
      d[p + 3] = 255;
    }
  }
  j.y = y1;
  if (j.y >= sn.h) { sn.ctx.putImageData(j.img, 0, 0); sn.key = j.key; sn.job = null; }
}

export class GroundFx {
  constructor() {
    this.snow = new Map();         // id mapy → { field, levels[] }
    this.t = 0;
    this.rings = [];
    this.spots = new Map();       // id mapy → lista kałuż
  }

  // Kałuże: stałe miejsca na kafelkach ścieżki, poza podstawami obiektów
  puddlesFor(world) {
    if (this.spots.has(world.id)) return this.spots.get(world.id);
    const blocked = world.objects.map((o) => o.baseRect()).filter(Boolean);
    const list = [];
    for (let ty = 0; ty < world.h; ty++) for (let tx = 0; tx < world.w; tx++) {
      if (world.kindAt(tx, ty) !== 'path' || hash2(tx, ty, 1) > 0.2) continue;
      const rx = 5 + Math.floor(hash2(tx, ty, 2) * 5), ry = 2 + Math.floor(hash2(tx, ty, 3) * 3);
      const x = tx * TILE + 8 + Math.floor((hash2(tx, ty, 4) - 0.5) * 4), y = ty * TILE + 9 + Math.floor((hash2(tx, ty, 5) - 0.5) * 4);
      const box = { x: x - rx - 3, y: y - ry - 3, w: 2 * rx + 6, h: 2 * ry + 6 };
      if (blocked.some((b) => box.x < b.x + b.w && b.x < box.x + box.w && box.y < b.y + b.h && b.y < box.y + box.h)) continue;
      list.push({ x, y, rx, ry, th: 0.15 + hash2(tx, ty, 6) * 0.55 });
    }
    this.spots.set(world.id, list);
    return list;
  }

  // Kałuża jako gotowy sprite (cache wg rozmiaru i rodzaju nieba) zamiast ~40 fillRect na kałużę co klatkę
  puddleSprite(rx, ry, rainy, sky) {
    const key = `${rx},${ry},${rainy ? 1 : 0}`;
    this.pcache = this.pcache || new Map();
    let c = this.pcache.get(key);
    if (c) return c;
    c = document.createElement('canvas'); c.width = 2 * rx + 5; c.height = 2 * ry + 3;
    const g = c.getContext('2d', { willReadFrequently: true });
    const cx = rx + 2, cy = ry + 1;
    for (let y = -ry; y <= ry; y++) {
      const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.3))));
      if (span <= 0) continue;
      const edgeRow = y === -ry || y === ry;
      g.fillStyle = '#2c3a4c';                                   // wilgotny brzeg
      g.fillRect(cx - span - 1, cy + y, 1, 1); g.fillRect(cx + span + 1, cy + y, 1, 1);
      g.fillStyle = edgeRow ? sky[0] : y < 0 ? sky[1] : sky[0];
      g.fillRect(cx - span, cy + y, span * 2 + 1, 1);
      if (y === -ry + 1 || (ry >= 3 && y === 0)) {                  // odbicie nieba: jasny pasek z lewej
        g.fillStyle = sky[2];
        g.fillRect(cx - Math.floor(span * 0.6), cy + y, Math.max(1, Math.floor(span * 0.8)), 1);
      }
    }
    g.fillStyle = 'rgba(20,28,40,.55)';                         // ciemniejsza dolna krawędź, jak głębia
    g.fillRect(cx - Math.round(rx * 0.6), cy + ry, Math.round(rx * 1.2) + 1, 1);
    this.pcache.set(key, c);
    return c;
  }

  draw(ctx, dt, world, weather, camX, camY, vw, vh, darkness) {
    this.t += dt;
    const wet = weather.wet, cover = weather.cover;
    if (wet < 0.03 && cover < 0.03) { this.rings.length = 0; return; }
    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(world.w - 1, Math.floor((camX + vw) / TILE)), ty1 = Math.min(world.h - 1, Math.floor((camY + vh) / TILE));

    // mokra ziemia: ścieżki ciemnieją
    if (wet > 0.03) {
      ctx.fillStyle = `rgba(28,20,34,${(wet * 0.2).toFixed(3)})`;
      for (let ty = ty0; ty <= ty1; ty++) {       // przebiegi sąsiednich kafelków ścieżki w jednym fillRect
        let run = -1;
        for (let tx = tx0; tx <= tx1 + 1; tx++) {
          const path = tx <= tx1 && world.kindAt(tx, ty) === 'path';
          if (path && run < 0) run = tx;
          else if (!path && run >= 0) { ctx.fillRect(run * TILE, ty * TILE, (tx - run) * TILE, TILE); run = -1; }
        }
      }
    }

    // kałuże
    if (wet > 0.15) {
      const rainy = weather.rain > 0.25;
      const sky = rainy ? ['#6a7686', '#8c98a8', '#b4c0cc'] : ['#5f86ac', '#86aed0', '#c4def0'];
      for (const p of this.puddlesFor(world)) {
        if (p.x < camX - 20 || p.x > camX + vw + 20 || p.y < camY - 12 || p.y > camY + vh + 12) continue;
        const k = Math.min(1, (wet - p.th) / 0.3);
        if (k <= 0) continue;
        const rx = Math.max(2, Math.round(p.rx * (0.4 + 0.6 * k))), ry = Math.max(1, Math.round(p.ry * (0.4 + 0.6 * k)));
        ctx.drawImage(this.puddleSprite(rx, ry, rainy, sky), p.x - rx - 2, p.y - ry - 1);
        // deszcz: pierścienie na wodzie
        if (rainy && Math.random() < dt * 1.6 * weather.rain) this.rings.push({ p, r: 0, life: 0.9, rx, ry });
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.r += dt / r.life;
        if (r.r >= 1) { this.rings.splice(i, 1); continue; }
        const ox = Math.round(r.p.x + (hash2(i, r.p.x) - 0.5) * r.rx), oy = Math.round(r.p.y + (hash2(i, r.p.y) - 0.5) * r.ry);
        const rr = 1 + r.r * 3;
        ctx.globalAlpha = 1 - r.r;
        ctx.fillStyle = '#dceaf6';
        for (let a = 0; a < 12; a++) {
          const ang = a / 12 * Math.PI * 2;
          ctx.fillRect(Math.round(ox + Math.cos(ang) * rr * 1.7), Math.round(oy + Math.sin(ang) * rr * 0.8), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
    }

    // śnieg zalegający na ziemi: nakładka budowana porcjami, rysowana jednym drawImage widocznego okna
    if (cover > 0.03) {
      let sn = this.snow.get(world.id);
      if (!sn) { sn = makeSnow(world); this.snow.set(world.id, sn); }
      stepSnow(sn, Math.min(LEVELS, Math.round(cover * LEVELS)), Math.min(LEVELS, Math.round(cover * 0.7 * LEVELS)));
      if (sn.key >= 0) {
        const sx = Math.max(0, camX), sy = Math.max(0, camY), sw = Math.min(sn.w - sx, vw), sh = Math.min(sn.h - sy, vh);
        if (sw > 0 && sh > 0) ctx.drawImage(sn.canvas, sx, sy, sw, sh, sx, sy, sw, sh);
      }
    }
  }
}
