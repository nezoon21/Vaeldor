// Scalanie nieruchomych brył: te same materiały w jednej grupie to jedno wywołanie rysowania zamiast setek.
// Wygląd bez zmian (te same wierzchołki, materiały i cienie), a karta dostaje kilka razy mniej poleceń.
import * as THREE from './three.js';

const ATTR = [['position', 3], ['normal', 3], ['uv', 2]];

// meshes: nieruchome siatki; target: obiekt, w którego układzie powstają scalone siatki i z którego znikają stare
export function mergeMeshes(target, meshes) {
  target.updateMatrixWorld(true);
  const inv = target.matrixWorld.clone().invert(), rel = new THREE.Matrix4(), buckets = new Map();
  const old = new Set();
  for (const m of meshes) {
    m.updateWorldMatrix(true, false);
    rel.multiplyMatrices(inv, m.matrixWorld);
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(rel);
    const parts = Array.isArray(m.material) ? g.groups.map((p) => [m.material[p.materialIndex], p.start, p.count]) : [[m.material, 0, g.attributes.position.count]];
    for (const [mat, start, count] of parts) {
      const key = `${mat.id},${+m.castShadow}${+m.receiveShadow}`;
      let b = buckets.get(key);
      if (!b) buckets.set(key, b = { mat, cast: m.castShadow, receive: m.receiveShadow, data: ATTR.map(() => []) });
      ATTR.forEach(([name, size], i) => {
        const a = g.attributes[name];
        for (let v = start; v < start + count; v++) for (let c = 0; c < size; c++) b.data[i].push(a ? a.array[v * size + c] : 0);
      });
    }
    g.dispose(); old.add(m.geometry); m.removeFromParent();
  }
  for (const g of old) g.dispose();   // wspólne geometrie (płot) wgrają się same, gdyby były jeszcze potrzebne
  for (const b of buckets.values()) {
    const geo = new THREE.BufferGeometry();
    ATTR.forEach(([name, size], i) => geo.setAttribute(name, new THREE.Float32BufferAttribute(b.data[i], size)));
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.castShadow = b.cast; mesh.receiveShadow = b.receive; target.add(mesh);
  }
}

// Cała bryła (budynek, odcinek muru): wszystkie jej siatki, pusty szkielet grup znika
export function mergeGroup(group) {
  const list = [];
  group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) list.push(o); });
  mergeMeshes(group, list);
  for (const c of [...group.children]) if (c.isGroup && !c.getObjectByProperty('isMesh', true)) group.remove(c);
}

// Luźne drobiazgi (płoty): scalane kwadratami po `cell` kafelków, żeby to, czego nie widać, nadal się nie rysowało
export function mergeLoose(scene, meshes, cell = 12) {
  const cells = new Map();
  for (const m of meshes) {
    const key = `${Math.floor(m.position.x / cell)},${Math.floor(m.position.z / cell)}`;
    (cells.get(key) || cells.set(key, []).get(key)).push(m);
  }
  for (const list of cells.values()) { const g = new THREE.Group(); scene.add(g); mergeMeshes(g, list); }
}
