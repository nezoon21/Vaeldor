// Drobne efekty otoczenia na dworze (2.5D): trawa i kwiaty kołysane wiatrem (rozchylają się przed
// bohaterem), liście i płatki spadające z koron, kurz lub śnieg pędzony wiatrem po drogach, iskry z pochodni.
// Wszystko w kilku wywołaniach rysowania (InstancedMesh / Points), więc tanie także na laptopie.
import * as THREE from './three.js';
import { seasonSprite } from '../gfx/season_look.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

const LEAF_COLORS = {
  autumn: ['#e8a828', '#d0661e', '#b02c18', '#e0c038', '#8a4a1a'],
  spring: ['#f8dce6', '#fff4f6', '#eeb8cc'],
  summer: ['#8cae44', '#a8c458'],
  winter: [],
};
const LEAF_RATE = { autumn: 9, spring: 5, summer: 1.2, winter: 0 };
const MAX_LEAVES = 220, MAX_DUST = 90, MAX_EMBERS = 60;

function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(2, 16); g.quadraticCurveTo(14, 2, 30, 15); g.quadraticCurveTo(16, 30, 2, 16); g.fill();
  g.strokeStyle = '#b8b8b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(2, 16); g.lineTo(26, 15); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Miękkie punkty o własnym kolorze, przezroczystości i rozmiarze (w kafelkach)
