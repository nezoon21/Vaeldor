// Renderer 2.5D (HD-2D), etap 1 przenosin (docs/plan_25d.md).
// Interfejs (resize, updateFades, render(scene)) jak dawny renderer 2D, więc logika gry
// się nie zmienia: płaska mapa gry (x, y w pikselach) staje się podłogą świata 3D.
// 1 jednostka = 1 kafelek (16 px). Oś X = x mapy, oś Z = y mapy (południe = +Z).
//
// Co rysuje: ziemię (kafelki mapy), budynki jako bryły (data/buildings3d.json), pozostałe obiekty
// i wszystko z scene.sortables (bohater, NPC, wrogowie, pociski) jako billboardy ze sprite'ów gry.
// Obraz liczony w małej rozdzielczości i powiększany bez wygładzania, potem głębia ostrości,
// poświata i winieta. Canvas gry (#game, 2D) zostaje NAD obrazem 3D jako przezroczysta warstwa
// na efekty ekranowe (scene.post) i odbiera mysz jak dotąd.
// Jeszcze nie ma (kolejne etapy): efektów ziemi i walki (underlay/effects), wnętrz z bryłami ścian,
// pogody, dymu, pełnej pory dnia.
import { Outdoor3D } from './outdoor3d.js';
import * as THREE from './three.js';
import { mergeGroup, mergeLoose } from './merge.js';
import { Player } from '../entities/player.js';
import { Interior3D, interiorVariant } from './interior3d.js';
import { atlasImage } from '../gfx/assets.js';
import { seasonSprite, seasonGround, seasonRoof, OUTER } from '../gfx/season_look.js';
import { edgeWood } from './edgewood.js';
import { waterWheel } from './waterwheel.js';
import { buildBridges } from './bridges.js';
import { Walls3D } from './walls3d.js';
import { wallDoor } from './doors3d.js';
import { CAM } from './camtest.js';

const T = 16;
const YAW_MAX = 35 * Math.PI / 180;   // decyzja Anthony'ego: obrót kamery ograniczony do ±35°
const DYN_YAW = 24 * Math.PI / 180;  // obrót kamery przy rogu budynku
const PITCH = 0.74;                    // ~42° w dół
const LEAN = -PITCH * 0.32;            // lekkie odchylenie billboardów, żeby piksele nie były spłaszczone
// Jakość (etap 7): rozdzielczość 3D (piksele ekranu na piksel), mapa cieni, ile świateł naraz, efekty HD-2D.
// Wybór: ?jakosc=niska|srednia|wysoka albo F8 (zapamiętane). Bez wyboru: średnia, a przy spadku
// poniżej ~38 kl./s gra sama schodzi o poziom niżej, ale najniżej na średnią.
const QUALITY = {
  niska:   { px: 4,   shadow: 1024, lamps: 4,  fx: 0 },
  srednia: { px: 3,   shadow: 2048, lamps: 8,  fx: 1 },
  wysoka:  { px: 2.5, shadow: 2048, lamps: 12, fx: 1 },
};
const Q_ORDER = ['niska', 'srednia', 'wysoka'];

