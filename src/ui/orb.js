// Medalion życia: duże serce (zdrowie) w okutym brązowym medalionie, a wokół dwa łuki:
// po lewej kondycja (zieleń), po prawej mana (woda, błękit). Rysowane pikselami na kanwie 72x68.
// Serce napełnia się od dołu jak naczynie (powierzchnia faluje), strata zdrowia zostawia jasną smugę,
// przy niskim zdrowiu serce bije szybciej.

const W = 68, H = 68, CX = 34, CY = 34;      // środek na granicy pikseli: układ symetryczny
const HS = 9.6;                                  // rozmiar serca
const ARC_H = 19;                                // łuki kończą się równo poziomo na CY±17
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

const C = {
  gold: hex('#f4d878'), brass: hex('#c88a2a'), bronze: hex('#7a4f10'), dark: hex('#1a0e08'), deep: hex('#2a1a10'),
  glass: hex('#1a0a0c'), glass2: hex('#2c1014'), edge: hex('#12060a'),
  heartHi: hex('#ff8a76'), heartA: hex('#d8382c'), heartB: hex('#a01c24'), heartC: hex('#5a0e14'),
  lag: hex('#f0e0b0'),
  staHi: hex('#c8f088'), staA: hex('#8cc84c'), staB: hex('#4e8a28'), staC: hex('#2a5018'), tired: hex('#f0b050'),
  manHi: hex('#a8d8ff'), manA: hex('#58a0e8'), manB: hex('#2a60b8'), manC: hex('#143070'),
  track: hex('#0e0806'), trackIn: hex('#24140c'),
};

// Statyczna część: medalion, rowki łuków, maski serca i łuków. Wszystko liczone ze środka (CX, CY) na granicy pikseli, więc lewa
// i prawa połowa oraz góra i dół są dokładnymi lustrami; łuki mają stałą grubość 5 px, równy odstęp 3 px od medalionu i płaskie,
// poziome zakończenia (złote nakładki), a wypełnienie rośnie poziomymi liniami od dołu.
function build() {
  const base = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c, a = 255) => { const i = (y * W + x) * 4; base[i] = c[0]; base[i + 1] = c[1]; base[i + 2] = c[2]; base[i + 3] = a; };
  const arcs = [];     // { i, side, ty, rr }
  const inHeart = (x, y, s) => {
    const u = (x - CX + 1) / (HS * s), v = -(y - CY - 2) / (HS * s);   // optycznie na środku medalionu: 1 px w lewo, 2 px w dół
    const f = (u * u + v * v - 1) ** 3 - u * u * v * v * v;
    return f <= 0;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - CX, dy = y + 0.5 - CY, r = Math.hypot(dx, dy);
    if (r <= 19.5) {                                   // medalion
      if (r > 18.5) put(x, y, C.dark);
      else if (r > 15.5) {
        const light = (-dx - dy) / r;
        const c = light > 0.45 ? C.gold : light > -0.15 ? C.brass : light > -0.6 ? C.bronze : C.deep;
        put(x, y, r > 17.5 || r < 16.5 ? mix(C.dark, c, 0.75) : c);
      } else if (r > 14.5) put(x, y, C.deep);
      else put(x, y, mix(C.glass2, C.glass, Math.min(1, r / 14)));
      continue;
    }
    if (r <= 22.5 || r > 29.5 || Math.abs(dy) > ARC_H) continue;      // odstęp 3 px, potem łuk
    const side = dx < 0 ? 'sta' : 'mana';
    if (r > 28.5 || r <= 23.5) { put(x, y, C.dark); continue; }          // obrys
    if (Math.abs(dy) > ARC_H - 1) { put(x, y, (Math.abs(dx) + dy) % 2 ? C.gold : C.brass); continue; }  // płaskie, złote zakończenie
    const rr = (r - 23.5) / 5;                                              // 0 przy medalionie, 1 przy zewnętrznej krawędzi
    put(x, y, rr > 0.6 ? C.trackIn : C.track);
    arcs.push({ i: (y * W + x) * 4, side, ty: (CY + ARC_H - (y + 0.5)) / (2 * ARC_H), rr });
  }
  return { base, arcs, inHeart };
}

export class Orb {
  constructor(canvas) {
    this.cv = canvas;
    canvas.width = W; canvas.height = H;
    this.g = canvas.getContext('2d');
    this.img = this.g.createImageData(W, H);
    this.b = build();
    this.t = 0;
    this.lag = 1;
    this.last = '';
  }

