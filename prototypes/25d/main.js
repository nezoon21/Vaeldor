// Vaeldor — prototyp 2.5D (styl HD-2D) wycinka Hollowmere.
// Osobny eksperyment: NIE jest częścią gry i nie importuje nic z src/.
// Świat 3D (ziemia, bryły domów z dachami) renderowany w niskiej rozdzielczości i powiększany
// bez wygładzania; postacie i rekwizyty to sprite'y 2D z gry ustawione jako billboardy.
// Po renderze: głębia ostrości (rozmycie bliskiego i dalekiego planu), poświata świateł, winieta.
// 1 jednostka świata = 1 kafelek gry = 16 px. Oś X = x mapy, oś Z = y mapy (południe = +Z).
import * as THREE from 'three';

const T = 16;
const ROOT = '../../';
const $ = (s) => document.querySelector(s);

// ---------- ładowanie ----------
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
async function tryImg(list) { for (const s of list) { try { return await loadImg(s); } catch (e) { /* następny */ } } return null; }
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function crop(img, x0, y0, x1, y1) { const [c, g] = canvasOf(x1 - x0, y1 - y0); g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0); return c; }
function tex(src, repeat) {
  const t = new THREE.CanvasTexture(src);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
// Okna i ogień: piksele, które nocą świecą ciepło (z wersji *_night sprite'a), reszta czarna.
function glowMask(day, night, r) {
  const [c, g] = canvasOf(r[2] - r[0], r[3] - r[1]);
  if (!night) return c;
  g.drawImage(night, r[0], r[1], c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const warm = p[i] > 205 && p[i + 1] > 120 && p[i] - p[i + 2] > 70 && p[i + 3] > 0;
    if (!warm) { p[i] = p[i + 1] = p[i + 2] = 0; }
    p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

// ---------- konfiguracja brył ----------
// Prostokąty w pikselach sprite'a: wall = fasada (od okapu do ziemi), roof = próbka dachówki,
// side = pas ściany bez drzwi (boki i tył), chim = komin.
const BUILD = {
  tavern:     { wall: [24, 70, 184, 150], roof: [20, 33, 56, 66], side: [24, 70, 66, 150], depth: 1.45, pitch: 0.62 },
  house:      { wall: [5, 53, 117, 104],  roof: [12, 17, 86, 50], side: [5, 53, 48, 104],  depth: 1.5,  pitch: 0.58 },
  smithy:     { wall: [5, 59, 133, 112],  roof: [8, 24, 80, 56],  side: [5, 59, 40, 112],  depth: 1.4,  pitch: 0.5 },
  shop:       { wall: [5, 51, 117, 106],  roof: [30, 17, 115, 48], side: [96, 51, 117, 106], depth: 1.45, pitch: 0.55 },
  farmhouse:  { wall: [5, 57, 117, 102],  roof: [40, 18, 112, 50], side: [5, 57, 40, 102],  depth: 1.5,  pitch: 0.7 },
  guardhouse: { wall: [5, 49, 101, 102],  roof: [8, 18, 80, 46],  side: [70, 49, 101, 102], depth: 1.5,  pitch: 0.5 },
};
// Rekwizyty płaskie (płoty, palisada, wóz) stoją na stałe frontem na południe; reszta obraca się do kamery.
const FIXED = /^(fence_h|pal_|cart|pen_|signpost)/;
const NO_SHADOW = /^(tallgrass|flowers|mushrooms)/;

// ---------- start ----------
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 140);

const [manifest, map] = await Promise.all([
  fetch(ROOT + 'assets/manifest.json').then((r) => r.json()),
  fetch(ROOT + 'data/maps/hollowmere.json').then((r) => r.json()),
]);
const imgCache = new Map();
const img = (p) => { if (!imgCache.has(p)) imgCache.set(p, tryImg([ROOT + 'assets/' + p])); return imgCache.get(p); };

// ---------- ziemia: ta sama logika kafelków co gra (ścieżki „po rogach”) ----------
const tiles = await img(manifest.tiles.image);
{
  const W = map.w, H = map.h;
  const kindAt = (x, y) => map.legend[map.ground[y][x]] || 'grass';
  const isPath = (x, y) => x >= 0 && y >= 0 && x < W && y < H && kindAt(x, y) === 'path';
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  const corner = (cx, cy) => (isPath(cx - 1, cy - 1) || isPath(cx, cy - 1) || isPath(cx - 1, cy) || isPath(cx, cy) ? 1 : 0);
  const { grass, path } = manifest.tiles;
  const [c, g] = canvasOf(W * T, H * T);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = hash(x, y);
    const idx = corner(x, y) * 8 + corner(x + 1, y) * 4 + corner(x, y + 1) * 2 + corner(x + 1, y + 1);
    const [sx, sy] = idx === 0 ? grass[(x * 7 + y * 13 + (v % 3)) % grass.length] : path[(x * 5 + y * 11) % 4][idx];
    g.drawImage(tiles, sx, sy, T, T, x * T, y * T, T, T);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: tex(c) }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, H / 2);
  ground.receiveShadow = true;
  scene.add(ground);
  // Trawa poza mapą, żeby kamera nie widziała krawędzi świata
  const [gc, gg] = canvasOf(T * 4, T * 4);
  for (let i = 0; i < 16; i++) { const [sx, sy] = grass[i % grass.length]; gg.drawImage(tiles, sx, sy, T, T, (i % 4) * T, ((i / 4) | 0) * T, T, T); }
  const gt = tex(gc, true); gt.repeat.set(60, 60);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ map: gt, color: 0xb8c0a0 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -0.02, H / 2);
  outer.receiveShadow = true;
  scene.add(outer);
}

