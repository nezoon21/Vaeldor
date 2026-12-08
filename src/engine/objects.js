// Obiekty świata według zasad renderowania z dokumentu świata.
//
// Każdy obiekt ma PUNKT STÓP (x, y w pikselach świata): miejsce styku z ziemią.
//  - sortowanie: kolejność rysowania wyznacza y stóp (potem x),
//  - kolizja: tylko PODSTAWA, prostokąt zapisany względem punktu stóp,
//  - część NAD GŁOWĄ (dach, korona) to pas wierszy obrazka `fade`; gdy postać stoi za obiektem
//    i ten pas ją zasłania, robi się półprzezroczysty.
//
// Definicja sprite'a (SpriteDef, budowana z assets/manifest.json w gfx/assets.js):
//   frames    [canvas]   klatki dzienne (1 albo więcej, np. płomień latarni)
//   night     canvas     wersja nocna (zapalone okna), opcjonalnie
//   emis      [canvas]   piksele świecące (okna, płomienie) dla oświetlenia nocnego
//   foot      { x, y }   punkt stóp w obrazku (y = wiersz pod ostatnim pikselem)
//   base      { x, y, w, h } kolizja względem punktu stóp albo null
//   fade      { y0, y1 } wiersze dachu/korony
//   door      { x0, x1 } drzwi w obrazku (strefa wejścia)
//   flat      true = płaska dekoracja (pod obiektami, bez sortowania i kolizji)
//   allowOnPath  true = może stać na ścieżce (np. studnia)

export function rect(x, y, w, h) { return { x, y, w, h }; }

export function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

let nextId = 1;

export class WorldObject {
  constructor(def, x, y, extra = {}) {
    this.id = nextId++;
    this.def = def;
    this.x = Math.round(x);   // punkt stóp, pełne piksele
    this.y = Math.round(y);
    this.name = extra.name || null;   // klucz tekstu (i18n)
    this.text = extra.text || null;   // klucz tekstu po interakcji
    this.kind = extra.kind || def.kind || 'object';
    this.lights = (def.lights || []).map(([lx, ly, r, s]) => ({
      x: this.x - def.foot.x + lx, y: this.y - def.foot.y + ly, r, strength: s,
    }));
    this.interact = null;                 // prostokąt interakcji w świecie (np. drzwi)
    this.fadeAlpha = 1;                   // aktualna przezroczystość dachu/korony
    this.phase = (this.id * 7) % 3;       // przesunięcie animacji (latarnie nie migają równo)
  }

  baseRect() {
    const b = this.def.base;
    return b ? rect(this.x + b.x, this.y + b.y, b.w, b.h) : null;
  }

  // Lewy-górny róg obrazka w świecie
  drawPos() {
    return { x: this.x - this.def.foot.x, y: this.y - this.def.foot.y };
  }

  // Pas dachu/korony w świecie (albo null)
  fadeRect() {
    const f = this.def.fade;
    if (!f) return null;
    const p = this.drawPos();
    return rect(p.x, p.y + f.y0, this.def.w, f.y1 - f.y0);
  }

  // Strefa drzwi w świecie: szerokość drzwi, `depth` pikseli przed fasadą
  doorRect(depth) {
    const d = this.def.door;
    if (!d) return null;
    const p = this.drawPos();
    return rect(p.x + d.x0, this.y, d.x1 - d.x0, depth);
  }

  bounds() {
    const p = this.drawPos();
    return rect(p.x, p.y, this.def.w, this.def.h);
  }

  frameIndex(time) {
    const n = this.def.frames.length;
    return n > 1 ? Math.floor(time * 5 + this.phase) % n : 0;
  }
}
