// Strumień i mosty Hollowmere (15.12.2026): animowana woda (pętla 16 klatek z assets/water_strip.png, kafel 32x32 = 2x2 pola)
// oraz dwa zatwierdzone mosty zbudowane z brył jak koło wodne: C1 drewniany wysoki łuk z lampionami (szlak północny, rzędy 8-9)
// i C2 kamienny niski łuk z kutą balustradą (droga wschodnia, rzędy 37-38). Pokład jest przechodni, a bohater i NPC
// na nim wspinają się po łuku przez deckLift().
import * as THREE from './three.js';
import { mergeMeshes } from './merge.js';

const T = 16;
export const BRIDGES = [
  { id: 'C1', kind: 'wood', x0: 73.2, x1: 77.8, z0: 8, z1: 10, peak: 0.95, end: 0.1 },
  { id: 'C2', kind: 'stone', x0: 74.2, x1: 78.8, z0: 37, z1: 39, peak: 0.5, end: 0.1 },
];
let activeWorld = null;
export const setDeckWorld = (id) => { activeWorld = id; };
const hAt = (b, x) => { const u = (2 * (x - b.x0)) / (b.x1 - b.x0) - 1; return b.end + (b.peak - b.end) * (1 - u * u); };
// wysokość pokładu pod stopami (w pikselach świata) dla pozycji w pikselach; 0 poza mostami
export function deckLift(px, py) {
  if (activeWorld !== 'hollowmere') return 0;
  const x = px / T, z = py / T;
  for (const b of BRIDGES) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return Math.round(hAt(b, x) * T);
  return 0;
}
// światła lampionów mostów w układzie świata gry (piksele)
export const bridgeLights = () => BRIDGES.map((b) => ({ x: ((b.x0 + b.x1) / 2) * T, y: ((b.z0 + b.z1) / 2) * T, r: 70, strength: 0.3 }));

const tex = (base, dark, light, lines = false) => {
  const c = document.createElement('canvas'); c.width = c.height = 8;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 8, 8);
  g.fillStyle = dark; for (const [x, y, h] of [[1, 0, 5], [4, 3, 5], [6, 1, 3], [0, 6, 2]]) g.fillRect(x, y, 1, h);
  g.fillStyle = light; for (const [x, y, h] of [[2, 1, 3], [5, 5, 2], [7, 4, 3]]) g.fillRect(x, y, 1, h);
  if (lines) { g.fillStyle = dark; g.fillRect(0, 3, 8, 1); g.fillRect(0, 7, 8, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t });
};