// ---------- bryły budynków ----------
const colliders = [];   // prostokąty AABB w jednostkach świata: [x0, z0, x1, z1]
const chimneys = [];
const glowMats = [];    // materiały z poświatą okien (siła zależy od pory)
const lights = [];      // {light, base, flick}
const faders = [];      // bryły, które przezroczystnieją, gdy zasłaniają bohatera (zasada „nad głową”)

function roofGeometry(w, d, rise, ohX, ohZ, uScale, vScale) {
  // Dwie połacie: kalenica wzdłuż X, okap wysunięty o ohX / ohZ. UV w pikselach / rozmiar próbki.
  const x0 = -w / 2 - ohX, x1 = w / 2 + ohX;
  const zf = d / 2 + ohZ, zb = -d / 2 - ohZ;
  const drop = rise * (ohZ / (d / 2));
  const yE = -drop, yR = rise;
  const slope = Math.hypot(zf, rise + drop);
  const u = (x1 - x0) * T / uScale, v = slope * T / vScale;
  const pos = [
    // przód
    x0, yE, zf, x1, yE, zf, x1, yR, 0, x0, yE, zf, x1, yR, 0, x0, yR, 0,
    // tył
    x1, yE, zb, x0, yE, zb, x0, yR, 0, x1, yE, zb, x0, yR, 0, x1, yR, 0,
  ];
  const uv = [0, 0, u, 0, u, v, 0, 0, u, v, 0, v, 0, 0, u, 0, u, v, 0, 0, u, v, 0, v];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}
