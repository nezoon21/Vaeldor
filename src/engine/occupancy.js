// Mapa zajętości: strefy wejść, oznaczone ścieżki i walidator rozmieszczenia.
// Walidator uruchamia się przy budowaniu mapy (później: przed zapisem mapy z edytora / importem z Tiled).
import { overlaps, rect } from './objects.js';

export const PATH = 1;
export const ENTRANCE = 2;

export class OccupancyMap {
  constructor(tilesW, tilesH, tile) {
    this.tw = tilesW;
    this.th = tilesH;
    this.tile = tile;
    this.flags = new Uint8Array(tilesW * tilesH);
    this.entrances = []; // { rect, name, owner, target: {x, y} }
  }

  mark(tx, ty, flag) {
    if (tx >= 0 && ty >= 0 && tx < this.tw && ty < this.th) this.flags[ty * this.tw + tx] |= flag;
  }

  has(tx, ty, flag) {
    if (tx < 0 || ty < 0 || tx >= this.tw || ty >= this.th) return false;
    return (this.flags[ty * this.tw + tx] & flag) !== 0;
  }

  // Strefa wejścia: prostokąt w pikselach przed drzwiami. target = punkt, do którego musi dać się dojść.
  addEntrance(r, name, owner, target) {
    this.entrances.push({ rect: r, name, owner, target });
    const T = this.tile;
    for (let ty = Math.floor(r.y / T); ty <= Math.floor((r.y + r.h - 1) / T); ty++) {
      for (let tx = Math.floor(r.x / T); tx <= Math.floor((r.x + r.w - 1) / T); tx++) this.mark(tx, ty, ENTRANCE);
    }
  }

  // Czy kafelek jest wolny do postawienia czegoś przy generowaniu mapy?
  isReserved(tx, ty) { return this.has(tx, ty, PATH | ENTRANCE); }
}

// Sprawdza mapę. Zwraca { errors: [], warnings: [], problems: [{rect, level, msg}] }.
//  - błąd: podstawa obiektu w strefie wejścia,
//  - błąd: do wejścia nie da się dojść z punktu startu,
//  - ostrzeżenie: podstawa obiektu na ścieżce (chyba że def.allowOnPath).
export function validateMap({ objects, occupancy, collision, spawn, hitbox }) {
  const errors = [], warnings = [], problems = [];
  const T = occupancy.tile;
  const add = (level, msg, r) => {
    (level === 'error' ? errors : warnings).push(msg);
    problems.push({ level, msg, rect: r });
  };
  const label = (o) => `${o.def.name} (${o.x}, ${o.y})`;

  for (const o of objects) {
    const b = o.baseRect();
    if (!b) continue;
    for (const e of occupancy.entrances) {
      if (e.owner !== o && overlaps(b, e.rect)) add('error', `${label(o)} stoi w wejściu: ${e.name}`, b);
    }
    if (!o.def.allowOnPath) {
      let onPath = false;
      for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T) && !onPath; ty++) {
        for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) {
          if (occupancy.has(tx, ty, PATH)) { onPath = true; break; }
        }
      }
      if (onPath) add('warning', `${label(o)} stoi na ścieżce`, b);
    }
  }

  // Osiągalność: przeszukiwanie wszerz po siatce co 4 px, z hitboxem gracza.
  const STEP = 4;
  const gw = Math.floor((occupancy.tw * T) / STEP), gh = Math.floor((occupancy.th * T) / STEP);
  const free = (gx, gy) => !collision.hit(rect(gx * STEP - hitbox.w / 2, gy * STEP - hitbox.h, hitbox.w, hitbox.h));
  const seen = new Uint8Array(gw * gh);
  const sx = Math.round(spawn.x / STEP), sy = Math.round(spawn.y / STEP);
  if (!free(sx, sy)) add('error', `Punkt startu (${spawn.x}, ${spawn.y}) jest zablokowany`, rect(spawn.x - 4, spawn.y - 4, 8, 8));
  const queue = [sx + sy * gw];
  seen[sx + sy * gw] = 1;
  while (queue.length) {
    const c = queue.pop();
    const cx = c % gw, cy = (c - cx) / gw;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      const n = nx + ny * gw;
      if (seen[n]) continue;
      seen[n] = 1;
      if (free(nx, ny)) queue.push(n); else seen[n] = 2;
    }
  }
  for (const e of occupancy.entrances) {
    const gx = Math.round(e.target.x / STEP), gy = Math.round(e.target.y / STEP);
    if (seen[gx + gy * gw] !== 1) add('error', `Nie da się dojść do wejścia: ${e.name}`, e.rect);
  }

  return { errors, warnings, problems };
}