function buildBridge(scene, b, glow) {
  const wood = b.kind === 'wood';
  const deckM = wood ? tex('#a87644', '#6c4426', '#cc9a5e', true) : tex('#8c8a94', '#5a5862', '#aeabb6');
  const beamM = wood ? tex('#7e5230', '#4e3020', '#a06c40') : tex('#6e6c76', '#46444e', '#908e9a');
  const stoneM = tex('#767480', '#4a4852', '#9a98a4');
  const ironM = new THREE.MeshLambertMaterial({ color: 0x34343c });
  const mossM = new THREE.MeshLambertMaterial({ color: 0x4c6a34 });
  const glowM = new THREE.MeshLambertMaterial({ color: 0x3a2410, emissive: 0xffa040, emissiveIntensity: 0.5 });
  glow.push(glowM);
  const root = new THREE.Group(); scene.add(root);
  const box = (mat, x, y, z, w, h, d, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; root.add(m); return m;
  };
  const L = b.x1 - b.x0, W = b.z1 - b.z0, zc = (b.z0 + b.z1) / 2, N = 16, dx = L / N, TH = wood ? 0.26 : 0.3;
  const slope = (x) => (hAt(b, x + 0.01) - hAt(b, x - 0.01)) / 0.02;
  const along = (mat, x, lift, thick, z, w) => {                                // płyta idąca za łukiem pokładu
    const a = Math.atan(slope(x));
    return box(mat, x, hAt(b, x) + lift, z, (dx * 1.1) / Math.cos(a), thick, w, a);
  };
  for (let i = 0; i < N; i++) {
    const x = b.x0 + (i + 0.5) * dx;
    along(deckM, x, -TH / 2, TH, zc, W);
    if (wood) {                                                                 // belki podłużne pod pokładem
      for (const s of [-1, 1]) along(beamM, x, -TH - 0.07, 0.14, zc + s * (W / 2 - 0.12), 0.16);
    } else {                                                                    // obrzeże i spód łuku z kamienia
      for (const s of [-1, 1]) along(stoneM, x, -TH / 2 - 0.02, TH + 0.04, zc + s * (W / 2 - 0.07), 0.14);
    }
  }
  // przyczółki z kamienia na brzegach
  for (const s of [0, 1]) {
    const x = s ? b.x1 - 0.32 : b.x0 + 0.32, h = hAt(b, x) - TH;
    box(stoneM, x, h / 2 - 0.05, zc, 0.9, h + 0.1, W + 0.3);
    box(mossM, x + (s ? -0.46 : 0.46), 0.1, zc + 0.5, 0.04, 0.2, 0.5);
    box(stoneM, x + (s ? 0.62 : -0.62), 0.07, zc, 0.36, 0.14, W + 0.5);          // stopień przed wejściem
  }
  if (wood) {                                                                   // kozły pod łukiem i trzy lampiony na łańcuchach
    for (const f of [0.28, 0.5, 0.72]) {
      const x = b.x0 + L * f, h = hAt(b, x) - TH - 0.14;
      for (const s of [-1, 1]) box(beamM, x, h / 2, zc + s * (W / 2 - 0.12), 0.14, h, 0.14);
      box(beamM, x, h - 0.1, zc, 0.12, 0.12, W - 0.1);
      box(mossM, x, h - 0.2, zc + 0.5, 0.2, 0.06, 0.2);
    }
    for (const z of [zc - 0.55, zc, zc + 0.55]) {
      const x = b.x0 + L / 2, top = hAt(b, x) - TH - 0.05;
      box(ironM, x, top - 0.08, z, 0.02, 0.16, 0.02);
      box(glowM, x, top - 0.28, z, 0.16, 0.2, 0.16); box(ironM, x, top - 0.16, z, 0.2, 0.04, 0.2);
    }
  }
  // balustrada: słupki z lampionami, poręcz za łukiem, tralki (kute żelazo w C2, drewniane szczeble w C1)
  const railH = wood ? 0.52 : 0.4;
  for (const s of [-1, 1]) {
    const z = zc + s * (W / 2 - 0.1);
    for (let i = 0; i < N; i++) along(wood ? beamM : stoneM, b.x0 + (i + 0.5) * dx, railH, 0.06, z, 0.09);
    if (!wood) for (let i = 0; i < N; i++) along(stoneM, b.x0 + (i + 0.5) * dx, 0.09, 0.14, z, 0.16);
    const balusters = wood ? 12 : 22;
    for (let i = 0; i <= balusters; i++) {
      const x = b.x0 + 0.2 + ((L - 0.4) * i) / balusters;
      if (wood) { if (i % 3) continue; box(beamM, x, hAt(b, x) + railH / 2, z, 0.08, railH, 0.08); }
      else box(ironM, x, hAt(b, x) + 0.22, z, 0.035, 0.26, 0.035);
    }
    const posts = wood ? [0.06, 0.3, 0.7, 0.94] : [0.05, 0.275, 0.5, 0.725, 0.95];
    for (const f of posts) {
      const x = b.x0 + L * f, h = hAt(b, x), ph = wood ? 0.86 : 0.72, pw = wood ? 0.12 : 0.24;
      box(wood ? beamM : stoneM, x, h + ph / 2 - (wood ? 0 : 0.02), z, pw, ph, pw);
      if (!wood) box(stoneM, x, h + ph, z, pw + 0.08, 0.06, pw + 0.08);          // głowica
      box(ironM, x, h + ph + 0.04, z, 0.2, 0.05, 0.2);                          // podstawa lampionu
      box(glowM, x, h + ph + 0.18, z, 0.14, 0.22, 0.14);
      box(ironM, x, h + ph + 0.32, z, 0.2, 0.05, 0.2);
    }
  }
  mergeMeshes(root, [...root.children]);
  return root;
}

function buildWater(scene, world) {
  const W = world.w, H = world.h, wet = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return true; const k = world.kindAt(x, y); return k === 'water' || k === 'bridge'; };
  const pos = [], uv = [], ins = 3 / 16, Y = 0.04;
  const v = (x, z) => { pos.push(x, Y, z); uv.push(x / 2, z / 2); };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const k = world.kindAt(tx, ty);
    if (k !== 'water' && k !== 'bridge') continue;
    const x0 = tx + (wet(tx - 1, ty) ? 0 : ins), x1 = tx + 1 - (wet(tx + 1, ty) ? 0 : ins), z0 = ty + (wet(tx, ty - 1) ? 0 : ins), z1 = ty + 1 - (wet(tx, ty + 1) ? 0 : ins);
    v(x0, z0); v(x0, z1); v(x1, z0); v(x1, z0); v(x0, z1); v(x1, z1);
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const flip = geo.attributes.normal; for (let i = 0; i < flip.count; i++) flip.setXYZ(i, 0, 1, 0);
  const mk = (fill) => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); fill(g);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const first = mk((g) => { g.fillStyle = '#0f2a3c'; g.fillRect(0, 0, 32, 32); });
  const mat = new THREE.MeshLambertMaterial({ map: first, emissive: 0xffffff, emissiveMap: first, emissiveIntensity: 0.55 });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = false; mesh.renderOrder = -1; scene.add(mesh);
  let frames = null;
  const img = new Image();
  img.onload = () => {
    frames = [];
    for (let i = 0; i < img.width / 32; i++) frames.push(mk((g) => { g.imageSmoothingEnabled = false; g.drawImage(img, i * 32, 0, 32, 32, 0, 0, 32, 32); }));
  };
  img.src = new URL('../../assets/water_strip.png', import.meta.url).href;
  let last = -1;
  return {
    mesh,
    update(time, dark) {
      mat.emissiveIntensity = 0.55 - 0.3 * dark;
      if (!frames) return;
      const f = Math.floor(time * 10) % frames.length;
      if (f !== last) { last = f; mat.map = mat.emissiveMap = frames[f]; }
    },
  };
}

export function buildBridges(scene, world) {
  const glow = [];
  const water = buildWater(scene, world);
  for (const b of BRIDGES) buildBridge(scene, b, glow);
  return {
    update(time, dark) {
      if (water) water.update(time, dark);
      for (const m of glow) m.emissiveIntensity = 0.5 + 1.1 * dark;
    },
  };
}