function points(max, additive) {
  const geo = new THREE.BufferGeometry();
  const attr = (n) => { const a = new THREE.BufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  geo.setAttribute('position', attr(3)); geo.setAttribute('aColor', attr(3));
  geo.setAttribute('aAlpha', attr(1)); geo.setAttribute('aSize', attr(1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 400 }, uHard: { value: additive ? 1 : 0 } },
    vertexShader: `attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float uPx;
      varying vec3 vC; varying float vA;
      void main() { vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv; gl_PointSize = max(1.0, aSize * uPx / -mv.z); }`,
    fragmentShader: `varying vec3 vC; varying float vA; uniform float uHard;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        float a = mix((1.0 - d) * (1.0 - d), 1.0 - d * d * d, uHard); gl_FragColor = vec4(vC, vA * a); }`,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 3;
  return p;
}

function fill(p, list, fn) {
  const g = p.geometry, pos = g.attributes.position, col = g.attributes.aColor, al = g.attributes.aAlpha, sz = g.attributes.aSize;
  list.forEach((d, i) => {
    const [r, gg, b, a, s] = fn(d);
    pos.setXYZ(i, d.x, d.y, d.z); col.setXYZ(i, r, gg, b); al.setX(i, a); sz.setX(i, s);
  });
  g.setDrawRange(0, list.length);
  pos.needsUpdate = col.needsUpdate = al.needsUpdate = sz.needsUpdate = true;
}

export class Outdoor3D {
  constructor(renderer, world, T) {
    this.r = renderer; this.T = T; this.world = world; this.scene = renderer.scene;
    this.u = { uTime: { value: 0 }, uWind: { value: 0.2 }, uDir: { value: 1 }, uHero: { value: new THREE.Vector2(-99, -99) }, uYaw: { value: 0 }, uLean: { value: 0 } };
    this.season = null; this.t = 0;
    this.leaves = []; this.dust = []; this.embers = [];
    this.leafAcc = 0; this.dustAcc = 0; this.emberAcc = 0;
    this.buildGrass();
    this.buildLeaves();
    this.dustPts = points(MAX_DUST, false); this.emberPts = points(MAX_EMBERS, true);
    this.scene.add(this.dustPts, this.emberPts);
    this.trees = world.objects.filter((o) => /^(oak|birch)/.test(o.def.name || ''));
    this.torches = world.objects.filter((o) => o.def.name === 'pa_torch')
      .map((o) => ({ x: o.x / T, y: (o.def.h - 6) / T, z: o.y / T + 0.05 }));
  }

  // ---------- trawa i kwiaty: jeden InstancedMesh na rodzaj, wiatr liczony w shaderze ----------
  buildGrass() {
    const T = this.T, byName = new Map();
    for (const o of this.world.decor || []) {
      if (!byName.has(o.def.name)) byName.set(o.def.name, []);
      byName.get(o.def.name).push(o);
    }
    this.grass = [];
    for (const [name, list] of byName) {
      const def = list[0].def, w = def.w / T, h = def.h / T;
      const geo = new THREE.PlaneGeometry(w, h, 1, 3);
      geo.translate(w / 2 - def.foot.x / T, def.foot.y / T - h / 2, 0);
      const mat = new THREE.MeshLambertMaterial({ map: this.r.tex(def.frames[0]), alphaTest: 0.5, side: THREE.DoubleSide });
      const stiff = name.startsWith('mushrooms') ? 0 : 1;
      const u = { ...this.u, uH: { value: h }, uSoft: { value: stiff } };
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, u);
        sh.vertexShader = `uniform float uTime, uWind, uDir, uYaw, uLean, uH, uSoft; uniform vec2 uHero;
          vec3 vdTurn(vec3 v) {
            float cl = cos(uLean), sl = sin(uLean), cy = cos(uYaw), sy = sin(uYaw);
            v = vec3(v.x, v.y * cl - v.z * sl, v.y * sl + v.z * cl);
            return vec3(v.x * cy + v.z * sy, v.y, -v.x * sy + v.z * cy);
          }\n` + sh.vertexShader
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vdTurn(objectNormal);')
          .replace('#include <begin_vertex>', `
            vec3 transformed = vec3(position);
            vec3 ip = instanceMatrix[3].xyz;
            float k = clamp(position.y / uH, 0.0, 1.0); k *= k * uSoft;
            // fala idzie z wiatrem przez łąkę; przy porywach szybsza i mocniejsza
            float ph = dot(ip.xz, vec2(0.75 * uDir, 0.31));
            float wave = sin(uTime * 2.3 - ph * 2.0) + 0.45 * sin(uTime * 4.1 - ph * 3.3 + ip.z * 2.0);
            transformed.x += k * (uDir * uWind * 0.20 + wave * (0.025 + uWind * 0.085));
            vec2 dp = ip.xz - uHero;
            float near = max(0.0, 1.0 - length(dp) / 0.85);
            float side = dot(dp, vec2(cos(uYaw), -sin(uYaw)));
            transformed.x += k * near * clamp(side * 4.0, -1.0, 1.0) * 0.38;
            transformed.y *= 1.0 - near * uSoft * 0.3 - uWind * 0.05 * k;
            transformed = vdTurn(transformed);`);
      };
      mat.customProgramCacheKey = () => 'vd-grass';
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4();
      list.forEach((o, i) => mesh.setMatrixAt(i, m.makeTranslation(o.x / T, 0, o.y / T)));
      mesh.receiveShadow = true; mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.grass.push({ name, def, mesh });
    }
  }

  buildLeaves() {
    const mat = new THREE.MeshLambertMaterial({ map: leafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0x141008 });
    this.leafMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.29, 0.21), mat, MAX_LEAVES);
    this.leafMesh.frustumCulled = false; this.leafMesh.count = 0;
    this.leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.leafMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.scene.add(this.leafMesh);
    this._o = new THREE.Object3D();
  }

  // ---------- klatka ----------
  update(o) {
    const { dt, look, yaw, lean, season, weather: w, hero, dark, torches } = o;
    const T = this.T;
    this.t += dt;
    const wind = Math.min(1.4, (w && w.strength) || 0.15), dir = (w && w.dir) || 1;
    this.u.uTime.value = this.t; this.u.uYaw.value = yaw; this.u.uLean.value = lean; this.u.uDir.value = dir;
    this.u.uWind.value += (wind - this.u.uWind.value) * Math.min(1, dt * 3);
    if (hero) this.u.uHero.value.set(hero.x / T, hero.y / T);

    if (season && season.key !== this.season) {
      this.season = season.key;
      for (const g of this.grass) g.mesh.material.map = this.r.tex(seasonSprite(g.def.frames[0], g.name, season));
    }
    const name = (season && season.season) || 'summer';
    // wiatr wieje w osi mapy wschód-zachód, lekko skręcając
    const wx = dir * (0.25 + wind * 1.7), wz = 0.18 * wind;
    this.updateLeaves(dt, look, yaw, lean, name, wx, wz, wind, w);
    this.updateDust(dt, look, name, wx, wz, wind, w, dark);
    this.updateEmbers(dt, look, wx, dark, w, torches);
    const px = this.r.rt.height / (2 * Math.tan(this.r.camera.fov * Math.PI / 360));
    this.dustPts.material.uniforms.uPx.value = px; this.emberPts.material.uniforms.uPx.value = px;
  }

  updateLeaves(dt, look, yaw, lean, season, wx, wz, wind, w) {
    const cols = LEAF_COLORS[season] || [], T = this.T;
    const rate = (LEAF_RATE[season] || 0) * (1 + Math.max(0, wind - 0.3) * 2.2) * ((w && w.rain > 0.3) ? 0.3 : 1);
    this.leafAcc += dt * rate;
    if (this.leafAcc >= 1) {
      const near = this.trees.filter((t) => Math.abs(t.x / T - look.x) < 15 && t.y / T - look.z > -13 && t.y / T - look.z < 8);
      while (this.leafAcc >= 1) {
        this.leafAcc -= 1;
        if (!near.length || this.leaves.length >= MAX_LEAVES) continue;
        const t = pick(near), d = t.def;
        const side = rnd(-0.36, 0.36) * d.w / T, h = rnd(0.42, 0.82) * d.h / T, front = rnd(0.05, 0.5);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), tz = h * Math.sin(lean) + front;   // korona pochylona jak billboard
        this.leaves.push({
          x: t.x / T + side * cy + tz * sy, y: h * Math.cos(lean), z: t.y / T - side * sy + tz * cy,
          fall: rnd(0.35, 0.75), ph: rnd(0, 6.28), sp: rnd(1.6, 3.6), rx: rnd(0, 6.28), ry: rnd(0, 6.28),
          size: rnd(0.75, 1.3), rest: 0, c: new THREE.Color(pick(cols)),
        });
      }
    }
    const o = this._o;
    let n = 0;
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      const l = this.leaves[i];
      let fade = 1;
      if (l.y > 0.03) {
        const sw = Math.sin(this.t * l.sp + l.ph);
        l.x += (wx * 0.55 + sw * 0.55) * dt; l.z += (wz + Math.cos(this.t * l.sp * 0.7 + l.ph) * 0.3) * dt;
        l.y -= (l.fall + Math.abs(Math.cos(this.t * l.sp + l.ph)) * 0.25 - Math.max(0, wind - 0.8) * 0.35 * Math.max(0, sw)) * dt;
        l.rx += dt * l.sp * 1.3; l.ry += dt * l.sp * 0.8;
      } else {
        l.y = 0.025; l.rest += dt;
        // poryw przesuwa leżące liście po ziemi
        if (wind > 0.75) { const g = (wind - 0.75) * Math.max(0, Math.sin(this.t * 1.7 + l.x * 0.6)); l.x += wx * g * dt * 1.4; l.ry += g * dt * 8; }
        l.rx = -Math.PI / 2;
        fade = Math.min(1, (7 - l.rest) / 2);
      }
      if (l.rest > 7) { this.leaves.splice(i, 1); continue; }
      o.position.set(l.x, l.y, l.z); o.rotation.set(l.rx, l.rest ? 0 : l.ry * 0.5, l.ry);
      o.scale.setScalar(l.size * fade); o.updateMatrix();
      this.leafMesh.setMatrixAt(n, o.matrix); this.leafMesh.setColorAt(n, l.c); n++;
    }
    this.leafMesh.count = n;
    this.leafMesh.instanceMatrix.needsUpdate = true;
    if (this.leafMesh.instanceColor) this.leafMesh.instanceColor.needsUpdate = true;
  }

  updateDust(dt, look, season, wx, wz, wind, w, dark) {
    const cover = (w && w.cover) || 0, snow = cover > 0.3, dry = w && w.wet < 0.2 && w.rain < 0.1;
    const on = wind > 0.55 && (snow || (dry && season !== 'winter'));
    this.dustAcc += on ? dt * (wind - 0.45) * (snow ? 14 : 9) : 0;
    while (this.dustAcc >= 1) {
      this.dustAcc -= 1;
      // kłębek zaczyna się na drodze (śnieg zrywa się zewsząd)
      for (let tries = 0; tries < 6; tries++) {
        const x = look.x + rnd(-11, 11), z = look.z + rnd(-9, 6), k = x >= 0 && z >= 0 && x < this.world.w && z < this.world.h ? this.world.kindAt(x | 0, z | 0) : null;
        if (!k || (!snow && k !== 'path') || (snow && k !== 'path' && k !== 'grass')) continue;
        for (let j = 0; j < 3 && this.dust.length < MAX_DUST; j++) {
          this.dust.push({ x: x + rnd(-0.4, 0.4), y: rnd(0.08, 0.35), z: z + rnd(-0.25, 0.25), vy: rnd(0.02, 0.22), ph: rnd(0, 6), age: -j * 0.12, life: rnd(1.4, 2.6), s: rnd(0.35, 0.8) });
        }
        break;
      }
    }
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i];
      d.age += dt;
      if (d.age > d.life) { this.dust.splice(i, 1); continue; }
      if (d.age < 0) continue;
      d.x += wx * 0.85 * dt; d.z += (wz + Math.sin(this.t * 3 + d.ph) * 0.25) * dt; d.y += d.vy * dt;
    }
    const lit = Math.max(0.06, 1 - dark * 1.15);   // wartości w przestrzeni liniowej
    const c = snow ? [0.93 * lit, 0.95 * lit, 1.0 * lit] : [0.46 * lit, 0.29 * lit, 0.13 * lit];
    fill(this.dustPts, this.dust, (d) => {
      const k = Math.max(0, d.age) / d.life;
      return [...c, Math.sin(Math.PI * k) * (snow ? 0.55 : 0.38), d.s * (0.6 + k * 1.1)];
    });
  }

  updateEmbers(dt, look, wx, dark, w, gateTorches) {
    const src = dark > 0.25 || (gateTorches || []).some((p) => p.lit)
      ? [...this.torches, ...(gateTorches || []).filter((p) => p.lit).map((p) => ({ x: p.x / this.T, y: p.h + 0.4, z: p.y / this.T }))]
        .filter((s) => Math.abs(s.x - look.x) < 14 && Math.abs(s.z - look.z) < 11)
      : [];
    const rain = (w && w.rain) || 0;
    this.emberAcc += dt * src.length * 3.2 * (1 - Math.min(1, rain) * 0.8);
    while (this.emberAcc >= 1) {
      this.emberAcc -= 1;
      if (!src.length || this.embers.length >= MAX_EMBERS) continue;
      const s = pick(src);
      this.embers.push({ x: s.x + rnd(-0.07, 0.07), y: s.y + rnd(0, 0.1), z: s.z + rnd(0.02, 0.1), vx: rnd(-0.15, 0.15), vy: rnd(0.5, 1.2), ph: rnd(0, 6), age: 0, life: rnd(0.5, 1.5) });
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.age += dt;
      if (e.age > e.life) { this.embers.splice(i, 1); continue; }
      e.x += (e.vx + wx * 0.3 * (e.age / e.life) + Math.sin(this.t * 7 + e.ph) * 0.18) * dt;
      e.y += e.vy * dt; e.vy *= 1 - dt * 0.5;
    }
    fill(this.emberPts, this.embers, (e) => {
      const k = e.age / e.life;
      return [1, 0.82 - k * 0.55, 0.35 - k * 0.3, (1 - k) * (0.55 + dark * 0.45), 0.09 - k * 0.04];
    });
  }
}
