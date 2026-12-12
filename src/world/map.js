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
  const isPath = (x, y) => inMap(x, y) && (kindAt(x, y) === 'path' || kindAt(x, y) === 'bridge');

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
  const collision = new CollisionWorld(W, H, TILE, (x, y) => isWall(x, y) || (inMap(x, y) && kindAt(x, y) === 'water'));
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

// Strumień, most i łany (rysowane proceduralnie na kaflach; 2.5D kopiuje je z tego płótna)
function renderLand(ctx, W, H, kindAt) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : kindAt(x, y));
  const wet = (x, y) => { const k = at(x, y); return k === null || k === 'water' || k === 'bridge'; };
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const k = kindAt(tx, ty), x = tx * TILE, y = ty * TILE;
    if (k === 'water' || k === 'bridge') {
      px(x, y, TILE, TILE, '#3f7590');
      for (let i = 0; i < 6; i++) { const v = hash(tx * 7 + i, ty * 13 + i); px(x + (v % 12), y + ((v >> 8) % 15), 3 + (v % 3), 1, i < 3 ? '#5a94a8' : '#325f7c'); }
      for (const [dx, dy, bx, by, bw, bh] of [[-1, 0, 0, 0, 3, 16], [1, 0, 13, 0, 3, 16], [0, -1, 0, 0, 16, 3], [0, 1, 0, 13, 16, 3]]) {
        if (wet(tx + dx, ty + dy)) continue;
        px(x + bx, y + by, bw, bh, '#6a5438'); px(x + bx + (dx > 0 ? -1 : dx < 0 ? bw : 0), y + by + (dy > 0 ? -1 : dy < 0 ? bh : 0), dx ? 1 : 16, dy ? 1 : 16, '#8fc0c4');
      }
      if (k === 'bridge') {
        for (let i = 0; i < 16; i += 4) { px(x + i, y, 3, 16, i % 8 ? '#8a6238' : '#9c7244'); px(x + i + 3, y, 1, 16, '#4a3020'); }
        if (at(tx, ty - 1) === 'water') { px(x, y, 16, 3, '#5a3c22'); px(x, y, 16, 1, '#b08a58'); }
        if (at(tx, ty + 1) === 'water') { px(x, y + 13, 16, 3, '#5a3c22'); px(x, y + 13, 16, 1, '#b08a58'); }
      }
    } else if (k && k.startsWith('field_')) {
      px(x, y, TILE, TILE, '#7a5636');
      for (let i = 0; i < 16; i += 8) { px(x + i, y, 2, 16, '#5e4028'); px(x + i + 5, y, 2, 16, '#8c6844'); }
      for (let i = 2; i < 16; i += 8) for (let j = 1; j < 16; j += 5) {
        const v = hash(tx * 3 + i, ty * 5 + j), ox = x + i + (v % 2), oy = y + j;
        if (k === 'field_wheat') { px(ox, oy, 1, 4, '#b8902c'); px(ox + 2, oy + 1, 1, 3, '#d8b848'); px(ox, oy, 3, 1, '#f0d878'); }
        else if (k === 'field_greens') { px(ox, oy + 1, 4, 2, '#4f8a34'); px(ox + 1, oy, 2, 4, '#7ab04c'); }
        else if (v % 3) { px(ox, oy + 1, 4, 3, '#d8802a'); px(ox + 1, oy + 1, 1, 3, '#f0a848'); px(ox + 1, oy, 2, 1, '#4f8a34'); }
        else px(ox, oy + 2, 4, 2, '#5c8c38');
      }
    }
  }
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
  renderLand(ctx, W, H, kindAt);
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
