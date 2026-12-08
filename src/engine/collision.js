// Kolizje tylko z podstawami obiektów (plus nieprzechodnie kafelki terenu, np. woda).
// Podstawy trzymane w siatce kubełków po kafelkach, żeby sprawdzanie było szybkie.
import { overlaps } from './objects.js';

export class CollisionWorld {
  constructor(tilesW, tilesH, tile, isTileBlocked) {
    this.tw = tilesW;
    this.th = tilesH;
    this.tile = tile;
    this.isTileBlocked = isTileBlocked; // (tx, ty) => bool
    this.buckets = new Map();           // "tx,ty" -> [{rect, obj}]
    this.dynamic = [];                  // ruchome przeszkody (NPC): {present, baseRect()}
  }

  add(obj) {
    const r = obj.baseRect();
    if (!r) return;
    const T = this.tile;
    for (let ty = Math.floor(r.y / T); ty <= Math.floor((r.y + r.h - 1) / T); ty++) {
      for (let tx = Math.floor(r.x / T); tx <= Math.floor((r.x + r.w - 1) / T); tx++) {
        const k = `${tx},${ty}`;
        if (!this.buckets.has(k)) this.buckets.set(k, []);
        this.buckets.get(k).push({ rect: r, obj });
      }
    }
  }

  // Czy prostokąt (w pikselach świata) w coś uderza? Zwraca obiekt, 'tile' albo null.
  hit(r, ignore = null) {
    const T = this.tile;
    const tx0 = Math.floor(r.x / T), tx1 = Math.floor((r.x + r.w - 0.001) / T);
    const ty0 = Math.floor(r.y / T), ty1 = Math.floor((r.y + r.h - 0.001) / T);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (tx < 0 || ty < 0 || tx >= this.tw || ty >= this.th || this.isTileBlocked(tx, ty)) return 'tile';
        const list = this.buckets.get(`${tx},${ty}`);
        if (!list) continue;
        for (const e of list) if (e.obj !== ignore && overlaps(r, e.rect)) return e.obj;
      }
    }
    for (const d of this.dynamic) if (d !== ignore && d.present && overlaps(r, d.baseRect())) return d;
    return null;
  }

  // Wszystkie podstawy w danym prostokącie (do debugowania i walidatora)
  allBases() {
    const seen = new Set();
    const out = [];
    for (const list of this.buckets.values()) {
      for (const e of list) if (!seen.has(e.obj)) { seen.add(e.obj); out.push(e); }
    }
    return out;
  }
}
