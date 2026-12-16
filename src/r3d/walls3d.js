// Mury Hollowmere w 3D: kamienny cokół, drewniany pomost z chodnikiem i blankami, wieże, wielka brama
// z dachem (wybór Anthony'ego: makieta B), opuszczana krata, furtka, sztandary i pochodnie.
// Wybór Anthony'ego (12.12.2026): A, przytulny gród (domyślny); ?mury=b pogranicze po Nocy Dwóch Koron.
// 1 jednostka = 1 kafelek (16 px).
import * as THREE from './three.js';
import { mergeMeshes } from './merge.js';
import { GATES, WALLS, CORNERS, WALK, gatePoint } from '../world/gates.js';

const T = 16;
export const wallMood = () => ((new URLSearchParams(location.search).get('mury') || 'a').toLowerCase() === 'b' ? 'b' : 'a');

const MOOD = {
  a: {
    stone: ['#8a7a66', '#a39178', '#bba78a', '#cfbc9c'], mortar: '#6a5a4a', wood: ['#6a4024', '#86542e', '#a26a3a', '#bc8248'],
    roof: ['#7a2a20', '#9c3a28', '#bc4c30', '#d46a40'], cloth: '#b02a34', trim: '#f0c050', moss: '#5c8a34', iron: '#4a4650', worn: 0,
  },
  b: {
    stone: ['#45454c', '#58575d', '#6b6970', '#807d82'], mortar: '#2a282e', wood: ['#2a1c14', '#3c281a', '#4e3522', '#62442b'],
    roof: ['#20232c', '#2c313c', '#3a404c', '#4a505c'], cloth: '#5e2630', trim: '#a8884a', moss: '#3e5a2c', iron: '#34323a', worn: 1,
  },
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  fn(g, (x, y, col, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); });
  return c;
}
function tex(c) {
  const t = new THREE.Texture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

// ---------- tekstury (32x32 = 2x2 kafelki) ----------
function stoneTex(m) {
  const r = rng(11);
  return paint(32, 32, (g, px) => {
    px(0, 0, m.mortar, 32, 32);
    for (let row = 0, y = 0; y < 32; row++, y += 8) {
      for (let x = row % 2 ? -5 : 0; x < 32;) {
        const w = 8 + ((r() * 6) | 0), c = 1 + ((r() * 2) | 0);
        px(x, y, m.stone[c], w - 1, 7); px(x, y, m.stone[c + 1], w - 1, 1); px(x, y, m.stone[c + 1], 1, 6);
        px(x, y + 6, m.stone[c - 1], w - 1, 1);
        for (let i = 0; i < 4; i++) px(x + 1 + ((r() * (w - 3)) | 0), y + 1 + ((r() * 5) | 0), m.stone[r() < 0.5 ? c - 1 : c + 1]);
        if (m.worn && r() < 0.25) { let cx = x + 3; for (let k = 1; k < 6; k++) { px(cx, y + k, m.mortar); cx += r() < 0.5 ? 1 : 0; } }
        if (r() < (m.worn ? 0.3 : 0.14)) for (let i = 0; i < 9; i++) px(x + ((r() * w) | 0), y + 4 + ((r() * 3) | 0), m.moss);
        x += w;
      }
    }
  });
}
function woodTex(m, seed, horizontal = false) {
  const r = rng(seed);
  const c = paint(32, 32, (g, px) => {
    for (let i = 0; i < 4; i++) {
      const x = i * 8, c0 = 1 + ((r() * 2) | 0);
      px(x, 0, m.wood[c0], 8, 32); px(x, 0, m.wood[c0 + 1], 1, 32); px(x + 7, 0, m.wood[0], 1, 32);
      for (let k = 0; k < 7; k++) px(x + 2 + ((r() * 4) | 0), (r() * 28) | 0, m.wood[c0 - 1], 1, 3 + ((r() * 5) | 0));
      px(x + 3, 2, m.iron, 2, 2); px(x + 3, 28, m.iron, 2, 2);
    }
    if (m.worn) {   // łaty z jaśniejszych desek i przypalenia
      px(9, 9, '#7a5c3a', 13, 6); px(9, 9, '#927248', 13, 1); px(9, 14, '#4a3420', 13, 1); px(10, 11, m.iron, 2, 2); px(19, 11, m.iron, 2, 2);
      for (let i = 0; i < 40; i++) px(24 + ((r() * 7) | 0), 18 + ((r() * 12) | 0), 'rgba(10,6,4,0.55)');
    }
  });
  if (!horizontal) return c;
  return paint(32, 32, (g) => { g.translate(16, 16); g.rotate(Math.PI / 2); g.drawImage(c, -16, -16); });
}
function roofTex(m) {
  const r = rng(31);
  return paint(32, 32, (g, px) => {
    for (let row = 0; row < 6; row++) {
      const y = row * 6 - 2;
      for (let x = row % 2 ? -4 : 0; x < 32; x += 8) {
        const c = 1 + ((r() * 2) | 0);
        px(x, y, m.roof[c], 8, 6); px(x, y, m.roof[c + 1], 7, 1); px(x + 7, y, m.roof[0], 1, 6); px(x, y + 5, m.roof[0], 8, 1);
        if (m.worn && r() < 0.14) px(x + 1, y + 1, '#0e0b0c', 5, 4);
      }
    }
  });
}
function bannerTex(m, seed) {
  const r = rng(seed);
  return paint(12, 30, (g, px) => {
    px(0, 0, m.wood[3], 12, 2);
    px(1, 2, m.cloth, 10, 24);
    px(1, 2, 'rgba(255,255,255,0.16)', 2, 24); px(8, 2, 'rgba(0,0,0,0.25)', 3, 24);
    px(1, 3, m.trim, 10, 1);
    // godło: dwie korony rozdzielone pęknięciem (Noc Dwóch Koron)
    for (const y of [8, 16]) { px(3, y + 2, m.trim, 6, 3); px(3, y, m.trim, 1, 2); px(5, y - 1, m.trim, 2, 3); px(8, y, m.trim, 1, 2); }
    px(5, 14, m.cloth, 2, 1);
    for (let x = 1; x < 11; x++) { const d = m.worn ? (r() * 7) | 0 : Math.abs(x - 5.5) | 0; g.clearRect(x, 26 - d, 1, 8); if (!m.worn) px(x, 25 - d, m.trim); }
    if (m.worn) for (let i = 0; i < 4; i++) g.clearRect(2 + ((r() * 8) | 0), 6 + ((r() * 16) | 0), 2, 2);
  });
}
function grateTex(m) {
  return paint(64, 48, (g, px) => {
    for (let x = 1; x < 64; x += 8) { px(x, 0, m.iron, 3, 45); px(x, 0, '#77737e', 1, 45); px(x, 45, '#8a8690', 3, 1); px(x + 1, 46, '#8a8690', 1, 2); }
    for (let y = 3; y < 45; y += 10) { px(0, y, m.iron, 64, 3); px(0, y, '#6a6670', 64, 1); for (let x = 2; x < 64; x += 8) px(x, y + 1, m.trim); }
  });
}
function wicketTex(m) {
  return paint(14, 26, (g, px) => {
    px(0, 0, m.mortar, 14, 26); px(2, 0, m.stone[3], 10, 2); px(2, 3, m.wood[1], 10, 23);
    for (let x = 2; x < 12; x += 3) px(x, 3, m.wood[0], 1, 23);
    px(3, 2, m.wood[1], 8, 1); px(2, 8, m.iron, 10, 2); px(2, 19, m.iron, 10, 2); px(9, 14, m.trim, 2, 2);
    px(5, 5, '#140c08', 4, 2); px(5, 5, m.iron, 1, 2); px(7, 5, m.iron, 1, 2);
  });
}
function flameTex(f) {
  const r = rng(70 + f);
  return paint(8, 12, (g, px) => {
    const lean = [0, 1, 0, -1][f];
    px(1, 6, '#c2461c', 6, 5); px(2, 4 - (f % 2), '#e8782a', 4, 7); px(3 + lean, 1 + (f % 2), '#f4a934', 2, 8);
    px(3, 6, '#ffd860', 2, 5); px(3, 8, '#fff3c0', 2, 2); px(2 + ((r() * 4) | 0), (r() * 3) | 0, '#ffb040');
  });
}

export class Walls3D {
  constructor(r3, world, mood = wallMood()) {
    this.m = MOOD[mood]; this.mood = mood; this.r3 = r3; this.scene = r3.scene;
    const m = this.m;
    this.tx = {
      stone: tex(stoneTex(m)), wood: tex(woodTex(m, 5)), deck: tex(woodTex(m, 9, true)), roof: tex(roofTex(m)),
      banner: tex(bannerTex(m, 3)), banner2: tex(bannerTex(m, 8)), grate: tex(grateTex(m)), wicket: tex(wicketTex(m)),
      flame: [0, 1, 2, 3].map((f) => tex(flameTex(f))),
    };
    this.flames = []; this.grates = []; this.glows = [];
    WALLS.forEach((w, i) => this.wall(w, i));
    for (const g of GATES) this.gatehouse(g);
    CORNERS.forEach(([x, y], i) => this.tower(this.group(), x / T, y / T, 2.3, 3.9, i));
    this.torchStands();
  }

  // Każda bryła to osobna grupa: gdy zasłoni bohatera, renderer ją przygasza (r3.faders)
  group() {
    const g = new THREE.Group();
    g.userData = { fade: 1, mats: new Map() };
    this.scene.add(g); g.userData.solid = true; this.r3.faders.push(g);
    return g;
  }
  mat(g, map, color = 0xffffff, extra = {}) {
    const k = `${map ? map.uuid : ''}|${color}|${extra.key || ''}`;
    let mt = g.userData.mats.get(k);
    if (!mt) {
      const { key, ...rest } = extra;
      mt = new THREE.MeshLambertMaterial({ map, color, transparent: true, ...rest });
      g.userData.mats.set(k, mt);
    }
    return mt;
  }
  mesh(g, geo, mat, x, y, z) {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
    g.add(o); return o;
  }
  // Skrzynka o podanym środku, z teksturą o stałej skali (32 px = 2 kafelki)
  box(g, map, x, y, z, w, h, d, color) {
    const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / 2, uv.getY(j) * dims[f][1] / 2); }
    return this.mesh(g, geo, this.mat(g, map, color), x, y, z);
  }
  // Skrzynka w układzie muru: a = wzdłuż (kafelki), c = w stronę wsi
  along(g, seg, map, a, y, c, la, h, dc, color) {
    const cz = seg.line / T + c * seg.inward;
    return seg.axis === 'x' ? this.box(g, map, a, y, cz, la, h, dc, color) : this.box(g, map, cz, y, a, dc, h, la, color);
  }

  wall(seg, idx) {
    const t = this.tx, m = this.m, a0 = seg.from / T, a1 = seg.to / T, r = rng(100 + idx);
    const n = Math.max(1, Math.round((a1 - a0) / 6)), len = (a1 - a0) / n;
    for (let s = 0; s < n; s++) {
      const g = this.group(), a = a0 + len * (s + 0.5);
      this.along(g, seg, t.stone, a, 0.55, 0, len, 1.1, 0.8);                    // cokół
      this.along(g, seg, t.stone, a, 1.14, 0, len, 0.1, 0.94, 0xbbbbbb);          // gzyms
      this.along(g, seg, t.wood, a, 1.55, -0.05, len, 0.75, 0.56);               // ściana z bali
      this.along(g, seg, t.deck, a, WALK - 0.06, 0.06, len, 0.12, 1.0);          // chodnik
      this.along(g, seg, t.wood, a, WALK + 0.2, -0.4, len, 0.4, 0.14);           // przedpiersie (od zewnątrz)
      for (let p = a - len / 2 + 0.3; p < a + len / 2; p += 0.62) {              // blanki
        const broken = m.worn && r() < 0.14;
        this.along(g, seg, t.wood, p, WALK + 0.4 + (broken ? 0.08 : 0.2), -0.4, 0.38, broken ? 0.16 : 0.4, 0.16);
        if (!broken) this.along(g, seg, t.wood, p, WALK + 0.86, -0.4, 0.16, 0.14, 0.12, m.worn ? 0x999999 : 0xffffff);
      }
      for (let p = a - len / 2; p <= a + len / 2 - 0.1; p += 2) {                // słupy i zastrzały od strony wsi
        this.along(g, seg, t.wood, p + 0.12, 1.02, 0.45, 0.24, 2.04, 0.22);
        this.along(g, seg, t.wood, p + 0.12, WALK - 0.3, 0.34, 0.18, 0.4, 0.34, 0xaaaaaa);
      }
      if (m.worn) {
        if (r() < 0.6) for (let p = a - len / 2 + 0.3; p < a + len / 2; p += 0.45) {   // zaostrzone pale na zewnątrz
          const o = this.along(g, seg, t.wood, p, 0.4, -0.75, 0.13, 1.0, 0.13, 0xbbbbbb);
          o.rotation[seg.axis === 'x' ? 'x' : 'z'] = (seg.axis === 'x' ? -1 : 1) * seg.inward * 0.6;
        }
      } else {
        for (let p = a - len / 2 + 1.2; p < a + len / 2 - 0.6; p += 2) this.flowerBox(g, seg, p);
      }
      if (s % 2 === idx % 2) this.banner(g, seg, a + 0.9, 1.45, 0.49);
    }
  }
  flowerBox(g, seg, a) {
    this.along(g, seg, this.tx.wood, a, 1.5, 0.34, 0.8, 0.18, 0.2);
    const cols = [0xf06a7a, 0xf4c84a, 0xf4f0e0, 0x8ac04a];
    for (let i = 0; i < 6; i++) this.along(g, seg, null, a - 0.3 + i * 0.12, 1.64 + (i % 2) * 0.05, 0.36, 0.1, 0.1, 0.1, cols[(i + Math.floor(a)) % 4]);
  }
  banner(g, seg, a, y, c, big = 1) {
    const map = a % 2 > 1 ? this.tx.banner : this.tx.banner2;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * big, 1.875 * big), this.mat(g, map, 0xffffff, { alphaTest: 0.4, side: THREE.DoubleSide }));
    const cz = seg.line / T + c * seg.inward;
    if (seg.axis === 'x') { o.position.set(a, y, cz); if (seg.inward < 0) o.rotation.y = Math.PI; } else { o.position.set(cz, y, a); o.rotation.y = seg.inward * Math.PI / 2; }
    g.add(o);
  }

  // Dach czterospadowy z gontu/łupka
  roof(g, x, y, z, w, d, h, ridge = 0) {
    const hw = w / 2, hd = d / 2, hr = ridge / 2;
    const v = [], uv = [];
    const tri = (...p) => { for (const [px, py, pz, u, vv] of p) { v.push(px, py, pz); uv.push(u, vv); } };
    const A = [-hw, 0, hd], B = [hw, 0, hd], C = [hw, 0, -hd], D = [-hw, 0, -hd], R1 = [-hr, h, 0], R2 = [hr, h, 0];
    const s = Math.hypot(h, hd) / 2;
    const P = (p, u, vv) => [...p, u, vv];
    tri(P(A, 0, 0), P(B, w / 2, 0), P(R2, (hw + hr) / 2, s)); tri(P(A, 0, 0), P(R2, (hw + hr) / 2, s), P(R1, (hw - hr) / 2, s));
    tri(P(C, 0, 0), P(D, w / 2, 0), P(R1, (hw + hr) / 2, s)); tri(P(C, 0, 0), P(R1, (hw + hr) / 2, s), P(R2, (hw - hr) / 2, s));
    tri(P(B, 0, 0), P(C, d / 2, 0), P(R2, d / 4, s)); tri(P(D, 0, 0), P(A, d / 2, 0), P(R1, d / 4, s));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    this.mesh(g, geo, this.mat(g, this.tx.roof, 0xffffff, { side: THREE.DoubleSide, key: 'roof' }), x, y, z);
    this.box(g, this.tx.wood, x, y - 0.06, z, w + 0.06, 0.14, d + 0.06);           // okap
    for (const e of [-hr, hr]) this.box(g, null, x + e, y + h + 0.16, z, 0.08, 0.36, 0.08, this.mood === 'a' ? 0xf0c050 : 0x6a6670);
  }

  window(g, x, y, z, ry, w = 0.34, h = 0.48) {
    const mt = this.mat(g, null, 0x241810, { key: 'win', emissive: 0xffa845, emissiveIntensity: 0 });
    const frame = this.mat(g, this.tx.wood, 0xffffff);
    const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = ry;
    holder.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), frame));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); pane.position.z = 0.04; holder.add(pane);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.04), frame); bar.position.z = 0.05; holder.add(bar);
    g.add(holder);
    if (!this.glows.includes(mt)) this.glows.push(mt);
  }

  // Wieża: kamienny trzon, wysunięta drewniana izba z oknami, spiczasty dach z proporcem
  tower(g, x, z, size, h, seed) {
    const t = this.tx;
    this.box(g, t.stone, x, 0.14, z, size + 0.22, 0.28, size + 0.22, 0xaaaaaa);
    this.box(g, t.stone, x, h * 0.34, z, size, h * 0.68, size);
    this.box(g, t.wood, x, h * 0.68, z, size + 0.34, 0.16, size + 0.34);
    this.box(g, t.wood, x, h * 0.83, z, size + 0.14, h * 0.3, size + 0.14);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.box(g, t.wood, x + dx * (size / 2 + 0.07), h * 0.82, z + dz * (size / 2 + 0.07), 0.18, h * 0.34, 0.18, 0x999999);
    const e = size / 2 + 0.09;
    for (const s of [-1, 1]) {
      this.window(g, x, h * 0.83, z + s * e, s > 0 ? 0 : Math.PI);
      this.window(g, x + s * e, h * 0.83, z, s * Math.PI / 2);
      this.box(g, null, x, h * 0.45, z + s * (size / 2 + 0.005), 0.12, 0.6, 0.02, 0x0c0a0e);   // strzelnice
    }
    this.roof(g, x, h * 0.98, z, size + 0.7, size + 0.7, size * 0.82, 0);
    const flag = this.mat(g, null, new THREE.Color(this.m.cloth).getHex(), { key: 'flag', side: THREE.DoubleSide });
    this.box(g, t.wood, x, h + size * 0.82 + 0.3, z, 0.07, 0.6, 0.07);
    this.mesh(g, new THREE.PlaneGeometry(0.55, 0.28), flag, x + 0.3, h + size * 0.82 + 0.45, z);
    if (seed !== undefined && this.m.worn && seed % 2) this.box(g, null, x + 0.3, h * 0.5, z + size / 2 + 0.01, 0.7, 0.5, 0.02, 0x17120f);   // ślad po ogniu
  }

  gatehouse(gt) {
    const t = this.tx, m = this.m, line = gt.line / T, a0 = gt.from / T, a1 = gt.to / T, mid = (a0 + a1) / 2, w = a1 - a0;
    const X = gt.axis === 'x';
    const at = (a, c) => (X ? [a, line + c * gt.inward] : [line + c * gt.inward, a]);
    // Filary-wieże
    for (const [a, s] of [[a0 - 1.0, 0], [a1 + 1.0, 1]]) {
      const g = this.group(), [x, z] = at(a, 0);
      this.tower(g, x, z, 2.0, X ? 4.4 : 3.6, s);
      this.banner(g, { axis: gt.axis, line: gt.line, inward: gt.inward }, a, 1.75, 1.02, 0.95);
      this.banner(g, { axis: gt.axis, line: gt.line, inward: -gt.inward }, a, 1.75, 1.02, 0.95);
      if (s === 1) for (const c of [1.012, -1.012]) {          // furtka po obu stronach
        const [fx, fz] = at(a - 0.55, c);
        const d = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), this.mat(g, t.wicket));
        d.position.set(fx, 0.75, fz);
        d.rotation.y = X ? (c * gt.inward > 0 ? 0 : Math.PI) : (c * gt.inward > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.add(d);
      }
    }
    // Nadbudówka nad przejściem z wielkim dachem
    const g = this.group();
    const seg = { axis: gt.axis, line: gt.line, inward: gt.inward };
    const y0 = 2.7;
    this.along(g, seg, t.wood, mid, y0 + 0.14, 0, w + 0.1, 0.28, 1.5, 0x999999);      // belka nadproża
    this.along(g, seg, t.wood, mid, y0 + 0.9, 0, w - 0.02, 1.25, 1.3);
    this.along(g, seg, t.wood, mid, y0 + 1.56, 0, w + 0.1, 0.12, 1.5);
    for (let p = a0 + 0.1; p <= a1; p += (w - 0.2) / 4) for (const c of [0.68, -0.68]) this.along(g, seg, t.wood, p, y0 + 0.9, c, 0.14, 1.3, 0.1, 0x888888);
    for (const c of [0.66, -0.66]) for (const p of [mid - 1.45, mid, mid + 1.45]) {
      const [x, z] = at(p, c);
      this.window(g, x, y0 + 0.95, z, X ? (c * gt.inward > 0 ? 0 : Math.PI) : (c * gt.inward > 0 ? Math.PI / 2 : -Math.PI / 2), 0.46, 0.6);
    }
    for (const p of [a0 + 0.25, a1 - 0.25]) { this.along(g, seg, t.wood, p, y0 - 0.25, 0, 0.5, 0.5, 0.5); }
    // tarcza z godłem
    for (const c of [0.76, -0.76]) this.along(g, seg, null, mid, y0 + 0.2, c, 0.7, 0.55, 0.05, new THREE.Color(m.cloth).getHex());
    for (const c of [0.8, -0.8]) this.along(g, seg, null, mid, y0 + 0.24, c, 0.36, 0.16, 0.04, new THREE.Color(m.trim).getHex());
    const [rx, rz] = at(mid, 0);
    if (X) this.roof(g, rx, y0 + 1.6, rz, w + 0.5, 2.5, 1.35, w - 1.4);
    else { const sub = new THREE.Group(); sub.userData = g.userData; g.add(sub); this.roof(sub, 0, 0, 0, w + 0.5, 2.3, 1.2, w - 1.4); sub.position.set(rx, y0 + 1.6, rz); sub.rotation.y = Math.PI / 2; }
    // Krata: osobna grupa, chowa się w nadbudówce (skala od góry)
    const gg = this.group(); this.r3.faders.splice(this.r3.faders.indexOf(gg), 1);   // krata ma prześwity, nie znika przed bohaterem
    const map = t.grate.clone(); map.needsUpdate = true;
    const grate = new THREE.Mesh(new THREE.PlaneGeometry(w, y0), this.mat(gg, map, 0xffffff, { alphaTest: 0.5, side: THREE.DoubleSide }));
    const [gx, gz] = at(mid, 0);
    grate.position.set(gx, y0 / 2, gz); if (!X) grate.rotation.y = Math.PI / 2;
    grate.castShadow = true;
    gg.add(grate);
    this.grates.push({ id: gt.id, mesh: grate, map, h: y0 });
    // Próg i kosze ogniowe / skrzynki z kwiatami po zewnętrznej stronie
    this.along(g, seg, t.stone, mid, 0.02, 0, w, 0.04, 1.0, 0x999999);
  }

  torchStands() {
    this.torchGroup = new THREE.Group(); this.scene.add(this.torchGroup);
    this.torchList = null;
  }

  buildTorches(list) {
    const g = this.torchGroup;
    g.userData = { mats: new Map() };
    const wood = this.mat(g, this.tx.wood), iron = this.mat(g, null, 0x2c2a30, { key: 'iron' });
    this.torchList = list.map((p, i) => {
      const x = p.x / T, z = p.y / T;
      this.mesh(g, new THREE.BoxGeometry(0.12, p.h, 0.12), wood, x, p.h / 2, z);
      this.mesh(g, new THREE.BoxGeometry(0.3, 0.2, 0.3), iron, x, p.h, z);
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tx.flame[0], transparent: true, depthWrite: false }));
      f.material.color.setScalar(0.62); f.scale.set(0.3, 0.45, 1); f.position.set(x, p.h + 0.3, z); f.visible = false; g.add(f);
      this.flames.push({ p, f, i });
      return p;
    });
    mergeMeshes(g, g.children.filter((o) => o.isMesh));
  }

  update(state, dark, time) {
    if (!state) return;
    if (!this.torchList) this.buildTorches(state.torches);
    for (const { p, f, i } of this.flames) {
      f.visible = p.lit;
      if (p.lit) { f.material.map = this.tx.flame[Math.floor(time * 9 + i) % 4]; f.scale.y = 0.45 + Math.sin(time * 11 + i * 2) * 0.04; }
    }
    for (const gr of this.grates) {
      const st = state.gates.find((g) => g.id === gr.id);
      const k = Math.max(0.06, st.k);                     // podniesiona: zęby wystają spod nadproża
      gr.mesh.scale.y = k; gr.mesh.position.y = gr.h - (gr.h * k) / 2;
      gr.map.repeat.set(1, k); gr.map.offset.set(0, 0);
    }
    for (const mt of this.glows) mt.emissiveIntensity = Math.max(0, dark - 0.2) * 0.95;
  }
}