function gableGeometry(d, rise, x, flip, uScale, vScale) {
  // Trójkąt szczytu nad ścianą boczną
  const pos = flip ? [x, 0, -d / 2, x, 0, d / 2, x, rise, 0] : [x, 0, d / 2, x, 0, -d / 2, x, rise, 0];
  const u = d * T / uScale, v = rise * T / vScale;
  const uv = [0, 0, u, 0, u / 2, v];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

async function addBuilding(o, def) {
  const cfg = BUILD[o.sprite];
  const day = await img(def.frames[0]);
  const night = def.night ? await img(def.night) : null;
  const [wx0, wy0, wx1, wy1] = cfg.wall;
  const w = (wx1 - wx0) / T, h = (wy1 - wy0) / T;
  const d = (def.base[3] / T) * cfg.depth;
  const cx = (o.at[0] - def.foot[0] + (wx0 + wx1) / 2) / T;
  const zFront = o.at[1] / T;
  const cz = zFront - d / 2;
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const glow = (r) => tex(glowMask(day, night, r));
  const front = new THREE.MeshLambertMaterial({ map: tex(crop(day, ...cfg.wall)), emissiveMap: glow(cfg.wall), emissive: 0xffb060 });
  const sideCan = crop(day, ...cfg.side);
  const sideTex = tex(sideCan, true); sideTex.repeat.set(d * T / sideCan.width, 1);
  const sideGlowTex = tex(glowMask(day, night, cfg.side), true); sideGlowTex.repeat.copy(sideTex.repeat);
  const side = new THREE.MeshLambertMaterial({ map: sideTex, emissiveMap: sideGlowTex, emissive: 0xffb060 });
  const backTex = tex(sideCan, true); backTex.repeat.set(w * T / sideCan.width, 1);
  const back = new THREE.MeshLambertMaterial({ map: backTex });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2018 });
  glowMats.push(front, side);

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, dark, dark, front, back]);
  box.position.y = h / 2;
  box.castShadow = box.receiveShadow = true;
  group.add(box);

  // Dach
  const rc = crop(day, ...cfg.roof);
  const roofTex = tex(rc, true);
  const rise = (d / 2) * cfg.pitch * 1.6;
  const ohX = 0.35, ohZ = 0.55;
  const roof = new THREE.Mesh(roofGeometry(w, d, rise, ohX, ohZ, rc.width, rc.height),
    new THREE.MeshLambertMaterial({ map: roofTex, side: THREE.DoubleSide }));
  roof.position.y = h;
  roof.castShadow = roof.receiveShadow = true;
  group.add(roof);
  // Gruba deska okapu (czytelna krawędź dachu) i gąsior na kalenicy
  const fascia = new THREE.MeshLambertMaterial({ color: 0x3b2516 });
  const drop = rise * (ohZ / (d / 2));
  for (const s of [1, -1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + ohX * 2, 0.16, 0.12), fascia);
    b.position.set(0, h - drop - 0.08, s * (d / 2 + ohZ));
    b.castShadow = true; group.add(b);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + ohX * 2 + 0.1, 0.2, 0.28), fascia);
  ridge.position.set(0, h + rise + 0.02, 0); ridge.castShadow = true; group.add(ridge);
  // Szczyty
  const gTex = tex(sideCan, true);
  for (const [x, flip] of [[-w / 2, true], [w / 2, false]]) {
    const gm = new THREE.Mesh(gableGeometry(d, rise, x, flip, sideCan.width, sideCan.height), new THREE.MeshLambertMaterial({ map: gTex }));
    gm.position.y = h; gm.castShadow = gm.receiveShadow = true; group.add(gm);
  }
  // Komin z kamienia sprite'a
  if (def.smoke) {
    const sx = def.smoke[0];
    const chim = crop(day, Math.max(0, sx - 5), 1, sx + 6, 18);
    const ct = tex(chim, true);
    const cw = chim.width / T;
    const ch = rise + 1.6;
    const lx = (sx - (wx0 + wx1) / 2) / T;
    const lz = -d * 0.18;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cw), new THREE.MeshLambertMaterial({ map: ct }));
    chimney.position.set(lx, h + ch / 2 - 0.2, lz);
    chimney.castShadow = true; group.add(chimney);
    chimneys.push(new THREE.Vector3(cx + lx, h + ch - 0.1, cz + lz));
  }
  group.traverse((m) => { if (m.material) for (const mm of [].concat(m.material)) { mm.transparent = true; } });
  group.userData.fade = 1;
  faders.push(group);
  scene.add(group);
  colliders.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);

  // Ciepłe światło z okien i drzwi: najjaśniejsze punkty z manifestu, tuż przed fasadą
  const ls = (def.lights || []).filter((l) => l[3] > 0.9).slice(0, 2);
  for (const l of ls) {
    const pl = new THREE.PointLight(0xffa850, 0, 7, 2);
    pl.position.set((o.at[0] - def.foot[0] + l[0]) / T, Math.max(0.8, (def.h - l[1]) / T), zFront + 0.6);
    scene.add(pl);
    lights.push({ light: pl, kind: 'window', flick: Math.random() * 10 });
  }
}

