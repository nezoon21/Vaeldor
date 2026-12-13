// Ult włóczni: skok, rzut z góry, wszyscy wokół, bohater wyrywa włócznię. Dwie koncepcje (?wl=1|2, F10):
// W1 „Grot z Nieba”: pionowy skok, zawis, rzut w dół, lej z odłamkami, wyrwanie. W2 „Rozłam”: skok o tyczce, płyty skalne w pierścieniach, lądowanie na drzewcu.
export const SPEAR_NAMES = { W1: 'GROT Z NIEBA', W2: 'ROZŁAM' };
export const SPEAR_END = { W1: 3.4, W2: 3.6 }, SPEAR_IMPACT = { W1: 1.5, W2: 1.4 };
const N = [0, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0];
// [t, czas gry, zoom, przechył, FOV, patrzenie w górę, pochylenie, orbita, nasycenie, tint r g b a, winieta, aberracja, rozmycie]
export const SPEAR_KF = {
  W1: [N,
    [0.3, 0.25, 0.66, 0, 46, 0.1, 0.65, 0.1, 0.9, 1, 0.85, 0.7, 0.2, 0.3, 0, 0],
    [0.95, 0.15, 0.82, 0.02, 50, 1.1, 0.6, 0.35, 0.85, 1, 0.82, 0.62, 0.25, 0.35, 0, 0.15],
    [1.34, 0.08, 0.8, 0.02, 50, 1.1, 0.6, 0.5, 0.85, 1, 0.82, 0.62, 0.25, 0.4, 0, 0],
    [1.5, 0.3, 0.75, 0, 50, 0.3, 0.8, 0.3, 1, 1, 0.88, 0.75, 0.2, 0.3, 0.3, 0.5],
    [2.0, 0.3, 0.85, 0, 46, 0.02, 1.05, 0.05, 1, 1, 0.94, 0.85, 0.1, 0.15, 0.2, 0.15],
    [2.55, 0.35, 0.6, 0, 44, 0.1, 0.7, -0.3, 0.95, 1, 0.92, 0.8, 0.15, 0.3, 0, 0],
    [2.75, 0.5, 0.7, 0, 46, 0.1, 0.75, -0.25, 1, 1, 0.95, 0.85, 0.1, 0.2, 0.25, 0.2],
    [3.4, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0]],
  W2: [N,
    [0.35, 0.3, 0.72, 0, 42, 0.05, 0.6, -0.55, 0.9, 0.85, 0.9, 1, 0.2, 0.3, 0, 0],
    [1.0, 0.18, 0.88, -0.02, 46, 1.0, 0.65, -0.7, 0.85, 0.85, 0.9, 1, 0.25, 0.35, 0, 0.1],
    [1.28, 0.1, 0.85, 0, 46, 1.0, 0.7, -0.5, 0.85, 0.85, 0.9, 1, 0.25, 0.35, 0, 0],
    [1.4, 0.3, 0.85, 0, 44, 0, 1.25, -0.2, 1, 1, 0.92, 0.82, 0.15, 0.3, 0.3, 0.5],
    [1.9, 0.25, 0.95, 0, 40, 0, 1.45, 0.15, 1, 1, 0.94, 0.86, 0.12, 0.2, 0.15, 0.1],
    [2.35, 0.2, 0.68, 0, 46, 0.7, 0.55, 0.45, 0.95, 1, 0.92, 0.82, 0.2, 0.35, 0, 0],
    [2.8, 0.45, 0.72, 0, 46, 0.1, 0.8, 0.25, 1, 1, 0.95, 0.85, 0.1, 0.2, 0.25, 0.2],
    [3.6, 1, 1, 0, 40, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0]],
};
const rnd = (a, b) => a + Math.random() * (b - a), cl = (v) => Math.max(0, Math.min(1, v)), sm = (v) => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
const FA = { right: 0, down: 90, left: 180, up: 270 };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Włócznia „w świecie” (większa niż w dłoni), grot w stronę kąta ang (ekran: PI/2 = w dół). bury = ile pikseli od grotu schowane w ziemi.
const spearCache = new Map(), L = 58, S = 70;
function spearImg(ang, bury = 0) {
  const a = Math.round(ang / (Math.PI / 24)), key = a + ':' + bury;
  if (spearCache.has(key)) return spearCache.get(key);
  const c = mk(S, S), g = c.getContext('2d'), th = a * Math.PI / 24, dx = Math.cos(th), dy = Math.sin(th);
  const put = (i, o, col) => { g.fillStyle = col; g.fillRect(Math.round(S / 2 + dx * i - dy * o), Math.round(S / 2 + dy * i + dx * o), 1, 1); };
  const tip = L / 2;
  for (let i = -tip; i <= tip - bury; i += 0.5) {
    if (i < tip - 13) { put(i, -2, '#1a100a'); put(i, -1, '#b8894e'); put(i, 0, '#8a5e34'); put(i, 1, '#4a3018'); put(i, 2, '#1a100a'); }
    else { const k = (i - (tip - 13)) / 13, w = Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.85) * 4.4 + 0.5; put(i, -w - 0.8, '#1a1822'); put(i, w + 0.8, '#1a1822'); for (let o = -w; o <= w; o += 0.6) put(i, o, o < -w * 0.45 ? '#f4f6fc' : o < 0.3 ? '#c8ccd8' : o < w * 0.6 ? '#7e8296' : '#2c2a38'); }
  }
  for (let o = -2.5; o <= 2.5; o += 0.5) { put(tip - 14, o, '#d8b060'); put(tip - 15, o * 0.8, '#7a5a28'); }
  for (let i = 0; i < 9; i++) { put(tip - 14 - i * 0.7, 2 + i * 0.35, i % 3 ? '#a02838' : '#5a1420'); put(tip - 14 - i * 0.5, -2 - i * 0.2, '#781c2c'); }
  for (let i = -tip; i < -tip + 3; i++) { put(i, -1, '#c8ccd8'); put(i, 1, '#4a4c5c'); put(i, 0, '#7e8296'); }
  spearCache.set(key, c); return c;
}

