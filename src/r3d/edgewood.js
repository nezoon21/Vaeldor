// Las za krawędzią mapy: drzewa z tych samych sprite'ów co w grze, jako InstancedMesh (kilka wywołań
// rysowania, bez cieni). Tylko ozdoba: gracz tam nie wejdzie. Woda i drogi wychodzące z mapy zostają odsłonięte.
import * as THREE from './three.js';
import { seasonSprite } from '../gfx/season_look.js';

export function edgeWood(world, T) {
  const defs = new Map();
  for (const o of world.objects) if (o.def.kind === 'tree' && /^(oak|pine|birch)/.test(o.def.name || '')) defs.set(o.def.name, o.def);
  if (!defs.size) return null;
  const low = new Map();
  for (const o of [...world.objects, ...(world.decor || [])]) if (/^bush/.test(o.def.name || '')) low.set(o.def.name, o.def);
  const names = [...defs.keys()].sort(), W = world.ground.width, H = world.ground.height, at = new Map(names.map((n) => [n, []]));
  let k = 11; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
  const g = world.ground.getContext?.('2d');
  const open = (x, y) => {                              // przy brzegu trawa? (niebieska woda i jasna droga odpadają)
    if (!g) return true;
    const [r, gr, b] = g.getImageData(Math.max(2, Math.min(W - 3, x)) | 0, Math.max(2, Math.min(H - 3, y)) | 0, 1, 1).data;
    return gr > r && gr > b;
  };
  const STEP = 34, FAR = 190;
  for (let y = -FAR; y < H + FAR; y += STEP) for (let x = -FAR; x < W + FAR; x += STEP) {
    const px = x + (rnd() - 0.5) * 26, py = y + (rnd() - 0.5) * 22, n = names[(rnd() * names.length) | 0];
    const out = Math.max(-px, px - W, -py, py - H), south = py - H;
    if (out < 14 || (south > 0 && south < 80)) continue;      // od południa dalej, żeby nie zasłaniały bohatera
    if (out < 70 && !open(px, py) ) continue;
    at.get(n).push([px / T, py / T, 0.85 + rnd() * 0.3]);
  }
  // niski pas krzaków tuż za krawędzią (także od południa): łamie ciemny pasek, a nie zasłania
  const bushes = [...low.keys()].sort();
  for (const n of bushes) { defs.set(n, low.get(n)); at.set(n, []); names.push(n); }
  if (bushes.length) for (let y = -60; y < H + 76; y += 20) for (let x = -60; x < W + 60; x += 20) {
    const px = x + (rnd() - 0.5) * 16, py = y + (rnd() - 0.5) * 14, out = Math.max(-px, px - W, -py, py - H);
    if (out < 6 || out > 76 || rnd() < 0.45 || (out < 40 && !open(px, py))) continue;
    at.get(bushes[(rnd() * bushes.length) | 0]).push([px / T, py / T, 0.8 + rnd() * 0.5]);
  }
  const quad = new THREE.PlaneGeometry(1, 1).translate(0.5, -0.5, 0), group = new THREE.Group();
  const parts = names.filter((n) => at.get(n).length).map((n) => {
    const mesh = new THREE.InstancedMesh(quad, new THREE.MeshLambertMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }), at.get(n).length);
    mesh.frustumCulled = false; group.add(mesh);
    return { mesh, def: defs.get(n), spots: at.get(n) };
  });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), local = new THREE.Vector3();
  let yaw = null;
  group.userData.update = (yawView, lean, season, tex) => {
    for (const { mesh, def } of parts) {
      const t = tex(season ? seasonSprite(def.frames[0], def.name, season) : def.frames[0]);
      if (mesh.material.map !== t) { mesh.material.map = t; mesh.material.needsUpdate = true; }
    }
    if (yaw !== null && Math.abs(yaw - yawView) < 0.002) return;
    yaw = yawView; q.setFromEuler(e.set(lean, yawView, 0, 'YXZ'));
    for (const { mesh, def, spots } of parts) {
      spots.forEach(([x, z, k], i) => {
        local.set(-def.foot.x * k / T, def.foot.y * k / T, 0).applyQuaternion(q);
        mesh.setMatrixAt(i, m.compose(p.set(x, 0, z).add(local), q, s.set(def.w * k / T, def.h * k / T, 1)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  return group;
}