  // hp, mana, sta: ułamki 0..1; tired: kondycja wyczerpana
  draw(dt, hp, mana, sta, tired) {
    this.t += dt;
    if (this.lag < hp) this.lag = hp; else this.lag = Math.max(hp, this.lag - 0.22 * dt);
    const low = hp < 0.3 && hp > 0;
    const beat = low ? 1.6 + (0.3 - hp) * 6 : 0.9;
    const ph = (this.t * beat) % 1;
    const pulse = Math.max(0, Math.sin(ph * Math.PI * 2 * 1)) ** 6 * (low ? 0.1 : 0.05) + Math.max(0, Math.sin((ph - 0.28) * Math.PI * 2)) ** 8 * 0.03;
    const sig = [hp.toFixed(3), mana.toFixed(3), sta.toFixed(3), tired, this.lag.toFixed(3), (this.t * 12 | 0), pulse.toFixed(2)].join();
    if (sig === this.last) return;
    this.last = sig;
    const d = this.img.data;
    d.set(this.b.base);
    const put = (i, c, a = 255) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; };
    // łuki
    for (const p of this.b.arcs) {
      const frac = p.side === 'sta' ? sta : mana;
      if (p.ty > frac) continue;
      const cs = p.side === 'sta' ? [C.staHi, tired ? C.tired : C.staA, C.staB, C.staC] : [C.manHi, C.manA, C.manB, C.manC];
      const c0 = p.side === 'sta' ? (p.rr > 0.8 ? cs[3] : p.rr > 0.6 ? cs[2] : p.rr > 0.2 ? cs[1] : cs[0]) : (p.rr > 0.8 ? cs[0] : p.rr > 0.4 ? cs[1] : p.rr > 0.2 ? cs[2] : cs[3]);
      let c = c0;
      if (tired && p.side === 'sta' && ((this.t * 3) | 0) % 2) c = mix(c, C.dark, 0.35);
      put(p.i, c);
    }
    // serce
    const s = 1 + pulse;
    const top = CY + 2 - 1.2 * HS * s, bot = CY + 2 + HS * s;
    const fillY = bot - hp * (bot - top);
    const lagY = bot - this.lag * (bot - top);
    const inH = this.b.inHeart;
    const wave = Math.sin(this.t * 3) * 0.7;
    for (let y = 8; y < 60; y++) for (let x = 12; x < 56; x++) {
      if (!inH(x, y, s)) continue;
      const edge = !(inH(x - 1, y, s) && inH(x + 1, y, s) && inH(x, y - 1, s) && inH(x, y + 1, s));
      const i = (y * W + x) * 4;
      if (edge) { put(i, C.edge); continue; }
      const surf = fillY + wave * (0.5 + Math.sin(x * 0.7 + this.t * 2) * 0.5);
      if (y >= surf && hp > 0) {
        const depth = (y - surf) / Math.max(1, bot - top);
        let c = depth < 0.05 ? C.heartHi : depth < 0.28 ? C.heartA : depth < 0.65 ? C.heartB : C.heartC;
        // światło z lewej-góry na krawędzi serca
        const nearEdge = !(inH(x - 2, y, s) && inH(x, y - 2, s));
        if (nearEdge && c !== C.heartHi) c = mix(c, C.heartHi, 0.2);
        if (!inH(x + 2, y, s) || !inH(x, y + 2, s)) c = mix(c, C.heartC, 0.5);
        put(i, c);
      } else if (y >= lagY) put(i, C.lag, 210);
      else {
        const k = Math.max(0, Math.min(1, (y - top) / (bot - top)));
        put(i, mix(C.glass2, C.glass, k));
        // szklany połysk w pustym sercu
        if (x < CX - 3 && y < CY - 2 && !inH(x - 3, y, s)) put(i, mix(C.glass2, C.heartB, 0.25));
      }
    }
    // błysk na szkle medalionu (lewy-górny)
    for (let k = 0; k < 5; k++) { const x = 23 + k, y = 21 - ((k * 0.9) | 0); const i = (y * W + x) * 4; if (d[i + 3]) put(i, mix([d[i], d[i + 1], d[i + 2]], [255, 255, 255], 0.22)); }
    this.g.putImageData(this.img, 0, 0);
  }
}
