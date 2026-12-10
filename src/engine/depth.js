// Pakiet głębi (2D, bez 3D): ?glebia=1 włącza wszystko, albo litery wybierają części:
//   s = bryły budynków (boczna ściana i grubość dachu, kierunek zależy od miejsca na ekranie, jak w perspektywie)
//   a = cienie kontaktowe i okluzja (AO) u stóp postaci, przedmiotów i przy podstawie ścian
//   n = światło z kierunkiem (mapy normalnych liczone z pikseli sprite'a): latarnie oświetlają bok zwrócony do nich
//   m = mgła warstwowa (przy ziemi pod obiektami + pierwszy plan z paralaksą)
//   t = głębia ostrości (tilt-shift: dal u góry ekranu i pierwszy plan lekko rozmyte)
//   b = poświata (bloom) okien, płomieni i latarni nocą
// Przykład: ?glebia=sa (tylko bryły i AO). Bez parametru gra wygląda jak dotąd.
const q = new URLSearchParams(location.search).get('glebia') || '';
const ALL = q === '1' || q === 'all';
export const DEPTH = {
  on: !!q && q !== '0',
  walls: ALL || q.includes('s'), ao: ALL || q.includes('a'), normals: ALL || q.includes('n'),
  mist: ALL || q.includes('m'), tilt: ALL || q.includes('t'), bloom: ALL || q.includes('b'),
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);

function mk(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

// ---------- bryły: boczna ściana + grubość dachu ----------
const EXTRUDE = new Set(['building', 'well']);
const shadeCache = new WeakMap();
// Kopia sprite'a przyciemniona jak ściana boczna: strona słoneczna (lewa) ciepła, cienista (prawa) chłodna
function shaded(img, roofEnd) {
  let e = shadeCache.get(img);
  if (e) return e;
  const W = img.width, H = img.height;
  // wiersze dachu (nad roofEnd) to połać biegnąca w głąb: jaśniejsza; wiersze ściany: bok budynku
  const [, g0] = mk(W, H); g0.drawImage(img, 0, 0);
  const src = g0.getImageData(0, 0, W, H).data;
  // ins: kolor bierzemy kilka pikseli w głąb sprite'a, żeby bok nie był rozmazanym obrysem
  const mkSide = (mul, add, rmul, ins = 0) => {
    const [cv, g] = mk(W, H);
    const id = g.createImageData(W, H), p = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (!src[i + 3]) continue;
      let sx = x - ins; if (sx < 0 || sx >= W || !src[(y * W + sx) * 4 + 3]) sx = x;
      const j = (y * W + sx) * 4; p[i] = src[j]; p[i + 1] = src[j + 1]; p[i + 2] = src[j + 2]; p[i + 3] = 255;
    }
    for (let y = 0; y < H; y++) {
      const m = y < roofEnd ? rmul : mul, a = y < roofEnd ? [4, 3, 6] : add;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (!p[i + 3]) continue;
        p[i] = p[i] * m[0] + a[0]; p[i + 1] = p[i + 1] * m[1] + a[1]; p[i + 2] = p[i + 2] * m[2] + a[2]; p[i + 3] = 255;
      }
    }
    g.putImageData(id, 0, 0); return cv;
  };
  e = { L: mkSide([0.84, 0.78, 0.7], [10, 6, 2], [0.9, 0.86, 0.84], -4), R: mkSide([0.56, 0.56, 0.68], [6, 6, 16], [0.8, 0.78, 0.86], 4),
    edge: mkSide([0.32, 0.32, 0.44], [2, 2, 8], [0.68, 0.64, 0.72]) };
  shadeCache.set(img, e);
  return e;
}
// Rysuje bryłę za sprite'em: warstwy przesunięte ku „punktowi zbiegu” (środek ekranu, wysoko)
export function drawExtrude(ctx, d, sx, kind, nctx) {
  if (!EXTRUDE.has(kind)) return null;
  const big = kind === 'building';
  const rel = Math.max(-1, Math.min(1, (sx + d.img.width / 2 - ctx.canvas.width / 2) / (ctx.canvas.width * 0.55)));
  const D = big ? 20 : 6, up = big ? 0.45 : 0.5;
  const dx = -rel * D;
  const n = Math.max(3, Math.ceil(Math.hypot(dx, D * up)));
  const sh = shaded(d.img, d.fade ? d.fade.y1 : (big ? d.img.height * 0.45 : 0)), side = dx > 0 ? sh.R : sh.L;
  const fading = d.fade && d.fadeAlpha < 0.999;
  const fn = nctx ? flatNormal(d.img, dx > 0) : null;
  for (let k = n; k >= 1; k--) {
    const ox = Math.round(dx * k / n), oy = -Math.round(D * up * k / n);
    const src = k === n ? sh.edge : side;   // najdalsza warstwa = ciemna krawędź (zarys tylnej ściany)
    for (const [g, im] of [[ctx, src], [nctx, fn]]) {
      if (!g) continue;
      if (fading) {   // dach przezroczysty: bryła tylko pod pasem dachu
        const y1 = d.fade.y1, w = d.img.width, h = d.img.height;
        g.drawImage(im, 0, y1, w, h - y1, d.x + ox, d.y + y1 + oy, w, h - y1);
      } else g.drawImage(im, d.x + ox, d.y + oy);
    }
  }
  return { dx, up: D * up };
}

