// Skały wyrywane z ziemi (G dużym mieczem). Dwie koncepcje: A „Skalne ostrza” (ostre, ciosane kły), B „Płyty” (grube bryły gruntu z darnią i warstwami).
const rnd = (n) => { const s = Math.sin(n * 91.17 + 3.1) * 43758.5453; return s - Math.floor(s); };
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const OUT = '#1a1210';
const ROCK = ['#c9b8a0', '#98836a', '#6d5946', '#47382c'];

// wypełnienie wielokąta pikselami, z obrysem; shade(x, y) zwraca kolor
function poly(c, pts, shade, clipY) {
  const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  const rows = new Map();
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y + 0.5) !== (by <= y + 0.5)) xs.push(ax + (bx - ax) * (y + 0.5 - ay) / (by - ay));
    }
    xs.sort((a, b) => a - b);
    if (xs.length >= 2 && y <= clipY) rows.set(y, [Math.round(xs[0]), Math.max(Math.round(xs[0]) + 1, Math.round(xs[xs.length - 1]))]);
  }
  const inside = (x, y) => { const r = rows.get(y); return r && x >= r[0] && x < r[1]; };
  for (const [y, [a, b]] of rows) {
    for (let x = a; x < b; x++) px(c, x, y, shade(x, y, a, b));
    px(c, a - 1, y, OUT); px(c, b, y, OUT);
    for (let x = a; x < b; x++) if (!inside(x, y - 1)) px(c, x, y - 1, OUT);
  }
}

// A: jeden kieł skalny: trzy ścianki (światło z lewej), szczerby na brzegach, pęknięcie, kępka darni przy nasadzie
function fang(c, x, base, H, w, lean, seed, rise) {
  const h = H * rise; if (h < 2) return;
  const tipx = x + lean * H, sink = H - h, top = base - h;
  const jag = (k) => (rnd(seed + k) - 0.5) * w * 0.22;
  const at = (u, s) => [x + lean * H * u + s * w * 0.5 * (1 - u * u * 0.85), base + sink - H * u];
  const L = [at(0, -1.15), at(0.3, -0.85), at(0.36, -1.02), at(0.62, -0.62), at(0.66, -0.74)].map(([a, b], i) => [a + jag(i), b]);
  const R = [at(0.7, 0.55), at(0.52, 0.66), at(0.46, 0.92), at(0.2, 0.82), at(0, 1.1)].map(([a, b], i) => [a + jag(i + 9), b]);
  const tip = [tipx, top], pts = [...L, tip, ...R];
  poly(c, pts, (px_, py, a, b) => {
    const u = (base + sink - py) / H, ridge = x + lean * H * u - w * 0.08 + Math.round(Math.sin(u * 11 + seed) * 1.2);
    const n = rnd(px_ * 13 + py * 7 + seed);
    if (px_ < ridge) return px_ === a ? ROCK[0] : n > 0.9 ? ROCK[0] : ROCK[1];
    if (px_ > ridge + w * 0.3) return n > 0.88 ? ROCK[2] : ROCK[3];
    return n > 0.9 ? ROCK[1] : ROCK[2];
  }, base);
  for (let k = 0, cx = x + lean * H * 0.55; k < h * 0.3; k++) { const y = top + h * 0.35 + k; if (y < base) px(c, cx + (rnd(seed + k * 3) - 0.3) * 2, y, OUT); }
}
// B: płyta gruntu stająca dęba: ściana z warstwami i kamieniami, na wierzchu darń ze źdźbłami
function slab(c, x, base, H, w, lean, seed, rise) {
  const h = H * rise; if (h < 2) return;
  const sink = H - h, b = base + sink, dx = lean * H, d = lean < 0 ? -1 : 1;
  const p = [[x - w / 2, b], [x - w * 0.46 + dx * 0.5, b - H * 0.55], [x - w * 0.34 + dx, b - H * (d > 0 ? 0.72 : 1)], [x + w * 0.4 + dx, b - H * (d > 0 ? 1 : 0.7)], [x + w * 0.5 + dx * 0.4, b - H * 0.4], [x + w / 2, b]];
  poly(c, p, (px_, py, a, bb) => {
    const u = (b - py) / H, band = Math.floor((u * H + (px_ - x) * -lean * 0.9 + rnd(seed + (px_ >> 2)) * 2) / 4);
    let col = ['#3e2b1f', '#5c402b', '#4a3324', '#6e4e32', '#543a28'][((band % 5) + 5) % 5];
    if (rnd((px_ >> 1) * 31 + (py >> 1) * 17 + seed) > 0.9) col = ROCK[(px_ & 1) + 1];
    if (px_ === a) col = '#8a6844'; else if (px_ >= bb - 2) col = '#2a1c14';
    return col;
  }, base);
  const [ax, ay] = p[2], [cx, cy] = p[3];                               // darń na górnej krawędzi
  for (let i = 0; i <= cx - ax; i++) {
    const gx = ax + i, gy = ay + (cy - ay) * i / Math.max(1, cx - ax);
    if (gy > base) continue;
    px(c, gx, gy - 1, '#7a9a4c'); px(c, gx, gy, '#4f6e34'); px(c, gx, gy + 1, '#34482a', 1, 1 + (rnd(seed + i) > 0.6 ? 1 : 0));
    px(c, gx, gy - 2, OUT);
    if (rnd(seed + i * 7) > 0.7) px(c, gx, gy - 3, '#8fb05c', 1, 2);
  }
}
// wyrwa u nasady: nieregularny cień, obrzeże ziemi i gruz (rysowane pod postaciami)
export function spikeHole(c, x, y, w, seed) {
  for (let j = -2; j <= 2; j++) { const half = w * (1 - Math.abs(j) / 3.4) + rnd(seed + j) * 3; px(c, x - half, y + j, j === 2 ? '#5c4632' : '#140e0a', Math.round(half * 2), 1); }
  for (let i = 0; i < 7; i++) { const rx = x + (rnd(seed + i * 3) - 0.5) * w * 3, ry = y + 1 + (rnd(seed + i * 5) - 0.4) * 6, s = 1 + (i % 3 === 0 ? 2 : i % 2); px(c, rx - 1, ry - 1, OUT, s + 2, s + 1); px(c, rx, ry - 1, ROCK[1], s, 1); px(c, rx, ry, ROCK[3], s, 1); }
}
// kępa skał w punkcie: H wysokość, rise 0..1 (wyłania się i chowa w ziemi)
export function spikeCluster(c, variant, x, y, H, lean, seed, rise) {
  if (variant === 'B') {
    slab(c, x + 3, y - 2, H * 0.72, 9 + H * 0.2, lean + 0.22, seed + 5, rise);
    slab(c, x - 4, y + 2, H * 0.9, 10 + H * 0.22, lean - 0.12, seed, rise);
  } else {
    fang(c, x + 1, y - 2, H, 5 + H * 0.22, lean + 0.08, seed, rise);
    fang(c, x - 5, y + 1, H * 0.62, 4 + H * 0.16, lean - 0.3, seed + 31, rise);
    fang(c, x + 6, y + 2, H * 0.45, 4 + H * 0.12, lean + 0.42, seed + 57, rise);
  }
}