// ---------- billboardy ----------
const billboards = [];
function makeSpriteMesh(texture, w, h, foot, opts = {}) {
  const geo = new THREE.PlaneGeometry(w / T, h / T);
  geo.translate((w / 2 - foot[0]) / T, h / 2 / T - (h - foot[1]) / T, 0);
  const mat = new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.cast !== false;
  m.receiveShadow = true;
  m.rotation.order = 'YXZ';
  return m;
}
const blobTex = (() => {
  const [c, g] = canvasOf(32, 32);
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); return t;
})();
function addBlob(x, z, r) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); scene.add(m);
  return m;
}

async function addProp(o, isDecor) {
  const name = o.sprite;
  let def = manifest.sprites[name];
  let frames;
  if (def) frames = await Promise.all(def.frames.map(img));
  else {
    const single = await img('sprites/' + name + '.png');
    frames = single ? [single] : (await Promise.all([0, 1, 2].map((i) => img(`sprites/${name}_${i}.png`)))).filter(Boolean);
    if (!frames.length) return;
    def = { w: frames[0].width, h: frames[0].height, foot: [frames[0].width / 2, frames[0].height], base: [-5, -3, 10, 3] };
  }
  const texs = frames.map((f) => tex(f));
  const m = makeSpriteMesh(texs[0], def.w, def.h, def.foot, { cast: !NO_SHADOW.test(name) });
  const x = o.at[0] / T, z = o.at[1] / T;
  m.position.set(x, 0, z);
  scene.add(m);
  const fixed = FIXED.test(name);
  if (def.kind === 'tree') { m.material.transparent = true; m.userData.fade = 1; faders.push(m); }
  billboards.push({ mesh: m, fixed, texs, t: Math.random() * 3, fps: 6 });
  if (!isDecor && def.base && !/^(tallgrass|flowers|mushrooms)/.test(name)) {
    const [bx, by, bw, bh] = def.base;
    colliders.push([(o.at[0] + bx) / T, (o.at[1] + by) / T, (o.at[0] + bx + bw) / T, (o.at[1] + by + bh) / T]);
  }
  if (name === 'lamp' || name === 'pa_torch') {
    const ly = def.lights ? (def.h - def.lights[0][1]) / T : (def.h - 8) / T;
    const pl = new THREE.PointLight(0xffb45a, 0, 11, 2);
    pl.position.set(x, ly, z + 0.25);
    scene.add(pl);
    lights.push({ light: pl, kind: 'lamp', flick: Math.random() * 10 });
  }
}

// Wszystkie budynki i obiekty mapy
const objJobs = [];
for (const o of map.objects) {
  const def = manifest.sprites[o.sprite];
  if (BUILD[o.sprite] && def) objJobs.push(addBuilding(o, def));
  else objJobs.push(addProp(o, false));
}
for (const o of map.decor || []) objJobs.push(addProp(o, true));
await Promise.all(objJobs);

// ---------- postacie ----------
function sheetFrames(image, coords, w, h) { return coords.map(([sx, sy]) => tex(crop(image, sx, sy, sx + w, sy + h))); }
async function makeChar(def) {
  const image = await img(def.image);
  const anims = {};
  for (const [dir, set] of Object.entries(def.anims)) {
    anims[dir] = {};
    for (const [a, coords] of Object.entries(set)) anims[dir][a] = sheetFrames(image, coords, def.w, def.h);
  }
  const first = anims.down.idle[0];
  const mesh = makeSpriteMesh(first, def.w, def.h, def.foot);
  scene.add(mesh);
  return { mesh, anims, dir: 'down', anim: 'idle', t: Math.random() * 2, blob: null };
}
function setFrame(c, dt, fps) {
  c.t += dt;
  const set = (c.anims[c.dir] && c.anims[c.dir][c.anim]) || c.anims[c.dir].idle || c.anims.down.idle;
  const f = set[Math.floor(c.t * fps) % set.length];
  if (c.mesh.material.map !== f) { c.mesh.material.map = f; c.mesh.material.needsUpdate = true; }
}