// ---------- AO ----------
const aoCache = new WeakMap();
// Ściemnienie dolnych rzędów ściany (styk z ziemią) i krawędzi bocznych, przycięte do sylwetki
function aoOverlay(img) {
  let cv = aoCache.get(img);
  if (cv) return cv;
  const W = img.width, H = img.height;
  let g; [cv, g] = mk(W, H);
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, W, H), p = id.data;
  let bottom = 0;
  for (let y = H - 1; y >= 0 && !bottom; y--) for (let x = 0; x < W; x++) if (p[(y * W + x) * 4 + 3]) { bottom = y; break; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!p[i + 3]) { p[i + 3] = 0; continue; }
    const fy = Math.max(0, 1 - (bottom - y) / 10);
    let lvl = fy * fy * 0.55;
    lvl = Math.floor(lvl * 6 + BAYER[(y & 3) * 4 + (x & 3)]) / 6;   // stopnie z ditheringiem, żeby nie było gładkiego gradientu
    p[i] = 10; p[i + 1] = 8; p[i + 2] = 22; p[i + 3] = 255 * lvl;
  }
  g.putImageData(id, 0, 0);
  aoCache.set(img, cv);
  return cv;
}
export function drawAOOverlay(ctx, d) { ctx.drawImage(aoOverlay(d.img), d.x, d.y); }

