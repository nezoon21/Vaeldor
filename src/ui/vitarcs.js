// Łuki życia pod bohaterem (układ HUD 2, ?uklad=2): trzy równoległe łuki „na ziemi” pod stopami,
// od góry zdrowie (czerwień, najszersze), kondycja (zieleń), mana (błękit). Pojawiają się tylko w akcji
// (zmiana zdrowia, wydatek kondycji, czar) albo gdy któraś wartość jest niska, i gasną w spokoju.
// Rysowane pikselami na małej kanwie w skali sceny (1 piksel = 1 piksel świata). Napełnianie od lewego końca do prawego.

const W = 50, H = 22, CX = 25;
const SPAN = 1.25;                    // pół rozpiętości łuku w radianach (0 = prosto w dół)
// a, b: półosie wewnętrznej krawędzi; c: przesunięcie środka w dół; t: grubość
const ARCS = [
  { k: 'hp', a: 20, b: 7, c: 0, t: 3 },
  { k: 'sta', a: 17, b: 6, c: 7, t: 2 },
  { k: 'mana', a: 14, b: 5, c: 13, t: 2 },
];
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const COL = {
  hp: ['#ff9a80', '#d8382c', '#8e1822'].map(hex),
  sta: ['#c8f088', '#7cbc44', '#3e7424'].map(hex),
  mana: ['#b0dcff', '#4a90e0', '#204c9c'].map(hex),
  lag: hex('#f0d8a0'), ink: hex('#120a0a'), track: hex('#2a1a14'), gold: hex('#f4d070'), brass: hex('#a8701c'), tired: hex('#f0b050'),
};

// Maska raz: dla każdego piksela który łuk, pozycja wzdłuż (u 0..1) i w poprzek (w 0..1, 0 = górna krawędź)
function build() {
  const cells = [];
  const ring = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5 - CX, py = y + 0.5;
    ARCS.forEach((A, i) => {
      const dy = py - A.c;
      if (dy <= 0) return;
      const inner = (px / A.a) ** 2 + (dy / A.b) ** 2, outer = (px / (A.a + A.t)) ** 2 + (dy / (A.b + A.t)) ** 2;
      const th = Math.atan2(px / A.a, dy / A.b);
      if (Math.abs(th) > SPAN) return;
      if (inner > 1 && outer <= 1) {
        const r = Math.sqrt(inner), r2 = Math.sqrt(outer);
        cells.push({ x, y, i, u: (th + SPAN) / (2 * SPAN), w: Math.min(0.999, (r - 1) / ((r - 1) + (1 - r2) + 1e-6)) });
        ring[y * W + x] = i + 1;
      }
    });
  }
  // obrys: piksele sąsiadujące z łukiem (8 kierunków), które same łukiem nie są
  const edge = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (ring[y * W + x]) continue;
    let n = false;
    for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && ring[yy * W + xx]) { n = true; break; }
    }
    if (n) edge.push([x, y]);
  }
  // zakres u każdego łuku (do złotych nakładek na końcach)
  const ends = ARCS.map((_, i) => {
    const mine = cells.filter((c) => c.i === i);
    return { lo: Math.min(...mine.map((c) => c.u)), hi: Math.max(...mine.map((c) => c.u)) };
  });
  return { cells, edge, ends };
}

export class VitArcs {
  constructor(parent) {
    this.cv = document.createElement('canvas');
    this.cv.id = 'vitarcs';
    this.cv.width = W; this.cv.height = H;
    parent.appendChild(this.cv);
    this.g = this.cv.getContext('2d');
    this.img = this.g.createImageData(W, H);
    this.m = build();
    this.alpha = 0; this.shown = -1;
    this.prev = null; this.lag = 1;
    this.act = { hp: 0, sta: 0, mana: 0 };
    this.t = 0;
  }

  // f: ułamki {hp, sta, mana}; at: stopy bohatera w px CSS; s: skala CSS piksela świata
  update(dt, f, tired, at, s) {
    this.t += dt;
    const p = this.prev || f;
    if (Math.abs(f.hp - p.hp) > 1e-4) this.act.hp = 3.0;
    if (f.sta < p.sta - 1e-4) this.act.sta = 2.0;                   // sprint, cios, unik
    if (f.sta < 0.999) this.act.sta = Math.max(this.act.sta, 1.0);  // regeneracja: widać, aż wróci do pełna
    if (Math.abs(f.mana - p.mana) > 1e-4) this.act.mana = 3.0;
    this.prev = { ...f };
    for (const k in this.act) this.act[k] = Math.max(0, this.act[k] - dt);
    const low = f.hp < 0.25 || f.sta < 0.25 || f.mana < 0.25 || tired;
    const on = low || this.act.hp > 0 || this.act.sta > 0 || this.act.mana > 0;
    this.alpha += ((on ? 1 : 0) - this.alpha) * Math.min(1, dt * (on ? 9 : 2.5));
    if (f.hp < this.lag) this.lag = Math.max(f.hp, this.lag - dt * 0.35); else this.lag = f.hp;
    const a = Math.round(this.alpha * 4) / 4;                       // krokowe wygaszanie jak reszta pixel artu
    if (a !== this.shown) { this.shown = a; this.cv.style.opacity = a; }
    if (a <= 0 || !at) return;
    this.cv.style.width = `${W * s}px`; this.cv.style.height = `${H * s}px`;
    this.cv.style.transform = `translate(${Math.round(at.x - CX * s)}px, ${Math.round(at.y - 3 * s)}px)`;
    this.draw(f, tired);
  }

  draw(f, tired) {
    const d = this.img.data; d.fill(0);
    const put = (x, y, c, al = 255) => { const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = al; };
    for (const [x, y] of this.m.edge) put(x, y, COL.ink, 200);
    const blink = Math.floor(this.t * 3.3) % 2 === 0;
    for (const c of this.m.cells) {
      const A = ARCS[c.i], k = A.k, v = f[k], e = this.m.ends[c.i];
      const uu = (c.u - e.lo) / (e.hi - e.lo);
      if (uu < 0.03 || uu > 0.97) { put(c.x, c.y, c.w < 0.5 ? COL.gold : COL.brass); continue; }
      let col, full = true;
      if (uu <= v) {
        const ramp = k === 'sta' && tired ? [COL.tired, COL.tired, COL.sta[2]] : COL[k];
        col = ramp[c.w < 0.34 ? 0 : c.w < 0.67 ? 1 : 2];
        if (v < 0.25 && blink && c.w < 0.67) col = ramp[0];
      } else if (k === 'hp' && uu <= this.lag) col = COL.lag;
      else { col = COL.track; full = false; }
      put(c.x, c.y, col, full ? 255 : 190);
    }
    this.g.putImageData(this.img, 0, 0);
  }
}