const hero = await makeChar(manifest.hero);
hero.pos = new THREE.Vector3(470 / T, 0, 418 / T);
hero.blob = addBlob(hero.pos.x, hero.pos.z, 0.55);

const npcDefs = [
  ['innkeeper', 388, 372, 'down'], ['smith', 690, 372, 'down'], ['shopkeeper', 380, 562, 'down'],
  ['guard', 546, 410, 'left'], ['farmer', 596, 560, 'down'], ['beggar', 470, 352, 'down'],
];
const npcs = [];
for (const [k, x, y, dir] of npcDefs) {
  const def = manifest.npcs[k]; if (!def) continue;
  const c = await makeChar(def);
  c.pos = new THREE.Vector3(x / T, 0, y / T); c.dir = c.anims[dir] ? dir : 'down';
  c.blob = addBlob(c.pos.x, c.pos.z, 0.5);
  colliders.push([c.pos.x - 0.3, c.pos.z - 0.2, c.pos.x + 0.3, c.pos.z + 0.15]);
  npcs.push(c);
}
// Podróżny chodzi w tę i z powrotem po głównej drodze
if (manifest.npcs.traveler) {
  const c = await makeChar(manifest.npcs.traveler);
  c.pos = new THREE.Vector3(330 / T, 0, 436 / T); c.walker = { x0: 330 / T, x1: 720 / T, v: 1.6 };
  c.blob = addBlob(c.pos.x, c.pos.z, 0.5);
  npcs.push(c);
}

// ---------- światło i atmosfera ----------
const hemi = new THREE.HemisphereLight(0xa8bcd8, 0x4a3a2a, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc080, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-1, 0.62, 0.42).normalize();
scene.fog = new THREE.FogExp2(0x2a2430, 0.012);

const MODES = {
  evening: { sky: 0x3a3040, fog: 0x4a3a40, fogD: 0.011, hemiSky: 0xb0b8d0, hemiGround: 0x5a4430, hemi: 1.05, sun: 0xffb070, sunI: 2.7,
             lamp: 5, win: 3, glow: 0.35, grade: [1.06, 0.99, 0.9] },
  night:   { sky: 0x0a0e1c, fog: 0x101828, fogD: 0.018, hemiSky: 0x3a4a78, hemiGround: 0x141018, hemi: 0.32, sun: 0x8aa4ff, sunI: 0.55,
             lamp: 16, win: 8, glow: 1.4, grade: [0.88, 0.96, 1.14] },
};
let mode = 'evening';
function applyMode() {
  const m = MODES[mode];
  scene.background = new THREE.Color(m.sky);
  scene.fog.color.set(m.fog); scene.fog.density = m.fogD;
  hemi.color.set(m.hemiSky); hemi.groundColor.set(m.hemiGround); hemi.intensity = m.hemi;
  sun.color.set(m.sun); sun.intensity = m.sunI;
  for (const g of glowMats) g.emissiveIntensity = m.glow;
  for (const b of billboards) {
    // Latarnie i pochodnie same świecą (płomień nie gaśnie w cieniu)
    if (b.texs.length === 3) { b.mesh.material.emissive = new THREE.Color(0xffffff); b.mesh.material.emissiveMap = b.texs[0]; b.mesh.material.emissiveIntensity = mode === 'night' ? 0.55 : 0.25; b.glow = true; b.mesh.material.needsUpdate = true; }
  }
  post.uniforms.grade.value.set(...m.grade);
}

