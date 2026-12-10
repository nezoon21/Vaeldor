// Mapa z pliku JSON (data/maps/*.json): teren, obiekty, regiony, punkt startu.
// Teren to siatka kafelków ('.' trawa, 'p' ścieżka), a wszystko, co stoi, to obiekty z punktem stóp.
// Ścieżki rysowane są „po rogach” jak w tools/art/epic.path_tile: róg jest ścieżką, gdy dotyka go
// choć jeden kafelek ścieżki, więc krawędzie dróg są miękkie i wchodzą do połowy w trawę.
// ZAŁOŻENIE: własny prosty format JSON; import z edytora Tiled to osobny krok.
import { TILE, makeCanvas } from '../gfx/assets.js';
// Obiekty, których cień na zewnątrz rzuca słońce w 3D (src/r3d), więc nie wypalamy go w ziemi
const DYN_SHADOW = new Set(['building', 'tree', 'lamp', 'well', 'sign']);
import { WorldObject, rect } from '../engine/objects.js';
import { CollisionWorld } from '../engine/collision.js';
import { OccupancyMap, PATH, validateMap } from '../engine/occupancy.js';

const ENTRANCE_DEPTH = 2 * TILE; // ZAŁOŻENIE: 2 kafelki przed drzwiami są zarezerwowane

export async function loadMap(url) {
  return (await fetch(url)).json();
}

const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};

export function buildWorld(map, assets, options = {}) {
  const W = map.w, H = map.h;
  const kindAt = (x, y) => map.legend[map.ground[y][x]] || 'grass';
  const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const isPath = (x, y) => inMap(x, y) && kindAt(x, y) === 'path';

  const objects = [];
  const decor = [];
  for (const o of map.objects) {
    const def = assets.sprites[o.sprite];
    if (!def) { console.warn('[mapa] brak sprite', o.sprite); continue; }
    objects.push(new WorldObject(def, o.at[0], o.at[1], o));
  }
  for (const o of map.decor || []) {
    const def = assets.sprites[o.sprite];
    if (def) decor.push(new WorldObject(def, o.at[0], o.at[1], o));
  }

  // Test walidatora: ?test=wejscie stawia latarnię w drzwiach tawerny
  if (options.testBlockedEntrance) {
    const tav = objects.find((o) => o.def.name === 'tavern');
    const d = tav.doorRect(ENTRANCE_DEPTH);
    objects.push(new WorldObject(assets.sprites.lamp, d.x + d.w / 2, d.y + 10, { name: 'obj.lamp' }));
  }

  // Mapa zajętości: ścieżki z terenu, wejścia z drzwi budynków
  const occupancy = new OccupancyMap(W, H, TILE);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isPath(x, y)) occupancy.mark(x, y, PATH);
  for (const o of objects) {
    const d = o.doorRect(ENTRANCE_DEPTH);
    if (!d) continue;
    occupancy.addEntrance(d, o.def.name, o, { x: d.x + d.w / 2, y: d.y + 12 });
    o.interact = rect(d.x - 2, o.y - 12, d.w + 4, 16);
  }

  // Wyjścia z mapy też są strefami wejść: nic nie może ich zastawić, a walidator sprawdza dojście
  for (const e of map.exits || []) {
    const [ex, ey, ew, eh] = e.rect;
    occupancy.addEntrance(rect(ex, ey - TILE, ew, TILE + eh), `wyjście → ${e.to}`, null, { x: ex + ew / 2, y: ey - 6 });
  }

  const isWall = (x, y) => inMap(x, y) && kindAt(x, y) === 'wall';
  const collision = new CollisionWorld(W, H, TILE, isWall);
  for (const o of objects) collision.add(o);

  const spawn = { x: map.spawn[0], y: map.spawn[1] };
  const report = validateMap({ objects, occupancy, collision, spawn, hitbox: assets.hero.base });
  for (const e of report.errors) console.error('[walidator mapy]', e);
  for (const w of report.warnings) console.warn('[walidator mapy]', w);

  const ground = renderGround(map, assets, kindAt, isPath, isWall, objects, decor);

  // Przejścia: wejście drzwiami (E przy drzwiach) i wyjście (wejście na prostokąt wyjścia)
  for (const o of objects) {
    const src = map.objects.find((m) => (m.enter || m.station || m.baskets || m.lock) && m.sprite === o.def.name && m.at[0] === o.x && m.at[1] === o.y);
    if (src) { o.enter = src.enter; o.gate = src.gate || null; o.station = src.station || null; o.baskets = !!src.baskets; o.lock = src.lock || null; o.fence = !!src.fence; }
  }
  const exits = (map.exits || []).map((e) => ({ ...e, rect: rect(...e.rect) }));

  return {
    id: map.id, w: W, h: H, objects, decor, collision, occupancy, report, spawn, ground, exits, kindAt,
    indoor: map.indoor || null,
    board: map.board || null,
    seats: map.seats || [],        // miejsca siedzące: {id, at, facing, exit[]}; at = kotwica sprite'a siedzącego
    exitAt(r) {
      return exits.find((e) => r.x < e.rect.x + e.rect.w && e.rect.x < r.x + r.w && r.y < e.rect.y + e.rect.h && e.rect.y < r.y + r.h) || null;
    },
    regionAt(tx, ty) {
      const r = (map.regions || []).find((rg) => tx >= rg.rect[0] && ty >= rg.rect[1] && tx < rg.rect[0] + rg.rect[2] && ty < rg.rect[1] + rg.rect[3]);
      return r ? r.name : map.defaultRegion;
    },
    // Obiekt do obejrzenia / rozmowy w punkcie: drzwi albo podstawa z zapasem 4 px
    interactableAt(px, py) {
      for (const o of objects) {
        if (!o.text && !o.enter && !o.station) continue;
        const r0 = o.interact || o.baseRect();
        if (!r0) continue;
        if (px >= r0.x - 4 && px < r0.x + r0.w + 4 && py >= r0.y - 4 && py < r0.y + r0.h + 4) return o;
      }
      return null;
    },
  };
}

