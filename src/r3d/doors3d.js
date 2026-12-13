// Drzwi jako bryły przed licem ściany (ulica, pokoje na piętrze, wyjścia z wnętrz): framuga, próg, skrzydło.
import * as THREE from './three.js';

const T = 16;
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
// kamień ciosany albo jasny dąb: mały kafelek z fugami / słojami
function block(kind) {
  const [c, g] = cv(8, 8), stone = kind === 'stone';
  g.fillStyle = stone ? '#8f8c9c' : '#a0703f'; g.fillRect(0, 0, 8, 8);
  g.fillStyle = stone ? '#bbb8c6' : '#c08f55'; g.fillRect(0, 0, 8, 1); g.fillRect(0, 4, stone ? 8 : 1, 1); g.fillRect(3, 1, 1, stone ? 2 : 6);
  g.fillStyle = stone ? '#4d4a5c' : '#5c3a20'; g.fillRect(0, 7, 8, 1); g.fillRect(0, 3, stone ? 8 : 0, 1); g.fillRect(6, stone ? 4 : 1, 1, stone ? 3 : 5);
  return tex(c);
}
// deski z żelaznymi okuciami (skrzydło wyjścia, kiedy nie ma grafiki)
function planks() {
  const [c, g] = cv(16, 32);
  for (let x = 0; x < 16; x += 4) { g.fillStyle = '#7a4a2a'; g.fillRect(x, 0, 4, 32); g.fillStyle = '#93603a'; g.fillRect(x, 0, 1, 32); g.fillStyle = '#4a2a18'; g.fillRect(x + 3, 0, 1, 32); }
  for (const y of [5, 24]) { g.fillStyle = '#2c2a36'; g.fillRect(0, y, 16, 3); g.fillStyle = '#6a6878'; g.fillRect(0, y, 16, 1); for (let x = 2; x < 16; x += 4) g.fillRect(x, y + 1, 1, 1); }
  g.fillStyle = '#d8a640'; g.fillRect(12, 15, 2, 3);
  return tex(c);
}

function kit(o) {
  const lam = (p) => new THREE.MeshLambertMaterial({ transparent: true, ...p });
  const group = new THREE.Group();
  const box = (mat, w, h, d, x, y, z, parent = group) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  return { group, box, lam, frame: lam({ map: block(o) }), step: lam({ map: block('stone') }), iron: lam({ color: 0x23212b }), brass: lam({ color: 0xe0b050, emissive: 0x4a3408 }) };
}

// Drzwi na ścianie frontem do +z (z = 0 to lico ściany). img = wycinek grafiki ze skrzydłem, w × h w kafelkach.
export function wallDoor(img, w, h, { frame = 'stone', hood = null, glow = 0 } = {}) {
  const k = kit(frame), t = tex(img);
  const leaf = k.lam(glow ? { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, alphaTest: 0.5 } : { map: t, alphaTest: 0.5 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), leaf); face.position.set(0, h / 2, 0.07); face.receiveShadow = true; k.group.add(face);
  const jw = 0.17;
  for (const s of [-1, 1]) {
    k.box(k.frame, jw, h, 0.24, s * (w + jw) / 2, h / 2, 0.11);
    k.box(k.step, jw + 0.08, 0.16, 0.3, s * (w + jw) / 2, 0.08, 0.13);                      // cokoły ościeży
  }
  k.box(k.frame, w + jw * 2 + 0.1, 0.2, 0.3, 0, h + 0.1, 0.13);                             // nadproże
  k.box(k.step, 0.2, 0.24, 0.34, 0, h + 0.1, 0.14);                                         // zwornik
  k.box(k.step, w + jw * 2 + 0.2, 0.09, 0.5, 0, 0.045, 0.22);                               // próg
  k.box(k.brass, 0.09, 0.14, 0.09, w * 0.28, h * 0.45, 0.13);                               // klamka
  if (hood) {   // daszek z dachówki na dwóch zastrzałach
    const top = k.lam({ map: tex(hood) }), wood = k.lam({ color: 0x4a2e1a });
    const roof = new THREE.Group(); roof.position.set(0, h + 0.34, 0.02); roof.rotation.x = 0.55; k.group.add(roof);
    k.box(top, w + 0.8, 0.09, 0.46, 0, 0, 0.23, roof);
    k.box(wood, w + 0.86, 0.1, 0.07, 0, -0.01, 0.48, roof);
    for (const s of [-1, 1]) { const b = k.box(wood, 0.09, 0.44, 0.09, s * (w / 2 + 0.27), h + 0.08, 0.14); b.rotation.x = 0.75; }
  }
  return k.group;
}

// Wyjście w przednim murze: próg, ościeża i dwuskrzydłowe drzwi otwarte do środka. x0..x1 w kafelkach, z = lico muru.
export function exitDoor(x0, x1, z, h) {
  const k = kit('wood'), w = x1 - x0, lw = w / 2 - 0.06, pl = planks(), wood = k.lam({ map: pl, emissiveMap: pl, emissive: 0xffffff, emissiveIntensity: 0.3 }), edge = k.lam({ color: 0x8a5a32, emissive: 0x2a180a });
  // przednia ściana od środka jest nieoświetlona, więc wyjście lekko świeci
  for (const m of [k.frame, k.step]) { m.emissiveMap = m.map; m.emissive.set(0xffffff); m.emissiveIntensity = 0.16; }
  k.box(k.step, w, 0.05, 0.8, x0 + w / 2, 0.025, z + 0.3);
  for (const [x, s] of [[x0, 1], [x1, -1]]) {
    k.box(k.frame, 0.26, h + 0.15, 0.3, x - s * 0.12, (h + 0.15) / 2, z - 0.04);
    k.box(k.step, 0.34, 0.14, 0.38, x - s * 0.12, h + 0.22, z - 0.04);
    const hinge = new THREE.Group(); hinge.position.set(x + s * 0.03, 0, z - 0.14); hinge.rotation.y = s * 0.7; k.group.add(hinge);   // uchylone na ok. 40°, żeby było widać deski i okucia
    const m = new THREE.Mesh(new THREE.BoxGeometry(lw, h, 0.09), [edge, edge, edge, edge, wood, wood]);
    m.position.set(s * lw / 2, h / 2, 0); m.castShadow = m.receiveShadow = true; hinge.add(m);
  }
  return k.group;
}
