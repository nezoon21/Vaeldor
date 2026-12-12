// Unik: klatki z tools/art/hero_roll.py. Styl A „przewrót” (domyślny) albo B „ślizg” (?unik=B, zapamiętywane).
import { drawBigSword } from './big_swords.js';
import { ELEMS } from '../world/elements.js';

export const RM = 46;                                   // zapas płótna (duży miecz wleczony za sobą)
const q = new URLSearchParams(location.search).get('unik');
if (q) localStorage.setItem('vaeldor.unik', q.toUpperCase());
export const rollStyle = () => (localStorage.getItem('vaeldor.unik') === 'B' ? 'B' : 'A');

// Kulka rysowana w kodzie z kolorów aktualnego stroju (próbki z klatki „rise”), więc pasuje do każdego ubrania i zbroi.
function tones(img) {
  const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, w = img.width;
  let y0 = img.height, y1 = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i]) { const y = Math.floor(i / 4 / w); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const band = (a, b) => {
    const px = [];
    for (let y = Math.floor(y0 + (y1 - y0) * a); y < y0 + (y1 - y0) * b; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue;
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l > 34) px.push([l, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]);   // bez obrysu
    }
    px.sort((m, n) => m[0] - n[0]);
    return [0.15, 0.5, 0.85].map((q2) => (px.length ? px[Math.floor(q2 * (px.length - 1))][1] : '#555'));
  };
  return { skin: ['#9a5f45', '#c98a66', '#e8b48c'], head: band(0, 0.24), body: band(0.45, 0.66), legs: band(0.68, 0.86), boot: band(0.86, 1) };
}

// Kulka: (cx, cy) środek, a = kąt obrotu (0 = głowa u góry), side = +1/-1 (w bok) albo 0 (w głąb), away = toczy się od kamery
function drawBall(c, cx, cy, a, side, away, t) {
  const R = 8, parts = [];
  const add = (ang, dist, r, col) => {                 // element na obwodzie; w głąb: wysokość z cos, widoczność z sin
    const q2 = a + ang;
    if (side) parts.push({ x: side * Math.sin(q2) * dist, y: -Math.cos(q2) * dist, z: 1, r, col });
    else parts.push({ x: (ang === 0 ? 0 : ang > 0 ? 2.5 : -2.5) * (dist > 0 ? 1 : 0), y: -Math.cos(q2) * dist, z: (away ? -1 : 1) * Math.sin(q2), r, col });
  };
  add(0, 5.5, 4.6, t.head); add(0.75, 6, 2.2, t.skin);       // głowa i kawałek twarzy
  if (side) { add(2.1, 5, 3.4, t.legs); add(2.85, 7, 2.4, t.boot); }
  else { add(2.4, 5.5, 3.1, t.legs); add(-2.4, 5.5, 3.1, t.legs); add(3.0, 7, 2.2, t.boot); add(-3.0, 7, 2.2, t.boot); }
  const map = new Map();
  const blob = (x, y, rx, ry, col, rim = true) => {    // elipsa w trzech tonach (światło z góry z lewej) z ciemnym brzegiem, żeby części się nie zlewały
    if (rim) for (let py = Math.floor(y - ry - 1); py <= y + ry + 1; py++) for (let px = Math.floor(x - rx - 1); px <= x + rx + 1; px++) if (map.has(`${px},${py}`) && Math.hypot((px + 0.5 - x) / (rx + 0.9), (py + 0.5 - y) / (ry + 0.9)) <= 1) map.set(`${px},${py}`, '#171222');
    for (let py = Math.floor(y - ry); py <= y + ry; py++) for (let px = Math.floor(x - rx); px <= x + rx; px++) {
      const dx = (px + 0.5 - x) / rx, dy = (py + 0.5 - y) / ry; if (dx * dx + dy * dy > 1) continue;
      const lit = -dx * 0.5 - dy * 0.75;
      map.set(`${px},${py}`, col[lit > 0.35 ? 2 : lit < -0.3 ? 0 : 1]);
    }
  };
  for (const p of parts.filter((e) => e.z < 0)) blob(cx + p.x, cy + p.y, p.r, p.r, p.col);
  blob(cx, cy, R, R - 0.5, t.body, false);
  for (const p of parts.filter((e) => e.z >= 0).sort((m, n) => m.z - n.z)) blob(cx + p.x, cy + p.y, p.r, p.r * (side ? 1 : Math.max(0.55, p.z)), p.col);
  c.fillStyle = '#171222';
  for (const k of map.keys()) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!map.has(`${x + dx},${y + dy}`)) c.fillRect(x + dx, y + dy, 1, 1); }
  for (const [k, col] of map) { const [x, y] = k.split(',').map(Number); c.fillStyle = col; c.fillRect(x, y, 1, 1); }
}

