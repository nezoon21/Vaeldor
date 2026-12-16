// Koło wodne kuźni (układ B, 12.12.2026): nasiębierne, z drewnianą rynną znad strumienia, na żywo się obraca.
import * as THREE from './three.js';
import { mergeMeshes } from './merge.js';

const T = 16, X = 1238 / T, Z = 579 / T, R = 1.3, CY = 1.2;

export function waterWheel(scene) {
  const tex = (base, dark, light) => {
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 8, 8);
    g.fillStyle = dark; for (const [x, y, h] of [[1, 0, 5], [4, 3, 5], [6, 1, 3], [0, 6, 2]]) g.fillRect(x, y, 1, h);
    g.fillStyle = light; for (const [x, y, h] of [[2, 1, 3], [5, 5, 2], [7, 4, 3]]) g.fillRect(x, y, 1, h);
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t });
  };
  const wood = tex('#b07c48', '#74482a', '#d8a468'), dark = tex('#8a5a34', '#573420', '#ac7a4c');
  const iron = new THREE.MeshLambertMaterial({ color: 0x55555e }), stone = tex('#77757c', '#4c4a52', '#98959c');
  const water = new THREE.MeshLambertMaterial({ color: 0x6fb4d0, emissive: 0x1c4458 });
  const root = new THREE.Group(); scene.add(root);
  const box = (p, mat, x, y, z, w, h, d, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; p.add(m); return m;
  };

  const wheel = new THREE.Group(); wheel.position.set(X, CY, Z); root.add(wheel);
  const N = 16, chord = 2 * R * Math.sin(Math.PI / N);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), mid = a + Math.PI / N;
    for (const z of [-0.22, 0.22]) {                    // dwie obręcze i szprychy
      box(wheel, wood, Math.cos(mid) * R, Math.sin(mid) * R, z, chord + 0.06, 0.22, 0.14, mid + Math.PI / 2);
      if (i % 2 === 0) box(wheel, dark, c * R / 2, s * R / 2, z, R, 0.17, 0.1, a);
      box(wheel, iron, c * R, s * R, z + Math.sign(z) * 0.05, 0.07, 0.07, 0.03);
    }
    box(wheel, i % 2 ? wood : dark, c * (R + 0.08), s * (R + 0.08), 0, 0.34, 0.09, 0.56, a);       // łopatki
  }
  box(wheel, dark, 0, 0, 0, 0.34, 0.34, 0.6, Math.PI / 4); box(wheel, iron, 0, 0, 0.32, 0.18, 0.18, 0.08);
  box(root, iron, X + 0.3, CY, Z, 1.1, 0.1, 0.1);        // oś w ścianę kuźni
  box(root, stone, X, 0.18, Z - 0.48, 0.5, 0.36, 0.24); box(root, stone, X, 0.6, Z - 0.48, 0.3, 0.5, 0.2);
  box(root, stone, X, 0.1, Z + 0.46, 0.7, 0.2, 0.22);

  const top = CY + R + 0.34, fx = X - 0.35, z0 = Z - 3.4, len = 3.4, zc = z0 + len / 2;            // rynna z północy
  box(root, wood, fx, top, zc, 0.46, 0.08, len);
  for (const dx of [-0.25, 0.25]) box(root, dark, fx + dx, top + 0.11, zc, 0.07, 0.22, len);
  const flow = [];
  for (let i = 0; i < 9; i++) flow.push(box(root, water, fx, top + 0.07, z0, 0.36, 0.04, 0.24));
  for (let z = z0 + 0.2; z < Z - 0.8; z += 1.1) {
    for (const dx of [-0.25, 0.25]) box(root, dark, fx + dx, top / 2, z, 0.1, top, 0.1);
    box(root, wood, fx, top * 0.6, z, 0.6, 0.08, 0.08);
  }
  const drops = [];
  for (let i = 0; i < 26; i++) drops.push(box(root, water, fx, 0, Z, 0.06, i < 12 ? 0.2 : 0.07, 0.06));

  // nieruchome części (koło w swoim układzie, stelaż w układzie całości) scalone; osobno zostaje tylko płynąca woda
  mergeMeshes(wheel, [...wheel.children]);
  mergeMeshes(root, root.children.filter((m) => m.isMesh && !flow.includes(m) && !drops.includes(m)));

  return {
    root,
    update(time) {
      wheel.rotation.z = time * 0.7;                   // woda spada na lewą stronę: obrót przeciwnie do zegara
      flow.forEach((m, i) => { m.position.z = z0 + ((time * 0.9 + i * len / 9) % len); });
      drops.forEach((m, i) => {
        const k = (time * 1.6 + i * 0.137) % 1;
        if (i < 12) m.position.set(fx - 0.1 - k * 0.25 + (i % 3) * 0.05, top - k * k * 1.1, Z - 0.1 + (i % 4) * 0.07);
        else m.position.set(X - 0.7 - k * 0.5 + (i % 5) * 0.12, 0.05 + Math.sin(k * Math.PI) * 0.3, Z + 0.1 + (i % 4) * 0.1);   // bryzgi u dołu
      });
    },
  };
}