// Płyta skalna: poszarpany klin z darnią na wierzchu; h = wysunięcie z ziemi, lean = przechył na zewnątrz
const slabCache = new Map();
function slabImg(seed, h, lean) {
  const key = seed + ':' + h + ':' + lean;
  if (slabCache.has(key)) return slabCache.get(key);
  const W = 30, H = 34, c = mk(W, H), g = c.getContext('2d'), w = 14 + seed * 3, cut = (seed - 1) * 0.35;
  const r = (i) => { const x = Math.sin(seed * 91.7 + i * 12.9) * 43758.5; return x - Math.floor(x); };
  for (let y = 0; y < h; y++) {
    const k = y / h, half = w / 2 * (1 - k * 0.22) + r(y >> 2) * 1.4, cx = W / 2 + lean * k * h * 0.35;
    for (let x = -half; x <= half; x++) {
      const u = x / (half || 1); if (y > h - 1 - Math.max(0, u * cut + Math.abs(cut)) * 7) continue;
      const col = u < -0.35 ? '#9a8a78' : u < 0.25 ? '#6e5e50' : u < 0.7 ? '#4a3c34' : '#2a201c';
      g.fillStyle = r(Math.round(x) * 7 + y * 3) < 0.08 ? '#2a201c' : y > h - 4 ? (u < 0 ? '#6a7a3a' : '#465228') : y < 3 ? '#3a2a1e' : col;
      g.fillRect(Math.round(cx + x), H - 1 - y, 1, 1);
    }
  }
  slabCache.set(key, c); return c;
}