// p = postęp 0..1. Zwraca płótno; (RM, RM) = lewy górny róg zwykłej klatki bohatera.
// o: { foot, dir, big: 'A'|'B'|null, elem, time }
export function composeRoll(set, p, o) {
  const { foot, dir } = o, style = rollStyle();
  const any = set.rise;
  const cv = Object.assign(document.createElement('canvas'), { width: any.width + RM * 2, height: any.height + RM * 2 }), c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const sideways = dir === 'right' || dir === 'left', sg = dir === 'left' ? -1 : 1;
  if (o.big) {                                            // duży miecz zostaje w ręku: wleczony nisko za plecami
    const ang = { right: 172, left: 8, down: -112, up: 68 }[dir] * Math.PI / 180;
    const low = p < 0.82 ? 1 : (1 - p) / 0.18;
    drawBigSword(c, o.big, RM + foot.x - (sideways ? sg * 3 : -6), RM + foot.y - 9 - (1 - low) * 9, ang, o.elem ? ELEMS[o.elem] : null, o.time, 0.85);
  }
  const put = (img, dy = 0) => c.drawImage(img, RM, RM + dy);
  if (style === 'B') {                                    // ślizg: niski wypad, smugi i kurz spod stóp, potem wstanie
    if (p < 0.8) {
      const bx = sideways ? -sg : 0, by = sideways ? 0 : dir === 'down' ? -1 : 1, fx = RM + foot.x, fy = RM + foot.y;
      c.fillStyle = 'rgba(235,238,255,.6)';
      for (const [o2, len, d] of [[-13, 9, 10], [-8, 14, 12], [-2, 7, 9]]) {
        if (sideways) c.fillRect(Math.round(fx + bx * d - (bx < 0 ? len : 0)), fy + o2, len, 1);
        else c.fillRect(fx + o2 + 7, Math.round(fy - 8 + by * d - (by < 0 ? len : 0)), 1, len);
      }
      for (let i = 0; i < 9; i++) {
        const k = (p * 4 + i / 9) % 1, s2 = Math.round(1 + (1 - k) * 2);
        c.fillStyle = `rgba(196,178,138,${0.8 * (1 - k)})`;
        c.fillRect(Math.round(fx + bx * (4 + k * 18) + ((i % 3) - 1) * 4), Math.round(fy - 1 + by * k * 12 - k * 5 - (i % 2) * 2), s2, s2);
      }
    }
    put(p < 0.1 ? set.dive : p < 0.78 ? set.slide : set.rise);
    return cv;
  }
  if (p < 0.14) { put(set.dive, -1); return cv; }
  if (p >= 0.8) { put(set.rise); return cv; }
  const u = (p - 0.14) / 0.66, hop = Math.round(Math.sin(u * Math.PI) * 3);
  const cx = RM + foot.x, cy = RM + foot.y - 8 - hop, a = Math.floor(u * 8) / 8 * Math.PI * 2 + 0.6;   // 8 klatek obrotu, bez płynnego rozmycia
  const side = sideways ? sg : 0;
  c.strokeStyle = 'rgba(235,238,255,.55)'; c.lineWidth = 1;       // dwie kreski pędu za kulką
  const bx = sideways ? -sg : 0, by = sideways ? 0 : dir === 'down' ? -1 : 1;
  for (const o2 of [-4, 3]) { c.beginPath(); c.moveTo(cx + bx * 9 + (sideways ? 0 : o2), cy + by * 9 + (sideways ? o2 : 0)); c.lineTo(cx + bx * 15 + (sideways ? 0 : o2), cy + by * 15 + (sideways ? o2 : 0)); c.stroke(); }
  drawBall(c, cx, cy, a, side, dir === 'up', set.tones && set.tones.sig === set.rise.blade ? set.tones : (set.tones = Object.assign(tones(set.rise), { sig: set.rise.blade })));
  return cv;
}