let blob = null;
function aoBlob() {   // miękka plama 32x12, w 4 stopniach z ditheringiem
  if (blob) return blob;
  const [cv, g] = mk(32, 12), id = g.createImageData(32, 12), p = id.data;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 32; x++) {
    const dx = (x + 0.5 - 16) / 16, dy = (y + 0.5 - 6) / 6, r = Math.hypot(dx, dy);
    let a = Math.max(0, 1 - r); a = a * a * 0.9;
    a = Math.floor(a * 5 + BAYER[(y & 3) * 4 + (x & 3)]) / 5;
    const i = (y * 32 + x) * 4; p[i] = 8; p[i + 1] = 6; p[i + 2] = 20; p[i + 3] = a * 255;
  }
  g.putImageData(id, 0, 0); blob = cv; return cv;
}
// Cień kontaktowy pod stopami (współrzędne świata, ziemia ściśnięta transformacją ctx)
export function drawContactAO(ctx, list) {
  const seen = new Set(), b = aoBlob();
  for (const d of list) {
    if (!d.img || (d.alpha ?? 1) < 0.9) continue;
    const kind = d.shadowKind;
    if (kind === 'building' || kind === 'tree') continue;
    const key = Math.round(d.footX) + ',' + Math.round(d.footY);
    if (seen.has(key)) continue; seen.add(key);
    const w = Math.max(8, Math.min(26, d.img.width * (d.obj ? 0.8 : 0.5)));
    ctx.drawImage(b, Math.round(d.footX - w / 2), Math.round(d.footY - w * 0.18), Math.round(w), Math.round(w * 0.36));
  }
  // Pas okluzji na ziemi przed i po bokach ścian
  for (const d of list) {
    if (d.shadowKind !== 'building' || !d.obj) continue;
    const o = d.obj, bs = o.def.base; if (!bs) continue;
    const x0 = o.x + bs.x - 2, w = bs.w + 4, y = o.y;
    for (let r = 0; r < 5; r++) {
      ctx.globalAlpha = 0.28 * (1 - r / 5);
      ctx.fillStyle = '#0a0818';
      ctx.fillRect(x0 + r, y + r, w - r * 2, 1);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- mapy normalnych ----------
const nCache = new WeakMap();
export function normalMap(img) {
  let cv = nCache.get(img);
  if (cv) return cv;
  const W = img.width, H = img.height;
  let g; [cv, g] = mk(W, H);
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, W, H), p = id.data;
  // wysokość = odległość od krawędzi sylwetki (wypukłość bryły) + jasność (faktura: cegły, deski, fałdy)
  const dist = new Float32Array(W * H), h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) dist[i] = p[i * 4 + 3] > 0 ? 9 : 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!dist[i]) continue;
      const l = x > 0 ? dist[i - 1] : 0, u = y > 0 ? dist[i - W] : 0;
      dist[i] = Math.min(dist[i], l + 1, u + 1);
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; if (!dist[i]) continue;
      const r = x < W - 1 ? dist[i + 1] : 0, d = y < H - 1 ? dist[i + W] : 0;
      dist[i] = Math.min(dist[i], r + 1, d + 1);
    }
  }
  for (let i = 0; i < W * H; i++) {
    const k = i * 4, lum = (p[k] * 0.3 + p[k + 1] * 0.55 + p[k + 2] * 0.15) / 255;
    h[i] = Math.min(dist[i], 4) * 0.8 + lum * 2.2;
  }
  const H_ = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : h[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = i * 4;
    if (!p[k + 3]) { p[k + 3] = 0; continue; }
    let nx = -(H_(x + 1, y) - H_(x - 1, y)) * 0.5, ny = -(H_(x, y + 1) - H_(x, y - 1)) * 0.5, nz = 1;
    const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    p[k] = (nx * 0.5 + 0.5) * 255; p[k + 1] = (ny * 0.5 + 0.5) * 255; p[k + 2] = nz * 255; p[k + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  nCache.set(img, cv);
  return cv;
}
// Płaskie normalne ściany bocznej (lewa lub prawa)
const flatCache = new WeakMap();
export function flatNormal(img, right) {
  let e = flatCache.get(img);
  if (!e) {
    const mkF = (col) => { const [cv, g] = mk(img.width, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, img.width, img.height); return cv; };
    e = { R: mkF('rgb(236,128,120)'), L: mkF('rgb(19,128,120)') };
    flatCache.set(img, e);
  }
  return right ? e.R : e.L;
}

// ---------- mgła warstwowa ----------
let mistTile = null;
function mistTex() {
  if (mistTile) return mistTile;
  const W = 128, H = 64, [cv, g] = mk(W, H), id = g.createImageData(W, H), p = id.data;
  const rnd = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y, cw, chh, s) => {   // szum wartości, okresowy
    const gx = W / cw, gy = H / chh, fx = x / cw, fy = y / chh, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sm = (t) => t * t * (3 - 2 * t);
    const v = (a, b) => rnd(((a % gx) + gx) % gx, ((b % gy) + gy) % gy, s);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sm(tx), b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sm(tx);
    return a + (b - a) * sm(ty);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = vn(x, y, 32, 16, 1) * 0.6 + vn(x, y, 16, 8, 2) * 0.3 + vn(x, y, 8, 4, 3) * 0.1;
    n = Math.max(0, (n - 0.42) / 0.58);
    const lvl = Math.floor(n * 4 + BAYER[(y & 3) * 4 + (x & 3)]) / 4;
    const i = (y * W + x) * 4; p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = lvl * 255;
  }
  g.putImageData(id, 0, 0); mistTile = cv; return cv;
}
const tint = { cv: null, key: '' };
function tintedMist(col) {
  const key = col.join(',');
  if (tint.key === key) return tint.cv;
  const t = mistTex(), [cv, g] = mk(t.width, t.height);
  g.drawImage(t, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `rgb(${key})`; g.fillRect(0, 0, t.width, t.height);
  tint.cv = cv; tint.key = key; return cv;
}
function tileFill(ctx, img, ox, oy, w, h) {
  const tw = img.width, th = img.height;
  const sx = -(((ox % tw) + tw) % tw), sy = -(((oy % th) + th) % th);
  for (let y = sy; y < h; y += th) for (let x = sx; x < w; x += tw) ctx.drawImage(img, Math.round(x), Math.round(y));
}
let frontC = null;
// Warstwa tylna: przy ziemi, przyklejona do świata (lekki dryf), tylko w dolnych 2/3 ekranu nie ma sensu ograniczać
export function drawMistBack(ctx, w, h, camX, camY, c, t, col, k) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.22 * k;
  tileFill(ctx, tintedMist(col), camX + t * 3, camY * c + t * 0.6, w, h);
  ctx.globalAlpha = 1;
}
// Warstwa przednia: przesuwa się szybciej niż kamera (paralaksa), gęstnieje ku dołowi ekranu
export function drawMistFront(ctx, w, h, camX, camY, c, t, col, k) {
  if (!frontC || frontC[0].width !== w || frontC[0].height !== h) frontC = mk(w, h);
  const [cv, g] = frontC;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  tileFill(g, tintedMist(col), camX * 1.45 + t * 7, camY * c * 1.45 - t * 0.4 + 23, w, h);
  g.globalCompositeOperation = 'destination-in';
  const gr = g.createLinearGradient(0, h * 0.55, 0, h);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.34 * k; ctx.drawImage(cv, 0, 0); ctx.globalAlpha = 1;
}