// Statyczna warstwa ziemi: kafelki, cienie rzucane obiektów i płaskie dekoracje. Rysowana raz.
function renderGround(map, assets, kindAt, isPath, isWall, objects, decor) {
  const W = map.w, H = map.h;
  const [c, ctx] = makeCanvas(W * TILE, H * TILE);
  const { image, grass, path, wall } = assets.tiles;
  const floor = (map.floor && assets.tiles[map.floor]) || assets.tiles.floor;
  const corner = (cx, cy) => (isPath(cx - 1, cy - 1) || isPath(cx, cy - 1) || isPath(cx - 1, cy) || isPath(cx, cy) ? 1 : 0);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = hash(x, y);
      const kind = kindAt(x, y);
      let sx, sy;
      if (kind === 'floor') [sx, sy] = floor[(x * 7 + y * 13 + (v % 3)) % floor.length];
      else if (kind === 'wall') {
        [sx, sy] = wall[0];
        const sk = map.skin && map.skin[y] && map.skin[y][x];   // opcjonalne odmiany ścian (strop bloku pokoi, front przegrody, pustka)
        const set = sk && sk !== ' ' && assets.tiles[map.skinLegend[sk]];
        if (set) [sx, sy] = set[(x * 5 + y * 3) % set.length];
      } else {
        const idx = corner(x, y) * 8 + corner(x + 1, y) * 4 + corner(x, y + 1) * 2 + corner(x + 1, y + 1);
        [sx, sy] = idx === 0 ? grass[(x * 7 + y * 13 + (v % 3)) % grass.length] : path[(x * 5 + y * 11) % 4][idx];
      }
      ctx.drawImage(image, sx, sy, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
    }
  }
  // Wnętrza: cień przy murach (podłoga ciemnieje przy ścianie), ostrzejszy pod tylną ścianą
  ctx.fillStyle = 'rgb(16, 22, 36)';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (kindAt(x, y) !== 'floor') continue;
      const px = x * TILE, py = y * TILE;
      for (let k = 0; k < 4; k++) {
        ctx.globalAlpha = 0.34 - k * 0.08;
        if (isWall(x, y - 1)) ctx.fillRect(px, py + k * 2, TILE, 2);
        if (isWall(x - 1, y)) ctx.fillRect(px + k, py, 1, TILE);
        if (isWall(x + 1, y)) ctx.fillRect(px + TILE - 1 - k, py, 1, TILE);
      }
    }
  }
  ctx.globalAlpha = 1;
  // Cienie (jak w tools/art/village.py): budynki pas pod fundamentem i z prawej, reszta elipsy
  ctx.fillStyle = 'rgb(16, 22, 36)';
  for (const o of objects) {
    const s = o.def.shadow;
    if (!s) continue;
    if (!map.indoor && DYN_SHADOW.has(o.def.kind)) continue;
    if (s.type === 'building') {
      const x0 = o.x + s.x0, x1 = o.x + s.x1;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x0 + 3, o.y, x1 - x0, 3);
      ctx.fillRect(x1, o.y - 30, 3, 30);
    } else if (o.def.shadowImg) {
      const sh = o.def.shadowImg;
      ctx.globalAlpha = 0.4;
      ctx.drawImage(sh.canvas, Math.round(o.x + s.dx - sh.ox), Math.round(o.y + s.dy - sh.oy));
    }
  }
  ctx.globalAlpha = 1;
  for (const d of decor) {
    const p = d.drawPos();
    ctx.drawImage(d.def.frames[0], p.x, p.y);
  }
  return c;
}
