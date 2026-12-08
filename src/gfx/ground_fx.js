// Ślady pogody na ziemi, rysowane w warstwie ziemi (przed obiektami i światłem):
//  - po deszczu ścieżki ciemnieją, a w zagłębieniach stoją kałuże odbijające niebo (podczas deszczu pierścienie na wodzie),
//  - po śniegu ziemia bieleje (kropkowane łaty, im więcej śniegu, tym gęściej), a śnieg leży, dopóki nie stopnieje.
// Stan (weather.wet i weather.cover) liczy weather.js z czasu gry.

const TILE = 16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
const hash2 = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const LEVELS = 10;
// Pole szumu na całą mapę (wartość 0..1, plamy ~10 px) i nakładki śniegu liczone z niego dla każdego poziomu pokrycia,
// więc łaty płynnie przechodzą między kafelkami. Dithering Bayera i trzy odcienie bieli.
function noiseField(w, h) {
  const cell = 10, gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const grid = Array.from({ length: gw * gh }, (_, i) => hash2(i % gw, Math.floor(i / gw), 21));
  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
    const tx = gx - x0, ty = gy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const g = (i, j) => grid[j * gw + i];
    const v = (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
    f[y * w + x] = v * 0.85 + hash2(x, y, 5) * 0.15;
  }
  return f;
}
function snowLevel(field, w, h, L) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const cov = L / LEVELS;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = field[y * w + x] + (BAYER[(y & 3) * 4 + (x & 3)] - .5) * 0.12;
    if (k >= cov * 0.95 - 0.04 + (cov > 0.85 ? 0.3 : 0)) continue;
    const p = (y * w + x) * 4, s = hash2(x, y, 3);
    const col = s < 0.05 ? [176, 192, 214] : s < 0.3 ? [214, 225, 238] : [240, 244, 250];
    img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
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

  draw(ctx, dt, world, weather, camX, camY, vw, vh, darkness) {
    this.t += dt;
    const wet = weather.wet, cover = weather.cover;
    if (wet < 0.03 && cover < 0.03) { this.rings.length = 0; return; }
    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(world.w - 1, Math.floor((camX + vw) / TILE)), ty1 = Math.min(world.h - 1, Math.floor((camY + vh) / TILE));

    // mokra ziemia: ścieżki ciemnieją
    if (wet > 0.03) {
      ctx.fillStyle = `rgba(28,20,34,${(wet * 0.2).toFixed(3)})`;
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (world.kindAt(tx, ty) === 'path') ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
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
        for (let y = -ry; y <= ry; y++) {
          const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.3))));
          if (span <= 0) continue;
          const edgeRow = y === -ry || y === ry;
          ctx.fillStyle = '#2c3a4c';                                   // wilgotny brzeg
          ctx.fillRect(p.x - span - 1, p.y + y, 1, 1); ctx.fillRect(p.x + span + 1, p.y + y, 1, 1);
          ctx.fillStyle = edgeRow ? sky[0] : y < 0 ? sky[1] : sky[0];
          ctx.fillRect(p.x - span, p.y + y, span * 2 + 1, 1);
          if (y === -ry + 1 || (ry >= 3 && y === 0)) {                  // odbicie nieba: jasny pasek z lewej
            ctx.fillStyle = sky[2];
            ctx.fillRect(p.x - Math.floor(span * 0.6), p.y + y, Math.max(1, Math.floor(span * 0.8)), 1);
          }
        }
        // ciemniejsza dolna krawędź, jak głębia
        ctx.fillStyle = 'rgba(20,28,40,.55)';
        ctx.fillRect(p.x - Math.round(rx * 0.6), p.y + ry, Math.round(rx * 1.2) + 1, 1);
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

    // śnieg zalegający na ziemi
    if (cover > 0.03) {
      let sn = this.snow.get(world.id);
      if (!sn) { sn = { w: world.w * TILE, h: world.h * TILE, levels: [] }; sn.field = noiseField(sn.w, sn.h); this.snow.set(world.id, sn); }
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const kind = world.kindAt(tx, ty);
        if (kind !== 'grass' && kind !== 'path') continue;
        const c = kind === 'path' ? cover * 0.7 : cover;           // na ścieżkach śnieg jest wydeptany
        const lvl = Math.min(LEVELS, Math.round(c * LEVELS));
        if (lvl < 1) continue;
        if (!sn.levels[lvl]) sn.levels[lvl] = snowLevel(sn.field, sn.w, sn.h, lvl);
        ctx.drawImage(sn.levels[lvl], tx * TILE, ty * TILE, TILE, TILE, tx * TILE, ty * TILE, TILE, TILE);
      }
    }
  }
}
