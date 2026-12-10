// Wnętrza 3D (koncepcje na tawernie), za przełącznikiem ?wnetrze=A|B. Bez parametru gra używa
// dawnych wnętrz z renderer3d.js (buildWalls + billboardy mebli).
// Wybory Anthony'ego (10.12.2026): ściany znikają w kole wokół bohatera, ciepła tawerna zmienna
// z porą dnia (w dzień smugi z okien i kurz, nocą ogień), prawdziwe bryły mebli.
//   A „Dębowa sala”: tynk i belki (ściana z grafiki gry), deski podłogi, wiązania stropu, żyrandol,
//     szerokie złote smugi z okien; ściany przed bohaterem rozpuszczają się ditheringiem w kole.
//   B „Kamienne żebra”: ciosany kamień, płyty podłogi, dwa łuki-żebra nad salą, latarnie i zioła
//     na żebrach, okna w głębokich wnękach; ściany przed bohaterem ścinane do przekroju (cokół).
// 1 jednostka = 1 kafelek (16 px), oś X = x mapy, oś Z = y mapy.
import * as THREE from './three.js';

const T = 16;
export function interiorVariant() {
  // Wybór Anthony'ego (10.12.2026): A domyślnie; ?wnetrze=B druga koncepcja, ?wnetrze=0 dawne wnętrza
  const v = (new URLSearchParams(location.search).get('wnetrze') || 'A').toUpperCase();
  return v === 'B' ? 'B' : v === '0' ? null : 'A';
}

// ---------- pomocniki pikseli ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(src, repeat = true) {
  const t = new THREE.Texture(src);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true; return t;
}
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// Bufor pikseli z prostym API
class Pix {
  constructor(w, h, fill = [0, 0, 0]) { this.c = canvas(w, h); this.w = w; this.h = h; this.g = this.c.getContext('2d'); this.d = this.g.createImageData(w, h); this.fill(fill); }
  fill(c) { for (let i = 0; i < this.w * this.h; i++) this.set(i % this.w, (i / this.w) | 0, c); }
  set(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, p = this.d.data; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = a; }
  get(x, y) { const i = (y * this.w + x) * 4, p = this.d.data; return [p[i], p[i + 1], p[i + 2]]; }
  shade(x, y, k) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.set(x, y, this.get(x, y).map((v) => Math.max(0, Math.min(255, Math.round(v * k))))); }
  done() { this.g.putImageData(this.d, 0, 0); return this.c; }
}

// Deski: rzędy po 5 px wzdłuż x, losowe długości, słoje, łączenia, gwoździe
function planks(P, x0, y0, w, h, pal, seed, bw = 5) {
  const r = rng(seed), ramp = pal.map(hex);
  for (let y = y0; y < y0 + h; y += bw) {
    let x = x0 - ((r() * 40) | 0);
    while (x < x0 + w) {
      const len = 20 + ((r() * 40) | 0), base = 1 + ((r() * (ramp.length - 2)) | 0);
      for (let yy = 0; yy < bw; yy++) for (let xx = 0; xx < len; xx++) {
        const px = x + xx, py = y + yy;
        if (px < x0 || px >= x0 + w || py >= y0 + h) continue;
        let c = ramp[base];
        if (yy === bw - 1) c = ramp[0];                       // szczelina
        else if (yy === 0) c = mix(ramp[base], ramp[base + 1], 0.6);   // jasna krawędź
        if (xx === 0) c = ramp[0];                             // łączenie
        if (yy > 0 && yy < bw - 1 && Math.sin((px + seed) * 0.31 + yy * 2.1 + base) > 0.86) c = mix(c, ramp[0], 0.45);   // słoje
        if (r() < 0.04) c = mix(c, ramp[0], 0.3);
        P.set(px, py, c);
      }
      if (len > 10) { P.set(x + 2, y + 2, ramp[0]); P.set(x + len - 3, y + 2, ramp[0]); }   // gwoździe
      if (r() < 0.25) { const kx = x + 6 + ((r() * (len - 12)) | 0); P.set(kx, y + 2, ramp[0]); P.set(kx + 1, y + 2, mix(ramp[0], ramp[base], 0.5)); }   // sęk
      x += len;
    }
  }
}
// Kamienie: rzędy różnej wysokości, fazowane krawędzie, spękania
function stones(P, x0, y0, w, h, pal, seed, opt = {}) {
  const r = rng(seed), ramp = pal.map(hex), mortar = hex(opt.mortar || '#221c18');
  const rowH = opt.rowH || [5, 7], bw = opt.bw || [8, 15];
  let y = y0, row = 0;
  while (y < y0 + h) {
    const rh = rowH[0] + ((r() * (rowH[1] - rowH[0] + 1)) | 0);
    let x = x0 - (row % 2 ? 5 : 0) - ((r() * 4) | 0);
    while (x < x0 + w) {
      const sw = bw[0] + ((r() * (bw[1] - bw[0] + 1)) | 0), base = 1 + ((r() * (ramp.length - 2)) | 0);
      for (let yy = 0; yy < rh; yy++) for (let xx = 0; xx < sw; xx++) {
        const px = x + xx, py = y + yy;
        if (px < x0 || px >= x0 + w || py < y0 || py >= y0 + h) continue;
        let c = ramp[base];
        if (yy === rh - 1 || xx === sw - 1) c = mortar;
        else if (yy === 0 || xx === 0) c = ramp[Math.min(ramp.length - 1, base + 1)];
        else if (yy === rh - 2 || xx === sw - 2) c = mix(ramp[base], ramp[0], 0.5);
        else if (r() < 0.12) c = mix(c, r() < 0.5 ? ramp[0] : ramp[ramp.length - 1], 0.35);
        if (opt.moss && yy === rh - 2 && r() < 0.18) c = mix(c, hex('#4a5a2c'), 0.5);
        P.set(px, py, c);
      }
      if (r() < 0.18 && sw > 8 && rh > 4) {   // pęknięcie
        let cx = x + 3 + ((r() * (sw - 6)) | 0); for (let yy = 1; yy < rh - 2; yy++) { P.set(cx, y + yy, mix(ramp[0], mortar, 0.5)); if (r() < 0.4) cx += r() < 0.5 ? -1 : 1; }
      }
      x += sw;
    }
    y += rh; row++;
  }
}
function noiseFill(P, pal, seed, k = 0.35) {
  const r = rng(seed), ramp = pal.map(hex);
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) P.set(x, y, ramp[Math.min(ramp.length - 1, (r() * ramp.length * k + ramp.length * (1 - k) * 0.5) | 0)]);
}

const OAK = ['#26170e', '#3a2416', '#4d301c', '#5e3b22', '#71492a', '#86593a'];
const OAK_L = ['#3a2416', '#5a3a22', '#6e4a2c', '#835a36', '#996c44', '#ad8052'];
const DARKWOOD = ['#160d08', '#24160d', '#311e12', '#3e2716', '#4b301c'];
const STONE = ['#24201e', '#3b3532', '#4b4540', '#5a534c', '#6a625a', '#7a7268'];
const FLAG = ['#1e1a17', '#3a332d', '#463e36', '#524840', '#5e544a', '#6c6154'];
const HEARTH = ['#1c1a1c', '#33313a', '#454452', '#575866', '#6a6b78', '#7d7e8a'];

function woodTex(seed, pal = OAK_L, vertical = false) {
  const P = new Pix(32, 32); planks(P, 0, 0, 32, 32, pal, seed, 4);
  let c = P.done();
  if (vertical) { const v = canvas(32, 32), g = v.getContext('2d'); g.translate(16, 16); g.rotate(Math.PI / 2); g.drawImage(c, -16, -16); c = v; }
  return tex(c);
}
function stoneTex(seed, pal = STONE, opt) { const P = new Pix(64, 64); stones(P, 0, 0, 64, 64, pal, seed, opt); return tex(P.done()); }
function staveTex(seed) {   // klepki beczki + obręcze
  const P = new Pix(32, 16), r = rng(seed), ramp = OAK_L.map(hex);
  for (let x = 0; x < 32; x++) { const b = 1 + ((x >> 2) % 3) + (r() < 0.3 ? 1 : 0); for (let y = 0; y < 16; y++) P.set(x, y, x % 4 === 0 ? ramp[0] : mix(ramp[b], ramp[b + 1], (y % 5 === 0) ? 0.5 : 0)); }
  for (const hy of [2, 13]) for (let x = 0; x < 32; x++) { P.set(x, hy, hex('#2a2a30')); P.set(x, hy + 1, hex('#45464e')); }
  return tex(P.done());
}
function crateTex(seed) {
  const P = new Pix(16, 16); planks(P, 0, 0, 16, 16, OAK_L, seed, 4);
  const d = hex('#2a1a10'), l = hex('#8a6038');
  for (let i = 0; i < 16; i++) { P.set(i, 0, l); P.set(i, 15, d); P.set(0, i, l); P.set(15, i, d); P.set(i, 1, l); P.set(1, i, l); P.set(14, i, d); P.set(i, 14, d); P.set(i, i, l); if (i < 15) P.set(i + 1, i, d); }
  return tex(P.done(), false);
}
function burlapTex(seed) { const P = new Pix(16, 16); noiseFill(P, ['#5a4a2c', '#6e5c38', '#7e6a42', '#8c784c'], seed, 0.9); for (let y = 0; y < 16; y += 2) for (let x = (y / 2) % 2; x < 16; x += 2) P.shade(x, y, 0.85); return tex(P.done()); }

