// Wygląd pór roku: te same sprite'y i kafelki z podmienioną paletą (bez osobnych map).
// Zieleń (liście, trawa) przechodzi na rampę danej pory; zimą liściaste drzewa są gołe, leży śnieg na ziemi i dachach.
// Przez ostatnie 10 dni pory nowy wygląd wchodzi płatami (szum), w krokach co 1/4.
import { dateOf, SEASONS, MONTH } from '../world/calendar.js';

let forced = null;                                   // podgląd: Shift+P albo ?pora=
export const forcedSeason = () => forced;
export function forceSeason(s) { forced = SEASONS.includes(s) ? s : null; }

export function seasonLook(day) {
  let a, b, k = 0;
  if (forced) a = b = forced;
  else {
    const d = dateOf(day);
    a = b = d.season;
    const lastMonth = (d.month + 10) % 3 === 2;
    if (lastMonth && d.dom > MONTH - 10) { b = SEASONS[(SEASONS.indexOf(a) + 1) % 4]; k = Math.ceil((d.dom - (MONTH - 10)) / 2.5) / 4; }
    if (k >= 1) { a = b; k = 0; }
  }
  const snow = (a === 'winter' ? 1 - k : 0) + (b === 'winter' && a !== 'winter' ? k : 0);
  return { a, b, k, snow, season: k > 0.5 ? b : a, key: k ? `${a}>${b}${k}` : a };
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (...c) => c.map(rgb);
const AUTUMN = {
  red: ramp('#22100e', '#481812', '#742416', '#9c3418', '#c45420', '#e8862c'),
  orange: ramp('#24140c', '#4e2410', '#863c14', '#b45e1a', '#d88a24', '#f0ba40'),
  gold: ramp('#261a0c', '#4c360e', '#7c5a14', '#aa821c', '#d4aa2c', '#f4d65c'),
  grass: ramp('#1a2216', '#34381c', '#58541f', '#7c6c28', '#9e8834', '#c0a848'),
  pine: ramp('#08160f', '#102a1c', '#1c4028', '#2c5630', '#46703a', '#6a8a48'),
};
const SNOW = ramp('#8fa2bc', '#a9bcd2', '#c2d2e2', '#d8e4ee', '#e8f0f6', '#f8fbff');
const FROST = ramp('#0c1a1e', '#1a302e', '#2e4a44', '#54706a', '#93aeb0', '#e4eef2');

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const isLeaf = (r, g, b) => g > r * 1.18 && g > b * 0.82;
const lumOf = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
const pick = (rmp, lum) => rmp[Math.max(0, Math.min(rmp.length - 1, Math.floor((lum - 12) / 24)))];

// Kolor zielonego piksela w danej porze (null = bez zmian)
function tone(season, r, g, b, autumn) {
  if (season === 'spring') return [Math.min(255, r * 1.3 + 22), Math.min(255, g * 1.14 + 22), b * 0.95 + 6];
  if (season === 'summer') return [r * 0.72, g * 0.88, b * 0.9];
  if (season === 'autumn') return pick(AUTUMN[autumn], lumOf(r, g, b));
  return null;
}

function canvasCopy(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return [c, g, g.getImageData(0, 0, c.width, c.height)];
}
const put = (d, i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };

// Śnieżna czapa: górne piksele każdej kolumny
function snowCap(d, w, h, depth) {
  for (let x = 0; x < w; x++) {
    let left = 0, prev = false;
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4, on = d[i + 3] > 128;
      if (on && !prev) left = depth + (hash(x, y) < 0.35 ? 1 : 0);
      if (on && left > 0) { put(d, i, SNOW[left > 1 ? 5 : 3]); left--; }
      prev = on;
    }
  }
}

// Ośnieżona kopia dowolnego sprite'a (stragany zimą)
const SNOWED = new WeakMap();
export function snowed(img) {
  let c = SNOWED.get(img);
  if (!c) { const [cv, g, data] = canvasCopy(img); snowCap(data.data, cv.width, cv.height, 3); g.putImageData(data, 0, 0); SNOWED.set(img, c = cv); }
  return c;
}