// ---------- dym z kominów ----------
const smokeTex = (() => {
  const [c, g] = canvasOf(16, 16);
  // Pikselowa kulka dymu (twarde krawędzie, 3 odcienie)
  const px = [[6, 3], [7, 3], [8, 3], [9, 3]];
  g.fillStyle = '#8c8890'; g.beginPath(); g.arc(8, 8, 6, 0, 7); g.fill();
  g.fillStyle = '#b4b0b4'; g.beginPath(); g.arc(7, 7, 4, 0, 7); g.fill();
  g.fillStyle = '#d4d0d0'; for (const [x, y] of px) g.fillRect(x, y + 1, 1, 1);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const puffs = [];
for (const ch of chimneys) for (let i = 0; i < 9; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, fog: true }));
  s.userData = { origin: ch, t: i / 9 };
  scene.add(s); puffs.push(s);
}

// ---------- post-proces HD-2D: głębia ostrości + poświata + winieta, w niskiej rozdzielczości ----------
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter });
rt.depthTexture = new THREE.DepthTexture(2, 2);
const post = new THREE.ShaderMaterial({
  uniforms: {
    tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, res: { value: new THREE.Vector2(2, 2) },
    near: { value: camera.near }, far: { value: camera.far }, focus: { value: 15 }, enabled: { value: 1 },
    grade: { value: new THREE.Vector3(1, 1, 1) }, time: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
    uniform float near, far, focus, enabled, time; uniform vec3 grade;
    varying vec2 vUv;
    const vec2 P[12] = vec2[12](vec2(-0.326,-0.406), vec2(-0.840,-0.074), vec2(-0.696,0.457), vec2(-0.203,0.621),
      vec2(0.962,-0.195), vec2(0.473,-0.480), vec2(0.519,0.767), vec2(0.185,-0.893), vec2(0.507,0.064),
      vec2(0.896,0.412), vec2(-0.322,-0.933), vec2(-0.792,-0.598));
    float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0*near*far/(far+near-z*(far-near)); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    void main(){
      vec2 px = 1.0 / res;
      vec3 base = texture2D(tColor, vUv).rgb;
      if (enabled < 0.5) { gl_FragColor = vec4(pow(aces(base), vec3(1.0/2.2)), 1.0); return; }
      float d = lin(vUv);
      // Głębia ostrości: ostro wokół bohatera, rozmyty bliski plan i dal (jak makieta / tilt-shift)
      float coc = clamp((d - focus - 4.0) / 18.0, 0.0, 1.0) + clamp((focus - 5.0 - d) / 5.0, 0.0, 1.0);
      coc = clamp(coc + smoothstep(0.78, 1.0, vUv.y) * 0.5, 0.0, 1.0);
      vec3 acc = base; float wsum = 1.0;
      for (int i = 0; i < 12; i++) {
        vec2 uv2 = vUv + P[i] * coc * 3.2 * px;
        float d2 = lin(uv2);
        float w = (d2 < d - 1.0) ? 1.0 : 1.0;   // prosto: bez wycieków ostrości do tyłu
        acc += texture2D(tColor, uv2).rgb * w; wsum += w;
      }
      vec3 col = acc / wsum;
      // Poświata: jasne piksele (latarnie, okna, płomienie) rozlewają się miękko
      vec3 bloom = vec3(0.0);
      for (int i = 0; i < 12; i++) {
        vec3 a = texture2D(tColor, vUv + P[i] * 5.0 * px).rgb;
        vec3 b = texture2D(tColor, vUv + P[i] * 12.0 * px).rgb;
        bloom += max(a - 0.85, 0.0) * 0.6 + max(b - 0.85, 0.0) * 0.4;
      }
      col += bloom / 12.0 * 1.2;
      col *= grade;
      col = aces(col * 1.08);
      // Winieta i lekkie podbicie nasycenia
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.12);
      vec2 q = vUv - 0.5;
      col *= mix(0.55, 1.0, smoothstep(0.78, 0.28, length(q * vec2(1.0, 1.25))));
      gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0/2.2)), 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene();
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

let pixel = 3;
function resize() {
  const W = window.innerWidth, H = window.innerHeight;
  const lw = Math.max(160, Math.round(W / pixel)), lh = Math.max(90, Math.round(H / pixel));
  renderer.setPixelRatio(1);
  renderer.setSize(lw, lh, false);
  rt.setSize(lw, lh);
  post.uniforms.res.value.set(lw, lh);
  camera.aspect = W / H; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
applyMode();

// ---------- sterowanie ----------
const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyN') { mode = mode === 'evening' ? 'night' : 'evening'; applyMode(); }
  if (e.code === 'KeyP') post.uniforms.enabled.value = 1 - post.uniforms.enabled.value;
  if (e.code === 'KeyH') $('#help').style.display = $('#help').style.display === 'none' ? '' : 'none';
  if (e.code === 'Digit1') { pixel = 2; resize(); }
  if (e.code === 'Digit2') { pixel = 3; resize(); }
  if (e.code === 'Digit3') { pixel = 4; resize(); }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
let yaw = -0.4, yawT = -0.4, dist = 16, distT = 16;
const PITCH = 0.74;  // ~42° w dół
window.addEventListener('wheel', (e) => { distT = THREE.MathUtils.clamp(distT + Math.sign(e.deltaY) * 1.5, 8, 28); }, { passive: true });

function collide(p, r) {
  const W = map.w, H = map.h;
  p.x = THREE.MathUtils.clamp(p.x, 1, W - 1); p.z = THREE.MathUtils.clamp(p.z, 1, H - 1);
  for (const [x0, z0, x1, z1] of colliders) {
    const ax0 = x0 - r, ax1 = x1 + r, az0 = z0 - r * 0.6, az1 = z1 + r * 0.6;
    if (p.x <= ax0 || p.x >= ax1 || p.z <= az0 || p.z >= az1) continue;
    const dl = p.x - ax0, dr = ax1 - p.x, du = p.z - az0, dd = az1 - p.z;
    const m = Math.min(dl, dr, du, dd);
    if (m === dl) p.x = ax0; else if (m === dr) p.x = ax1; else if (m === du) p.z = az0; else p.z = az1;
  }
}

// ---------- pętla ----------
const clock = new THREE.Clock();
const ray = new THREE.Raycaster();
const camTarget = new THREE.Vector3().copy(hero.pos);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  if (keys.has('KeyQ')) yawT -= 1.5 * dt;
  if (keys.has('KeyE')) yawT += 1.5 * dt;
  yaw += (yawT - yaw) * Math.min(1, dt * 8);
  dist += (distT - dist) * Math.min(1, dt * 8);

  // Ruch bohatera względem kamery
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (f || r) {
    const len = Math.hypot(f, r);
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const v = (run ? 7.2 : 4.2) * dt / len;
    hero.pos.addScaledVector(fwd, f * v).addScaledVector(right, r * v);
    collide(hero.pos, 0.32);
    hero.dir = Math.abs(r) > Math.abs(f) ? (r > 0 ? 'right' : 'left') : (f > 0 ? 'up' : 'down');
    hero.anim = run ? 'run' : 'walk';
  } else hero.anim = 'idle';
  setFrame(hero, dt, hero.anim === 'idle' ? 2.2 : hero.anim === 'run' ? 11 : 8);

  for (const c of npcs) {
    if (c.walker) {
      const wk = c.walker;
      c.pos.x += wk.v * dt;
      if (c.pos.x > wk.x1 || c.pos.x < wk.x0) { wk.v = -wk.v; c.pos.x = THREE.MathUtils.clamp(c.pos.x, wk.x0, wk.x1); }
      c.dir = wk.v > 0 ? 'right' : 'left'; c.anim = 'walk';
      // Kierunek sprite'a liczony względem kamery
      const sx = Math.cos(yaw) * Math.sign(wk.v);
      c.dir = Math.abs(Math.sin(yaw)) > 0.7 ? (Math.sin(yaw) * Math.sign(wk.v) > 0 ? 'up' : 'down') : (sx > 0 ? 'right' : 'left');
    }
    setFrame(c, dt, c.anim === 'walk' ? 7 : 2);
  }

  // Billboardy: obrót do kamery (tylko wokół pionu) + lekkie odchylenie, żeby piksele nie były spłaszczone
  const lean = -PITCH * 0.32;
  for (const c of [hero, ...npcs]) {
    c.mesh.position.copy(c.pos);
    c.mesh.rotation.set(lean, yaw, 0);
    c.blob.position.set(c.pos.x, 0.015, c.pos.z);
    c.blob.rotation.z = -yaw;
  }
  for (const b of billboards) {
    b.mesh.rotation.set(lean, b.fixed ? 0 : yaw, 0);
    if (b.texs.length > 1) {
      b.t += dt;
      const t = b.texs[Math.floor(b.t * b.fps) % b.texs.length];
      if (b.mesh.material.map !== t) { b.mesh.material.map = t; if (b.glow) b.mesh.material.emissiveMap = t; }
    }
  }

  // Migotanie latarni i okien
  const M = MODES[mode];
  for (const L of lights) {
    const n = Math.sin(time * 7.3 + L.flick) * 0.06 + Math.sin(time * 13.1 + L.flick * 2) * 0.04;
    L.light.intensity = (L.kind === 'lamp' ? M.lamp : M.win) * (1 + n);
  }

  // Dym
  for (const s of puffs) {
    const u = s.userData;
    u.t = (u.t + dt * 0.16) % 1;
    const k = u.t;
    s.position.set(u.origin.x + Math.sin(k * 5 + u.origin.x) * 0.35 + k * 1.6, u.origin.y + k * 4.5, u.origin.z - k * 0.6);
    const sz = 0.5 + k * 1.3; s.scale.set(sz, sz, 1);
    s.material.opacity = (1 - k) * 0.55 * Math.min(1, k * 6);
    s.material.color.set(mode === 'night' ? 0x6a7088 : 0xc8bcb8);
  }

  // Kamera 3/4 za bohaterem
  camTarget.lerp(hero.pos, Math.min(1, dt * 6));
  const look = new THREE.Vector3(camTarget.x, 1.1, camTarget.z);
  camera.position.set(
    look.x + Math.sin(yaw) * Math.cos(PITCH) * dist,
    look.y + Math.sin(PITCH) * dist,
    look.z + Math.cos(yaw) * Math.cos(PITCH) * dist);
  camera.lookAt(look);
  post.uniforms.focus.value = dist;
  post.uniforms.time.value = time;

  // Co zasłania bohatera od strony kamery, robi się półprzezroczyste
  const hit = new Set();
  for (const hy of [0.3, 1.3, 2.3]) {
    const head = new THREE.Vector3(hero.pos.x, hy, hero.pos.z);
    const toHero = head.clone().sub(camera.position);
    const hd = toHero.length();
    ray.set(camera.position, toHero.normalize()); ray.far = hd - 0.6;
    for (const h of ray.intersectObjects(faders, true)) { let o = h.object; while (o.parent && !faders.includes(o)) o = o.parent; hit.add(o); }
  }
  for (const g of faders) {
    const tgt = hit.has(g) ? 0.14 : 1;
    g.userData.fade += (tgt - g.userData.fade) * Math.min(1, dt * 7);
    const a = g.userData.fade;
    g.traverse((m) => { if (m.material) for (const mm of [].concat(m.material)) { mm.opacity = a; mm.depthWrite = a > 0.95; } });
  }

  // Słońce idzie za bohaterem, żeby mapa cieni była ostra wokół niego
  sun.target.position.copy(look);
  sun.position.copy(look).addScaledVector(SUN_DIR, 40);

  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
  requestAnimationFrame(frame);
}
$('#loading').remove();
window.__p25 = { hero, setYaw: (v) => { yaw = yawT = v; }, setMode: (m) => { mode = m; applyMode(); }, keys, post, setDist: (d) => { dist = distT = d; } };
frame();