// ---------- bloom i tilt-shift (na buforze, przed powiększeniem) ----------
let smallC = null, blurC = null;
function blurOf(src, w, h, div) {
  const sw = Math.max(1, Math.round(w / div)), sh = Math.max(1, Math.round(h / div));
  if (!smallC || smallC[0].width !== sw || smallC[0].height !== sh) smallC = mk(sw, sh);
  if (!blurC || blurC[0].width !== w || blurC[0].height !== h) blurC = mk(w, h);
  const [s, sg] = smallC, [b, bg] = blurC;
  sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'copy'; sg.imageSmoothingEnabled = true; sg.drawImage(src, 0, 0, sw, sh);
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = 'copy'; bg.imageSmoothingEnabled = true; bg.drawImage(s, 0, 0, w, h);
  bg.globalCompositeOperation = 'source-over';
  return blurC;
}
export function drawBloom(ctx, emis, w, h, k) {
  if (k < 0.02) return;
  const [b] = blurOf(emis, w, h, 5);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.9 * k; ctx.drawImage(b, 0, 0);
  const [b2] = blurOf(emis, w, h, 14);
  ctx.globalAlpha = 0.7 * k; ctx.drawImage(b2, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
export function drawTilt(ctx, buf, w, h) {
  const [b, bg] = blurOf(buf, w, h, 2.5);
  bg.globalCompositeOperation = 'destination-in';
  const gr = bg.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.24, 'rgba(0,0,0,0)');
  gr.addColorStop(0.86, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
  bg.fillStyle = gr; bg.fillRect(0, 0, w, h);
  bg.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b, 0, 0);
}
