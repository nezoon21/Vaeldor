// Koncepcje „widoku pod skosem” (mocniejsza perspektywa 3/4) na wycinku Hollowmere.
// Uruchamiane w stronie gry (window.vaeldor): składa własną scenę z prawdziwych sprite'ów gry,
// NIE zmienia silnika. Wywołanie: await perspConcept({ mode: 'przed'|'A'|'B', hour, x0, anchor, w, h })
// Idea:
//  - ziemia jest ściskana pionowo (gubi co N-ty rząd pikseli), a postacie i obiekty zostają w skali 1:1,
//    więc świat wygląda na oglądany z niższej kamery;
//  - ściana frontowa budynku (pod pasem dachu) jest rozciągana przez powielenie rzędów (nie skalowanie),
//    więc widać więcej fasady, a dach zostaje taki sam;
//  - cienie są dynamiczne: sylweta sprite'a ścinana wg kierunku i wysokości słońca z godziny;
//  - mgła w oddali: dithering Bayera od górnej krawędzi (kolor zależy od pory dnia), bez gładkich gradientów.
const PARAMS = {
  A: { c: 0.88, wall: 1.14, name: 'A: lekkie nachylenie' },
  B: { c: 0.76, wall: 1.32, name: 'B: mocne nachylenie' },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

let noShadow = null;
async function cleanWorld() {
  if (noShadow) return noShadow;
  const V = window.vaeldor;
  const { buildWorld } = await import('/src/world/map.js');
  const map = await (await fetch('/data/maps/hollowmere.json')).json();
  const sprites = {};
  for (const [k, d] of Object.entries(V.assets.sprites)) sprites[k] = { ...d, shadow: null, shadowImg: null, hadShadow: !!d.shadow };
  noShadow = buildWorld(map, { ...V.assets, sprites });
  return noShadow;
}

// Słońce: z godziny (6–19) kierunek i długość cienia na ziemi, na ekranie (z ściśnięciem c)
function sun(hour, c) {
  const t = Math.max(0, Math.min(1, (hour - 6) / 13));
  const phi = Math.PI * t;
  const elev = (14 + 52 * Math.sin(phi)) * Math.PI / 180;
  const L = Math.min(2.4, 1 / Math.tan(elev)) * 1.15;
  return { lx: -Math.cos(phi) * L, ly: (0.3 + 0.7 * Math.sin(phi)) * L * 0.55 * c, L };
}

function tint(hour) {
  const t = Math.max(0, Math.min(1, (hour - 6) / 13));
  if (t < 0.18) return { mul: [255, 226, 196], fog: [196, 170, 160] };
  if (t > 0.78) return { mul: [255, 186, 138], fog: [170, 126, 130] };
  return { mul: [255, 250, 240], fog: [178, 196, 214] };
}

// Ściana frontowa: rzędy pod pasem dachu powielane (nie skalowane), s = współczynnik
function stretchWall(img, y1, s) {
  const H = img.height, W = img.width;
  const wallH = H - y1, nh = Math.round(wallH * s);
  const out = mk(W, y1 + nh), o = out.getContext('2d');
  o.drawImage(img, 0, 0, W, y1, 0, 0, W, y1);
  for (let k = 0; k < nh; k++) {
    const src = y1 + Math.min(wallH - 1, Math.floor(k / s));
    o.drawImage(img, 0, src, W, 1, 0, y1 + k, W, 1);
  }
  return out;
}

export async function perspConcept(cfg) {
  const V = window.vaeldor;
  const { mode = 'A', hour = 17, x0 = 330, w = 384, h = 216, anchor = 0.66, fog = true } = cfg;
  const P = PARAMS[mode] || { c: 1, wall: 1 };
  const before = mode === 'przed';
  const world = before ? V.world : await cleanWorld();
  const c = P.c;
  const footScr = Math.round(h * anchor);
  const y0 = 352 - footScr / c; // linia stóp budynków przy tawernie na stałej wysokości panelu
  const sy = (wy) => (wy - y0) * c;

  const out = mk(w, h), g = out.getContext('2d');
  g.imageSmoothingEnabled = false;

  // 1. Ziemia: gubi rzędy
  for (let j = 0; j < h; j++) {
    const src = Math.floor(y0 + j / c);
    if (src < 0 || src >= world.h * 16) continue;
    g.drawImage(world.ground, x0, src, w, 1, 0, j, w, 1);
  }

  // 2. Obiekty (obrazy po rozciągnięciu ściany)
  const items = [];
  for (const o of world.objects) {
    const base = o.def.frames[0];
    const p = o.drawPos();
    if (p.x > x0 + w || p.x + base.width < x0) continue;
    let img = base, top = p.y, hh = base.height;
    const wallOn = !before && o.def.kind === 'building' && o.def.fade;
    if (wallOn) { img = stretchWall(base, o.def.fade.y1, P.wall); hh = img.height; }
    const footImg = p.y + base.height; // dół sprite'a ~ linia stóp
    const dyFoot = o.y - footImg;      // zwykle 0
    const dstTop = before ? p.y - y0 : sy(o.y) - (hh + dyFoot);
    if (dstTop > h + 4 || dstTop + hh < -40) continue;
    items.push({ o, img, dx: p.x - x0, dy: Math.round(dstTop), footY: o.y, shadow: !before && !!o.def.hadShadow && o.def.kind !== 'fence', hh });
  }

  // 3. Cienie dynamiczne (jedna warstwa, jedno złożenie, bez nakładania)
  if (!before) {
    const S = sun(hour, c), sh = mk(w, h), s = sh.getContext('2d');
    s.imageSmoothingEnabled = false;
    for (const it of items) {
      if (!it.shadow) continue;
      const sil = mk(it.img.width, it.img.height), q = sil.getContext('2d');
      q.drawImage(it.img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0e1428'; q.fillRect(0, 0, sil.width, sil.height);
      const footDst = it.dy + it.hh; // piksel stóp na ekranie
      const kind = it.o.def.kind;
      const k = kind === 'building' ? 1 : kind === 'tree' ? 0.85 : 0.7;
      for (let r = 0; r < it.hh; r++) {
        const z = it.hh - 1 - r;
        const dx = Math.round(it.dx + z * S.lx * k);
        const dy = Math.round(footDst + z * S.ly * k);
        s.drawImage(sil, 0, r, sil.width, 1, dx, dy, sil.width, 1);
      }
    }
    g.globalAlpha = 0.42; g.drawImage(sh, 0, 0); g.globalAlpha = 1;
  }

  // 4. Sprite'y po stopach
  items.sort((a, b) => a.footY - b.footY);
  for (const it of items) g.drawImage(it.img, it.dx, it.dy);

  // 5. Pora dnia (mnożnik) i mgła z ditheringiem
  const T = tint(hour);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${T.mul})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  if (fog && !before) {
    const id = g.getImageData(0, 0, w, h), d = id.data;
    const reach = mode === 'B' ? 0.5 : 0.42, max = mode === 'B' ? 0.55 : 0.42;
    for (let y = 0; y < h; y++) {
      const a = Math.pow(Math.max(0, 1 - y / (h * reach)), 1.5) * max;
      const q = a * 5, base = Math.floor(q);
      for (let x = 0; x < w; x++) {
        const lvl = (base + (q - base > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)) / 5;
        if (lvl <= 0) continue;
        const i = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - lvl) + T.fog[k] * lvl;
      }
    }
    g.putImageData(id, 0, 0);
  }
  return out.toDataURL('image/png');
}
window.perspConcept = perspConcept;
