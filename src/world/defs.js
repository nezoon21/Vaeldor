// Definicje sprite'ów świata (punkt stóp, podstawa, część nad głową) dla obecnej grafiki z sprites.js.
// Gdy wejdzie nowa grafika z tools/art, wystarczy podmienić obrazki i liczby w tym pliku.
import { TILE } from '../gfx/sprites.js';
import { rect } from '../engine/objects.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

// Wycina pas wierszy [y0, y1) z obrazka
function slice(img, y0, y1) {
  const [c, ctx] = canvas(img.width, y1 - y0);
  ctx.drawImage(img, 0, y0, img.width, y1 - y0, 0, 0, img.width, y1 - y0);
  return c;
}

export function buildDefs(gfx) {
  const d = {};

  // Drzewo 16x16: pień (wiersze 11–14) sortowany po stopach, korona (wiersze 0–10) nad głową.
  // ZAŁOŻENIE: przy tak małym drzewie korona jako „nad głową” robi się półprzezroczysta,
  // gdy postać stoi tuż przed nim. Przy dużych drzewach z nowej grafiki będzie to naturalniejsze.
  d.tree = {
    name: 'Drzewo', kind: 'tree',
    img: slice(gfx.tree, 11, 16), foot: { x: 8, y: 4 },
    base: rect(-3, -3, 6, 3),
    overhead: { img: slice(gfx.tree, 0, 11), x: -8, y: -15 },
  };

  d.fence = {
    name: 'Płot', kind: 'fence',
    img: gfx.fence, foot: { x: 8, y: 16 },
    base: rect(-8, -4, 16, 4),
  };

  d.well = {
    name: 'Studnia', kind: 'well',
    img: gfx.well, foot: { x: 8, y: 15 },
    base: rect(-6, -6, 12, 6),
    allowOnPath: true, // ZAŁOŻENIE: studnia stoi na rynku celowo
  };

  d.sign = {
    name: 'Drogowskaz', kind: 'sign',
    img: gfx.sign, foot: { x: 8, y: 15 },
    base: rect(-2, -3, 4, 3),
  };

  d.player = {
    name: 'Gracz', kind: 'player',
    foot: { x: 8, y: 16 },
    base: rect(-5, -6, 10, 6), // hitbox stóp
  };

  return d;
}

// Budynek z kafelków starej grafiki jako JEDEN obiekt:
//  - ściany (wallRows) sortowane po stopach (punkt stóp = środek dolnej krawędzi ściany),
//  - dach (roofRows) w warstwie nad głową,
//  - podstawa = rzut budynku na ziemię (szerokość × głębokość pod dachem).
// ZAŁOŻENIE: głębokość podstawy = wysokość budynku − 24 px, żeby postać za budynkiem
// chowała się pod dachem (który wtedy przezroczystnieje), a nie wchodziła w ścianę.
export function buildingDef(b, gfx) {
  const W = b.w * TILE;
  const roofH = b.roofRows * TILE;
  const wallH = b.wallRows * TILE;

  const [roof, rctx] = canvas(W, roofH);
  for (let row = 0; row < b.roofRows; row++) {
    const part = row === 0 ? 'top' : row === b.roofRows - 1 ? 'eave' : 'mid';
    for (let col = 0; col < b.w; col++) rctx.drawImage(gfx.roof[b.roof][part], col * TILE, row * TILE);
  }

  const windows = [];
  const body = (night) => {
    const [c, ctx] = canvas(W, wallH);
    for (let row = 0; row < b.wallRows; row++) {
      for (let col = 0; col < b.w; col++) {
        const bottom = row === b.wallRows - 1;
        let img = gfx.wall;
        if (bottom && col === b.door) img = gfx.door;
        else if (col > 0 && col < b.w - 1 && col % 2 === 1) {
          img = night ? gfx.windowLit : gfx.window;
          if (!night) windows.push({ col, row });
        }
        ctx.drawImage(img, col * TILE, row * TILE);
      }
    }
    return c;
  };

  const depth = (b.roofRows + b.wallRows) * TILE - 24;
  const def = {
    name: b.name, kind: 'building',
    img: body(false), imgNight: body(true),
    foot: { x: W / 2, y: wallH },
    base: rect(-W / 2, -depth, W, depth),
    overhead: { img: roof, x: -W / 2, y: -(roofH + wallH) },
  };
  return { def, windows };
}