// Gołe drzewo: liście znikają, z pnia wyrastają konary (deterministycznie), na nich śnieg
function bareTree(d, w, h, name) {
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  const leaf = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] > 128 && isLeaf(d[i], d[i + 1], d[i + 2])) { leaf[y * w + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 <= x0) return;
  for (let p = 0; p < w * h; p++) if (leaf[p]) d[p * 4 + 3] = 0;
  const birch = name.startsWith('birch');
  const dark = rgb(birch ? '#46445a' : '#3a2220'), mid = rgb(birch ? '#b4b2b6' : '#674030');
  const snow = [];
  let seed = [...name].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) | 0;
  const rnd = () => hash(seed++, 91);
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) put(d, (y * w + x) * 4, c); };
  const branch = (x, y, ang, len, th, depth) => {
    const ex = x + Math.cos(ang) * len, ey = y - Math.sin(ang) * len;
    const n = Math.ceil(len) + 1;
    for (let s = 0; s <= n; s++) {
      const px = x + (ex - x) * s / n, py = y + (ey - y) * s / n;
      for (let q = 0; q < th; q++) dot(px + q - (th >> 1), py, q === 0 && th > 1 ? dark : birch && th > 1 ? mid : dark);
      if (Math.abs(Math.cos(ang)) > 0.3 && rnd() < 0.55) snow.push([px, py - 1]);
    }
    if (depth <= 0) { snow.push([ex, ey - 1]); return; }
    for (const side of [-1, 1]) branch(ex, ey, ang + side * (0.35 + rnd() * 0.45), len * (0.62 + rnd() * 0.16), Math.max(1, th - 1), depth - 1);
    if (rnd() < 0.6) branch(x + (ex - x) * 0.5, y + (ey - y) * 0.5, ang + (rnd() < 0.5 ? -1 : 1) * 0.9, len * 0.5, 1, depth - 2);
  };
  const cx = (x0 + x1) / 2, ch = y1 - y0, cw = x1 - x0;
  const base = Math.min(h - 6, y1 + 2), len = Math.max(7, Math.min(ch, cw) * 0.3);
  branch(cx, base, Math.PI / 2, len * 1.15, 3, 3);
  branch(cx - 1, base, Math.PI * 0.8, len, 2, 2);
  branch(cx + 1, base, Math.PI * 0.2, len, 2, 2);
  for (const [x, y] of snow) dot(x, y, SNOW[5]);
}

function paintSprite(img, name, season) {
  const [c, g, data] = canvasCopy(img);
  const d = data.data, w = c.width, h = c.height;
  const flower = name.startsWith('flowers'), grass = name.startsWith('tallgrass'), tree = /^(oak|birch)/.test(name);
  if (season === 'winter' && (flower || name.startsWith('mushrooms'))) { d.fill(0); g.putImageData(data, 0, 0); return c; }
  if (season === 'winter' && tree) { bareTree(d, w, h, name); g.putImageData(data, 0, 0); return c; }
  const autumn = name.startsWith('birch') ? 'gold' : name.startsWith('pine') ? 'pine' : grass || flower ? 'grass'
    : name === 'oak0' || name.startsWith('bush') ? 'red' : name === 'oak2' ? 'gold' : 'orange';
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const r = d[i], gr = d[i + 1], b = d[i + 2];
    if (isLeaf(r, gr, b)) {
      const t = season === 'winter' ? (grass ? pick(SNOW, lumOf(r, gr, b) * 1.3) : pick(FROST, lumOf(r, gr, b) * 1.15))
        : tone(season, r, gr, b, autumn);
      if (t) put(d, i, t);
      // wiosenne kwiecie na krzewach i części drzew: kępki 2 px
      if (season === 'spring' && /^(bush|oak1|oak3)/.test(name)) {
        const p = i / 4, x = p % w, y = (p / w) | 0, q = hash(x >> 1, y >> 1);
        if (q < 0.11) put(d, i, rgb(q < 0.07 ? (lumOf(r, gr, b) > 70 ? '#fcecf2' : '#d890ac') : '#f4a8c4'));
      }
    } else if (season === 'autumn' && flower) {                // przekwitłe płatki
      put(d, i, [lumOf(r, gr, b) * 0.8 + 30, lumOf(r, gr, b) * 0.62 + 20, 30]);
    }
  }
  if (season === 'winter' && !grass) snowCap(d, w, h, 2);
  g.putImageData(data, 0, 0);
  return c;
}