export class SpearUlt {
  constructor(h) { this.h = h; this.clear(); }
  clear() { this.slabs = []; this.spear = null; this.chunks = []; this.landed = 0; }
  start(c) {
    const p = this.h.player, D = c.style === 'W1' ? 52 : 60;
    let d = D; while (d > 12 && this.h.blocked(p.x + c.dx * d, p.y + c.dy * d)) d -= 6;
    this.clear(); c.tx = p.x + c.dx * d; c.ty = p.y + c.dy * d; c.d = d;
    p.facing = Math.abs(c.dx) > Math.abs(c.dy) ? (c.dx < 0 ? 'left' : 'right') : (c.dy < 0 ? 'up' : 'down');
  }
  moveTo(x, y) { const p = this.h.player; this.h.move(x - p.x, y - p.y); }
  burst(x, y, n, sp, up) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(sp * 0.3, sp); this.chunks.push({ x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55, vz: rnd(up * 0.4, up), age: 0, img: slabImg((Math.random() * 3) | 0, 4 + ((Math.random() * 5) | 0), 0) }); } }

  step(c, dt, fx) {
    const h = this.h, p = h.player, t = c.t, one = c.style === 'W1', s = c.fired;
    const fire = (k, at, fn) => { if (!s[k] && t >= at) { s[k] = 1; fn(); } };
    const down = FA[p.facing], side = c.dx < 0 ? -1 : 1, sx = c.ox, sy = c.oy;
    const aimAng = (x, y, z) => Math.atan2((c.ty - y) + z, c.tx - x || 0.01);   // kąt na ekranie od (x, y - z) do celu
    const at = (k, x, y) => this.moveTo(mix(sx, x, k), mix(sy, y, k));
    const pose = (anim, idx, z, hold) => { p.ultPose = { anim, idx, z, hold }; };
    const impact = () => {
      fx.damageAll(120, 5.5, c.tx, c.ty - 8);
      fx.ring(c.tx, c.ty, 320, 'dust'); fx.dust(c.tx, c.ty, one ? 60 : 110, 190);
      for (let i = 0; i < (one ? 13 : 9); i++) fx.crack(c.tx, c.ty, i / (one ? 13 : 9) * 6.283 + rnd(-0.2, 0.2), rnd(40, one ? 84 : 66));
      h.fx.shake(10); h.play('shatter'); h.play('finish');
    };
    const embedded = { x: c.tx, y: c.ty, z: 16, ang: Math.PI / 2 - side * 0.12, bury: 8 };
    fire('lead', 0.05, () => h.play('cue'));
    if (one) {
      fire('jump', 0.3, () => { fx.dust(p.x, p.y, 30, 80); h.play('swing'); h.fx.shake(2); });
      fire('throw', 1.34, () => h.play('swing'));
      fire('boom', 1.5, () => { impact(); this.burst(c.tx, c.ty, 30, 110, 220); });
      fire('land', 1.98, () => { fx.dust(p.x, p.y, 36, 90); h.fx.shake(3); h.play('finish'); });
      fire('yank', 2.62, () => { this.burst(c.tx, c.ty, 14, 70, 150); fx.ring(c.tx, c.ty, 200, 'dust'); fx.dust(c.tx, c.ty, 30, 90); fx.damageAll(55, 1.0, c.tx, c.ty - 8); h.fx.shake(5); h.play('shatter'); });
      const bx = c.tx - c.dx * 11, by = c.ty - c.dy * 11, hx = mix(sx, c.tx, 0.4), hy = mix(sy, c.ty, 0.4);
      if (t < 0.3) { pose('crouch', 0, 0, down); }
      else if (t < 0.95) { const k = sm(cl((t - 0.3) / 0.65)); at(k, hx, hy); pose('jump', k < 0.4 ? 1 : 2, 42 * Math.sin(k * Math.PI / 2), mix(down, down - side * 100, k)); }
      else if (t < 1.34) { const z = 42 + Math.sin((t - 0.95) * 4) * 2; pose('jump', 2, z, aimAng(p.x, p.y, z) * 180 / Math.PI); this.spear = null; }
      else if (t < 1.5) { const k = cl((t - 1.34) / 0.16), z = 42; pose('jump', 3, z, null); this.spear = { x: mix(p.x, embedded.x, k), y: mix(p.y, embedded.y, k), z: mix(z + 18, embedded.z, k), ang: aimAng(p.x, p.y, z), bury: 0 }; }
      else if (t < 1.98) { const k = cl((t - 1.5) / 0.48); this.moveTo(mix(p.x, bx, k * 0.25), mix(p.y, by, k * 0.25)); pose('jump', 3, 42 * (1 - k * k), null); this.spear = embedded; }
      else if (t < 2.62) { this.moveTo(mix(p.x, bx, cl(dt * 9)), mix(p.y, by, cl(dt * 9))); pose('crouch', 0, 0, null); this.spear = { ...embedded, x: embedded.x + (t > 2.3 ? Math.sin(t * 90) * 0.7 : 0) }; }
      else { this.spear = null; pose(t < 2.95 ? 'jump' : 'idle', t < 2.95 ? 1 : 0, t < 2.95 ? 10 * Math.sin(cl((t - 2.62) / 0.33) * Math.PI) : 0, t < 2.95 ? -90 - side * 20 : down); }
    } else {
      const px = sx + c.dx * 16, py = sy + c.dy * 16;                       // miejsce wbicia „tyczki”
      const top = { x: c.tx, y: c.ty, z: 17, ang: Math.PI / 2, bury: 6 };    // włócznia stoi pionowo w celu
      fire('plant', 0.3, () => { fx.dust(px, py, 22, 60); h.fx.shake(2); h.play('swing'); });
      fire('throw', 1.26, () => h.play('swing'));
      fire('boom', 1.4, () => {
        impact(); this.burst(c.tx, c.ty, 14, 90, 180);
        for (const [R, n, d0] of [[26, 7, 0], [52, 10, 0.1], [80, 13, 0.22]]) for (let i = 0; i < n; i++) {
          const a = i / n * 6.283 + rnd(-0.12, 0.12) + R; this.slabs.push({ x: c.tx + Math.cos(a) * R, y: c.ty + Math.sin(a) * R * 0.62, at: 1.4 + d0 + rnd(0, 0.05), H: Math.round(rnd(14, 22) + (R > 40 ? 6 : 0)), seed: i % 3, lean: Math.cos(a) > 0.3 ? 1 : Math.cos(a) < -0.3 ? -1 : 0, a });
        }
      });
      fire('perch', 1.92, () => { h.play('cue'); h.fx.shake(2); });
      fire('yank', 2.72, () => { this.burst(c.tx, c.ty, 10, 60, 140); fx.ring(c.tx, c.ty, 190, 'dust'); fx.dust(c.tx, c.ty, 40, 100); fx.damageAll(80, 1.0, c.tx, c.ty - 8); h.fx.shake(6); h.play('shatter'); });
      const vx = mix(sx, c.tx, 0.6), vy = mix(sy, c.ty, 0.6);
      if (t < 0.3) pose('crouch', 0, 0, down);
      else if (t < 0.7) { const k = sm(cl((t - 0.3) / 0.4)); at(k, px - c.dx * 6, py - c.dy * 6); pose('jump', 1, 30 * k, null); this.spear = { x: px, y: py, z: 18 + k * 4, ang: Math.PI / 2 + side * mix(0.55, -0.15, k), bury: 4 }; }
      else if (t < 1.26) { const k = cl((t - 0.7) / 0.56); at(1, mix(px - c.dx * 6, vx, sm(k)), mix(py - c.dy * 6, vy, sm(k))); const z = 30 + 22 * Math.sin(k * Math.PI / 2); pose('jump', 2, z, k < 0.5 ? mix(90, -90 - side * 50, k * 2) : aimAng(p.x, p.y, z) * 180 / Math.PI); this.spear = null; }
      else if (t < 1.4) { const k = cl((t - 1.26) / 0.14); pose('jump', 3, 52, null); this.spear = { x: mix(p.x, c.tx, k), y: mix(p.y, c.ty, k), z: mix(70, top.z, k), ang: aimAng(p.x, p.y, 52), bury: 0 }; }
      else if (t < 1.92) { const k = cl((t - 1.4) / 0.52); at(1, mix(p.x, c.tx, k), mix(p.y, c.ty, k)); pose('jump', 3, mix(52, 36, k * k), null); this.spear = top; }
      else if (t < 2.4) { pose('crouch', 0, 36 + Math.sin(t * 9) * 0.6, null); this.spear = { ...top, ang: Math.PI / 2 + Math.sin((t - 1.92) * 26) * 0.07 * cl(1 - (t - 1.92) * 2) }; }
      else if (t < 2.72) { const k = cl((t - 2.4) / 0.32); this.moveTo(mix(p.x, c.tx - side * 11, cl(dt * 12)), mix(p.y, c.ty + 1, cl(dt * 12))); pose(k < 0.8 ? 'jump' : 'crouch', k < 0.8 ? 3 : 0, mix(36, 0, k) + 22 * Math.sin(k * Math.PI), null); this.spear = top; }
      else { this.spear = null; pose(t < 3.05 ? 'jump' : 'idle', t < 3.05 ? 1 : 0, t < 3.05 ? 12 * Math.sin(cl((t - 2.72) / 0.33) * Math.PI) : 0, t < 3.05 ? -90 - side * 25 : down); }
    }
  }
  fade(dt) {
    for (const k of this.chunks) { k.age += dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.vz -= 420 * dt; if (k.z < 0) { k.z = 0; k.vz *= -0.3; k.vx *= 0.5; k.vy *= 0.5; } }
    this.chunks = this.chunks.filter((k) => k.age < 1.5);
  }
  sortables(c) {
    const out = [];
    if (c && this.spear) { const s = this.spear; out.push({ footY: Math.round(s.y) + 0.3, footX: Math.round(s.x), id: 3590, x: Math.round(s.x - S / 2), y: Math.round(s.y - s.z - S / 2), img: spearImg(s.ang, s.bury), alpha: 1 }); }
    if (c) this.slabs.forEach((b, i) => {
      const up = cl((c.t - b.at) / 0.12), sink = cl((c.t - (2.75 + (i % 5) * 0.04)) / 0.6), h = Math.round(b.H * up * (1 - sink));
      if (h < 2) return;
      out.push({ footY: Math.round(b.y), footX: Math.round(b.x), id: 3400 + i, x: Math.round(b.x - 15), y: Math.round(b.y - 33), img: slabImg(b.seed, h, b.lean), alpha: 1 });
    });
    this.chunks.forEach((k, i) => out.push({ footY: Math.round(k.y), footX: Math.round(k.x), id: 3200 + i, x: Math.round(k.x - 15), y: Math.round(k.y - k.z - 33), img: k.img, alpha: 1 - cl((k.age - 0.9) / 0.6) }));
    return out;
  }
  drawGround(ctx, c, tt) {
    if (!c) return;
    const dot = (x, y, col, a, s = 1) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
    const p = this.h.player, im = SPEAR_IMPACT[c.style];
    if (p.ultPose && p.ultPose.z > 3) { const k = 1 - Math.min(0.7, p.ultPose.z / 110); ctx.globalAlpha = 0.4 * k; ctx.fillStyle = '#0a0610'; ctx.fillRect(Math.round(p.x - 6 * k), Math.round(p.y - 1), Math.round(12 * k), 2); }
    if (c.t > 0.6 && c.t < im) { const k = cl((c.t - 0.6) / 0.6); for (let i = 0; i < 24; i++) { const th = i / 24 * 6.283 + tt * 0.8, R = 30 - 14 * k; dot(c.tx + Math.cos(th) * R, c.ty + Math.sin(th) * R * 0.5, '#1a120c', 0.7 * k, 2); } }   // cień celu
    if (c.t > im) {                                                   // lej: ciemna misa z jasnym wałem
      const g = cl((c.t - im) / 0.1), a = g * (1 - cl((c.t - SPEAR_END[c.style] + 0.7) / 0.7)), R = (c.style === 'W1' ? 24 : 15) * g;
      for (let y = -R * 0.5; y <= R * 0.5; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y * 2) / R; if (d > 1) continue; dot(c.tx + x, c.ty + y, d > 0.82 ? (y > 0 ? '#b09878' : '#5a4434') : d > 0.55 ? '#3a2a1e' : '#1e140e', a * 0.85); }
    }
    ctx.globalAlpha = 1;
  }
}