// UV pudełka w jednostkach kafelka (tekstura 32 px = 2 kafelki, więc /2), żeby gęstość pikseli była równa
function boxGeo(w, h, d, k = 0.5) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] * k, uv.getY(j) * dims[f][1] * k); }
  return g;
}
function cylGeo(rt, rb, h, seg = 10, k = 0.5) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1), uv = g.attributes.uv, c = Math.PI * (rt + rb);
  const side = (seg + 1) * 2, cap = 2 * Math.max(rt, rb) * k;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (i < side ? c * k : cap), uv.getY(i) * (i < side ? h * k : cap));
  return g;
}
const lam = (o) => new THREE.MeshLambertMaterial(o);

// ---------- znikanie ścian w kole wokół bohatera ----------
// Fragment bliżej kamery niż bohater i w kole wokół niego na ekranie: A rozpuszcza się ditheringiem,
// B jest ścinany powyżej cokołu (przekrój). Tylne ściany brył (widać je po ścięciu) mają kolor „wnętrza muru”.
function cutaway(mat, U, mode) {
  mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uHero: U.hero, uR: U.r, uHZ: U.hz, uCap: U.cap, uOn: U.on, uPts: U.pts, uN: U.n });
    sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    // Koło wokół punktu (x, y ekranu w pikselach celu, promień, głębia): bohater + ważne postacie i przedmioty
    const hole = mode === 'A'
      ? `if (rr < 1.0 && n > smoothstep(0.62, 1.0, rr)) discard;`
      : `if (rr < 1.0 && vWY > mix(0.55, 3.4, smoothstep(0.78, 1.0, rr))) discard;`;
    sh.fragmentShader = 'uniform vec2 uHero; uniform float uR, uHZ, uOn, uN; uniform vec4 uPts[16]; uniform vec3 uCap; varying float vWY;\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uOn > 0.5) {
          float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
          if (vViewPosition.z < uHZ - 0.5) { vec2 dd = (gl_FragCoord.xy - uHero) / uR; dd.y *= 0.8; float rr = length(dd); ${hole} }
          for (int i = 0; i < 16; i++) {
            if (float(i) >= uN) break;
            vec4 P = uPts[i];
            if (vViewPosition.z < P.w - 0.4) { vec2 dd = (gl_FragCoord.xy - P.xy) / P.z; dd.y *= 0.85; float rr = length(dd); ${hole} }
          }
        }`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor = vec4(uCap, 1.0);');
  };
  mat.customProgramCacheKey = () => 'cut' + mode;
  return mat;
}

// Podział grafik mebli na bryły: front/top/extra = rzędy pikseli sprite'a [od, do]; depth = głębokość w px
// (domyślnie z podstawy kolizji). Sprite'y bez wpisu stają się „kartą” (warstwy w głąb).
const SPEC = {
  farm_counter: { extra: [0, 17], top: [15, 23], front: [23, 46] },
  forge_counter: { extra: [0, 20], top: [18, 27], front: [27, 48] },
  shop_counter: { extra: [0, 16], top: [14, 22], front: [22, 46] },
  farm_bench: { top: [0, 9], front: [9, 28] },
  grain_bin: { top: [0, 9], front: [9, 30] },
  coal_bin: { top: [0, 8], front: [8, 24] },
  quench_tub: { top: [0, 9], front: [9, 28] },
  chest: { top: [0, 7], front: [7, 18] },
  harvest_crate: { extra: [0, 15], front: [12, 35], sink: 0.35 },
  farm_stove: { extra: [0, 42], top: [38, 44], front: [42, 66], sink: 0.4, extraZ: 0.55 },
  farm_bed: { extra: [0, 12], top: [10, 34], front: [32, 40], depth: 22, extraZ: 0.95, sink: 0.05 },
  ingots: { top: [0, 6], front: [6, 16] },
  pantry: { card: true, layers: 2 }, hearth: { card: true, layers: 4, minD: 1.0, glow: 0.35 },
};

// ---------- główna klasa ----------
export class Interior3D {
  constructor(R, world, variant) {
    this.R = R; this.world = world; this.v = variant; this.scene = R.scene;
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.U = { hero: { value: new THREE.Vector2(-999, -999) }, r: { value: 100 }, hz: { value: 0 }, cap: { value: new THREE.Color(0x0d0a0a) }, on: { value: 1 }, pts: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, n: { value: 0 } };
    this.H = 3;                          // wysokość ścian (grafika ściany gry ma 48 px = 3 kafelki)
    this.lights = []; this.flames = []; this.owned = new Set(); this.anim = []; this.selfLit = new Set(); this.sprAnim = [];
    this.wallObj = world.objects.find((o) => o.def.kind === 'wall');
    this.backZ = this.wallObj ? this.wallObj.y / T : 3;
    // Wymiary sali: pierwsza/ostatnia kolumna i ostatni rząd podłogi
    let fx0 = 1e9, fx1 = 0, fz1 = 0;
    for (let y = 0; y < world.h; y++) for (let x = 0; x < world.w; x++) if (world.kindAt(x, y) !== 'wall') { fx0 = Math.min(fx0, x); fx1 = Math.max(fx1, x + 1); fz1 = Math.max(fz1, y + 1); }
    this.rx0 = fx0; this.rx1 = fx1; this.rz1 = fz1; this.cx = (fx0 + fx1) / 2;
    // Kamienna podłoga i mury w kuźni, strażnicy i piwnicy, reszta drewniana
    this.stoneFloor = /^(forge|guard|fence_cellar)/.test(world.id || '');
    // Grafika tylnej ściany: lewa krawędź w pikselach świata, okna (światła o dużym promieniu) i świece
    if (this.wallObj) {
      const d = this.wallObj.def; this.wallLeft = this.wallObj.x - d.foot.x; this.wallW = d.w;
      this.winPx = (d.lights || []).filter((l) => l[2] >= 40).map((l) => [l[0] - 9, l[0] + 9]);
      this.sconcePx = (d.lights || []).filter((l) => l[2] < 40).map((l) => [l[0], l[1]]);
    } else { this.winPx = []; this.sconcePx = []; }
    this.mats();
    this.floor();
    this.walls();
    for (const o of world.objects) this.prop(o);
    // Światła pozostałych obiektów (piece, kandelabry, pochodnie): najsilniejsze jako światła punktowe
    const ls = [];
    for (const o of world.objects) if (!this.selfLit.has(o)) for (const l of o.lights || []) ls.push({ o, l });
    ls.sort((a, b) => (b.l.strength * b.l.r) - (a.l.strength * a.l.r));
    for (const { o, l } of ls.slice(0, 8)) {
      const fire = /stove|hearth|forge|candel|torch|brazier/.test(o.def.name || '') || o.def.kind === 'fireplace';
      this.light(l.x / T, THREE.MathUtils.clamp((o.y - l.y) / T, 0.4, 2.4), o.y / T + 0.25, fire ? 0xff9a4a : 0xffb868, Math.min(1.4, l.strength) * (fire ? 5 : 3), Math.max(3, l.r / T * 1.8), null, false);
    }
    if (variant === 'A') this.timber(); else this.ribs();
    this.windows();
    this.particles();
  }
  owns(o) { return this.owned.has(o); }

  mats() {
    const B = this.v === 'B';
    this.M = {
      wood: lam({ map: woodTex(11) }), woodV: lam({ map: woodTex(12, OAK_L, true) }), dark: lam({ map: woodTex(13, DARKWOOD) }),
      beam: cutaway(lam({ map: woodTex(14, DARKWOOD, false) }), this.U, this.v),
      stone: lam({ map: stoneTex(21, B ? STONE : HEARTH, { rowH: [4, 6], bw: [6, 12] }) }),
      rib: cutaway(lam({ map: stoneTex(22, ['#3b3532', '#5a534c', '#6a625a', '#7a7268', '#8a8276', '#9a9284'], { rowH: [3, 4], bw: [5, 8] }), emissive: 0x16110d }), this.U, this.v),
      iron: lam({ color: 0x24232a }), brass: lam({ color: 0x8a6a2a, emissive: 0x1a1000 }),
      stave: lam({ map: staveTex(31) }), crate: lam({ map: crateTex(32) }), burlap: lam({ map: burlapTex(33) }),
      wax: lam({ color: 0xe8dcc0, emissive: 0x2a1c08 }), flame: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
      glassG: lam({ color: 0x2f5a3a, emissive: 0x081a0c }), glassB: lam({ color: 0x5a2a18, emissive: 0x140602 }), glassR: lam({ color: 0x6a1c24, emissive: 0x180408 }),
      pewter: lam({ color: 0x8a8a92 }), herb: lam({ color: 0x5a6a30 }), herb2: lam({ color: 0x7a5a2a }),
    };
  }

  // Podłoga: deski (A) albo płyty (B), plus dywan i wycieraczka z gry
  floor() {
    const W = this.world.w, H = this.world.h, P = new Pix(W * T, H * T);
    if (this.v === 'A' && !this.stoneFloor) planks(P, 0, 0, W * T, H * T, OAK, 5, 5);
    else stones(P, 0, 0, W * T, H * T, FLAG, 6, { rowH: [9, 14], bw: [10, 20], mortar: '#15110e', moss: true });
    // ciemniejsze pasy pod ścianami (brud, kurz w kątach)
    for (let y = 0; y < H * T; y++) for (let x = 0; x < W * T; x++) {
      const tx = x / T, ty = y / T;
      const dw = Math.min(tx - this.rx0, this.rx1 - tx, ty - this.backZ);
      if (dw < 0.7) P.shade(x, y, 0.72 + 0.28 * Math.max(0, dw) / 0.7);
    }
    const c = P.done(), g = c.getContext('2d');
    for (const o of this.world.decor || []) { const p = o.drawPos(); g.drawImage(o.def.frames[0], p.x, p.y); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lam({ map: tex(c, false) }));
    m.rotation.x = -Math.PI / 2; m.position.set(W / 2, 0, H / 2); m.receiveShadow = true;
    this.root.add(m);
  }

  // Mury: bryły z kafelków „wall”, wszystkie na pełną wysokość; tylna ściana od sali z grafiką gry (A)
  walls() {
    const w = this.world, W = w.w, Hm = w.h, H = this.H, A = this.v === 'A';
    const isWall = (x, y) => x < 0 || y < 0 || x >= W || y >= Hm || w.kindAt(x, y) === 'wall';
    let lastFloor = 0;
    for (let y = 0; y < Hm; y++) for (let x = 0; x < W; x++) if (!isWall(x, y)) lastFloor = Math.max(lastFloor, y);
    const groups = [[], [], [], []];    // 0 tylna od sali, 1 boki od sali, 2 zewnętrzne, 3 wierzch
    const uvs = [[], [], [], []];
    const quad = (gi, a, b, c, d, u0, u1, v0, v1) => {
      groups[gi].push(...a, ...b, ...c, ...a, ...c, ...d);
      uvs[gi].push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    };
    const bz = this.backZ;
    // Mur od kamery (pod ostatnim rzędem podłogi) w płytkich salach niższy, żeby nie zasłaniał mebli
    const depth = lastFloor + 1 - bz, Hf = this.Hf = THREE.MathUtils.clamp(depth * 0.38, 1.4, H);
    const hOf = (x, y) => (x < 0 || y < 0 || x >= W || y >= Hm ? 0 : !isWall(x, y) ? 0 : y > lastFloor ? Hf : H);
    const uB = (x) => (x * T - (this.wallLeft ?? T)) / (this.wallW || 256);
    for (let y = 0; y < Hm; y++) for (let x = 0; x < W; x++) {
      const h = hOf(x, y); if (!h) continue;
      quad(3, [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y], 0, 1, 0, 1);
      const faces = [
        [0, 1, [x, y + 1], [x + 1, y + 1]],     // południe
        [0, -1, [x + 1, y], [x, y]],            // północ
        [1, 0, [x + 1, y + 1], [x + 1, y]],     // wschód
        [-1, 0, [x, y], [x, y + 1]],            // zachód
      ];
      for (const [dx, dy, p0, p1] of faces) {
        const nx = x + dx, ny = y + dy, nh = hOf(nx, ny);
        if (nh >= h) continue;
        const floorN = nx >= 0 && ny >= 0 && nx < W && ny < Hm && !isWall(nx, ny);
        const gi = floorN ? (dy === 1 && Math.abs(y + 1 - bz) < 0.01 ? 0 : 1) : 2;
        const [u0, u1] = gi === 0 ? [uB(x), uB(x + 1)] : gi === 1 ? [0, 1] : dx ? [y / 2, (y + 1) / 2] : [x / 2, (x + 1) / 2];
        const [v0, v1] = gi === 2 ? [nh / 2, h / 2] : [nh / H, h / H];
        quad(gi, [p0[0], nh, p0[1]], [p1[0], nh, p1[1]], [p1[0], h, p1[1]], [p0[0], h, p0[1]], u0, u1, v0, v1);
      }
    }
    const pos = [], uv = [];
    const g = new THREE.BufferGeometry();
    let start = 0;
    groups.forEach((arr, i) => { pos.push(...arr); uv.push(...uvs[i]); g.addGroup(start, arr.length / 3, i); start += arr.length / 3; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    // Materiały
    const wo = this.wallObj;
    let back, side;
    if (wo && this.v === 'A') {
      // Tylna ściana = grafika ściany gry; okna i płomienie świec świecą z maski
      const img = wo.def.frames[0];
      this.backTex = tex(img, false);
      this.glassMask = this.maskOf(img);
      back = cutaway(lam({ map: this.backTex, emissiveMap: tex(this.glassMask.c, false), emissive: 0xffffff }), this.U, this.v);
      this.backMat = back;
      // Boki: pas tynku z prawego końca grafiki (tynk + boazeria), powtarzany co kafelek
      const sc = canvas(T, img.height); sc.getContext('2d').drawImage(img, img.width - 30, 0, T, img.height, 0, 0, T, img.height);
      const st = tex(sc); side = cutaway(lam({ map: st }), this.U, this.v);
      // u boków liczone 0..1 na kafelek, v 0..1 na wysokość → zgadza się z wycinkiem
    } else {
      const P = new Pix(64, 48);
      if (A && !this.stoneFloor) {   // sala bez grafiki ściany: tynk nad boazerią, słupy co 4 kafelki
        noiseFill(P, ['#8a7658', '#968262', '#a08c6a', '#a89474'], 41, 0.6);
        planks(P, 0, 30, 64, 18, OAK, 42, 6);
        for (let y = 0; y < 48; y++) for (let x = 0; x < 4; x++) P.set(x, y, hex(x === 0 ? '#4b301c' : '#33200f'));
        for (let x = 0; x < 64; x++) { P.set(x, 29, hex('#2a1a10')); P.set(x, 30, hex('#6e4729')); P.set(x, 0, hex('#33200f')); P.set(x, 1, hex('#4b301c')); }
      } else stones(P, 0, 0, 64, 48, STONE, 41, { rowH: [5, 7], bw: [9, 16], mortar: '#1a1512', moss: true });
      // jaśniejszy cokół i ciemny pas pod stropem
      if (!A || this.stoneFloor) for (let x = 0; x < 64; x++) for (let y = 0; y < 48; y++) { if (y < 4) P.shade(x, y, 0.6 + y * 0.1); if (y > 41) P.shade(x, y, 0.85); }
      const c = P.done();
      const tb = tex(c); tb.repeat.set(4, 1);   // tylna: u 0..1 na całą szerokość (16 kafelków), 64 px = 4 kafelki
      back = cutaway(lam({ map: tb }), this.U, this.v);
      side = cutaway(lam({ map: tex(c) }), this.U, this.v);
      side.map.repeat.set(0.25, 1);
    }
    const outer = cutaway(lam({ map: A && !this.stoneFloor ? this.halfTimber() : stoneTex(43, STONE, { moss: true }), emissive: 0x140e0a }), this.U, this.v);
    const top = cutaway(lam({ map: A && !this.stoneFloor ? woodTex(44, OAK) : stoneTex(45, STONE), emissive: 0x100b08 }), this.U, this.v);
    const mesh = new THREE.Mesh(g, [back, side, outer, top]);
    mesh.castShadow = mesh.receiveShadow = true;
    this.root.add(mesh);
    this.cutMats = [back, side, outer, top];
    // Drzwi w murze od kamery: nadproże i ościeżnice
    const door = this.world.exits && this.world.exits[0];
    if (door && this.Hf > 2.4) {
      const rr = door.rect, [dx, dw] = Array.isArray(rr) ? [rr[0], rr[2]] : [rr.x, rr.w], x0 = dx / T, x1 = (dx + dw) / T, zf = lastFloor + 1;
      const mat = A ? this.M.beam : this.M.rib;
      const lint = new THREE.Mesh(boxGeo(x1 - x0 + 0.5, this.Hf - 2.3, 1.1), mat); lint.position.set((x0 + x1) / 2, 2.3 + (this.Hf - 2.3) / 2, zf + 0.5); lint.castShadow = true; this.root.add(lint);
      for (const x of [x0 - 0.12, x1 + 0.12]) { const p = new THREE.Mesh(boxGeo(0.24, 2.3, 1.1), mat); p.position.set(x, 1.15, zf + 0.5); this.root.add(p); }
    }
  }

  // Zewnętrzna strona muru w A: mur pruski (tynk w ramie z belek, zastrzały), 64×48 px = 4×3 kafelki
  halfTimber() {
    const P = new Pix(64, 48), r = rng(3);
    noiseFill(P, ['#8a7658', '#968262', '#a08c6a', '#a89474'], 4, 0.6);
    for (let i = 0; i < 260; i++) P.shade((r() * 64) | 0, (r() * 48) | 0, 0.88);
    const beam = (x0, y0, x1, y1, t) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let k = 0; k < t; k++) { const hz = Math.abs(y1 - y0) < Math.abs(x1 - x0); P.set(hz ? x : x + k, hz ? y + k : y, hex(k === 0 ? '#4b301c' : k === t - 1 ? '#1e120a' : '#33200f')); } } };
    beam(0, 0, 63, 0, 3); beam(0, 22, 63, 22, 3); beam(0, 45, 63, 45, 3);
    beam(0, 0, 0, 47, 4); beam(31, 0, 31, 47, 4);
    beam(4, 44, 28, 24, 3); beam(36, 24, 60, 44, 3);
    return tex(P.done());
  }

  // Maska świecenia tylnej ściany: szyby (niebieskie piksele) i płomienie świec; jasność szyb zależy od pory
  maskOf(img) {
    const c = canvas(img.width, img.height), g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const src = g.getImageData(0, 0, c.width, c.height);
    const glass = [], flame = [];
    for (let i = 0; i < src.data.length; i += 4) {
      const [r, gg, b, a] = [src.data[i], src.data[i + 1], src.data[i + 2], src.data[i + 3]];
      if (a < 10) continue;
      if (b > r + 25 && b > 80) glass.push(i);
      else if (r > 200 && gg > 150 && b < 140) flame.push(i);
    }
    return { c, g, src, glass, flame, key: null };
  }
  paintMask(day, sky) {
    const M = this.glassMask, key = Math.round(day * 8) + ':' + sky.map((v) => Math.round(v * 8)).join();
    if (!M || M.key === key) return;
    M.key = key;
    const d = M.g.createImageData(M.c.width, M.c.height), p = d.data, s = M.src.data;
    for (const i of M.glass) { const k = 0.25 + 0.75 * day; p[i] = s[i] * k * sky[0]; p[i + 1] = s[i + 1] * k * sky[1]; p[i + 2] = s[i + 2] * k * sky[2]; p[i + 3] = 255; }
    for (const i of M.flame) { p[i] = 255; p[i + 1] = 190; p[i + 2] = 90; p[i + 3] = 255; }
    for (let i = 3; i < p.length; i += 4) p[i] = 255;
    M.g.putImageData(d, 0, 0);
    this.backMat.emissiveMap.needsUpdate = true;
  }

  add(geo, mat, x, y, z, parent = this.root, shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  candle(x, y, z, parent, light = 0.7, h = 0.16) {
    this.add(cylGeo(0.035, 0.04, h, 6), this.M.wax, x, y + h / 2, z, parent, false);
    const f = this.add(new THREE.BoxGeometry(0.035, 0.07, 0.035), this.M.flame, x, y + h + 0.04, z, parent, false);
    this.flames.push(f);
    if (light) this.light(x, y + h + 0.15, z, 0xffb060, light, 3.2, parent);
  }
  light(x, y, z, color, s, dist, parent, shadow = false) {
    const l = new THREE.PointLight(color, 0, dist, 2); l.position.set(x, y, z);
    if (shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(256); l.shadow.bias = -0.004; l.shadow.radius = 2; }
    (parent || this.root).add(l); l.userData = { s, ph: Math.random() * 10 }; this.lights.push(l); return l;
  }

  // ---------- meble ----------
  prop(o) {
    const d = o.def, n = d.name || '', b = d.base;
    const cx = b ? (o.x + b.x + b.w / 2) / T : o.x / T, cz = b ? (o.y + b.y + b.h / 2) / T : o.y / T;
    const bw = b ? b.w / T : 1, bd = b ? b.h / T : 1;
    const G = new THREE.Group(); G.position.set(cx, 0, cz);
    const M = this.M;
    let ok = true;
    if (d.kind === 'wall') { /* ściana budowana w walls() */ }
    else if (n === 'bar_counter') {
      this.add(boxGeo(bw, 1.0, bd * 0.8), M.woodV, 0, 0.5, 0.05, G);
      this.add(boxGeo(bw + 0.2, 0.1, bd + 0.25), M.wood, 0, 1.05, 0.02, G);
      this.add(boxGeo(bw - 0.2, 0.08, 0.1), M.dark, 0, 0.14, bd / 2 + 0.06, G);      // listwa na stopy
      for (let i = 0; i < 4; i++) this.add(boxGeo(0.12, 0.95, 0.06), M.dark, -bw / 2 + 0.3 + i * (bw - 0.6) / 3, 0.5, bd * 0.4 + 0.06, G);   // pilastry
      const r = rng(7);
      for (let i = 0; i < 5; i++) {   // kufle, butelki, świece
        const x = -bw / 2 + 0.5 + i * (bw - 1) / 4;
        if (i % 2 === 0) { this.add(cylGeo(0.09, 0.08, 0.17, 8), M.wood, x + 0.15, 1.19, 0.1, G); this.add(cylGeo(0.095, 0.095, 0.03, 8), M.iron, x + 0.15, 1.23, 0.1, G, false); }
        else { const gm = [M.glassG, M.glassB, M.glassR][(r() * 3) | 0]; this.add(cylGeo(0.05, 0.06, 0.22, 6), gm, x, 1.21, -0.15, G); this.add(cylGeo(0.02, 0.03, 0.1, 5), gm, x, 1.37, -0.15, G, false); }
      }
      this.candle(-bw / 2 + 0.3, 1.1, -0.1, G, 0.6); this.candle(bw / 2 - 0.3, 1.1, -0.1, G, 0.6);
    } else if (n === 'table0' || n === 'table1') {
      this.add(cylGeo(0.8, 0.8, 0.08, 12), M.wood, 0, 0.74, 0, G);
      this.add(cylGeo(0.82, 0.78, 0.05, 12), M.dark, 0, 0.68, 0, G);
      this.add(cylGeo(0.09, 0.12, 0.66, 6), M.dark, 0, 0.35, 0, G);
      this.add(boxGeo(1.1, 0.07, 0.14), M.dark, 0, 0.04, 0, G); this.add(boxGeo(0.14, 0.07, 1.1), M.dark, 0, 0.04, 0, G);
      const L = (d.lights && d.lights[0]) || [16, 2];
      const lx = (L[0] - d.foot.x - (b.x + b.w / 2)) / T;
      this.candle(lx, 0.78, -0.1, G, 0.9);
      this.add(cylGeo(0.07, 0.06, 0.14, 7), M.pewter, lx + 0.35, 0.85, 0.15, G);
      this.add(cylGeo(0.16, 0.13, 0.03, 10), M.pewter, lx - 0.3, 0.795, 0.2, G);
    } else if (n === 'stool') {
      this.add(cylGeo(0.24, 0.24, 0.07, 8), M.wood, 0, 0.46, 0, G);
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; const l = this.add(boxGeo(0.05, 0.44, 0.05), M.dark, Math.cos(a) * 0.15, 0.22, Math.sin(a) * 0.15, G); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
    } else if (n === 'bench') {
      this.add(boxGeo(bw + 0.1, 0.08, 0.4), M.wood, 0, 0.44, 0, G);
      for (const s of [-1, 1]) this.add(boxGeo(0.08, 0.42, 0.34), M.dark, s * (bw / 2 - 0.25), 0.21, 0, G);
      this.add(boxGeo(bw - 0.5, 0.06, 0.06), M.dark, 0, 0.15, 0, G);
    } else if (n === 'barrel') { this.barrel(G, 0, 0, 0, false); }
    else if (n === 'barrel_stack') {
      this.barrel(G, -0.4, 0.38, 0, true); this.barrel(G, 0.4, 0.38, 0, true); this.barrel(G, 0, 1.03, 0, true);
      for (const s of [-1, 1]) this.add(boxGeo(0.12, 0.1, 0.5), M.dark, s * 0.75, 0.05, 0, G);
    } else if (n === 'keg_rack') {
      for (const s of [-1, 1]) this.add(boxGeo(0.12, 1.0, bd + 0.2), M.dark, s * (bw / 2 - 0.06), 0.5, 0, G);
      for (const y of [0.25, 0.95]) this.add(boxGeo(bw, 0.08, 0.1), M.dark, 0, y, bd / 2 + 0.05, G);
      for (let i = 0; i < 3; i++) { const x = -bw / 2 + 0.5 + i * (bw - 1) / 2; this.barrel(G, x, 0.62, 0, true, 0.32); this.add(boxGeo(0.06, 0.12, 0.1), M.brass, x, 0.5, 0.62, G); }
    } else if (n === 'crate') {
      this.add(boxGeo(0.85, 0.85, 0.8, 1), M.crate, 0, 0.425, 0, G);
    } else if (n === 'sack') {
      const s = this.add(new THREE.SphereGeometry(0.36, 7, 5), M.burlap, 0, 0.32, 0, G); s.scale.set(1, 0.95, 0.85);
      this.add(new THREE.ConeGeometry(0.12, 0.22, 6), M.burlap, 0, 0.72, 0, G);
      this.add(cylGeo(0.07, 0.07, 0.05, 6), M.dark, 0, 0.64, 0, G);
    } else if (d.kind === 'fireplace') { this.fireplace(G, o, bw, bd); }
    else if (d.kind === 'stairs') { this.stairs(G, o); }
    else if (SPEC[n] || this.cardable(o)) this.spriteProp(G, o, SPEC[n] || { card: true });
    else ok = false;
    if (!ok) return;
    if (G.userData.selfLit !== false && (d.kind === 'wall' || d.kind === 'fireplace' || /^(table0|table1|bar_counter)$/.test(n))) this.selfLit.add(o);
    this.owned.add(o);
    this.root.add(G);
  }
  // Meble z grafik gry „ubrane” na bryły: przód = dolne rzędy sprite'a, wierzch = rzędy blatu leżące poziomo,
  // rzeczy stojące na blacie = wycinek górnych rzędów stojący na wierzchu. Reszta jako „karta”: 3 warstwy
  // sprite'a rozłożone w głąb (grubość z sylwetki), ciemniejsze z tyłu. Klatki animacji podmieniane w update().
  cardable(o) {
    const d = o.def, n = d.name || '';
    if (d.flat || !d.frames || !d.base) return false;
    if (/sleep|^door_|^dog|^cat/.test(n)) return false;     // zwierzęta i drzwi zostają billboardami
    return true;
  }
  cropSet(o, y0, y1, glow) {
    return o.def.frames.map((img) => {
      const c = canvas(img.width, y1 - y0); const g = c.getContext('2d'); g.drawImage(img, 0, y0, img.width, y1 - y0, 0, 0, img.width, y1 - y0);
      let emis = null;
      if (glow) {   // piksele ognia i świec świecą
        const e = canvas(c.width, c.height), eg = e.getContext('2d'), id = g.getImageData(0, 0, c.width, c.height), p = id.data;
        let any = false;
        for (let i = 0; i < p.length; i += 4) { const hot = p[i + 3] > 0 && p[i] > 200 && p[i + 1] > 80 && p[i + 2] < 110 && p[i] - p[i + 2] > 110; if (!hot) { p[i] = p[i + 1] = p[i + 2] = 0; } else any = true; p[i + 3] = 255; }
        eg.putImageData(id, 0, 0); if (any) emis = tex(e, false);
      }
      return { map: tex(c, false), emis, w: c.width, h: c.height };
    });
  }
  sprMat(o, set, opt = {}) {
    const m = lam({ map: set[0].map, alphaTest: 0.5, side: THREE.DoubleSide, color: opt.color ?? 0xffffff });
    if (set[0].emis) { m.emissiveMap = set[0].emis; m.emissive.set(0xffb060); m.emissiveIntensity = 0.85; }
    if (set.length > 1) { let a = this.sprAnim.find((x) => x.o === o); if (!a) { a = { o, k: 0, mats: [] }; this.sprAnim.push(a); } a.mats.push([m, set]); }
    return m;
  }
  spriteProp(G, o, sp) {
    const d = o.def, b = d.base, W = d.w / T;
    const glow = /stove|hearth|candel|torch|brazier|lamp|lantern/.test(d.name || '') || !!(d.lights && d.lights.length);
    const D = Math.max(sp.minD ?? 0.3, (sp.depth ?? b.h) / T);
    // środek sprite'a względem stóp, front bryły na linii stóp (dół podstawy)
    G.position.set((o.x - d.foot.x + d.w / 2) / T, 0, (o.y + b.y + b.h) / T);
    const lift = Math.max(0, d.h - d.foot.y) / T;      // sprite kończy się nad stopami (np. ława ze stopami niżej)
    if (sp.card) {
      const set = this.cropSet(o, 0, d.h, glow);
      const L = sp.layers ?? 3;
      for (let i = 0; i < L; i++) {
        const k = L === 1 ? 0 : i / (L - 1);
        const m = this.sprMat(o, set, { color: new THREE.Color().setScalar(1 - k * 0.45) });
        if (i) { m.emissiveMap = null; m.emissive.set(0); }    // świeci tylko przednia warstwa
        else if (sp.glow != null) m.emissiveIntensity = sp.glow;
        const pl = this.add(new THREE.PlaneGeometry(W, d.h / T), m, 0, d.h / T / 2 - lift, -D / 2 - k * D * 0.6 + D / 2 - 0.02, G, true);
        if (i) pl.renderOrder = -i;
      }
      return;
    }
    const [f0, f1] = sp.front, fh = (f1 - f0) / T;
    const fset = this.cropSet(o, f0, f1, glow);
    // bryła: przód z grafiki, boki i tył z ciemniejszej kolumny przodu
    const col = canvas(2, f1 - f0); col.getContext('2d').drawImage(d.frames[0], Math.floor(d.w / 2), f0, 2, f1 - f0, 0, 0, 2, f1 - f0);
    const sideM = lam({ map: tex(col, false), color: 0x9a8a80 });
    const front = this.sprMat(o, fset);
    const topSet = sp.top ? this.cropSet(o, sp.top[0], sp.top[1], glow) : null;
    const inW = W * (sp.inset ?? 0.94);
    this.add(new THREE.BoxGeometry(inW, fh, D - 0.04), [sideM, sideM, sideM, sideM, sideM, sideM], 0, fh / 2 - lift, -D / 2, G, true);
    this.add(new THREE.PlaneGeometry(W, fh), front, 0, fh / 2 - lift, 0.005, G, true);
    if (topSet) {
      const top = this.add(new THREE.PlaneGeometry(W, D), this.sprMat(o, topSet), 0, fh - lift + 0.004, -D / 2, G, false);
      top.rotation.x = -Math.PI / 2;
    }
    if (sp.extra) {   // rzeczy na blacie: pionowa karta na środku głębokości
      const [e0, e1] = sp.extra, eh = (e1 - e0) / T;
      const eset = this.cropSet(o, e0, e1, glow);
      this.add(new THREE.PlaneGeometry(W, eh), this.sprMat(o, eset), 0, fh - lift + eh / 2 - (sp.sink ?? 0.06), -D * (sp.extraZ ?? 0.5), G, true);
    }
  }

  barrel(G, x, y, z, lying, R = 0.38) {
    const H = lying ? 0.9 : 1.05, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(R * (0.84 + 0.16 * Math.sin(Math.PI * t)), t * H - H / 2)); }
    const geo = new THREE.LatheGeometry(pts, 10), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
    const B = new THREE.Group(); B.position.set(x, lying ? y : H / 2, z);
    if (lying) B.rotation.x = Math.PI / 2;
    this.add(geo, this.M.stave, 0, 0, 0, B);
    for (const s of [-1, 1]) { const c = this.add(new THREE.CircleGeometry(R * 0.84, 10), this.M.wood, 0, s * H / 2, 0, B, false); c.rotation.x = -s * Math.PI / 2; }
    if (lying) { const tap = this.add(boxGeo(0.06, 0.06, 0.14), this.M.brass, 0, H / 2 + 0.05, -0.12, B, false); tap.rotation.x = Math.PI / 2; }
    G.add(B);
  }
  fireplace(G, o, bw, bd) {
    const M = this.M, H = this.H, B = this.v === 'B';
    G.position.z = this.backZ + bd / 2 + 0.05;
    const w = bw + 0.3, d = bd + 0.3;
    this.add(boxGeo(w + 0.4, 0.14, d + 0.35), M.stone, 0, 0.07, 0.15, G);              // palenisko
    for (const s of [-1, 1]) this.add(boxGeo(0.62, 1.5, d), M.stone, s * (w / 2 - 0.31), 0.75, 0, G);
    this.add(boxGeo(w, 0.42, d), M.stone, 0, 1.71, 0, G);
    this.add(boxGeo(w - 1.2, 1.5, 0.12), lam({ color: 0x0e0b0a }), 0, 0.75, -d / 2 + 0.08, G, false);   // tył paleniska
    this.add(boxGeo(w + 0.35, 0.12, d + 0.22), M.dark, 0, 1.98, 0.08, G);              // półka kominka
    if (B) {   // kaptur: zwężający się do komina
      const hood = this.add(new THREE.CylinderGeometry(0.85, w * 0.62, 0.9, 4, 1), M.stone, 0, 2.5, -0.05, G); hood.rotation.y = Math.PI / 4; hood.scale.z = 0.55;
    } else this.add(boxGeo(w - 0.8, H - 2.04, d - 0.3), M.stone, 0, 2.04 + (H - 2.04) / 2, -0.15, G);
    // na półce: dzbanek, świeca, czaszka/trofeum zastąpione podkową
    this.add(cylGeo(0.08, 0.1, 0.2, 7), M.pewter, -0.7, 2.14, 0.1, G); this.candle(0.75, 2.04, 0.1, G, 0);
    // polana
    for (const [x, a] of [[-0.25, 0.3], [0.25, -0.25]]) { const l = this.add(cylGeo(0.09, 0.09, 0.9, 6), M.dark, x, 0.22, 0, G); l.rotation.z = Math.PI / 2; l.rotation.y = a; }
    // płomień: klatki ognia z grafiki gry jako świecący billboard w palenisku
    const fr = o.def.frames.map((img) => { const c = canvas(30, 22); c.getContext('2d').drawImage(img, 9, 28, 30, 22, 0, 0, 30, 22); return tex(c, false); });
    const fm = new THREE.MeshBasicMaterial({ map: fr[0], transparent: true, alphaTest: 0.3, color: 0xffffff });
    const f = this.add(new THREE.PlaneGeometry(30 / T, 22 / T), fm, 0, 0.15 + 11 / T, 0.05, G, false);
    this.fire = { mesh: f, mat: fm, frames: fr, o };
    const wp = new THREE.Vector3(); G.updateMatrixWorld();
    this.fireLight = this.light(0, 0.9, d / 2 + 0.6, 0xff8a3a, 9, 11, G, true);
    this.fireLight2 = this.light(0, 0.4, d / 2 + 0.2, 0xff6020, 3, 4, G);
    this.firePos = new THREE.Vector3(G.position.x, 0.4, G.position.z + 0.2);
  }
  stairs(G, o) {
    const M = this.M, b = o.def.base;
    G.position.set((o.x + b.x + b.w / 2) / T - 0.3, 0, 0);
    const z0 = (o.y) / T, n = 7, run = 0.46, rise = 0.34, w = 1.5;
    for (let i = 0; i < n; i++) {
      this.add(boxGeo(w, 0.08, run + 0.06), M.wood, 0, (i + 1) * rise - 0.04, z0 - (i + 0.5) * run, G);
      this.add(boxGeo(w - 0.04, rise, 0.04), M.dark, 0, (i + 0.5) * rise, z0 - i * run - 0.02, G);
    }
    const top = n * rise, len = Math.hypot(n * run, top);
    const s = this.add(boxGeo(0.12, 0.3, len + 0.4), M.dark, w / 2 + 0.06, top / 2, z0 - n * run / 2, G); s.rotation.x = Math.atan2(top, n * run);
    for (let i = 0; i <= n; i += 2) this.add(boxGeo(0.07, 0.9, 0.07), M.dark, w / 2 + 0.06, i * rise + 0.45, z0 - i * run - 0.1, G);
    const rail = this.add(boxGeo(0.1, 0.08, len + 0.3), M.wood, w / 2 + 0.06, top / 2 + 0.92, z0 - n * run / 2, G); rail.rotation.x = Math.atan2(top, n * run);
    this.add(boxGeo(w + 0.2, 0.12, 1.1), M.wood, 0, top, z0 - n * run - 0.5, G);      // podest
    this.add(boxGeo(0.12, top, 0.12), M.dark, w / 2, top / 2, z0 - n * run - 1.0, G);
  }

  // ---------- architektura koncepcji ----------
  timber() {   // A: słupy na ścianach, wiązania stropu, płatew, zastrzały, żyrandol
    const M = this.M, H = this.H, z0 = this.backZ, z1 = this.rz1, x0 = this.rx0, x1 = this.rx1;
    // Krokwie biegną od tylnej ściany do przedniej (wzdłuż patrzenia kamery), więc nie zasłaniają sali;
    // słupy ze wspornikami na ścianach bocznych i tylnej
    for (const x of this.world.id === 'tavern_interior' ? [5.06, 13.0] : []) {
      this.add(boxGeo(0.26, 0.3, 1.0), M.beam, x, H - 0.15, z0 + 0.5);   // belka stropu wchodząca w mur (koniec krokwi)
      this.add(boxGeo(0.24, H, 0.2), M.beam, x, H / 2, z0 + 0.1);
      const br = this.add(boxGeo(0.12, 0.8, 0.14), M.beam, x, H - 0.4, z0 + 0.38, this.root, false); br.rotation.x = 0.75;
    }
    if (!this.stoneFloor) for (const z of [Math.min(z0 + 2.2, (z0 + z1) / 2)]) for (const x of [x0 + 0.1, x1 - 0.1]) {
      this.add(boxGeo(0.2, H, 0.26), M.beam, x, H / 2, z);
      const br = this.add(boxGeo(0.14, 0.8, 0.12), M.beam, x + (x < 9 ? 0.3 : -0.3), H - 0.4, z, this.root, false); br.rotation.z = (x < 9 ? -1 : 1) * 0.75;
    }
    if (this.world.id !== 'tavern_interior') return;
    // Żyrandol: obręcz z sześcioma świecami na łańcuchach
    const C = new THREE.Group(); C.position.set(9, 2.25, 6.8); this.root.add(C);
    const ring = this.add(new THREE.TorusGeometry(0.55, 0.045, 4, 14), M.iron, 0, 0, 0, C); ring.rotation.x = Math.PI / 2;
    this.add(new THREE.TorusGeometry(0.2, 0.03, 4, 10), M.iron, 0, 0.02, 0, C).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.candle(Math.cos(a) * 0.55, 0.04, Math.sin(a) * 0.55, C, 0); this.add(boxGeo(0.5, 0.02, 0.02), M.iron, Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, C, false).rotation.y = -a; }
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; const ch = this.add(boxGeo(0.025, 0.75, 0.025), M.iron, Math.cos(a) * 0.25, 0.37, Math.sin(a) * 0.25, C, false); ch.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
    this.add(boxGeo(0.03, 4, 0.03), M.iron, 0, 2.7, 0, C, false);   // łańcuch w górę, ponad kadr
    this.chand = this.light(9, 2.1, 6.8, 0xffbf70, 4.2, 9);
    this.swing = C;
    // Świeczniki z grafiki ściany: światło przy płomieniach
    for (const [sx, sy] of this.sconcePx) this.light((this.wallLeft + sx) / T, H - sy / T, z0 + 0.4, 0xffb060, 1.2, 3.5);
  }
  ribs() {   // B: dwa łuki-żebra nad salą, pilastry, latarnie, zioła, półka z butelkami, tablica
    const M = this.M, H = this.H, z0 = this.backZ, z1 = this.rz1;
    for (const x of [6, 12]) {
      for (const z of [z0 + 0.15, z1 - 0.15]) this.add(boxGeo(0.62, 2.2, 0.3), M.rib, x, 1.1, z);
      const n = 14, span = z1 - z0, rise = 1.3;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, a0 = Math.PI * t0, a1 = Math.PI * t1;
        const p0 = [z0 + span * t0, 2.2 + Math.sin(a0) * rise], p1 = [z0 + span * t1, 2.2 + Math.sin(a1) * rise];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 0.04;
        const v = this.add(boxGeo(0.5, 0.34, len), M.rib, x, (p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2);
        v.rotation.x = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      }
      // latarnia na łańcuchu z kluczem żebra
      const L = new THREE.Group(); L.position.set(x, 2.35, (z0 + z1) / 2); this.root.add(L);
      this.add(boxGeo(0.02, 1.1, 0.02), M.iron, 0, 0.75, 0, L, false);
      this.add(boxGeo(0.3, 0.05, 0.3), M.iron, 0, 0.2, 0, L); this.add(boxGeo(0.26, 0.04, 0.26), M.iron, 0, -0.2, 0, L);
      this.add(new THREE.ConeGeometry(0.22, 0.16, 4), M.iron, 0, 0.3, 0, L).rotation.y = Math.PI / 4;
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.add(boxGeo(0.03, 0.4, 0.03), M.iron, dx * 0.13, 0, dz * 0.13, L, false);
      this.add(boxGeo(0.22, 0.34, 0.22), lam({ color: 0xffc070, emissive: 0xffa040, emissiveIntensity: 1.4, transparent: true, opacity: 0.75 }), 0, 0, 0, L, false);
      this.light(x, 2.2, (z0 + z1) / 2, 0xffb868, 3.6, 8);
      this.anim.push(L);
      // pęki ziół
      const r = rng(x);
      for (let i = 0; i < 5; i++) {
        const t = 0.18 + i * 0.16, z = z0 + (z1 - z0) * t, y = 2.2 + Math.sin(Math.PI * t) * 1.3 - 0.2;
        const hb = this.add(new THREE.ConeGeometry(0.1, 0.38, 5), r() < 0.5 ? M.herb : M.herb2, x + (r() - 0.5) * 0.2, y - 0.3, z, this.root, true);
        this.add(boxGeo(0.01, 0.18, 0.01), M.dark, hb.position.x, y - 0.06, z, this.root, false);
      }
    }
    // Półki z butelkami i kuflami na tylnej ścianie (zamiast namalowanych)
    const r = rng(9), gl = [M.glassG, M.glassB, M.glassR, M.pewter];
    for (const [y, x0, x1] of [[1.75, 2.2, 4.9], [2.3, 2.2, 4.9]]) {
      this.add(boxGeo(x1 - x0, 0.06, 0.3), M.wood, (x0 + x1) / 2, y, z0 + 0.15);
      for (const s of [x0 + 0.1, x1 - 0.1]) this.add(boxGeo(0.06, 0.14, 0.28), M.dark, s, y - 0.1, z0 + 0.15);
      for (let x = x0 + 0.2; x < x1 - 0.15; x += 0.18 + r() * 0.1) {
        const m = gl[(r() * 4) | 0], h = 0.16 + r() * 0.12;
        this.add(cylGeo(0.05, 0.055, h, 6), m, x, y + 0.03 + h / 2, z0 + 0.15 + (r() - 0.5) * 0.1, this.root, false);
        if (m !== M.pewter) this.add(cylGeo(0.018, 0.025, 0.08, 5), m, x, y + 0.07 + h, z0 + 0.15, this.root, false);
      }
    }
    // Tablica ogłoszeń: wycinek grafiki gry w drewnianej ramie
    if (this.wallObj) {
      const img = this.wallObj.def.frames[0], c = canvas(24, 18); c.getContext('2d').drawImage(img, 70, 8, 24, 18, 0, 0, 24, 18);
      this.add(boxGeo(1.7, 1.25, 0.08), M.dark, 1 + 82 / T, 1.8, z0 + 0.05);
      const p = this.add(new THREE.PlaneGeometry(1.5, 1.1), lam({ map: tex(c, false) }), 1 + 82 / T, 1.8, z0 + 0.1, this.root, false);
    }
    // Kinkiety ze świecami między oknami
    for (const sx of [100, 170, 230]) {
      const x = 1 + sx / T;
      this.add(boxGeo(0.1, 0.3, 0.06), M.iron, x, 1.9, z0 + 0.03, this.root, false);
      this.add(boxGeo(0.06, 0.04, 0.25), M.iron, x, 1.8, z0 + 0.15, this.root, false);
      this.candle(x, 1.82, z0 + 0.27, this.root, 1.0);
    }
  }

  // Okna na tylnej ścianie: (B) wnęki w kamieniu z szybą; obie: smugi światła i plamy na podłodze w dzień
  windows() {
    const z0 = this.backZ, H = this.H;
    const win = this.winPx.map(([a, b]) => ({ x0: (this.wallLeft + a) / T, x1: (this.wallLeft + b) / T, y0: H - 24 / T, y1: H - 9 / T }));
    this.win = win;
    if (this.v === 'B') {
      for (const w of win) {
        const cx = (w.x0 + w.x1) / 2, ww = w.x1 - w.x0 + 0.1, cy = (w.y0 + w.y1) / 2, hh = w.y1 - w.y0;
        for (const s of [-1, 1]) this.add(boxGeo(0.22, hh + 0.3, 0.32), this.M.rib, cx + s * (ww / 2 + 0.11), cy, z0 + 0.12);
        this.add(boxGeo(ww + 0.6, 0.16, 0.42), this.M.rib, cx, w.y0 - 0.08, z0 + 0.17);              // parapet
        const arch = this.add(new THREE.CylinderGeometry(ww / 2 + 0.22, ww / 2 + 0.22, 0.32, 8, 1, false, Math.PI / 2, Math.PI), this.M.rib, cx, w.y1 + 0.05, z0 + 0.12);
        arch.rotation.x = Math.PI / 2; arch.scale.set(1, 1, 0.6);
        const glass = this.add(new THREE.PlaneGeometry(ww, hh + 0.2), lam({ color: 0x101820, emissive: 0xffffff, emissiveIntensity: 0 }), cx, cy + 0.08, z0 + 0.02, this.root, false);
        for (const fx of [-ww / 4, ww / 4]) this.add(boxGeo(0.04, hh + 0.2, 0.04), this.M.iron, cx + fx, cy + 0.08, z0 + 0.05, this.root, false);
        this.add(boxGeo(ww, 0.04, 0.04), this.M.iron, cx, cy + 0.1, z0 + 0.05, this.root, false);
        w.glass = glass;
      }
    }
    // Smuga: graniastosłup od okna do plamy na podłodze, addytywny, miękkie brzegi, przesuwające się pasma
    this.shaftMat = new THREE.ShaderMaterial({
      uniforms: { col: { value: new THREE.Color(1, 0.8, 0.5) }, I: { value: 0 }, t: { value: 0 } },
      vertexShader: 'attribute vec2 a; varying vec2 vA; varying vec3 vW; void main(){ vA = a; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 col; uniform float I, t; varying vec2 vA; varying vec3 vW;
        void main(){
          float edge = sin(3.14159 * clamp(vA.x, 0.0, 1.0));
          float along = smoothstep(0.0, 0.15, vA.y) * (1.0 - 0.55 * vA.y);
          float bands = 0.65 + 0.35 * sin(vW.x * 9.0 + vW.y * 4.0 + t * 0.6) * sin(vW.x * 3.1 - t * 0.35);
          gl_FragColor = vec4(col * I * edge * along * bands * 0.16, 1.0);
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.shafts = [];
    for (const w of win) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(4 * 6 * 3), 3));
      const a = []; for (let f = 0; f < 4; f++) a.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      g.setAttribute('a', new THREE.Float32BufferAttribute(a, 2));
      const m = new THREE.Mesh(g, this.shaftMat); m.frustumCulled = false; this.root.add(m);
      const sp = new THREE.SpotLight(0xffe0b0, 0, 14, 0.42, 0.6, 1);
      sp.castShadow = true; sp.shadow.mapSize.setScalar(512); sp.shadow.bias = -0.0015;
      this.root.add(sp, sp.target);
      this.shafts.push({ w, m, sp });
    }
  }
  setShafts(dir) {
    for (const s of this.shafts) {
      const { w, m } = s, z0 = this.backZ + 0.02;
      const c = [[w.x0, w.y0], [w.x1, w.y0], [w.x1, w.y1], [w.x0, w.y1]].map(([x, y]) => new THREE.Vector3(x, y, z0));
      const f = c.map((p) => p.clone().addScaledVector(dir, p.y / -dir.y));
      const P = m.geometry.attributes.position, arr = P.array;
      // cztery ściany graniastosłupa: dół, prawo, góra, lewo (a.x w poprzek, a.y wzdłuż)
      let k = 0;
      const put = (v) => { arr[k++] = v.x; arr[k++] = v.y; arr[k++] = v.z; };
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; put(c[i]); put(c[j]); put(f[j]); put(c[i]); put(f[j]); put(f[i]); }
      P.needsUpdate = true;
      const mid = c[0].clone().add(c[2]).multiplyScalar(0.5), fm = f[0].clone().add(f[2]).multiplyScalar(0.5);
      s.sp.position.copy(mid).addScaledVector(dir, 0.7); s.sp.target.position.copy(fm);
    }
  }

  // Kurz w smugach (dzień) i iskry z kominka (zawsze)
  particles() {
    const N = 140, E = 26;
    this.dust = []; const r = rng(77);
    for (let i = 0; i < N; i++) this.dust.push({ p: new THREE.Vector3(this.rx0 + 1 + r() * (this.rx1 - this.rx0 - 2), 0.2 + r() * 2.6, this.backZ + 0.2 + r() * 4), v: new THREE.Vector3((r() - 0.5) * 0.05, (r() - 0.5) * 0.03, (r() - 0.5) * 0.04), ph: r() * 6 });
    this.embers = []; for (let i = 0; i < E; i++) this.embers.push({ t: r(), x: (r() - 0.5) * 1.2, ph: r() * 6, sp: 0.4 + r() * 0.5 });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N + E) * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array((N + E) * 3), 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.pts.frustumCulled = false; this.root.add(this.pts);
    // Dym/zaduch pod stropem: płachta szumu, bardzo słaba, przesuwa się
    const P = new Pix(64, 64); const rr = rng(5);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = 0.5 + 0.5 * Math.sin(x * 0.2 + Math.sin(y * 0.15) * 2) * Math.sin(y * 0.17 + Math.sin(x * 0.11) * 2); const k = Math.round(v * 60 + rr() * 12); P.set(x, y, [k, k * 0.8, k * 0.6]); }
    const ht = tex(P.done()); ht.magFilter = THREE.LinearFilter; ht.repeat.set(3, 2);
    this.haze = this.add(new THREE.PlaneGeometry(this.rx1 - this.rx0, this.rz1 - this.backZ), new THREE.MeshBasicMaterial({ map: ht, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }), this.cx, 2.45, (this.backZ + this.rz1) / 2, this.root, false);
    this.haze.rotation.x = -Math.PI / 2;
  }

  // ---------- klatka ----------
  update(scene, look, dark, time, hour) {
    const R = this.R, cam = R.camera, L = THREE.MathUtils.lerp;
    // Pora dnia: 0 noc … 1 pełny dzień, ciepło rano i wieczorem
    const day = THREE.MathUtils.clamp(Math.min((hour - 5.2) / 2.2, (20.2 - hour) / 2.2), 0, 1);
    const warm = 1 - THREE.MathUtils.clamp(Math.abs(hour - 13) / 6, 0, 1);    // 1 w południe
    const sunC = new THREE.Color().setRGB(1, L(0.62, 0.9, warm), L(0.36, 0.72, warm));
    // Kierunek smugi: z okna w głąb sali i w dół, przesuwa się z godziną (rano na zachód, wieczorem na wschód)
    const dir = new THREE.Vector3(-(hour - 13) * 0.11, -1, L(0.95, 0.6, warm)).normalize();
    if (!this.lastDir || this.lastDir.distanceTo(dir) > 0.002) { this.setShafts(dir); this.lastDir = dir.clone(); }
    this.shaftMat.uniforms.I.value = day * (this.v === 'A' ? 1.0 : 0.8);
    this.shaftMat.uniforms.col.value.copy(sunC);
    this.shaftMat.uniforms.t.value = time;
    for (const s of this.shafts) { s.sp.intensity = day * (this.v === 'A' ? 45 : 38); s.sp.color.copy(sunC); s.m.visible = day > 0.01; }
    // Okna: szyby świecą niebem w dzień, nocą chłodnym granatem
    const sky = day > 0 ? [L(0.35, 0.62, day), L(0.4, 0.74, day) * L(0.85, 1, warm), L(0.75, 0.9, day)] : [0.3, 0.38, 0.7];
    if (this.v === 'A') this.paintMask(day, sky);
    else for (const s of this.shafts) if (s.w.glass) { s.w.glass.material.emissive.setRGB(...sky); s.w.glass.material.emissiveIntensity = 0.12 + day * 0.32; }
    // Ogólne światło: w dzień jaśniej i chłodniej, nocą ciemno i ciepło
    R.hemi.intensity = L(0.62, 1.05, day); R.hemi.color.setRGB(L(0.9, 1.0, day), L(0.66, 0.84, day), L(0.45, 0.62, day)); R.hemi.groundColor.setRGB(0.22, 0.15, 0.1);
    R.sun.intensity = 0;
    for (const pl of R.lampPool) pl.intensity = 0;
    const night = 1.35 - day * 0.8;
    for (const l of this.lights) {
      const fl = 1 + Math.sin(time * 9.1 + l.userData.ph) * 0.06 + Math.sin(time * 23.7 + l.userData.ph * 3) * 0.04;
      l.intensity = l.userData.s * fl * (l === this.fireLight || l === this.fireLight2 ? 1 : night);
    }
    if (this.fireLight) this.fireLight.intensity *= 1 + Math.sin(time * 5.3) * 0.08 + Math.sin(time * 13.1) * 0.06;
    for (let i = 0; i < this.flames.length; i++) { const f = this.flames[i]; f.scale.y = 1 + Math.sin(time * 11 + i * 1.7) * 0.25; f.scale.x = 1 + Math.sin(time * 7 + i) * 0.15; }
    for (const a of this.sprAnim) { const k = a.o.frameIndex(time); if (k !== a.k) { a.k = k; for (const [m, set] of a.mats) { m.map = set[k].map; if (set[k].emis && m.emissiveMap) m.emissiveMap = set[k].emis; } } }
    if (this.fire) { const k = this.fire.o.frameIndex(time); if (this.fire.mat.map !== this.fire.frames[k]) this.fire.mat.map = this.fire.frames[k]; this.fire.mesh.lookAt(cam.position.x, this.fire.mesh.getWorldPosition(new THREE.Vector3()).y, cam.position.z); }
    if (this.swing) this.swing.rotation.z = Math.sin(time * 0.7) * 0.025;
    for (const a of this.anim) a.rotation.z = Math.sin(time * 0.8 + a.position.x) * 0.04;
    R.scene.background.setRGB(0.02, 0.015, 0.02);
    R.scene.fog.color.setRGB(0.09, 0.06, 0.045); R.scene.fog.density = 0.012;
    this.haze.material.opacity = L(0.14, 0.1, day);
    this.haze.material.map.offset.set(time * 0.006, time * 0.004);
    // Cząstki
    const pos = this.pts.geometry.attributes.position.array, col = this.pts.geometry.attributes.color.array;
    let k = 0;
    const z0 = this.backZ;
    for (const d of this.dust) {
      d.p.addScaledVector(d.v, 0.016); d.p.x += Math.sin(time * 0.5 + d.ph) * 0.0015; d.p.y += Math.sin(time * 0.37 + d.ph * 2) * 0.001;
      if (d.p.y < 0.1 || d.p.y > 2.8 || d.p.z < z0 + 0.1 || d.p.z > z0 + 5 || d.p.x < this.rx0 + 0.5 || d.p.x > this.rx1 - 0.5) { d.p.set(this.cx - 2.5 + Math.random() * 5, 0.3 + Math.random() * 2.2, z0 + 0.3 + Math.random() * 3); }
      // w smudze? cofnij punkt wzdłuż kierunku do ściany i sprawdź okno
      let lit = 0.04;
      const t = (d.p.z - z0) / dir.z, wx = d.p.x - dir.x * t, wy = d.p.y - dir.y * t;
      for (const s of this.shafts) if (wx > s.w.x0 && wx < s.w.x1 && wy > s.w.y0 && wy < s.w.y1) lit = 1;
      const tw = (0.6 + 0.4 * Math.sin(time * 3 + d.ph * 5)) * lit * day * 0.9;
      pos[k] = d.p.x; pos[k + 1] = d.p.y; pos[k + 2] = d.p.z;
      col[k] = sunC.r * tw; col[k + 1] = sunC.g * tw; col[k + 2] = sunC.b * tw; k += 3;
    }
    for (const e of this.embers) {
      e.t += 0.016 * e.sp * 0.5; if (e.t > 1) { e.t = 0; e.x = (Math.random() - 0.5) * 1.2; }
      const fp = this.firePos || new THREE.Vector3(-99, 0, 0);
      pos[k] = fp.x + e.x * (1 - e.t * 0.5) + Math.sin(time * 4 + e.ph) * 0.08 * e.t; pos[k + 1] = fp.y + e.t * 1.6; pos[k + 2] = fp.z + 0.1 + e.t * 0.25;
      const b = (1 - e.t) * (0.7 + 0.3 * Math.sin(time * 20 + e.ph));
      col[k] = 1.6 * b; col[k + 1] = 0.6 * b; col[k + 2] = 0.15 * b; k += 3;
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
    // Znikanie ścian: pozycja bohatera na ekranie (piksele celu renderu) i jego głębia
    const pl = window.vaeldor && window.vaeldor.player;
    if (pl && R.rt) {
      const hp = new THREE.Vector3(pl.x / T, 0.9, pl.y / T);
      const v = hp.clone().applyMatrix4(cam.matrixWorldInverse);
      const q = hp.clone().project(cam);
      this.U.hero.value.set((q.x + 1) / 2 * R.rt.width, (q.y + 1) / 2 * R.rt.height);
      this.U.hz.value = -v.z;
      this.U.r.value = R.rt.height * (this.v === 'A' ? 0.3 : 0.36);
    }
    // Ważne modele nie mogą zniknąć za ścianą: każda postać (NPC, wróg) i każdy przedmiot do użycia
    // dostaje własne, mniejsze koło. Ściana znika w nim tylko tam, gdzie faktycznie jest przed modelem.
    if (R.rt) {
      const pts = [];
      for (const d of scene.sortables || []) {
        if (!d || !d.img || d.img.height < 14 || (pl && Math.abs(d.footX - pl.x) < 1 && Math.abs(d.footY - pl.y) < 1)) continue;
        pts.push([d.footX / T, d.img.height / T, d.footY / T]);
      }
      for (const o of this.world.objects) if ((o.name || o.def.enter || o.interact) && o.def.kind !== 'wall') pts.push([o.x / T, Math.max(0.8, o.def.h / T * 0.8), o.y / T - (o.def.base ? o.def.base.h / T / 2 : 0)]);
      const ok = [];
      const view = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
      for (const [x, h, z] of pts) {
        view.set(x, h / 2, z).applyMatrix4(cam.matrixWorldInverse);
        a.set(x, 0, z).project(cam); b.set(x, h, z).project(cam);
        if (Math.abs(a.x) > 1.2 || a.y < -1.3 || b.y > 1.3) continue;      // poza kadrem
        const cy = ((a.y + b.y) / 2 + 1) / 2 * R.rt.height, cx = ((a.x + b.x) / 2 + 1) / 2 * R.rt.width;
        const rad = Math.max(R.rt.height * 0.07, Math.abs(b.y - a.y) / 2 * R.rt.height * 1.25);
        ok.push([cx, cy, rad, -view.z]);
      }
      ok.sort((p, q) => p[3] - q[3]);   // najbliżej kamery najpierw (te zasłania mur od kamery)
      const n = Math.min(16, ok.length);
      for (let i = 0; i < n; i++) this.U.pts.value[i].set(...ok[i]);
      this.U.n.value = n;
    }
  }
}