// Mieszanka dwóch pór płatami: k = udział nowej
function mix(ca, cb, k, cell) {
  const [c, g, A] = canvasCopy(ca);
  const B = cb.getContext('2d').getImageData(0, 0, c.width, c.height).data, d = A.data, w = c.width;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (hash(((p % w) / cell) | 0, ((p / w) / cell) | 0) >= k) continue;
    d[i] = B[i]; d[i + 1] = B[i + 1]; d[i + 2] = B[i + 2]; d[i + 3] = B[i + 3];
  }
  g.putImageData(A, 0, 0);
  return c;
}

const NATURE = /^(oak|birch|pine|bush|flowers|tallgrass|mushrooms|rock|log|cart|well|signpost|pen_)/;
const cache = new WeakMap();
export function seasonSprite(img, name, look) {
  if (!img || !name || !NATURE.test(name)) return img;
  let m = cache.get(img);
  if (!m) cache.set(img, m = new Map());
  const get = (s) => { let c = m.get(s); if (!c) m.set(s, c = paintSprite(img, name, s)); return c; };
  if (!look.k) return get(look.a);
  let c = m.get(look.key);
  if (!c) m.set(look.key, c = mix(get(look.a), get(look.b), look.k, 3));
  return c;
}

// Ziemia: trawa w barwach pory, wiosną kwietne kropki, jesienią opadłe liście pod drzewami, zimą śnieg
function paintGround(base, season, trees) {
  const [c, g, data] = canvasCopy(base);
  const d = data.data, w = c.width;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], gr = d[i + 1], b = d[i + 2], x = p % w, y = (p / w) | 0;
    if (isLeaf(r, gr, b)) {
      if (season === 'winter') {
        const lum = lumOf(r, gr, b);
        const tuft = lum > 105 && hash(x >> 1, y >> 1) < 0.3;
        put(d, i, tuft ? [128, 132, 104] : SNOW[lum < 70 ? 2 : lum < 100 || hash(x >> 3, y >> 2) < 0.25 ? 3 : 4]);
      } else {
        put(d, i, tone(season, r, gr, b, 'grass'));
        if (season === 'spring' && hash(x >> 1, y >> 1) < 0.009) put(d, i, rgb(['#f8e8f0', '#f0b0c8', '#f4e070'][(hash(x >> 1, (y >> 1) + 7) * 3) | 0]));
      }
    } else if (season === 'winter' && b < r) {                  // drogi i pola: przyprószone, zmarznięte
      const lum = lumOf(r, gr, b), k = hash(x >> 2, y >> 1) < 0.3 ? 0.7 : 0.3;
      d[i] = r + (lum + 90 - r) * k; d[i + 1] = gr + (lum + 98 - gr) * k; d[i + 2] = b + (lum + 112 - b) * k;
    }
  }
  g.putImageData(data, 0, 0);
  if (season === 'autumn') {
    const cols = ['#a82c18', '#d06c1c', '#e0ae2c', '#7a3416'];
    let n = 0;
    for (const t of trees) for (let j = 0; j < 46; j++, n++) {
      const a = hash(n, 3) * 6.283, rr = Math.sqrt(hash(n, 5)) * 30;
      g.fillStyle = cols[(hash(n, 9) * 4) | 0];
      g.fillRect(Math.round(t.x + Math.cos(a) * rr), Math.round(t.y + Math.sin(a) * rr * 0.6), hash(n, 11) < 0.5 ? 2 : 1, 1);
    }
  }
  return c;
}
export function seasonGround(base, look, trees) {
  const get = (s) => paintGround(base, s, trees);
  return look.k ? mix(get(look.a), get(look.b), look.k, 5) : get(look.a);
}

// Dach: poszycie pod śniegiem (ciemne szczeliny zostają jako cień), płaty dachówki przebijają
export function seasonRoof(base, look) {
  if (look.snow <= 0) return base;
  const [c, g, data] = canvasCopy(base);
  const d = data.data, w = c.width;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (d[i + 3] < 128) continue;
    const x = p % w, y = (p / w) | 0;
    if (hash(x >> 3, y >> 1) >= look.snow * 0.97) continue;
    const lum = lumOf(d[i], d[i + 1], d[i + 2]);
    put(d, i, SNOW[lum < 45 ? 0 : lum < 70 ? 2 : lum < 105 ? 3 : 4]);
  }
  g.putImageData(data, 0, 0);
  return c;
}

export const OUTER = { spring: 0x47682e, summer: 0x31502a, autumn: 0x605026, winter: 0xaebdce };