function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function crop(img, x0, y0, x1, y1) { const [c, g] = canvasOf(x1 - x0, y1 - y0); g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0); return c; }
function pixTex(src, repeat) {
  const t = new THREE.Texture(src);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
// Piksele, które nocą świecą ciepło (okna, ogień) z wersji *_night sprite'a; reszta czarna
function glowMask(night, r) {
  const [c, g] = canvasOf(r[2] - r[0], r[3] - r[1]);
  if (!night) return c;
  g.drawImage(night, r[0], r[1], c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!(p[i] > 205 && p[i + 1] > 120 && p[i] - p[i + 2] > 70 && p[i + 3] > 0)) p[i] = p[i + 1] = p[i + 2] = 0;
    p[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

// Płaszczyzna 1×1 z lewym górnym rogiem w (0, 0): skalowana do rozmiaru obrazka
const QUAD = new THREE.PlaneGeometry(1, 1).translate(0.5, -0.5, 0);
const UL_W = 640, UL_H = 480;
// Pory dnia: kolor i siła słońca/księżyca, światło nieba (hemi), kolor nieba i mgły, gęstość mgły, grading
const SKY = [
  [0,    { sun: [0.55, 0.65, 1], sunI: 0.5, hemi: [0.25, 0.32, 0.55], hemiI: 0.3, ground: [0.08, 0.07, 0.09], sky: [0.03, 0.05, 0.1], fog: 0.017, grade: [0.88, 0.96, 1.14] }],
  [4.8,  { sun: [0.55, 0.65, 1], sunI: 0.45, hemi: [0.28, 0.32, 0.55], hemiI: 0.32, ground: [0.08, 0.07, 0.09], sky: [0.05, 0.06, 0.12], fog: 0.017, grade: [0.9, 0.96, 1.12] }],
  [6,    { sun: [1, 0.62, 0.58], sunI: 1.6, hemi: [0.7, 0.55, 0.68], hemiI: 1.0, ground: [0.3, 0.22, 0.2], sky: [0.46, 0.33, 0.42], fog: 0.014, grade: [1.04, 0.95, 1.02] }],
  [8,    { sun: [1, 0.9, 0.78], sunI: 2.4, hemi: [0.72, 0.78, 0.88], hemiI: 1.05, ground: [0.4, 0.33, 0.24], sky: [0.44, 0.48, 0.55], fog: 0.009, grade: [1.02, 1, 0.97] }],
  [12,   { sun: [1, 0.97, 0.9], sunI: 2.8, hemi: [0.75, 0.8, 0.9], hemiI: 1.15, ground: [0.42, 0.35, 0.25], sky: [0.5, 0.56, 0.62], fog: 0.008, grade: [1, 1, 0.98] }],
  [16.5, { sun: [1, 0.84, 0.62], sunI: 2.6, hemi: [0.75, 0.76, 0.85], hemiI: 1.1, ground: [0.42, 0.33, 0.22], sky: [0.46, 0.42, 0.44], fog: 0.009, grade: [1.05, 0.99, 0.92] }],
  [19,   { sun: [1, 0.52, 0.32], sunI: 1.9, hemi: [0.66, 0.5, 0.56], hemiI: 0.95, ground: [0.32, 0.2, 0.15], sky: [0.42, 0.24, 0.27], fog: 0.012, grade: [1.08, 0.93, 0.88] }],
  [20.6, { sun: [0.55, 0.65, 1], sunI: 0.6, hemi: [0.3, 0.36, 0.6], hemiI: 0.4, ground: [0.1, 0.08, 0.1], sky: [0.08, 0.09, 0.18], fog: 0.016, grade: [0.9, 0.96, 1.12] }],
  [24,   null],
];
SKY[SKY.length - 1][1] = SKY[0][1];
function skyAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = 0; while (SKY[i + 1][0] < h) i++;
  const [h0, a] = SKY[i], [h1, b] = SKY[i + 1], k = (h - h0) / (h1 - h0);
  const out = {};
  for (const key of Object.keys(a)) out[key] = Array.isArray(a[key]) ? a[key].map((v, j) => v + (b[key][j] - v) * k) : a[key] + (b[key] - a[key]) * k;
  return out;
}
// Słońce wschodzi na wschodzie (+X), w południe stoi na południu (oświetla fasady), zachodzi na zachodzie.
// Nocą światło kierunkowe to księżyc z wysoka, z lewej.
function sunDirAt(h) {
  if (h >= 5.6 && h <= 20.2) {
    const a = (h - 5.6) / 14.6 * Math.PI;
    return new THREE.Vector3(Math.cos(a), Math.max(0.2, Math.sin(a) * 0.95), 0.25 + Math.sin(a) * 0.45).normalize();
  }
  return new THREE.Vector3(-0.45, 0.8, 0.35).normalize();
}   // obszar warstwy ziemi wokół kamery (piksele świata)
function smokeTexture() {
  const [c, g] = canvasOf(16, 16);
  g.fillStyle = '#8c8890'; g.beginPath(); g.arc(8, 8, 6, 0, 7); g.fill();
  g.fillStyle = '#b4b0b4'; g.beginPath(); g.arc(7, 7, 4, 0, 7); g.fill();
  g.fillStyle = '#d4d0d0'; g.fillRect(6, 4, 3, 1);
  return pixTex(c);
}

let blobTex = null;
function blobTexture() {                                // miękka plama cienia pod beczką, studnią, wozem
  if (blobTex) return blobTex;
  const [c, g] = canvasOf(32, 16);
  for (let i = 7; i > 0; i--) { g.fillStyle = 'rgba(16,10,20,0.11)'; g.beginPath(); g.ellipse(16, 8, i * 2.2, i * 1.1, 0, 0, 7); g.fill(); }
  return (blobTex = pixTex(c));
}

export class Renderer3D {
  constructor(canvas, tile, targetTilesW = 26) {
    this.canvas = canvas;                         // #game: warstwa 2D nad obrazem 3D
    this.ctx = canvas.getContext('2d');
    this.tile = tile;
    this.targetTilesW = targetTilesW;
    this.scale = 3; this.viewW = 320; this.viewH = 180; this.cssScale = 1;
    canvas.style.background = 'transparent';
    this.gl = document.createElement('canvas');
    this.gl.id = 'game3d';
    Object.assign(this.gl.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', imageRendering: 'pixelated' });
    Object.assign(canvas.style, { position: 'fixed', inset: '0' });
    canvas.parentNode.insertBefore(this.gl, canvas);

    const r = this.three = new THREE.WebGLRenderer({ canvas: this.gl, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.5, 140);
    this.yaw = 0; this.yawT = 0; this.dist = 17;
    this.dynCam = { on: localStorage.getItem('vaeldor.dynCam') === '1', yaw: 0, rate: 0, t: 0 };
    this.yawView = 0;
    this.texCache = new WeakMap();
    this.ray = new THREE.Raycaster();
    this.world = null;
    this.cfg = null;
    // Oryginalne grafiki budynków (gra może je rozciągać dla perspektywy 2D, a prostokąty w JSON są z oryginału)
    const load = (src) => atlasImage(src.replace(/^assets\//, '')) || new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    fetch('assets/manifest.json').then((x) => x.json()).then(async (m) => { this.tileSet = m.tiles; this.tileImg = await load('assets/' + m.tiles.image); });
    fetch('data/buildings3d.json').then((x) => x.json()).then(async (j) => {
      for (const [k, v] of Object.entries(j)) {
        if (k.startsWith('_')) continue;
        [v.day, v.night] = await Promise.all([load(`assets/sprites/${k}.png`), load(`assets/sprites/${k}_night.png`)]);
      }
      this.cfg = j;
    });
    const qp = new URLSearchParams(location.search).get('jakosc');
    const qs = localStorage.getItem('vaeldor.jakosc');
    this.qForced = !!(QUALITY[qp] || QUALITY[qs]);
    this.q = QUALITY[qp] ? qp : QUALITY[qs] ? qs : 'srednia';
    this.fps = { t0: 0, n: 0, low: 0 };
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'F8') return;
      e.preventDefault();
      this.setQuality(Q_ORDER[(Q_ORDER.indexOf(this.q) + 1) % Q_ORDER.length], true);
    });
    this.initPost();
    // Obrót kamery: przecinek / kropka (Q/E są zajęte przez umiejętności), z powrotem: kreska ukośna
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Slash') this.yawT = 0;
      if (e.code === 'F2') { e.preventDefault(); this.dynCam.on = !this.dynCam.on; localStorage.setItem('vaeldor.dynCam', this.dynCam.on ? '1' : '0'); }
    });
    this.keys = new Set();
    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    // Zoom proporcjonalny i w wąskim zakresie: gładzik wysyła dziesiątki zdarzeń i jedno przesunięcie palcami oddalało kamerę do końca
    window.addEventListener('wheel', (e) => { this.dist = THREE.MathUtils.clamp(this.dist + THREE.MathUtils.clamp(e.deltaY * 0.008, -0.5, 0.5), 14, 19); }, { passive: true });
  }

  // Ten sam podział co w 2D (viewW/viewH to obszar logiki kamery gry), plus mała rozdzielczość 3D
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const devW = Math.floor(window.innerWidth * dpr), devH = Math.floor(window.innerHeight * dpr);
    this.scale = Math.max(1, Math.round(devW / (this.targetTilesW * this.tile)));
    this.viewW = Math.ceil(devW / this.scale);
    this.viewH = Math.ceil(devH / this.scale);
    this.cssScale = this.scale / dpr;
    this.canvas.width = this.viewW; this.canvas.height = this.viewH;
    // Obraz 3D: ok. 3 piksele ekranu (CSS) na piksel
    const px = QUALITY[this.q].px;
    const lw = Math.max(160, Math.round(window.innerWidth / px)), lh = Math.max(90, Math.round(window.innerHeight / px));
    this.three.setPixelRatio(1);
    this.three.setSize(lw, lh, false);
    this.rt.setSize(lw, lh);
    this.post.uniforms.res.value.set(lw, lh);
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  // Punkt świata gry (x, y w pikselach mapy, `up` pikseli nad ziemią) na ekranie, w pikselach CSS okna.
  // Używają tego dymki, podpowiedź „E” i znaczniki stanu nad bohaterem.
  toScreen(x, y, up = 0) {
    const lean = this.lean ?? LEAN, h = up / T, back = h * Math.sin(-lean);   // billboardy są lekko odchylone od kamery
    const q = new THREE.Vector3(x / T - Math.sin(this.yawView) * back, h * Math.cos(lean), y / T - Math.cos(this.yawView) * back).project(this.camera);
    return { x: (q.x + 1) / 2 * window.innerWidth, y: (1 - q.y) / 2 * window.innerHeight };
  }

  setQuality(q, byUser) {
    this.q = q; if (byUser) { this.qForced = true; localStorage.setItem('vaeldor.jakosc', q); }
    this.dispose(); this.world = null;          // przebudowa scen (inna liczba świateł, mapa cieni)
    this.resize();
    let el = document.getElementById('r3d-q');
    if (!el) {
      el = document.createElement('div'); el.id = 'r3d-q';
      Object.assign(el.style, { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', padding: '6px 14px', background: 'rgba(10,8,12,.8)', color: '#f0dcb0', font: '14px monospace', border: '1px solid #6a5030', zIndex: 50, pointerEvents: 'none' });
      document.body.appendChild(el);
    }
    el.textContent = 'Jakość grafiki: ' + q + (byUser ? '' : ' (automatycznie)');
    el.style.opacity = 1; clearTimeout(this.qTimer); this.qTimer = setTimeout(() => { el.style.opacity = 0; }, 1600);
  }

  // Auto-jakość: średnia liczba klatek co 4 s; dwa słabe okna z rzędu = poziom niżej (tylko bez ręcznego wyboru)
  watchFps() {
    const now = performance.now(), f = this.fps;
    if (!f.t0) f.t0 = now;
    f.n++;
    if (now - f.t0 < 4000) return;
    const fps = f.n * 1000 / (now - f.t0);
    f.t0 = now; f.n = 0; this.lastFps = fps;
    if (document.hidden || this.qForced) return;
    f.low = fps < 38 && !document.hidden && document.hasFocus() ? f.low + 1 : 0;   // karta w tle to nie słaby sprzęt
    const i = Q_ORDER.indexOf(this.q);
    if (f.low >= 2 && i > 1) { f.low = 0; this.setQuality(Q_ORDER[i - 1], false); }
  }

  updateFades() { /* w 3D zasłaniające bryły przezroczystnieją same (render: raycast do bohatera) */ }

  tex(img) {
    let t = this.texCache.get(img);
    if (!t) { t = pixTex(img); this.texCache.set(img, t); }
    return t;
  }

  // Tekstura billboardu z płótna: każde miejsce w puli ma własne (po jednej na rozmiar) i wgrywa je na kartę tylko,
  // gdy zmienił się obraz. Postać z bronią jest składana od nowa co klatkę, więc pamięć podręczna po płótnie
  // (tex) tworzyłaby kilkadziesiąt tekstur na sekundę, których nikt nie zwalnia. Płótno przerysowane w miejscu: ver++.
  slotTex(hd, img) {
    const u = hd.userData, key = img.width * 8192 + img.height;
    const map = u.texBySize || (u.texBySize = new Map());
    let t = map.get(key);
    if (!t) map.set(key, t = pixTex(img));
    else if (t.image !== img || t.userData.ver !== img.ver) { t.image = img; t.needsUpdate = true; }
    t.userData.ver = img.ver;
    return t;
  }

  // ---------- budowa świata (raz na mapę) ----------
  build(world) {
    // Raz zbudowana mapa zostaje w pamięci: wejście do domu to podmiana sceny, bez składania i kompilacji shaderów
    this.built = this.built || new Map();
    const hit = this.built.get(world);
    if (hit) { Object.assign(this, hit); this.world = world; return; }
    this.fenceKit = null;
    this.world = world;
    const scene = this.scene = new THREE.Scene();
    this.faders = []; this.statics = []; this.lampPool = []; this.chimneys = []; this.corners = []; this.loose = [];
    // Ziemia: gotowy canvas terenu z gry (kafelki, płaskie dekoracje)
    const W = world.w, H = world.h;
    // Na zewnątrz ziemia składana od nowa z kafelków (canvas gry ma namalowane cienie 2D, w 3D rzuca je słońce)
    // Wnętrza 3D (koncepcje ?wnetrze=A|B): własna podłoga, mury, meble i światło
    this.inter = world.indoor && interiorVariant() ? new Interior3D(this, world, interiorVariant()) : null;
    const groundImg = world.indoor ? world.ground : this.tileGround(world);
    this.groundMat = new THREE.MeshLambertMaterial({ map: pixTex(groundImg) });
    scene.userData.ground = groundImg; scene.userData.roofs = [];     // oryginały do barw pór roku
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.groundMat);
    ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0, H / 2); ground.receiveShadow = true;
    if (!this.inter) scene.add(ground);
    if (!world.indoor) {
      const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x3c5a2c }));
      // poza mapą: trawa w plamki i kępy zamiast gładkiej zielonej płachty (kolor pory roku ją barwi)
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 128, 128);
      let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 900; i++) { g.fillStyle = ['#b4b4b4', '#c4c4c4', '#f4f4f4', '#ffffff', '#989898'][(rnd() * 5) | 0]; g.fillRect((rnd() * 126) | 0, (rnd() * 126) | 0, 2, rnd() < 0.3 ? 4 : 2); }
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(38, 38); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
      outer.material.map = tex;
      outer.rotation.x = -Math.PI / 2; outer.position.set(W / 2, -0.03, H / 2); outer.receiveShadow = true;
      scene.add(outer);
      scene.userData.outer = outer;
      const wood = edgeWood(world, T);
      if (wood) { scene.add(wood); scene.userData.wood = wood; }
    }
    if (world.indoor && !this.inter) this.buildWalls(world);
    // Linia tylnej ściany wnętrza: meble przy niej stoją frontem do sali, nie obracają się z kamerą
    this.backY = Math.max(-1e9, ...world.objects.filter((o) => o.def.kind === 'wall').map((o) => o.y));
    // Trawa, kwiaty, grzyby: w 2D płaskie na ziemi, tu małe billboardy
    this.outdoor = world.indoor ? null : new Outdoor3D(this, world, T);
    // Mury Hollowmere w 3D zastępują płaską palisadę (kolizje zostają z mapy)
    this.walls = world.id === 'hollowmere' ? new Walls3D(this, world) : null;
    this.wheel = world.id === 'hollowmere' ? waterWheel(this.scene) : null;
    this.bridges = world.id === 'hollowmere' && !location.search.includes('stary') ? buildBridges(this.scene, world) : null;
    for (const o of world.objects) {
      if (this.inter && this.inter.owns(o)) continue;
      if (this.walls && /^pal_/.test(o.def.name || '')) continue;
      const cfg = this.cfg && this.cfg[o.def.name];
      if (cfg && o.def.kind === 'building') this.addBuilding(o, cfg);
      else this.addStatic(o);
    }
    // Światło
    this.hemi = new THREE.HemisphereLight(0xb0b8d0, 0x5a4430, 1);
    this.sun = new THREE.DirectionalLight(0xffd6a0, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(QUALITY[this.q].shadow);
    const sc = this.sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    scene.add(this.hemi, this.sun, this.sun.target);
    scene.fog = new THREE.FogExp2(0x4a3a40, 0.011);
    for (let i = 0; i < QUALITY[this.q].lamps; i++) { const pl = new THREE.PointLight(0xffb45a, 0, 9, 2); scene.add(pl); this.lampPool.push(pl); }
    this.dyn = [];    // pula billboardów dla scene.sortables
    // Warstwa ziemi rysowana co klatkę przez grę (scene.underlay: cienie stóp, kurz, kałuże, znaczniki ataków)
    [this.ulC, this.ulX] = canvasOf(UL_W, UL_H);
    this.ulTex = pixTex(this.ulC);
    this.ul = new THREE.Mesh(new THREE.PlaneGeometry(UL_W / T, UL_H / T), new THREE.MeshBasicMaterial({ map: this.ulTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.ul.rotation.x = -Math.PI / 2; this.ul.position.y = 0.01;
    scene.add(this.ul);
    // Dym z kominów
    this.puffs = [];
    const smokeT = smokeTexture();
    for (const ch of this.chimneys) for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false }));
      sp.userData = { origin: ch, t: i / 9 };
      scene.add(sp); this.puffs.push(sp);
    }
    // nieruchome bryły (budynki, mury, płoty) scalone: kilka razy mniej wywołań rysowania, ten sam obraz
    for (const g of this.faders) if (g.userData.solid) mergeGroup(g);
    mergeLoose(scene, this.loose); this.loose = [];

    const keep = {};
    for (const k of ['scene', 'inter', 'walls', 'faders', 'statics', 'lampPool', 'chimneys', 'corners', 'groundMat', 'backY', 'hemi', 'sun', 'dyn', 'ul', 'ulC', 'ulX', 'ulTex', 'puffs', 'outdoor']) keep[k] = this[k];
    this.built.set(world, keep);
  }

  // Wszystkie mapy z góry (przy ekranie wczytywania): sceny, tekstury na karcie i skompilowane shadery
  async prebuild(worlds, onStep) {
    let i = 0;
    for (const w of worlds) {
      await this.warm(w);
      // jedna prawdziwa klatka z całą mapą naraz: wysyła geometrię, tekstury i shadery cieni na kartę
      const culled = [];
      this.scene.traverse((m) => { if (m.frustumCulled) { culled.push(m); m.frustumCulled = false; } });
      this.camera.position.set(w.w / 2, 30, w.h + 20); this.camera.lookAt(w.w / 2, 0, w.h / 2);
      this.sun.target.position.set(w.w / 2, 0, w.h / 2); this.sun.position.set(w.w / 2, 30, w.h / 2 + 10);
      this.three.setRenderTarget(this.rt); this.three.render(this.scene, this.camera); this.three.setRenderTarget(null);
      for (const m of culled) m.frustumCulled = true;
      if (onStep) onStep(++i / worlds.length);
    }
  }

  // Mury wnętrza: każdy kafelek „wall” to bryła. Ściany za podłogą i z boków mają 3 kafelki wysokości,
  // a mur od strony kamery (pod najniższym rzędem podłogi) jest niski, żeby było widać salę (przekrój).
  buildWalls(world) {
    const W = world.w, H = world.h;
    const isWall = (x, y) => x >= 0 && y >= 0 && x < W && y < H && world.kindAt(x, y) === 'wall';
    let lastFloor = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (world.kindAt(x, y) !== 'wall') lastFloor = Math.max(lastFloor, y);
    const hOf = (x, y) => (!isWall(x, y) ? 0 : y > lastFloor ? 0.45 : 3);
    const side = [], sideUv = [], top = [], topUv = [];
    const quad = (arr, uvArr, a, b, c, d, u, v) => {
      arr.push(...a, ...b, ...c, ...a, ...c, ...d);
      uvArr.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v);
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = hOf(x, y); if (!h) continue;
      quad(top, topUv, [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y], 1, 1);
      // boki tam, gdzie sąsiad jest niższy (podłoga albo niski mur)
      const faces = [
        [0, 1, [x, 0, y + 1], [x + 1, 0, y + 1]],     // południe
        [0, -1, [x + 1, 0, y], [x, 0, y]],            // północ
        [1, 0, [x + 1, 0, y + 1], [x + 1, 0, y]],     // wschód
        [-1, 0, [x, 0, y], [x, 0, y + 1]],            // zachód
      ];
      for (const [dx, dy, p0, p1] of faces) {
        const nh = hOf(x + dx, y + dy);
        if (nh >= h) continue;
        quad(side, sideUv, [p0[0], nh, p0[2]], [p1[0], nh, p1[2]], [p1[0], h, p1[2]], [p0[0], h, p0[2]], 1, h - nh);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...side, ...top], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([...sideUv, ...topUv], 2));
    g.addGroup(0, side.length / 3, 0); g.addGroup(side.length / 3, top.length / 3, 1);
    g.computeVertexNormals();
    const [wx, wy] = this.tileSet.wall[0];
    const wallTex = pixTex(crop(this.tileImg, wx, wy, wx + T, wy + T), true);
    const mesh = new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ map: wallTex }), new THREE.MeshLambertMaterial({ color: 0x17121a })]);
    mesh.castShadow = mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  tileGround(world) {
    const { grass, path } = this.tileSet, W = world.w, H = world.h;
    const isPath = (x, y) => x >= 0 && y >= 0 && x < W && y < H && world.kindAt(x, y) === 'path';
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
    const corner = (cx, cy) => (isPath(cx - 1, cy - 1) || isPath(cx, cy - 1) || isPath(cx - 1, cy) || isPath(cx, cy) ? 1 : 0);
    const [c, g] = canvasOf(W * T, H * T);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = world.kindAt(x, y);
      if (k !== 'grass' && k !== 'path') { g.drawImage(world.ground, x * T, y * T, T, T, x * T, y * T, T, T); continue; }
      const idx = corner(x, y) * 8 + corner(x + 1, y) * 4 + corner(x, y + 1) * 2 + corner(x + 1, y + 1);
      const [sx, sy] = idx === 0 ? grass[(x * 7 + y * 13 + (hash(x, y) % 3)) % grass.length] : path[(x * 5 + y * 11) % 4][idx];
      g.drawImage(this.tileImg, sx, sy, T, T, x * T, y * T, T, T);
    }
    return c;
  }

  dispose() {
    for (const { scene } of (this.built || new Map()).values()) scene.traverse((m) => {
      if (m.geometry && m.geometry !== QUAD) m.geometry.dispose();
      if (m.material) for (const mm of [].concat(m.material)) mm.dispose();
    });
    this.built = new Map();
  }

  addBuilding(o, cfg) {
    const def = o.def, day = cfg.day || def.frames[0], night = cfg.night || null;
    const [wx0, , wx1] = cfg.wall;
    const w = (wx1 - wx0) / T, h = (cfg.wall[3] - cfg.wall[1]) / T;
    const d = (def.base ? def.base.h : 50) / T * cfg.depth;
    const cx = (o.x - def.foot.x + (wx0 + wx1) / 2) / T, zF = o.y / T, cz = zF - d / 2;
    const g = new THREE.Group(); g.position.set(cx, 0, cz);
    this.corners.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: zF });
    const front = new THREE.MeshLambertMaterial({ map: pixTex(crop(day, ...cfg.wall)), emissiveMap: pixTex(glowMask(night, cfg.wall)), emissive: 0xffb060, transparent: true });
    const sideC = crop(day, ...cfg.side);
    const sideT = pixTex(sideC, true); sideT.repeat.set(d * T / sideC.width, 1);
    const sideGT = pixTex(glowMask(night, cfg.side), true); sideGT.repeat.copy(sideT.repeat);
    const side = new THREE.MeshLambertMaterial({ map: sideT, emissiveMap: sideGT, emissive: 0xffb060, transparent: true });
    const backT = pixTex(sideC, true); backT.repeat.set(w * T / sideC.width, 1);
    const back = new THREE.MeshLambertMaterial({ map: backT, transparent: true });
    const dark = new THREE.MeshLambertMaterial({ color: 0x2a2018, transparent: true });
    g.userData.glow = [front, side];
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, dark, dark, front, back]);
    box.position.y = h / 2; box.castShadow = box.receiveShadow = true; g.add(box);
    // Dach dwuspadowy, okap, gąsior, szczyty
    const rc = crop(day, ...cfg.roof);
    const rise = (d / 2) * cfg.pitch * 1.6, ohX = 0.35, ohZ = 0.55;
    const roof = new THREE.Mesh(roofGeo(w, d, rise, ohX, ohZ, rc.width, rc.height), new THREE.MeshLambertMaterial({ map: pixTex(rc, true), side: THREE.DoubleSide, transparent: true }));
    roof.position.y = h; roof.castShadow = roof.receiveShadow = true; g.add(roof);
    this.scene.userData.roofs.push({ mesh: roof, base: rc });
    const wood = new THREE.MeshLambertMaterial({ color: 0x3b2516, transparent: true });
    const drop = rise * (ohZ / (d / 2));
    for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w + ohX * 2, 0.16, 0.12), wood); b.position.set(0, h - drop - 0.08, s * (d / 2 + ohZ)); b.castShadow = true; g.add(b); }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + ohX * 2 + 0.1, 0.2, 0.28), wood); ridge.position.set(0, h + rise + 0.02, 0); ridge.castShadow = true; g.add(ridge);
    const gt = pixTex(sideC, true);
    for (const [x, flip] of [[-w / 2, true], [w / 2, false]]) {
      const m = new THREE.Mesh(gableGeo(d, rise, x, flip, sideC.width, sideC.height), new THREE.MeshLambertMaterial({ map: gt, transparent: true }));
      m.position.y = h; m.castShadow = m.receiveShadow = true; g.add(m);
    }
    if (cfg.door) {
      const [x0, y0, x1, y1] = cfg.door;
      const door = wallDoor(crop(day, x0, y0, x1, y1), (x1 - x0) / T, (y1 - y0) / T, { frame: cfg.frame, hood: cfg.hood ? crop(day, ...cfg.roof) : null });
      door.position.set(((x0 + x1) / 2 - (wx0 + wx1) / 2) / T, (cfg.wall[3] - y1) / T, d / 2);
      g.add(door);
    }
    if (def.smoke) {
      const sx = def.smoke[0];
      const ch = crop(day, Math.max(0, sx - 5), 1, sx + 6, 18);
      const cw = ch.width / T, chH = rise + 1.6;
      const m = new THREE.Mesh(new THREE.BoxGeometry(cw, chH, cw), new THREE.MeshLambertMaterial({ map: pixTex(ch, true), transparent: true }));
      m.position.set((sx - (wx0 + wx1) / 2) / T, h + chH / 2 - 0.2, -d * 0.18); m.castShadow = true; g.add(m);
      this.chimneys.push(new THREE.Vector3(cx + m.position.x, h + chH - 0.1, cz + m.position.z));
    }
    g.userData.fade = 1; g.userData.solid = true;
    this.faders.push(g);
    this.scene.add(g);
  }

  // Płot z prawdziwych słupków i żerdzi (nie billboard), więc wygląda dobrze z każdego kąta.
  // Pora roku: nowa tekstura ziemi i dachów (sprite'y roślin podmieniają się w pętli klatki)
  applySeason(look) {
    const u = this.scene.userData;
    u.season = look.key;
    const trees = this.world.objects.filter((o) => /^(oak|birch)/.test(o.def.name || ''));
    this.groundMat.map.dispose();
    this.groundMat.map = pixTex(seasonGround(u.ground, look, trees));
    for (const r of u.roofs) { r.mesh.material.map.dispose(); r.mesh.material.map = pixTex(seasonRoof(r.base, look), true); }
    if (u.outer) u.outer.material.color.setHex(OUTER[look.season]);
  }

  addFence(o) {
    if (!this.fenceKit || this.fenceKit.world !== this.world) {
      const tex = (base, dark, light) => {
        const [c, g] = canvasOf(8, 8);
        g.fillStyle = base; g.fillRect(0, 0, 8, 8);
        g.fillStyle = dark; for (const [x, y, h] of [[1, 0, 5], [4, 3, 5], [6, 1, 3], [0, 6, 2]]) g.fillRect(x, y, 1, h);
        g.fillStyle = light; for (const [x, y, h] of [[2, 1, 3], [5, 5, 2], [7, 4, 3]]) g.fillRect(x, y, 1, h);
        return new THREE.MeshLambertMaterial({ map: pixTex(c) });
      };
      const set = new Set(this.world.objects.filter((b) => /^fence_[hv]$/.test(b.def.name || '')).map((b) => `${b.def.name},${b.x},${b.y}`));
      this.fenceKit = {
        world: this.world, set, posts: new Set(),
        post: tex('#8a5436', '#5a3228', '#a86c48'), cap: tex('#a06844', '#6a3c2c', '#c08a60'), rail: tex('#7a4634', '#4a2826', '#965c40'),
        gPost: new THREE.BoxGeometry(0.2, 0.74, 0.2), gCap: new THREE.BoxGeometry(0.14, 0.1, 0.14), gRail: new THREE.BoxGeometry(1, 0.1, 0.07),
      };
    }
    const k = this.fenceKit, v = o.def.name === 'fence_v';
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.loose.push(m); return m; };
    const post = (px, py) => {
      const key = `${px},${py}`; if (k.posts.has(key)) return; k.posts.add(key);
      add(k.gPost, k.post, px / T, 0.37, py / T); add(k.gCap, k.cap, px / T, 0.78, py / T);
    };
    const seg = (ax, ay, bx, by) => {
      post(ax, ay); post(bx, by);
      for (const h of [0.27, 0.55]) add(k.gRail, k.rail, (ax + bx) / 2 / T, h, (ay + by) / 2 / T).rotation.y = ax === bx ? Math.PI / 2 : 0;
    };
    if (!v) { seg(o.x - T / 2, o.y, o.x + T / 2, o.y); return; }
    seg(o.x, o.y - T, o.x, o.y);
    // ostatni odcinek pionowy domyka się z poziomym rzędem poniżej
    const below = o.y + T;
    if (!k.set.has(`fence_v,${o.x},${below}`) && (k.set.has(`fence_h,${o.x - T / 2},${below}`) || k.set.has(`fence_h,${o.x + T / 2},${below}`))) seg(o.x, o.y, o.x, below);
  }

  // Ozdoby świąteczne w przestrzeni świata (world/festival.js): sznury i girlandy to prawdziwe linie 3D między
  // punktami zaczepienia, lampiony wiszą na nich jako osobne billboardy; wieńce i lampiony przy drzwiach leżą na ścianie.
  // Punkty w pikselach mapy: x, z (stopy), h (wysokość). Sznur przy latarni uwzględnia odchylenie jej billboardu.
  updateStrings(scene) {
    const list = scene.strings || [], wall = scene.mounted || [];
    let store = this.scene.userData.fest;
    if (!store) { if (!list.length && !wall.length) return; store = this.scene.userData.fest = new Map(); }
    for (const e of store.values()) e.group.visible = false;
    const glow = 0.3 + 0.85 * (scene.nightImages || 0), N = 24;
    const lean = this.lean ?? LEAN, sy = Math.sin(this.yawView), cy = Math.cos(this.yawView);
    const point = (v, x, z, h) => { const back = (h / T) * Math.sin(-lean); return v.set(x / T - sy * back, (h / T) * Math.cos(lean), z / T - cy * back); };
    const sprite = (img, emit) => {
      const m = new THREE.Mesh(QUAD, new THREE.MeshLambertMaterial({ map: this.tex(img), alphaTest: 0.5, side: THREE.DoubleSide }));
      if (emit) { m.material.emissiveMap = this.tex(img); m.material.emissive.setScalar(glow); }
      m.scale.set(img.width / T, img.height / T, 1); m.position.x = -img.width / 2 / T;
      const holder = new THREE.Group(); holder.rotation.order = 'YXZ'; holder.add(m); holder.userData.mesh = m;
      return holder;
    };
    for (const s of list) {
      let e = store.get(s.key);
      if (!e) {
        e = { group: new THREE.Group(), lines: [], hung: [] };
        s.rope.forEach((color) => {
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 3), 3));
          const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; e.group.add(l); e.lines.push(l);
        });
        for (const h of s.hung) { const o = sprite(h.img, h.glow); e.group.add(o); e.hung.push(o); }
        store.set(s.key, e); this.scene.add(e.group);
      }
      e.group.visible = true;
      const at = (v, u, drop = 0) => point(v, s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u, s.a[2] + (s.b[2] - s.a[2]) * u - s.sag * 4 * u * (1 - u) - drop);
      const v = new THREE.Vector3();
      e.lines.forEach((l, k) => {                              // grubość: równoległe linie co 1 px niżej
        const a = l.geometry.attributes.position;
        for (let i = 0; i <= N; i++) { at(v, i / N, k * 1.1); a.setXYZ(i, v.x, v.y, v.z); }
        a.needsUpdate = true; l.material.color.set(s.rope[k]).multiplyScalar(1 - 0.35 * (scene.nightImages || 0));
      });
      s.hung.forEach((h, i) => {
        const o = e.hung[i]; at(o.position, h.u); o.rotation.set(lean, this.yawView, 0);
        const m = o.userData.mesh; m.position.y = (h.up || 0) / T; if (h.glow) m.material.emissive.setScalar(glow);
      });
    }
    for (const w of wall) {
      let e = store.get(w.key);
      if (!e) { const o = sprite(w.img, w.glow); e = { group: o }; store.set(w.key, e); this.scene.add(o); }
      e.group.visible = true; e.group.position.set(w.x / T, w.h / T, w.z / T);
      if (w.glow) e.group.userData.mesh.material.emissive.setScalar(glow);
    }
  }

  addStatic(o) {
    const def = o.def;
    if (/^fence_[hv]$/.test(def.name || '')) { this.addFence(o); return; }
    const holder = new THREE.Group();
    const mesh = new THREE.Mesh(QUAD, new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: def.kind === 'tree' }));
    mesh.castShadow = !/^(tallgrass|flowers|mushrooms)/.test(def.name || '');
    mesh.receiveShadow = true;
    mesh.scale.set(def.w / T, def.h / T, 1);
    mesh.position.set(-def.foot.x / T, def.foot.y / T, 0);
    holder.add(mesh);
    holder.position.set(o.x / T, 0, o.y / T);
    holder.rotation.order = 'YXZ';
    if (def.flat) {
      // Dywany, wycieraczki: leżą na podłodze
      holder.rotation.set(-Math.PI / 2, 0, 0); holder.position.y = 0.012;
      mesh.castShadow = false; mesh.material.alphaTest = 0.1;
      holder.userData = { obj: o, mesh, flat: true, fade: 1 };
      this.statics.push(holder); this.scene.add(holder);
      return;
    }
    if (def.kind === 'door_side') {
      // Drzwi pokoi: bryła z framugą przed tylną ścianą, lekko rozświetlona, żeby nie ginęła w drewnie
      const img = def.frames[0], door = wallDoor(crop(img, 0, 0, def.w, def.h), def.w / T, def.h / T, { frame: 'wood', glow: 0.3 });
      door.position.set(o.x / T, 0, this.backY / T + 0.07);
      door.userData = { obj: o };
      this.scene.add(door);
      return;
    }
    if (def.kind === 'wall') {
      // Tylna ściana wnętrza (grafika gry) stoi pionowo tuż przed bryłą muru
      holder.position.z += 0.03; mesh.castShadow = false;
      holder.userData = { obj: o, mesh, wall: true, fade: 1 };
      this.statics.push(holder); this.scene.add(holder);
      return;
    }
    // Płaskie rzeczy (płoty, palisada, wóz) stoją frontem na południe, reszta obraca się do kamery
    holder.userData = { obj: o, mesh, fixed: /^(fence_h|pal_|cart|pen_|signpost)/.test(def.name || '') || def.w >= 64 || (this.world.indoor && o.y < this.backY + 22), fade: 1 };
    if (def.kind === 'tree' || holder.userData.fixed) { mesh.material.transparent = true; this.faders.push(holder); }
    this.statics.push(holder);
    this.scene.add(holder);
    const name = def.name || '';
    if (this.world.indoor || !/^(cart|well|barrel_stack|pa_barrel|pa_crate|sack)/.test(name)) return;
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(def.w * 1.05 / T, Math.max(0.7, def.w * 0.42 / T)), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(o.x / T, 0.02, o.y / T - 0.18);
    this.scene.add(blob);
    if (name === 'cart') {                              // kilka ciemniejszych warstw z tyłu: po obrocie widać bok
      const back = new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, color: 0xb09c8c });
      for (let i = 1; i <= 4; i++) {
        const slab = new THREE.Mesh(QUAD, back);
        slab.scale.copy(mesh.scale); slab.position.copy(mesh.position); slab.position.z = -i * 0.06;
        holder.add(slab);
      }
      holder.userData.back = back;
    }
  }

  // Kamera „za róg” (F2 włącza/wyłącza): na otwartym terenie stoi prosto, a przy bocznej ścianie budynku
  // obraca się tak, żeby pokazać róg i ścianę. Kąt zależy tylko od miejsca bohatera (nie od tego, w którą
  // stronę idzie), więc gdy stoisz, kamera też stoi. Bez wyprzedzania, żeby nie męczyła oczu.
  updateDyn(world) {
    const d = this.dynCam, pl = window.vaeldor && window.vaeldor.player, now = performance.now();
    const dt = Math.min(0.05, (now - d.t) / 1000); d.t = now;
    if (world !== d.world) { d.world = world; d.yaw = d.rate = 0; }
    if (!pl || dt <= 0) return d;
    let goal = 0;
    if (d.on && !world.indoor && !this.camFx) {
      const x = pl.x / T, z = pl.y / T, ramp = (a) => Math.max(0, Math.min(1, a));
      let east = 0, west = 0;
      for (const c of this.corners) {
        const depth = ramp((z - (c.z0 - 2)) / 2) * ramp((c.z1 + 2 - z) / 2);       // na wysokości bocznej ściany
        if (!depth) continue;
        const side = (gap) => ramp((gap + 1) / 1.5) * ramp((4.5 - gap) / 2.5) * depth;   // gap: kafelki od ściany
        east = Math.max(east, side(x - c.x1)); west = Math.max(west, side(c.x0 - x));
      }
      goal = (east - west) * DYN_YAW;
    }
    // łagodny start i hamowanie, najwyżej ok. 18° na sekundę
    const want = THREE.MathUtils.clamp((goal - d.yaw) * 1.6, -0.32, 0.32);
    d.rate += (want - d.rate) * (1 - Math.exp(-dt * 4));
    d.yaw += d.rate * dt;
    return d;
  }

  // Kamera omija budynki i mury. Widok z góry (A): unosi się wyżej, aż widać bohatera, bez zbliżania.
  // Zza pleców (B): skraca dystans do przeszkody. W obu szybko w jedną stronę, łagodnie z powrotem.
  blocked(look, pitch, dist) {
    const dir = new THREE.Vector3(Math.sin(this.yawView) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yawView) * Math.cos(pitch));
    this.ray.set(look, dir); this.ray.far = dist + 0.5;
    return this.ray.intersectObjects(this.faders.filter((g) => g.userData.solid), true)[0];
  }

  raise(look, pitch, dist) {
    let want = pitch;
    while (want < 1.2 && this.blocked(look, want, dist)) want += 0.08;
    this.camPitch = this.camPitch == null ? want : this.camPitch + (want - this.camPitch) * (want > this.camPitch ? 0.12 : 0.04);
    return this.camPitch;
  }

  avoidWalls(look, pitch, dist) {
    const hit = this.blocked(look, pitch, dist);
    const want = hit ? Math.max(2.5, hit.distance - 0.5) : dist;
    this.camDist = this.camDist == null ? want : this.camDist + (want - this.camDist) * (want < this.camDist ? 0.5 : 0.05);
    return this.camDist;
  }

  // Punkt gry na ekranie w pikselach warstwy 2D
  toView(x, y, up) { const p = this.toScreen(x, y, up); return [p.x / this.cssScale, p.y / this.cssScale]; }

  // Iskry i kręgi mają w grze wysokość zaszytą w y („w górę obrazka”). Po obrocie kamery przesuwamy je na czas
  // rysowania tam, gdzie po przekształceniu mapy trafią nad właściwe miejsce (stopy ok. 10 px niżej).
  liftFx(a, b, c, d, ox, oy, wx, wz) {
    const fx = window.vaeldor && window.vaeldor.fx, det = a * d - b * c;
    if (!fx || !det) return null;
    const list = [...fx.sparks, ...fx.rings], keep = list.map((p) => [p.x, p.y]);
    for (const p of list) {
      const [sx, sy] = this.toView(p.x, p.y + 10, 10), dx = sx - ox, dy = sy - oy;
      p.x = wx + (d * dx - c * dy) / det; p.y = wz + (a * dy - b * dx) / det;
    }
    return () => list.forEach((p, i) => { [p.x, p.y] = keep[i]; });
  }

  // Liczby obrażeń i paski wrogów: zawsze prosto, nad swoim miejscem
  uprightFx(ctx, s) {
    const fx = window.vaeldor && window.vaeldor.fx;
    const at = (x, y, up) => { const [sx, sy] = this.toView(x, y, up); ctx.setTransform(s, 0, 0, s, sx - s * x, sy - s * y); };
    if (fx) for (const n of fx.numbers) { at(n.x, n.y + 14, 0); fx.drawNumber(ctx, n); }
    for (const e of CAM.bars) { at(e.x, e.y, 0); CAM.drawBar.call(e, ctx); }
    CAM.bars.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }

  // ---------- klatka ----------
  render(scene) {
    if (!this.cfg || !this.tileImg) return;      // czekamy na data/buildings3d.json i kafelki
    const { world } = scene;
    if (world !== this.world) this.build(world);
    if (this.keys.has('Comma')) this.yawT -= 0.025;
    if (this.keys.has('Period')) this.yawT += 0.025;
    this.yawT = THREE.MathUtils.clamp(this.yawT, -YAW_MAX, YAW_MAX);
    this.yaw += (this.yawT - this.yaw) * 0.15;
    Player.camYaw = this.yaw;                     // ruch WASD liczy się tylko od ręcznego obrotu (bez dryfu trasy)
    const cam = this.updateDyn(world);
    this.yawView = THREE.MathUtils.clamp(this.yaw + cam.yaw, -YAW_MAX, YAW_MAX) + (this.camFx ? this.camFx.yaw : 0);   // orbita kamery ultów (src/gfx/ult.js)
    const km = CAM;                                     // kamera myszą (camtest.js); ?kam=0 = dawna
    if (km) km.enter(world);
    if (km) { this.yawView = km.yaw + (this.camFx ? this.camFx.yaw : 0); Player.camYaw = km.yaw; }
    if (km) { Player.camFree = true; Player.viewYaw = this.yawView; }
    let pitch = km ? km.pitch : PITCH;
    this.lean = km ? -pitch * 0.32 : LEAN;
    const dark = THREE.MathUtils.clamp(scene.darkness || 0, 0, 1);
    const night = (scene.nightImages ?? dark) >= 0.35;
    const time = scene.time || 0;

    // Kamera patrzy na środek widoku gry (kamera gry dalej decyduje o śledzeniu i granicach mapy)
    const c = scene.c || 1;
    // Kamera 3D patrzy na bohatera (kamera 2D gry zatrzymuje się przy brzegu mapy, 3D nie musi),
    // z łagodnym doganianiem; drżenie ekranu z gry (camX/camY) dodajemy jako przesunięcie.
    const pl = window.vaeldor && window.vaeldor.player;
    const tx = pl ? pl.x / T : (scene.camX + this.viewW / 2) / T, tz = pl ? pl.y / T : (scene.camY + this.viewH / c / 2) / T;
    if (!this.follow || world !== this.followWorld || Math.hypot(this.follow.x - tx, this.follow.y - tz) > 6) { this.follow = new THREE.Vector2(tx, tz); this.followWorld = world; }
    this.follow.lerp(new THREE.Vector2(tx, tz), 0.14);
    const so = window.vaeldor && window.vaeldor.fx && window.vaeldor.fx.shakeOffset ? window.vaeldor.fx.shakeOffset() : [0, 0];
    const shake = [so[0] / T * 0.6, so[1] / T * 0.6];
    const look = new THREE.Vector3(this.follow.x + shake[0], km ? km.lookY : 1.1, this.follow.y + shake[1]);
    const fx = Math.sin(this.yawView), fz = Math.cos(this.yawView);
    if (km && !world.indoor) { look.x += fz * km.side - fx * km.ahead; look.z += -fx * km.side - fz * km.ahead; }
    const UF = this.camFx || null;                       // kamera ultów (src/gfx/ult.js): zbliżenie, przechył, FOV, przesunięcie
    let dist = (world.indoor ? Math.min(this.dist, 13) : km ? km.dist * this.dist / 17 : this.dist) * (UF ? UF.zoom : 1);
    if (km && !world.indoor) { if (km.mode === 'a') pitch = this.raise(look, pitch, dist); else dist = this.avoidWalls(look, pitch, dist); }
    if (UF) look.y += UF.lookY;
    this.camera.position.set(look.x + Math.sin(this.yawView) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist * (UF ? UF.pitchMul : 1), look.z + Math.cos(this.yawView) * Math.cos(pitch) * dist);
    this.camera.up.set(Math.sin(UF ? UF.roll : 0), Math.cos(UF ? UF.roll : 0), 0);
    this.camera.lookAt(look);
    const fovT = UF ? UF.fov : km ? km.fov : 40;
    if (this.camera.fov !== fovT) { this.camera.fov = fovT; this.camera.updateProjectionMatrix(); }
    const pu = this.post.uniforms, UP = UF || { sat: 1, tint: [1, 1, 1, 0], vig: 0, ca: 0, rb: 0 };
    pu.usat.value = UP.sat; pu.utint.value.set(...UP.tint); pu.uvig.value = UP.vig; pu.uca.value = UP.ca; pu.urb.value = UP.rb;

    if (!world.indoor && scene.season && this.scene.userData.season !== scene.season.key) this.applySeason(scene.season);

    this.scene.userData.wood?.userData.update(this.yawView, this.lean, scene.season, (img) => this.tex(img));

    // Statyczne obiekty: obrót do kamery, klatki animacji, nocne wersje
    for (const hd of this.statics) {
      const { obj, mesh, fixed } = hd.userData;
      // Wiatr kołysze drzewami i krzakami (od pnia, jak drawSway w 2D)
      if (hd.userData.flat) { /* leży */ } else if (hd.userData.wall) hd.rotation.set(0, 0, 0); else {
      const sway = scene.wind && (obj.def.kind === 'tree' || /^bush/.test(obj.def.name || '')) ? Math.sin(time * 1.7 + obj.id) * scene.wind.amp * 0.035 : 0;
      hd.rotation.set(this.lean, fixed && (!km || world.indoor) ? 0 : this.yawView, sway);
      }
      const f = obj.frameIndex(time);
      const img = night && obj.def.night ? obj.def.night : obj.def.frames[f];
      const t = this.tex(world.indoor || !scene.season ? img : seasonSprite(img, obj.def.name, scene.season));
      if (mesh.material.map !== t) {
        if (!mesh.material.map) mesh.material.needsUpdate = true;
        mesh.material.map = t;
        // Latarnie i pochodnie: świecące piksele z gry (def.emis) jako własne światło sprite'a
        const em = night && obj.def.emisNight ? obj.def.emisNight : (obj.def.emis ? obj.def.emis[f] : null);
        if (em) { if (!mesh.material.emissiveMap) mesh.material.needsUpdate = true; mesh.material.emissiveMap = this.tex(em); mesh.material.emissive.set(0xffffff); mesh.material.emissiveIntensity = 1.2; }
      }
      const back = hd.userData.back;
      if (back && back.map !== t) { back.map = t; back.needsUpdate = true; }
    }

    // Dynamiczne: bohater, NPC, wrogowie, pociski (scene.sortables z gry)
    const list = scene.sortables || [];
    while (this.dyn.length < list.length) {
      const hd = new THREE.Group(); hd.rotation.order = 'YXZ';
      const m = new THREE.Mesh(QUAD, new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: true }));
      m.castShadow = true; m.receiveShadow = true; hd.add(m); hd.userData.mesh = m;
      this.scene.add(hd); this.dyn.push(hd);
    }
    for (let i = 0; i < this.dyn.length; i++) {
      const hd = this.dyn[i], d = list[i];
      hd.visible = !!(d && d.img);
      if (!hd.visible) continue;
      const m = hd.userData.mesh, img = d.img;
      const t = img instanceof HTMLCanvasElement ? this.slotTex(hd, img) : this.tex(img);
      if (m.material.map !== t) { if (!m.material.map) m.material.needsUpdate = true; m.material.map = t; }
      m.material.opacity = d.alpha ?? 1;
      const gl = d.glow ? this.tex(d.glow) : null;                  // świecące billboardy (lampiony)
      if (m.material.emissiveMap !== gl) { if (!m.material.emissiveMap !== !gl) m.material.needsUpdate = true; m.material.emissiveMap = gl; }
      m.material.emissive.setScalar(gl ? 0.3 + 0.85 * scene.nightImages : 0);
      m.castShadow = !gl;
      m.scale.set(img.width / T, img.height / T, 1);
      m.position.set((d.x - d.footX) / T, -(d.y - d.footY) / T, 0);
      hd.position.set(d.footX / T, (d.lift || 0) / T, d.footY / T);
      hd.rotation.set(this.lean, this.yawView, d.tilt || 0);
      hd.scale.set(1, d.sy || 1, 1);
    }

    this.updateStrings(scene);

    // Warstwa ziemi: gra rysuje swoje efekty podłoża w układzie mapy, przesuwamy ją za kamerą (co kafelek)
    if (scene.underlay) {
      const ox = Math.round(look.x - UL_W / T / 2) * T, oy = Math.round(look.z - UL_H / T / 2) * T;
      const g = this.ulX;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, UL_W, UL_H);
      g.imageSmoothingEnabled = false;
      g.setTransform(1, 0, 0, 1, -ox, -oy);
      scene.underlay(g);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      this.ulTex.needsUpdate = true;
      this.ul.position.set((ox + UL_W / 2) / T, 0.01, (oy + UL_H / 2) / T);
    }
    // Dym z kominów (blednie, gdy na ekranie wchodzi między kamerę a bohatera)
    const me = window.vaeldor && window.vaeldor.player;
    const hero = me && this.puffs.length ? new THREE.Vector3(me.x / T, 1, me.y / T) : null;
    const heroDist = hero ? hero.distanceTo(this.camera.position) : 0;
    if (hero) hero.project(this.camera);
    const sv = new THREE.Vector3();
    for (const sp of this.puffs) {
      const u = sp.userData; u.t = (u.t + 0.0027) % 1; const k = u.t;
      sp.position.set(u.origin.x + Math.sin(k * 5 + u.origin.x) * 0.35 + k * 1.4, u.origin.y + k * 4.5, u.origin.z - k * 0.5);
      const sz = 0.5 + k * 1.3; sp.scale.set(sz, sz, 1);
      sp.material.opacity = (1 - k) * 0.5 * Math.min(1, k * 6);
      if (hero && sp.position.distanceTo(this.camera.position) < heroDist + 1) {
        sv.copy(sp.position).project(this.camera);
        const d = Math.hypot((sv.x - hero.x) * this.camera.aspect, sv.y - hero.y);
        sp.material.opacity *= THREE.MathUtils.clamp((d - 0.15) / 0.45, 0.06, 1);
      }
      sp.material.color.setRGB(0.78 - dark * 0.4, 0.74 - dark * 0.3, 0.72 - dark * 0.15);
    }

    // Zasłanianie: bryły i korony między kamerą a środkiem widoku przezroczystnieją
    const again = this.world !== this.hitWorld || (this.hitAge = (this.hitAge || 0) + 1) >= 4;
    const hit = again ? new Set() : this.hit;
    if (again) {
    this.hit = hit; this.hitWorld = this.world; this.hitAge = 0;
    // cele: bohater (stopy, pas, głowa) i ziemia 2 i 4 kafelki przed nim od strony kamery
    const toCam = new THREE.Vector3(Math.sin(this.yawView), 0, Math.cos(this.yawView));
    const targets = [[0, 0.3], [0, 1.3], [0, 2.3], [2, 0.2], [4, 0.2]];
    for (const [ahead, hy] of targets) {
      const p = new THREE.Vector3(look.x, hy, look.z).addScaledVector(toCam, ahead);
      const dir = p.clone().sub(this.camera.position); const len = dir.length();
      this.ray.set(this.camera.position, dir.normalize()); this.ray.far = len - 0.6;
      for (const h of this.ray.intersectObjects(this.faders, true)) { let o = h.object; while (o.parent && !this.faders.includes(o)) o = o.parent; hit.add(o); }
    }
    }
    for (const g of this.faders) {
      const tgt = hit.has(g) ? 0.14 : 1;
      g.userData.fade += (tgt - g.userData.fade) * 0.12;
      const a = g.userData.fade;
      g.traverse((m) => { if (m.material) for (const mm of [].concat(m.material)) { mm.opacity = a; mm.depthWrite = a > 0.95; } });
    }

    // Światło: pora dnia (godzina z gry) i pogoda (vaeldor.weather)
    const L = THREE.MathUtils.lerp;
    const hour = scene.hour ?? 12;
    const K = skyAt(hour);
    const Wx = scene.weather || (window.vaeldor && window.vaeldor.weather) || {};
    const cloud = Math.min(1, Math.max(Wx.cloud || 0, (Wx.rain || 0) * 1.1, (Wx.snow || 0) * 0.8, (Wx.fog || 0) * 0.6));
    const grey = (c, k) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return c.setRGB(L(c.r, l, k), L(c.g, l, k), L(c.b, l, k)); };
    if (world.indoor) {
      this.hemi.intensity = L(0.9, 0.35, dark); this.hemi.color.setRGB(0.8, 0.72, 0.62); this.hemi.groundColor.setRGB(0.3, 0.22, 0.16);
      this.sun.intensity = 0.15;
    } else {
      this.hemi.intensity = K.hemiI * (1 + cloud * 0.25);
      grey(this.hemi.color.setRGB(...K.hemi), cloud * 0.6);
      this.hemi.groundColor.setRGB(...K.ground);
      this.sun.intensity = K.sunI * (1 - cloud * 0.75);
      grey(this.sun.color.setRGB(...K.sun), cloud * 0.5);
      this.sun.shadow.intensity = 1 - cloud * 0.7;
      const storm = Wx.storm || 0, heat = Wx.heat || 0, flash = Wx.flash || 0;
      this.hemi.intensity *= (1 - storm * 0.35) * (1 + flash * flash * 2.2);
      if (heat > 0.01) { this.sun.intensity *= 1 + heat * 0.25 * (1 - dark); this.sun.color.g *= 1 - heat * 0.05; this.sun.color.b *= 1 - heat * 0.16; }
    }
    this.sun.target.position.copy(look); this.sun.position.copy(look).addScaledVector(sunDirAt(hour), 40);
    const sky = grey(new THREE.Color().setRGB(...K.sky), cloud * 0.55).multiplyScalar(1 + (Wx.fog || 0) * 0.15);
    if (world.indoor) sky.setRGB(0.02, 0.015, 0.02);
    this.scene.background = sky; this.scene.fog.color.copy(sky);
    this.scene.fog.density = world.indoor ? 0 : K.fog + (Wx.fog || 0) * 0.018 + (Wx.rain || 0) * 0.004 + Math.min(1, Wx.snow || 0) * 0.005;
    // Mokra ziemia ciemnieje, śnieg ją rozjaśnia
    if (this.groundMat) {
      const wet = world.indoor ? 0 : (Wx.wet || 0), cover = world.indoor ? 0 : (Wx.cover || 0);
      this.groundMat.color.setScalar(1 - wet * 0.28);
      this.groundMat.emissive.setRGB(0.55, 0.6, 0.68).multiplyScalar(cover * 0.45 * (1 - (scene.season?.snow || 0) * 0.7));   // zimą ziemia już jest biała
    }
    for (const g of this.faders) if (g.userData.glow) for (const m of g.userData.glow) m.emissiveIntensity = L(0.15, 1.4, dark);
    // Najbliższe światła gry (latarnie, okna, kominki) jako światła punktowe
    const lights = (scene.lights || []).concat(...world.objects.map((o) => o.lights || []));
    const near = lights.filter((l) => l && l.x != null)
      .map((l) => ({ l, dd: (l.x / T - look.x) ** 2 + (l.y / T - look.z) ** 2 }))
      .sort((a, b) => a.dd - b.dd).slice(0, this.lampPool.length);
    const lit = Math.max(world.indoor ? 0.6 : 0.15, dark);
    this.lampPool.forEach((pl, i) => {
      const n = near[i];
      if (!n) { pl.intensity = 0; return; }
      const s = n.l.strength ?? n.l.s ?? 1;
      pl.position.set(n.l.x / T, 1.6, n.l.y / T + 0.3);
      pl.distance = Math.max(4, (n.l.r || 40) / T * 1.6);
      pl.intensity = lit * (world.indoor ? 8 : 12) * Math.min(1.2, s) * (1 + Math.sin(time * 7.3 + i) * 0.05);
    });

    if (this.inter) this.inter.update(scene, look, dark, time, hour);
    if (this.walls) this.walls.update(scene.gates, dark, time);
    if (this.outdoor) {
      const now = performance.now(), dt = Math.min(0.05, (now - (this.fxT || now)) / 1000);
      this.fxT = now;
      this.outdoor.update({ dt, look, yaw: this.yawView, lean: this.lean, season: scene.season, weather: Wx, hero: pl, dark, torches: scene.gates?.torches });
    }
    if (this.wheel) this.wheel.update(time);
    if (this.bridges) this.bridges.update(time, dark);
    this.post.uniforms.focus.value = dist;
    this.post.uniforms.fx.value = QUALITY[this.q].fx;
    this.watchFps();
    const heatG = Wx.heat || 0, stormG = Wx.storm || 0;
    this.post.uniforms.grade.value.set(...(world.indoor ? [1.06, 0.98, 0.9] : [K.grade[0] * (1 + heatG * 0.07 - stormG * 0.1), K.grade[1] * (1 - stormG * 0.07), K.grade[2] * (1 - heatG * 0.09)]));
    const r = this.three;
    r.setRenderTarget(this.rt); r.render(this.scene, this.camera);
    r.setRenderTarget(null); r.render(this.postScene, this.postCam);

    // Warstwa 2D nad obrazem: tylko efekty ekranowe (np. czerwień przy niskim zdrowiu, pogoda)
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);
    // Efekty świata z gry (trafienia, liczby obrażeń, paski życia wrogów, iskry, świetliki) rysowane
    // w układzie mapy 2D: przekształcenie afiniczne mapy podłogi na ekran wokół środka kamery.
    // Wysokość w 2D (w górę obrazka) trafia wtedy w górę ekranu, prawie tak jak stojące sprite'y.
    if (scene.effects) {
      if (km && window.vaeldor && window.vaeldor.fx) window.vaeldor.fx.numbersApart = true;
      const v = window.vaeldor;
      if (v && v.wfx && !v.wfx.__r3d) { v.wfx.drawSmoke = () => {}; v.wfx.__r3d = true; }   // dym jest w 3D
      const pr = (x, z) => { const q = new THREE.Vector3(x, 0, z).project(this.camera); return [(q.x + 1) / 2 * this.viewW, (1 - q.y) / 2 * this.viewH]; };
      const [ox, oy] = pr(look.x, look.z), [xx, xy] = pr(look.x + 1, look.z), [zx, zy] = pr(look.x, look.z + 1);
      const a = (xx - ox) / T, b = (xy - oy) / T, c2 = (zx - ox) / T, d2 = (zy - oy) / T;
      const wx = look.x * T, wz = look.z * T;
      ctx.setTransform(a, b, c2, d2, ox - a * wx - c2 * wz, oy - b * wx - d2 * wz);
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
      const turned = km && Math.abs(this.yawView) > 0.01;
      const undo = turned ? this.liftFx(a, b, c2, d2, ox, oy, wx, wz) : null;
      scene.effects(ctx);
      if (undo) undo();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      if (km) this.uprightFx(ctx, Math.hypot(a, b));
    }
    if (scene.post) {
      // poświaty nocne gry liczą pozycję z mapy widzianej od południa: przy mocno obróconej kamerze je pomijamy
      const afx = window.vaeldor && window.vaeldor.afx, off = afx && Math.abs(Math.atan2(Math.sin(this.yawView), Math.cos(this.yawView))) > 0.6;
      if (off) afx.glow = () => {};
      ctx.imageSmoothingEnabled = false; scene.post(ctx, this.viewW, this.viewH);
      if (off) delete afx.glow;
    }
  }

  // Wstępna kompilacja shaderów podczas ekranu wczytywania: budujemy świat startowy i kompilujemy równolegle
  // (compileAsync + KHR_parallel_shader_compile), zamiast blokować pierwszą klatkę kompilacją po kolei.
  async warm(world) {
    try {
      for (let i = 0; i < 200 && (!this.cfg || !this.tileImg); i++) await new Promise((r) => setTimeout(r, 25));
      if (!this.cfg || !this.tileImg) return;
      if (world !== this.world) this.build(world);
      this.world = world;
      const probe = new THREE.Mesh(QUAD, new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, transparent: true, map: this.tex(this.tileImg) }));   // jak billboardy postaci
      this.scene.add(probe);
      await Promise.all([this.three.compileAsync(this.scene, this.camera), this.three.compileAsync(this.postScene, this.postCam)]);
      this.scene.remove(probe); probe.material.dispose();
    } catch (e) { console.warn('warm', e); }
  }

  // ---------- post-proces HD-2D ----------
  initPost() {
    const rt = this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter });
    rt.depthTexture = new THREE.DepthTexture(2, 2);
    this.post = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, res: { value: new THREE.Vector2(2, 2) },
        near: { value: this.camera.near }, far: { value: this.camera.far }, focus: { value: 17 }, fx: { value: 1 }, grade: { value: new THREE.Vector3(1, 1, 1) },
        usat: { value: 1 }, utint: { value: new THREE.Vector4(1, 1, 1, 0) }, uvig: { value: 0 }, uca: { value: 0 }, urb: { value: 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res; uniform float near, far, focus, fx; uniform vec3 grade;
        uniform float usat, uvig, uca, urb; uniform vec4 utint;   // efekty ultimów (src/gfx/ult.js): nasycenie, barwa, winieta, aberracja, rozmycie radialne
        varying vec2 vUv;
        const vec2 P[12] = vec2[12](vec2(-0.326,-0.406), vec2(-0.840,-0.074), vec2(-0.696,0.457), vec2(-0.203,0.621),
          vec2(0.962,-0.195), vec2(0.473,-0.480), vec2(0.519,0.767), vec2(0.185,-0.893), vec2(0.507,0.064),
          vec2(0.896,0.412), vec2(-0.322,-0.933), vec2(-0.792,-0.598));
        float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0*near*far/(far+near-z*(far-near)); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
        vec3 uPre(vec3 col, vec2 uv){
          vec2 cuv = uv - 0.5;
          if (uca > 0.001) { col.r = mix(col.r, texture2D(tColor, uv - cuv * uca * 0.03).r, 0.85); col.b = mix(col.b, texture2D(tColor, uv + cuv * uca * 0.03).b, 0.85); }
          if (urb > 0.001) { vec3 s = col; for (int i = 0; i < 6; i++) s += texture2D(tColor, uv - cuv * urb * 0.045 * float(i + 1)).rgb; col = mix(col, s / 7.0, clamp(urb, 0.0, 1.0)); }
          return col;
        }
        vec3 uPost(vec3 col, vec2 uv){
          float l = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(vec3(l), col, usat);
          col = mix(col, col * utint.rgb, utint.a);
          col *= 1.0 - uvig * smoothstep(0.2, 0.85, length((uv - 0.5) * vec2(1.0, 1.2)));
          return col;
        }
        void main(){
          vec2 px = 1.0 / res;
          vec3 base = texture2D(tColor, vUv).rgb;
          if (fx < 0.5) {   // niska jakość: bez rozmycia i poświaty
            vec3 c0 = aces(uPre(base, vUv) * grade * 1.08);
            c0 *= mix(0.6, 1.0, smoothstep(0.78, 0.28, length((vUv - 0.5) * vec2(1.0, 1.25))));
            c0 = uPost(c0, vUv);
            gl_FragColor = vec4(pow(clamp(c0, 0.0, 1.0), vec3(1.0/2.2)), 1.0); return;
          }
          float d = lin(vUv);
          float coc = clamp((d - focus - 4.0) / 18.0, 0.0, 1.0) + clamp((focus - 5.0 - d) / 5.0, 0.0, 1.0);
          coc = clamp(coc + smoothstep(0.8, 1.0, vUv.y) * 0.45, 0.0, 1.0);
          vec3 acc = base;
          for (int i = 0; i < 12; i++) acc += texture2D(tColor, vUv + P[i] * coc * 3.0 * px).rgb;
          vec3 col = acc / 13.0;
          vec3 bloom = vec3(0.0);
          for (int i = 0; i < 12; i++) {
            bloom += max(texture2D(tColor, vUv + P[i] * 5.0 * px).rgb - 0.85, 0.0) * 0.6;
            bloom += max(texture2D(tColor, vUv + P[i] * 12.0 * px).rgb - 0.85, 0.0) * 0.4;
          }
          col += bloom / 12.0 * 1.2;
          col = aces(uPre(col, vUv) * grade * 1.08);
          float l = dot(col, vec3(0.299, 0.587, 0.114));
          col = mix(vec3(l), col, 1.12);
          col *= mix(0.6, 1.0, smoothstep(0.78, 0.28, length((vUv - 0.5) * vec2(1.0, 1.25))));
          col = uPost(col, vUv);
          gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0/2.2)), 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.postScene = new THREE.Scene();
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
}

function roofGeo(w, d, rise, ohX, ohZ, uS, vS) {
  const x0 = -w / 2 - ohX, x1 = w / 2 + ohX, zf = d / 2 + ohZ, zb = -d / 2 - ohZ;
  const drop = rise * (ohZ / (d / 2)), yE = -drop, yR = rise;
  const u = (x1 - x0) * T / uS, v = Math.hypot(zf, rise + drop) * T / vS;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    x0, yE, zf, x1, yE, zf, x1, yR, 0, x0, yE, zf, x1, yR, 0, x0, yR, 0,
    x1, yE, zb, x0, yE, zb, x0, yR, 0, x1, yE, zb, x0, yR, 0, x1, yR, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v, 0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  g.computeVertexNormals();
  return g;
}
function gableGeo(d, rise, x, flip, uS, vS) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(flip ? [x, 0, -d / 2, x, 0, d / 2, x, rise, 0] : [x, 0, d / 2, x, 0, -d / 2, x, rise, 0], 3));
  const u = d * T / uS, v = rise * T / vS;
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u / 2, v], 2));
  g.computeVertexNormals();
  return g;
}
