// Bestie towarzysze z prologu (kreator, zakładka Więź): sześć mitycznych bestii rysowanych z brył w siatce 32x26, twarzą w prawo.
// Każda część ma rampę 4 tonów; światło pada z lewej-góry, cieniowanie warstwowe (ostre pasma, bez gradientów), obrys ciemny.
// Dwa tryby: sylweta (we mgle) i pełny kolor. Oczy świecą osobno (EYES), żeby bestia patrzyła na gracza także w mgle.
export const BEASTS_ON = false;   // bestie ukryte do przeróbki (decyzja Anthony'ego, 12.12.2026): true przywraca zakładkę Więź i towarzysza
export const BW = 90, BH = 72;                   // siatka z miejscem na rogi, aureole, skrzydła i dodatkowe ogony
const SC = 1.6, GX = 14, GY = 20;                           // przesunięcie rysunku bazowego (32x26) w siatce
const R = (a) => a.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const E = (cx, cy, rx, ry, r, o) => ({ k: 'e', cx, cy, rx, ry, r, ...o });
const P = (pts, r, o) => ({ k: 'p', pts, r, ...o });
const X = (x, y, r, i = 2, o) => ({ k: 'x', x, y, r, i, o });   // pojedynczy piksel w rampie
const ring = (cx, cy, rx, ry, r, n, i = 2, from = 0, to = 6.283) => Array.from({ length: Math.round(n * 1.7) }, (_, k) => { const a = from + (to - from) * k / Math.round(n * 1.7); return X(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), r, i); });
const ribbon = (x0, y0, n, r) => Array.from({ length: Math.round(n * 1.7) }, (_, k0) => { const k = k0 / 1.7, x = Math.round(x0 + k * 1.1), y = Math.round(y0 - k * 0.7 + Math.sin(k * 0.8) * 2.2); return [X(x, y, r, k0 % 3 ? 2 : 3), X(x, y + 0.6, r, 1)]; }).flat();

const flame = (x, y, h, lean, w, ph = 0, r = 'a', o = 'flame', n = 8) => {   // falisty język ognia (u podstawy szeroki, wygięty w stronę lean)
  const L = [], Rr = [];
  for (let k = 0; k <= n; k++) { const t = k / n, cx = x + lean * h * t * t + Math.sin(t * 3.4 + ph) * w * 0.55 * t, wd = w * (1 - t) ** 0.8 * (1 + 0.25 * Math.sin(t * 9 + ph)); L.push([cx - wd, y - h * t]); Rr.push([cx + wd, y - h * t]); }
  return P([...L, ...Rr.reverse()], r, { glow: 1, o });
};
const crack = (pts, r = 'a', i = 3, o) => { const out = []; for (let k = 0; k < pts.length - 1; k++) { const [x1, y1] = pts[k], [x2, y2] = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 0.55)); for (let q = 0; q < n; q++) out.push(X(x1 + (x2 - x1) * q / n, y1 + (y2 - y1) * q / n, r, (q + k) % 4 === 0 ? 2 : i, o)); } return out; };

const kitsuneTails = () => {   // pięć długich, wygiętych ogonów wachlarzem; na końcu każdego błękitny ogień lisi
  const out = [], spec = [[Math.PI + 0.1, 18, 0.7, 'l'], [Math.PI + 0.5, 20, 0.6, 'b'], [Math.PI + 0.94, 21, 0.4, 'b'], [Math.PI + 1.4, 21, 0.1, 'b'], [Math.PI + 1.86, 18, -0.4, 'l']];
  spec.forEach(([ang, len, curl, r], q) => {
    const n = 10, C = []; let px = 9.4, py = 13.4, a = ang;
    for (let k = 0; k <= n; k++) { C.push([px, py, a]); px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; a += curl / n; }
    const Lp = [], Rp = [];
    C.forEach(([cx, cy, a2], k) => { const t = k / n, wd = 2.5 * (1 - t * 0.78) * (0.72 + 0.28 * Math.sin(t * 3.14)) + 0.15; Lp.push([cx + Math.sin(a2) * wd, cy - Math.cos(a2) * wd]); Rp.push([cx - Math.sin(a2) * wd, cy + Math.cos(a2) * wd]); });
    out.push(P([...Lp, ...Rp.reverse()], 'b', { o: q % 2 ? 'tail' : 'tail2', far: q === 0 || q === 4 ? 1 : 0 }));
    const [tx, ty] = C[n], [t2x, t2y] = C[n - 3];
    out.push(P([[t2x - 1, t2y - 1], [tx, ty], [t2x + 1, t2y + 1]], 'l', { o: q % 2 ? 'tail' : 'tail2' }));
    out.push(flame(tx, ty + 1, 6.5, 0.2, 1.5, q * 1.3, 'a', 'flame'));
  });
  return out;
};
const gem = (x, y, h, w, lean = 0, o) => [   // fasetowany kryształ: ciało i jaśniejsza lewa ściana
  P([[x - w, y], [x + lean * 0.5 - w * 0.95, y - h * 0.68], [x + lean, y - h], [x + lean * 0.5 + w * 0.95, y - h * 0.68], [x + w, y]], 'c', { fix: 1, o }),
  P([[x - w, y], [x + lean * 0.5 - w * 0.95, y - h * 0.68], [x + lean, y - h], [x + lean * 0.4, y - h * 0.5], [x - 0.1, y]], 'c', { fix: 2, o }),
  P([[x - w * 0.6, y - h * 0.3], [x + lean * 0.4 - w * 0.5, y - h * 0.68], [x + lean * 0.8, y - h * 0.92], [x + lean * 0.3 - w * 0.2, y - h * 0.55]], 'c', { fix: 3, o }),
];
const koiParts = () => {   // Smok-Koi Deszczu: S-kształtny smok-karp z segmentów, łaty koi, płetwy z wody, wstęga spirali
  const out = [], N = 40, at = (t) => [16 + 10 * Math.sin(t * 7.2 + 0.4), 27 - 25 * t], rad = (t) => 1.4 + 4.4 * Math.sin(Math.PI * Math.min(1, t * 1.1)) ** 0.7 * (1 - 0.25 * t);
  for (let k = 0; k <= N; k++) {   // korpus: perłowe segmenty z łatami złota, różu i turkusu
    const t = k / N, [x, y] = at(t), r = rad(t);
    out.push(E(x, y, r, r * 0.95, 'l', { o: 'body' }));
  }
  for (let k = 0; k <= N; k++) {   // łaty koi na wierzchu: zwarte pasy po 5 segmentów
    const t = k / N, [x, y] = at(t), r = rad(t), q = Math.floor(k / 7) % 3, patch = ['g', 'p', 'b'][q];
    if (k % 7 < 5 && t > 0.1 && t < 0.9) out.push(E(x - 0.2, y - 0.1, r * 0.88, r * 0.82, patch, { o: 'body' }));
  }
  for (let k = 5; k < N - 4; k += 4) {   // płetwa grzbietowa z wody po zewnętrznej stronie zakrętu
    const t = k / N, [x, y] = at(t), r = rad(t), dir = Math.cos(t * 7.2 + 0.4) > 0 ? -1 : 1;
    out.push(P([[x + dir * (r - 0.4), y - 1.4], [x + dir * (r + 3.4), y - 3.4], [x + dir * (r + 1.8), y + 0.2], [x + dir * (r - 0.4), y + 1.6]], 'a', { glow: 1, o: k % 4 ? 'float' : 'float2' }));
  }
  const [hx, hy] = at(1);
  out.push(E(hx + 0.6, hy - 0.6, 4.6, 3.8, 'g', { o: 'head' }), E(hx + 5, hy + 0.6, 3.4, 2.1, 'g', { o: 'head' }), E(hx + 4.2, hy + 2.6, 3, 1, 'l', { o: 'head' }),
    X(hx + 7.8, hy + 0.2, 'g', 0, 'head'), X(hx + 8, hy + 0.6, 'g', 0, 'head'),
    P([[hx - 1.6, hy - 3], [hx - 4.4, hy - 8.4], [hx - 6.4, hy - 11], [hx - 4.8, hy - 11.6], [hx - 2.4, hy - 8.6], [hx - 2.2, hy - 12.4], [hx - 0.6, hy - 12], [hx - 0.4, hy - 7], [hx + 0.2, hy - 3]], 'p', { glow: 1, o: 'head' }),
    P([[hx + 1.8, hy - 3.2], [hx + 3.2, hy - 8.6], [hx + 6.6, hy - 11.4], [hx + 8, hy - 10.4], [hx + 4.6, hy - 7.4], [hx + 6.6, hy - 12.6], [hx + 8.2, hy - 12.2], [hx + 6, hy - 6], [hx + 3.4, hy - 3]], 'p', { glow: 1, o: 'head' }),
    P([[hx - 3.6, hy + 0.4], [hx - 7.4, hy - 0.6], [hx - 5, hy + 2.4]], 'p', { glow: 1, o: 'head' }),
    ...crack([[hx + 7.6, hy + 0.6], [hx + 10.2, hy + 2.4], [hx + 12.4, hy + 0.6], [hx + 15, hy + 2.2]], 'a', 3, 'float'), ...crack([[hx + 7, hy + 2], [hx + 9, hy + 5], [hx + 12, hy + 4.6], [hx + 13.6, hy + 7]], 'a', 2, 'float2'),
    E(hx + 10.6, hy + 9, 2.8, 2.8, 'l', { o: 'float' }), ...ring(hx + 10.6, hy + 9, 4.2, 4.2, 'a', 14, 3, 0, 6.28));
  for (let k = 0; k < 64; k++) {   // spirala wody oplatająca ciało
    const t = k / 64, [x, y] = at(t * 0.95 + 0.04), off = 8.4 * Math.sin(k * 0.62);
    out.push(X(x + off, y, 'a', k % 3 ? 2 : 3, k % 2 ? 'float' : 'float2'));
  }
  out.push(E(16, 27.6, 11, 2.1, 'a'), ...ring(16, 27.4, 13.5, 3.2, 'a', 26, 2), ...ring(16, 27.4, 16.5, 4, 'a', 30, 1));
  [[6, -0.5], [9.5, 0.5], [12.5, 1.2], [19.5, 1.2], [22.5, 0.5], [26, -0.5]].forEach(([x, dy]) => out.push(P([[x - 2.2, 28], [x + dy * 0.6, 24.4], [x + 2.2, 28]], 'p', { glow: 1 })));
  return out;
};
export const BEASTS = {
  predator: {   // Iskrowilk: smukły, ogromny wilk ze stali i żaru; płonąca grzywa, ogniste rogi, pęknięcia pełne magmy
    eye: '#ffc84a', eyes: [[28.2, 7.4], [29.6, 7.4]], out: '#14101a', glow: 'a',
    ramps: { b: R(['#232838', '#3c465e', '#62749a', '#a2b4d4']), l: R(['#403f52', '#747a90', '#aab2c4', '#e4e8f0']), a: R(['#7a1c08', '#d8601a', '#ffae38', '#fff4b0']) },
    parts: [
      // ogon z płomieniem (z tyłu)
      flame(2.5, 11, 12, -0.5, 2.6, 0.5, 'a', 'flame'), flame(5, 11, 9, -0.4, 2, 2.2, 'a', 'flame'), flame(1, 12.5, 8, -0.7, 1.8, 4, 'a', 'flame'),
      P([[10, 11], [5, 9.6], [0.5, 11.4], [0.2, 13.4], [4.4, 13.2], [10, 15.4]], 'b', { o: 'tail' }), P([[4.4, 11], [0.8, 11.6], [0.6, 12.8], [3.6, 12.2]], 'l', { o: 'tail' }),
      // kończyny dalsze
      E(13.5, 16.2, 3, 3.4, 'b', { far: 1 }), P([[12.2, 18], [14.8, 18], [14.6, 23], [15.8, 25], [11.8, 25], [12.6, 23]], 'b', { far: 1 }),
      P([[17.6, 15.6], [20.6, 15.6], [20.4, 23], [21.4, 25], [17.4, 25], [18, 23]], 'b', { far: 1 }),
      // korpus: zad, tułów, głęboka pierś, brzuch
      E(10, 13.4, 4.2, 4.4, 'b'), E(15, 13.2, 7.8, 4.4, 'b'), E(20.6, 14.4, 4.6, 5, 'b'), E(15.4, 17.2, 6.2, 1.5, 'l'),
      // kończyny bliższe: udo, goleń, łapa
      E(10.4, 16.6, 3.6, 4, 'b'), P([[8.8, 18.6], [12, 18.6], [11.6, 23], [13, 25], [8.4, 25], [9.4, 23]], 'b'), P([[8.4, 24], [13, 24], [13.4, 25], [8, 25]], 'l'),
      P([[21.2, 16], [24.6, 16], [24.2, 23], [25.4, 25], [20.8, 25], [21.6, 23]], 'b'), P([[20.8, 24], [25.6, 24], [26, 25], [20.4, 25]], 'l'),
      // grzywa ognia wzdłuż grzbietu
      flame(10, 10, 9, -0.8, 1.9, 1, 'a', 'flame'), flame(12.5, 9.2, 12, -0.7, 2.4, 2, 'a', 'flame'), flame(15.5, 9, 10.5, -0.8, 2.1, 3, 'a', 'flame'),
      flame(18.2, 8.6, 13, -0.6, 2.6, 4, 'a', 'flame'), flame(20.4, 8.4, 9, -0.7, 1.9, 5, 'a', 'flame'),
      // rogi z ognia (za głową)
      flame(25.6, 6.4, 11, -1.15, 2, 0.3, 'a', 'flame'), flame(27.8, 5.6, 13.5, -0.35, 1.8, 1.6, 'a', 'flame'),
      // szyja i kryza srebrnej sierści
      P([[19.4, 9.4], [23.6, 5.4], [27, 6.6], [25.4, 13.6], [21, 16.4]], 'b'),
      P([[20.4, 13], [24.8, 11.6], [23.2, 14.4], [25, 16.6], [21.4, 16], [19.4, 17.8]], 'l'),
      // głowa
      E(27.4, 8.8, 4.9, 3.9, 'b', { o: 'head' }), E(32.6, 10, 3.6, 1.9, 'l', { o: 'head' }), E(31.4, 11.8, 3.2, 0.9, 'l', { o: 'head' }),
      P([[23.4, 6.6], [19.2, 0.8], [22.8, 7.8]], 'b', { o: 'head' }), P([[26.4, 5.4], [24.8, -2.4], [28.6, 4.6]], 'b', { o: 'head' }), P([[22.8, 5.6], [20.4, 2.2], [22.6, 6.6]], 'a', { o: 'head', glow: 1 }), ...crack([[27.4, 6.4], [29.2, 6.8], [31, 7.6]], 'b', 0, 'head'), P([[26.6, 4.6], [25.6, 1.8], [27.4, 4]], 'a', { o: 'head', glow: 1 }),
      X(35.2, 9.6, 'b', 0, 'head'), X(35.6, 9.8, 'b', 0, 'head'),
      ...crack([[32, 11.4], [33.4, 11.8], [34.6, 11.2]], 'a', 3, 'head'),
      // szczeliny magmy na ciele
      ...crack([[18, 10.6], [19.6, 12.2], [19.2, 14], [21, 15.6], [20.6, 17.6]], 'a', 3), ...crack([[9, 11.4], [11, 12.6], [10.4, 14.4], [12.4, 15.6]], 'a', 3), ...crack([[14, 14.4], [15.6, 15.4], [15.2, 16.6], [17, 17.2]], 'a', 2),
      ...crack([[22.6, 20.2], [22.2, 22], [23, 23.4]], 'a', 2), ...crack([[10.4, 20.6], [10.8, 22.4]], 'a', 2),
      // iskry i żar w powietrzu
      X(4, 2, 'a', 3, 'float'), X(14, -3, 'a', 3, 'float2'), X(30, -4, 'a', 2, 'float'), X(8, -6, 'a', 2, 'float2'), X(34, 1, 'a', 3, 'float2'), X(22, -9, 'a', 3, 'float'), X(0, 8, 'a', 2, 'float'), X(18, -6, 'a', 1, 'float2'), X(12, -1, 'a', 3, 'float'), X(27, -11, 'a', 2, 'float2'),
    ],
  },
  guardian: {   // Kamienny Niedźwiadek: masyw z futra i skały, korona kamiennych cierni, runy żarzą się w szczelinach, unoszą się głazy
    eye: '#ffd860', eyes: [[30.4, 9.8], [31.8, 9.8]], out: '#17120e', glow: 'a',
    ramps: { f: R(['#33261a', '#5e4128', '#946a40', '#c89c68']), s: R(['#25221f', '#4a463f', '#7c7568', '#b2a994']), a: R(['#1a4a28', '#3c8a3a', '#74c44c', '#d4f890']), l: R(['#54402c', '#86684a', '#b8946a', '#e4cca0']) },
    parts: [
      P([[11, 17], [15, 17], [15, 23], [16, 25], [10, 25], [10.6, 23]], 'f', { far: 1 }), P([[19.4, 16], [23.4, 16], [23.4, 23], [24.4, 25], [18.4, 25], [19, 23]], 'f', { far: 1 }),
      E(8.8, 13.4, 5.4, 6, 'f'), E(15, 12.2, 9, 6.8, 'f', { o: 'body' }), E(20, 10.8, 5.6, 6, 'f', { o: 'body' }), E(14, 17.6, 7, 1.8, 'l'),
      // płyty skalne na grzbiecie, na nich mech
      E(8.4, 8.8, 3, 1.8, 's', { o: 'body' }), E(12, 7.2, 3.6, 2.4, 's', { o: 'body' }), E(16, 5.8, 3.8, 2.6, 's', { o: 'body' }), E(20, 5.6, 3.4, 2.4, 's', { o: 'body' }),
      E(10, 7.6, 1.9, 0.8, 'a'), E(14.4, 5.4, 2.2, 0.9, 'a'), E(18.4, 4.8, 1.8, 0.8, 'a'), E(7.8, 8, 1.2, 0.6, 'a'),
      ...crack([[9.4, 9.6], [10.6, 8.4], [11, 9.4]], 'a', 3), ...crack([[13.4, 8], [14.6, 6.8], [15.2, 8]], 'a', 3), ...crack([[17.6, 6.6], [18.8, 5.6], [19.4, 6.8]], 'a', 3),
      // głaz na barku z kręgiem run
      E(21.6, 11.8, 3.8, 3.4, 's', { o: 'body' }), ...ring(21.6, 11.8, 2.2, 2, 'a', 9, 3), X(21, 11, 'a', 3), X(22.4, 12.6, 'a', 3),
      // kończyny bliższe
      E(9.4, 16.8, 4.2, 4, 'f'), P([[7, 19], [12.2, 19], [12, 23.4], [13.4, 25.4], [6, 25.4], [6.8, 23.4]], 'f'), P([[6, 24.4], [13.6, 24.4], [14, 25.4], [5.8, 25.4]], 'l'),
      X(7, 25.4, 's', 3), X(9, 25.4, 's', 3), X(11, 25.4, 's', 3), X(13, 25.4, 's', 3),
      P([[18.6, 14.6], [24.6, 14.6], [24.6, 22], [26, 25.4], [17.6, 25.4], [18.4, 22]], 'f'), P([[18.4, 19.4], [24.8, 19.4], [25, 22.6], [18.2, 22.6]], 's'), ...crack([[19, 20.8], [21.4, 20.4], [24, 21]], 'a', 3),
      P([[17.6, 24.4], [26, 24.4], [26.4, 25.4], [17.4, 25.4]], 'l'), X(18.6, 25.4, 's', 3), X(20.6, 25.4, 's', 3), X(22.6, 25.4, 's', 3), X(24.6, 25.4, 's', 3),
      // futrzana kryza na piersi
      P([[22, 14.6], [26, 13.6], [24.6, 16.4], [26.4, 18.4], [22.6, 18], [20.4, 19.4]], 'l'),
      // korona kamiennych cierni (za głową)
      P([[26, 8.4], [23.2, -0.8], [28, 6.4]], 's', { o: 'head' }), P([[28.2, 7.2], [28.6, -4], [31.8, 6.6]], 's', { o: 'head' }), P([[31.4, 7.8], [35, 0.2], [35, 9.2]], 's', { o: 'head' }), P([[24.6, 9], [20.2, 2.4], [25.8, 7]], 's', { o: 'head' }),
      X(23.2, -0.4, 'a', 3, 'head'), X(28.6, -3.6, 'a', 3, 'head'), X(35, 0.6, 'a', 3, 'head'), X(20.4, 2.8, 'a', 3, 'head'),
      // głowa: duży łeb, wysunięty pysk, okrągłe uszy, kamienne łuki brwiowe i szczęka
      E(29.2, 10.8, 5.2, 4.6, 'f', { o: 'head' }), E(25.6, 6.6, 2.3, 2.3, 'f', { o: 'head' }), E(32.2, 6.4, 2.2, 2.2, 'f', { o: 'head' }), E(25.6, 6.8, 1.2, 1.2, 'l', { o: 'head' }), E(32.2, 6.6, 1.1, 1.1, 'l', { o: 'head' }),
      E(34.4, 13, 4, 2.8, 'l', { o: 'head' }), E(33.4, 15.6, 3.6, 1.2, 's', { o: 'head' }), X(37.6, 12, 's', 0, 'head'), X(38, 12.2, 's', 0, 'head'), X(37.6, 12.8, 's', 0, 'head'),
      ...crack([[32, 14.4], [35.4, 14.6], [37, 14]], 's', 0, 'head'), P([[34, 15], [34.8, 17.2], [35.6, 15]], 'l', { o: 'head' }),
      E(29.2, 8.2, 4.4, 1.5, 's', { o: 'head' }), ...crack([[26.6, 8.2], [28.4, 7.6], [30.2, 8.2], [32, 7.6]], 'a', 3, 'head'),
      // unoszące się głazy z runami
      P([[0, 0], [2, -4], [4, 0], [2, 4]], 's', { o: 'float' }), ...crack([[2, -2], [2, 2]], 'a', 3, 'float'), ...crack([[1, 0], [3, 0]], 'a', 3, 'float'),
      P([[8, -9], [10.4, -13], [12.8, -9], [10.4, -5]], 's', { o: 'float2' }), ...crack([[10.4, -11], [10.4, -7]], 'a', 3, 'float2'), ...crack([[9.2, -9], [11.6, -9]], 'a', 3, 'float2'),
      P([[18, -10], [20, -13], [22, -10], [20, -7]], 's', { o: 'float' }), ...crack([[19, -10], [21, -10]], 'a', 3, 'float'),
      P([[34, -4], [36.2, -8], [38.4, -4], [36.2, 0]], 's', { o: 'float2' }), ...crack([[36.2, -6], [36.2, -2]], 'a', 3, 'float2'), ...crack([[35, -4], [37.4, -4]], 'a', 3, 'float2'),
      X(5, 6, 'a', 3, 'float'), X(15, -7, 'a', 2, 'float2'), X(30, -8, 'a', 3, 'float'),
    ],
  },
  scout: {   // Mgłosowa: sowa-gwiazdozbiór; rozpostarte skrzydła ze sztywnych lotek, w piórach mapa gwiazd, aureola ze światła
    eye: '#7af0ff', eyes: [[12, 7.8], [19.6, 7.8]], out: '#121626', glow: 'a',
    ramps: { b: R(['#232a46', '#41527a', '#7690b8', '#b6cbe8']), f: R(['#56668a', '#98a8c8', '#d0dcf0', '#f4f9ff']), a: R(['#7a5a1c', '#c8a030', '#f2d462', '#fffbc0']), w: R(['#1a2140', '#303f66', '#50658f', '#86a0c8']) },
    parts: [
      // lotki i pokrywy skrzydeł
      P([[10.5,9.1], [1.1,5.0], [-9,3], [1.1,8.0], [10.5,11.7]], 'w', { o: 'wing' }),
      P([[10.5,10.3], [0.7,8.3], [-10,8.5], [0.7,11.4], [10.5,12.9]], 'b', { o: 'wing' }),
      P([[10.5,11.5], [1.6,11.7], [-8,14], [1.6,14.7], [10.5,14.1]], 'w', { o: 'wing' }),
      P([[10.5,12.5], [3.6,14.7], [-4,19], [3.6,17.7], [10.5,15.1]], 'b', { o: 'wing' }),
      P([[11,13.5], [6.4,16.7], [1,22], [6.4,19.7], [11,16.1]], 'w', { o: 'wing' }),
      P([[11.6,14.3], [9.2,17.8], [6,23.4], [9.2,20.8], [11.6,16.9]], 'b', { o: 'wing' }),
      P([[22.5,9.1], [32.6,5.0], [42,3], [32.6,8.0], [22.5,11.7]], 'w', { o: 'wing' }),
      P([[22.5,10.3], [33.1,8.3], [43,8.5], [33.1,11.4], [22.5,12.9]], 'b', { o: 'wing' }),
      P([[22.5,11.5], [32.1,11.7], [41,14], [32.1,14.7], [22.5,14.1]], 'w', { o: 'wing' }),
      P([[22.5,12.5], [30.1,14.7], [37,19], [30.1,17.7], [22.5,15.1]], 'b', { o: 'wing' }),
      P([[22,13.5], [27.4,16.7], [32,22], [27.4,19.7], [22,16.1]], 'w', { o: 'wing' }),
      P([[21.4,14.3], [24.6,17.8], [27,23.4], [24.6,20.8], [21.4,16.9]], 'b', { o: 'wing' }),
      P([[10.4, 9.4], [3, 5.4], [-4, 6.4], [-3, 11.4], [4, 14.6], [10.4, 14.8]], 'b', { o: 'wing' }), P([[22.6, 9.4], [30, 5.4], [37, 6.4], [36, 11.4], [29, 14.6], [22.6, 14.8]], 'b', { o: 'wing' }),
      P([[9.8, 10.4], [4, 8], [-1, 8.8], [0, 11.6], [5, 13.4], [9.8, 13.4]], 'f', { o: 'wing' }), P([[23.2, 10.4], [29, 8], [34, 8.8], [33, 11.6], [28, 13.4], [23.2, 13.4]], 'f', { o: 'wing' }),
      // gwiazdozbiory w skrzydłach
      ...crack([[-2, 9.6], [1, 11.4], [4, 10.4], [7, 12.6]], 'f', 3, 'wing'), ...crack([[35, 9.6], [32, 11.4], [29, 10.4], [26, 12.6]], 'f', 3, 'wing'),
      X(-2, 9.6, 'a', 3, 'wing'), X(1, 11.4, 'a', 3, 'wing'), X(4, 10.4, 'a', 3, 'wing'), X(7, 12.6, 'a', 3, 'wing'), X(35, 9.6, 'a', 3, 'wing'), X(32, 11.4, 'a', 3, 'wing'), X(29, 10.4, 'a', 3, 'wing'), X(26, 12.6, 'a', 3, 'wing'),
      X(-6, 6, 'f', 3, 'wing'), X(-8, 4, 'f', 3, 'wing'), X(-9, 9, 'f', 3, 'wing'), X(-6, 14, 'f', 3, 'wing'), X(-2, 17, 'f', 3, 'wing'), X(39, 6, 'f', 3, 'wing'), X(41, 4, 'f', 3, 'wing'), X(42, 9, 'f', 3, 'wing'), X(39, 14, 'f', 3, 'wing'), X(35, 17, 'f', 3, 'wing'),
      // ogon
      P([[13.4, 22], [10.6, 30], [15, 26.6]], 'w'), P([[16.5, 22.6], [14.6, 31], [18.4, 31], [16.6, 26]], 'b'), P([[19.6, 22], [22.4, 30], [18, 26.6]], 'w'),
      // korpus i pierś w piórach
      E(16.5, 15.6, 6.8, 8.8, 'b'), E(16.5, 17.8, 4.6, 6.6, 'f'),
      ...[0, 1, 2, 3, 4].map((r) => [X(14.6 - (r % 2) * 0.6, 12.6 + r * 2.4, 'b', 1), X(16.5, 13.4 + r * 2.4, 'b', 1), X(18.4 + (r % 2) * 0.6, 12.6 + r * 2.4, 'b', 1)]).flat(),
      // szpony
      P([[13.4, 23.4], [15.2, 23.4], [14.8, 25.8], [12.8, 26.2]], 'a'), P([[17.8, 23.4], [19.6, 23.4], [20.2, 26.2], [18.2, 25.8]], 'a'), X(12, 26.6, 'a', 3), X(13.6, 27, 'a', 3), X(19.6, 27, 'a', 3), X(21, 26.6, 'a', 3),
      // głowa: dysk twarzowy, oczy, dziób, nauszniki
      P([[10.8, 6.4], [6.6, -4.4], [13.4, 3.8]], 'b', { o: 'head' }), P([[22.2, 6.4], [26.4, -4.4], [19.6, 3.8]], 'b', { o: 'head' }), P([[11, 5], [8.4, -1.4], [12.4, 3.6]], 'f', { o: 'head' }), P([[22, 5], [24.6, -1.4], [20.6, 3.6]], 'f', { o: 'head' }),
      E(16.5, 8.6, 8.2, 5.8, 'b', { o: 'head' }), E(12.6, 8.8, 3.9, 3.8, 'f', { o: 'head' }), E(20.4, 8.8, 3.9, 3.8, 'f', { o: 'head' }),
      E(12.6, 8.8, 2.6, 2.6, 'a', { o: 'head', glow: 1 }), E(20.4, 8.8, 2.6, 2.6, 'a', { o: 'head', glow: 1 }),
      ...crack([[9, 5.4], [12, 6.2], [14.6, 6]], 'b', 0, 'head'), ...crack([[24, 5.4], [21, 6.2], [18.4, 6]], 'b', 0, 'head'),
      P([[15.4, 10], [17.6, 10], [16.5, 14]], 'a', { o: 'head' }), E(16.5, 4.4, 0.9, 1.3, 'a', { o: 'head', glow: 1 }),
      // aureola z dwóch pierścieni światła i promieniste błyski
      ...ring(16.5, -4.6, 9.6, 3, 'a', 30, 3), ...ring(16.5, -4.6, 10.8, 3.6, 'a', 34, 2),
      ...crack([[16.5, -9.6], [16.5, -12]], 'a', 3), ...crack([[8, -8], [5.4, -10]], 'a', 2), ...crack([[25, -8], [27.6, -10]], 'a', 2),
      X(-3, -4, 'f', 3, 'float'), X(10, -11, 'f', 3, 'float2'), X(23, -10, 'f', 3, 'float'), X(36, -5, 'f', 3, 'float2'), X(-9, 18, 'f', 2, 'float2'), X(42, 18, 'f', 2, 'float'),
    ],
  },
  trickster: {   // Mglisty Lis: kitsune ze srebrnej mgły, pięć ogonów z błękitnym ogniem, znaki lisie na pyszczku
    eye: '#ffd24a', eyes: [[26.2, 8.2], [27.6, 8.2]], out: '#150f24', glow: 'a',
    ramps: { b: R(['#2c2246', '#5a4a86', '#988ac4', '#d8ceee']), l: R(['#6a5c92', '#a898c8', '#e0d6f2', '#ffffff']), d: R(['#120e1c', '#201a34', '#322a4c', '#483e68']), a: R(['#1c2e8a', '#3a62e0', '#78b4ff', '#e4f4ff']) },
    parts: [
      ...kitsuneTails(),
      P([[12.4, 17], [14.6, 17], [14.4, 23.4], [15.2, 25.4], [11.8, 25.4], [12.6, 23.4]], 'd', { far: 1 }), P([[19, 16.6], [21, 16.6], [20.8, 23.4], [21.6, 25.4], [18.4, 25.4], [19.2, 23.4]], 'd', { far: 1 }),
      E(15.6, 15.4, 6.9, 3.4, 'b'), E(20.2, 15.8, 3.4, 3.9, 'l'), E(15.4, 18.2, 5, 1, 'l'),
      E(11, 16.6, 2.9, 3.3, 'b'), P([[9.8, 18], [12.4, 18], [12, 23.4], [12.8, 25.4], [9.2, 25.4], [10, 23.4]], 'b'), P([[9.6, 22], [12.2, 22], [12, 23.4], [12.8, 25.4], [9.2, 25.4], [10, 23.4]], 'd'),
      P([[20.2, 17], [22.6, 17], [22.4, 23.4], [23.2, 25.4], [19.6, 25.4], [20.6, 23.4]], 'b'), P([[20.4, 22], [22.5, 22], [22.4, 23.4], [23.2, 25.4], [19.6, 25.4], [20.6, 23.4]], 'd'),
      E(21.8, 12.4, 2.5, 4.2, 'b'), E(22.6, 15, 2.8, 1.6, 'l'),
      ...crack([[20.6, 13.4], [21.8, 14.8], [23.6, 15], [25.2, 14]], 'a', 3),
      P([[21.6, 7.8], [20.4, -3], [25, 5.8]], 'b', { o: 'head' }), P([[24.6, 6.2], [27.4, -3.8], [28.6, 7]], 'b', { o: 'head' }),
      P([[22.2, 6.2], [21.4, -0.4], [24, 4.8]], 'a', { o: 'head', glow: 1 }), P([[25.8, 5], [27, -0.8], [27.6, 5.4]], 'a', { o: 'head', glow: 1 }),
      E(24.8, 9.6, 3.9, 3.3, 'b', { o: 'head' }), P([[27, 8.4], [33.4, 9.8], [33.4, 11], [27.8, 11.8]], 'l', { o: 'head' }), X(33.4, 9.8, 'd', 0, 'head'), X(33.8, 10, 'd', 0, 'head'),
      P([[22.2, 11.6], [25.2, 13.4], [21.6, 14]], 'l', { o: 'head' }),
      ...crack([[24, 8.6], [22.6, 10.4], [22.6, 12.2]], 'a', 3, 'head'), ...crack([[27.4, 9.4], [28.8, 10.2]], 'a', 3, 'head'), ...crack([[24.2, 6.4], [24.8, 5.4], [25.4, 6.4]], 'a', 3, 'head'),
      E(-3, 3, 1.7, 1.7, 'a', { o: 'float' }), E(2, -7, 1.6, 1.6, 'a', { o: 'float2' }), E(12, -10, 1.7, 1.7, 'a', { o: 'float' }), E(30, 0, 1.4, 1.4, 'a', { o: 'float2' }), E(34, -6, 1.3, 1.3, 'a', { o: 'float' }), E(-8, 12, 1.3, 1.3, 'a', { o: 'float2' }),
      X(24, -8, 'a', 3, 'float'), X(18, -4, 'a', 2, 'float2'), X(8, 6, 'a', 2, 'float'),
    ],
  },
  healer: {   // Smok-Koi Deszczu: wijący się smok-karp ze świętej wody, tęczowe łaty, koralowe poroże, perła w pazurach
    eye: '#8af4ff', eyes: [[27.4, 0.2], [28.8, 0.2]], out: '#0c1a28', glow: 'a', noTex: ['a', 'l'],
    ramps: { l: R(['#0a1226', '#183056', '#3262a8', '#68a4ec']), g: R(['#03050c', '#0a1224', '#182848', '#2e4676']), p: R(['#0a2c66', '#1a5cb8', '#4c9cf4', '#b0d8ff']), b: R(['#05142a', '#0c2c5a', '#1c5498', '#3c8cd8']), a: R(['#0e3c6c', '#2c8cc0', '#74d0ec', '#e0fbff']) },
    parts: [
      ...koiParts(),
      X(4, -6, 'a', 3, 'float'), X(30, -8, 'a', 3, 'float2'), X(-1, 8, 'a', 2, 'float2'), X(34, 12, 'a', 3, 'float'), X(8, 14, 'a', 2, 'float'), X(30, 20, 'a', 2, 'float2'),
    ],
  },
  seeker: {   // Kryształowa Wiewiórka: siedzi, ogon to korona kryształowego drzewa, w łapach kryształowy żołądź, na głowie korona z kryształów
    eye: '#ff9ae8', eyes: [[22, 8.2], [23.4, 8.2]], out: '#190f22', glow: 'c', noTex: ['c'],
    ramps: { b: R(['#3a2234', '#6c3e4a', '#a66a5c', '#dca880']), l: R(['#6c4a4a', '#a88070', '#d8b898', '#f8ead0']), c: R(['#3e1e7c', '#7a50cc', '#bc8cf4', '#f4e0ff']) },
    parts: [
      ...gem(6, 8, 14, 2.8, -1, 'tail2'), ...gem(-1, 12, 9, 1.8, -3.4, 'tail'), ...gem(1, 5, 11, 1.9, -2.4, 'tail2'), ...gem(6.4, -1, 12, 2, -1, 'tail'), ...gem(12.6, -2, 11, 1.9, 1.2, 'tail2'), ...gem(17, 3, 9, 1.6, 3, 'tail'), ...gem(2.4, 19, 8.5, 1.7, -3.4, 'tail2'),
      P([[10, 24], [3, 22.4], [-1.4, 15.4], [-0.6, 7.4], [4.6, 1.4], [11, -0.4], [15, 3.4], [11, 5.4], [8, 9.4], [9, 15.4], [12, 20.4]], 'b', { o: 'tail' }), E(3.4, 13.4, 1.6, 6, 'l', { o: 'tail' }), E(10.4, 2, 3.4, 2.4, 'l', { o: 'tail' }),
      ...crack([[4, 19], [3, 13], [4.6, 8], [8, 3.6]], 'c', 2, 'tail'),
      E(15.6, 17.8, 5.4, 6.8, 'b'), E(17.8, 18.8, 3, 5, 'l'), E(12.6, 21.4, 3.8, 3.4, 'b'),
      P([[9.8, 23.6], [18.6, 23.6], [19.8, 25.8], [9, 25.8]], 'b'), P([[9, 24.8], [19.8, 24.8], [20, 25.8], [8.8, 25.8]], 'l'), X(10, 26, 'l', 3), X(12, 26, 'l', 3), X(18.6, 26, 'l', 3),
      ...gem(17.8, 21.6, 6.4, 1.4, 0), ...crack([[12, 12.6], [13.4, 15.4], [12.4, 18]], 'c', 3),
      // łapki z kryształowym żołędziem
      E(21.4, 16.8, 2.4, 2, 'b'), E(25.4, 14, 2.9, 1.3, 'b'), ...gem(25.4, 22.6, 8.6, 2.5, 0),
      // głowa: duże uszy z kryształowymi pędzelkami, wielkie oczy, siekacze, korona z kryształów
      P([[16.2, 7.6], [14.6, -0.6], [20.6, 5.8]], 'b', { o: 'head' }), P([[19.8, 5.6], [23.4, -1], [24.6, 8.2]], 'b', { o: 'head' }), P([[16.8, 5.4], [16, 1.4], [19, 4.6]], 'c', { o: 'head', glow: 1 }), P([[21.6, 4.6], [23, 1.2], [23.2, 5.6]], 'c', { o: 'head', glow: 1 }),
      E(20.4, 10, 5, 4.4, 'b', { o: 'head' }), E(24.4, 11.8, 2.6, 1.9, 'l', { o: 'head' }), X(26.4, 10.8, 'c', 3, 'head'), X(26.6, 11.2, 'c', 3, 'head'), E(20.6, 13, 2.8, 1.3, 'l', { o: 'head' }),
      X(24.6, 13.8, 'l', 3, 'head'), X(25.2, 13.8, 'l', 3, 'head'), X(24.6, 14.4, 'l', 3, 'head'), X(25.2, 14.4, 'l', 3, 'head'),
      ...crack([[18.6, 7.4], [20.4, 7], [22.2, 7.4]], 'b', 0, 'head'),
      ...gem(17.6, 5.6, 8, 1.2, -2.2, 'head'), ...gem(20.4, 4.6, 12.5, 1.7, 0, 'head'), ...gem(23.2, 5.6, 8, 1.2, 2.2, 'head'),
      // krążące kryształy
      ...gem(-5, 8, 7, 1.4, -1, 'float'), ...gem(36, 14, 8, 1.6, 1, 'float2'), ...gem(30, 0, 6, 1.2, 1, 'float'), ...gem(-2, -8, 6, 1.2, 0, 'float2'), ...gem(33, 24, 6, 1.2, 1, 'float'), ...gem(26, -9, 7, 1.3, 0, 'float2'),
      X(2, 0, 'l', 3, 'float'), X(14, -9, 'l', 3, 'float2'), X(28, 8, 'l', 3, 'float'), X(-6, 18, 'l', 3, 'float2'),
    ],
  },
};

// Warianty barw: każdy podmienia wybrane rampy (b, l, a, ...) i kolor oczu; wariant 0 to barwa podstawowa. Nazwy w i18n: beast.<id>.v0..v3
const V = (n, ramps, eye, elems) => ({ n, ramps: Object.fromEntries(Object.entries(ramps).map(([k, a]) => [k, R(a)])), eye, elems });   // elems: dwa żywioły stylu walki
export const VARIANTS = {
  predator: [V('base', {}, null, ['fire', 'shadow']),
    V('ice', { b: ['#1e2c44', '#3a5a84', '#74a4d4', '#c4e4ff'], l: ['#3a4c68', '#6a8cb4', '#a8d0f0', '#eaf8ff'], a: ['#0a3a6a', '#1e90d8', '#68e0ff', '#e8ffff'] }, '#9af4ff', ['frost', 'storm']),
    V('void', { b: ['#14101e', '#262040', '#4a3c7a', '#8a78c8'], l: ['#30284c', '#5a4c88', '#8a7ac0', '#c4b8ec'], a: ['#4a1068', '#a028d0', '#e060ff', '#ffd8ff'] }, '#ff7aff', ['shadow', 'fire'])],
  guardian: [V('base', {}, null, ['earth', 'nature']),
    V('frost', { l: ['#16304c', '#4a7cb0', '#a4d4f4', '#f0fbff'], g: ['#0a1830', '#1c3c68', '#3c78b0', '#88c4ec'], p: ['#9cc8e8', '#d0eeff', '#f0fbff', '#ffffff'], b: ['#0c2444', '#245c94', '#5ca4d8', '#b4e4ff'], a: ['#5ca0d0', '#b0e4ff', '#e8faff', '#ffffff'] }, '#ffffff', ['frost', 'water']),
    V('magma', { f: ['#1e1a18', '#3a3030', '#5e4a44', '#8a6c60'], s: ['#140f12', '#2a2028', '#4c3a46', '#7a6270'], l: ['#3a2c2a', '#5e4a44', '#8a6c60', '#b49488'], a: ['#6a1408', '#d84818', '#ff9a30', '#fff0a0'] }, '#ffb040', ['earth', 'fire'])],
  scout: [V('base', {}, null, ['light', 'storm']),
    V('dusk', { b: ['#2e1e46', '#583a80', '#9a6cc0', '#d8aef0'], w: ['#221638', '#3e2a60', '#6a4a94', '#a07cc8'], f: ['#7a5a98', '#b894d0', '#e8d0f4', '#fff4ff'], a: ['#8a3050', '#d85878', '#ff98a8', '#ffe0e0'] }, '#ff9ad8', ['shadow', 'light']),
    V('void', { b: ['#101018', '#1c1c2c', '#2e2e48', '#505078'], w: ['#0a0a12', '#141420', '#222236', '#383852'], f: ['#40405c', '#7878a0', '#c0c0e0', '#ffffff'], a: ['#505070', '#9898c0', '#dcdcf4', '#ffffff'] }, '#ffffff', ['shadow', 'frost'])],
  trickster: [V('base', {}, null, ['water', 'shadow']),
    V('crimson', { b: ['#3a1420', '#7a2c3c', '#c4586a', '#f0a8b0'], l: ['#8a4a54', '#d08a90', '#f4c8c8', '#fff8f8'], a: ['#7a2808', '#e06818', '#ffb840', '#fff4c0'] }, '#ffe060', ['fire', 'shadow']),
    V('emerald', { b: ['#143028', '#2a5c4c', '#4a9c80', '#90dcc0'], l: ['#4a6a60', '#80a898', '#c0e0d4', '#f4fff8'], a: ['#0a4a28', '#20b050', '#60f090', '#d0ffe0'] }, '#a0ff90', ['nature', 'storm'])],
  healer: [V('base', {}, null, ['water', 'shadow']),
    V('storm', { l: ['#0a0e1c', '#161e3a', '#2c3c74', '#5c74c0'], g: ['#020308', '#080c18', '#121a30', '#243050'], p: ['#1c2048', '#3c4a98', '#e8c41c', '#fffae0'], b: ['#060a1c', '#10204a', '#24408c', '#4c7cd8'], a: ['#2c3c9c', '#f0cc20', '#fff8a0', '#ffffff'] }, '#fff060', ['storm', 'water']),
    V('frost', { l: ['#16304c', '#4a7cb0', '#a4d4f4', '#f0fbff'], g: ['#0a1830', '#1c3c68', '#3c78b0', '#88c4ec'], p: ['#2c6c9c', '#68b8e4', '#b8eaff', '#ffffff'], b: ['#0c2444', '#245c94', '#5ca4d8', '#b4e4ff'], a: ['#1c5c9c', '#5cc0f0', '#b8f0ff', '#ffffff'] }, '#e0ffff', ['frost', 'water']),
    V('abyss', { l: ['#06040e', '#120a26', '#2a1650', '#5a3a98'], g: ['#010104', '#06040c', '#100a1c', '#201838'], p: ['#4a1478', '#9a3ce0', '#d890ff', '#fff0ff'], b: ['#05020e', '#160a30', '#2e1664', '#5a2cb0'], a: ['#5a1a9c', '#b050f0', '#e8a8ff', '#fff4ff'] }, '#e890ff', ['shadow', 'light'])],
  seeker: [V('base', {}, null, ['crystal', 'light']),
    V('sapphire', { b: ['#2a2a40', '#4a4a70', '#7c7ca8', '#b8b8d8'], l: ['#50506c', '#8484a8', '#b8b8d8', '#eef0fa'], c: ['#143a7c', '#2c70d0', '#68b0ff', '#e0f0ff'] }, '#80e0ff', ['crystal', 'frost']),
    V('emerald', { b: ['#30301c', '#5c5430', '#9c9050', '#d4cc88'], l: ['#605c3c', '#988e60', '#ccc490', '#f8f4d0'], c: ['#0c4a30', '#20a060', '#60e8a0', '#d8ffe8'] }, '#90ffb0', ['crystal', 'nature'])],
};

const inPoly = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

const OFF = { tail: [[0, 0], [0, -1], [-1, -1], [0, 0]], tail2: [[0, 0], [-1, 0], [-1, 1], [0, 1]], head: [[0, 0], [0, 0], [0, 1], [0, 1]], body: [[0, 0], [0, 0], [0, 0], [0, 0]],
  flame: [[0, 0], [0, -1], [0, 0], [0, 1]], float: [[0, 0], [0, -1], [0, -2], [0, -1]], float2: [[0, -2], [0, -1], [0, 0], [0, -1]], wing: [[0, 0], [0, -1], [0, -2], [0, -1]] };
// Klasyfikacja nóg (tylko chodzące bestie): 0 tylna bliższa, 1 przednia bliższa, 2 tylna dalsza, 3 przednia dalsza; -1 = nie noga
const legOf = (p) => {
  if (p.o) return -1;
  const far = p.far ? 1 : 0; let x, ok;
  if (p.k === 'p') { const xs = p.pts.map((q) => q[0]), ys = p.pts.map((q) => q[1]); ok = Math.min(...ys) >= 14.5 && Math.max(...ys) >= 22 && Math.max(...xs) - Math.min(...xs) <= 10; x = (Math.min(...xs) + Math.max(...xs)) / 2; }
  else if (p.k === 'x') { ok = p.y >= 19.5; x = p.x; }
  else { if (p.cy >= 16 && p.cy <= 17.4 && p.rx <= 4.6 && (p.far || p.cx < 12.6)) return far ? 2 : 0; return -1; }
  return ok ? (far ? (x < 17 ? 2 : 3) : (x < 17 ? 0 : 1)) : -1;
};
const hash = (x, y, q) => { let h = (x * 374761393 + y * 668265263 + q * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) % 100; };
function raster(def, f = 0, pose = null, fxOn = false) {
  const g = new Array(BW * BH).fill(null), ft = pose ? pose.ft : f;
  def.parts.forEach((p, pi) => {
    let cx, cy, hw, hh, hit;
    const li = pose && pose.legs ? legOf(p) : -1, [ox, oy] = pose ? (p.o && pose.off[p.o] ? pose.off[p.o] : [0, 0]) : (p.o ? OFF[p.o][f] : [0, 0]), [ax, ay] = pose && li < 0 ? pose.all : [0, 0];
    const tf = (x, y) => {   // przekształcenie punktu: noga (przesuw + uniesienie stopy), skrzydło (ścinanie: koniec rusza się mocniej), reszta (przesunięcie)
      if (li >= 0) { const [sw, lf] = pose.legs[li], t = Math.max(0, Math.min(1, (y - 15.5) / 9.9)); return [x + sw * t, y - lf * t]; }
      const sh = pose && p.o === 'wing' && pose.shear ? pose.shear * Math.min(1, Math.abs(x - 15) / 14) : 0;
      const wv = pose && pose.wave ? pose.wave * Math.sin(TAU * pose.wph - y * 0.32) : 0;   // fala pływania wzdłuż ciała smoka
      return [x + ox + ax + wv, y + oy + ay + sh];
    };
    if (p.k === 'x') { const [qx, qy] = tf(p.x, p.y), x = Math.round(qx * SC) + GX, y = Math.round(qy * SC) + GY; if (x >= 0 && x < BW && y >= 0 && y < BH) g[y * BW + x] = { r: p.r, i: p.i, part: pi, px: 1 }; return; }
    if (p.k === 'e') { const [ex, ey] = tf(p.cx, p.cy); cx = ex * SC + GX; cy = ey * SC + GY; hw = p.rx * SC; hh = p.ry * SC; hit = (x, y) => ((x - cx) / hw) ** 2 + ((y - cy) / hh) ** 2 <= 1; }
    else {
      const pts = p.pts.map(([x, y]) => { const [qx, qy] = tf(x, y); return [qx * SC + GX, qy * SC + GY]; }), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      cx = (Math.min(...xs) + Math.max(...xs)) / 2; cy = (Math.min(...ys) + Math.max(...ys)) / 2; hw = (Math.max(...xs) - Math.min(...xs)) / 2 || 1; hh = (Math.max(...ys) - Math.min(...ys)) / 2 || 1;
      hit = (x, y) => inPoly(pts, x, y);
    }
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      if (!hit(x + 0.5, y + 0.5)) continue;
      const u = (x + 0.5 - cx) / hw, v = (y + 0.5 - cy) / hh, r2 = Math.min(1, u * u + v * v);
      const s = -(0.55 * u + 0.85 * v) * 0.8 + 0.42 * (1 - r2) - 0.15;
      let i = s > 0.5 ? 3 : s > 0.08 ? 2 : s > -0.4 ? 1 : 0;
      if (p.far) i = Math.max(0, i - 1);
      if (p.fix !== undefined) i = p.fix;
      if (p.glow) { const v2 = (y + 0.5 - cy) / hh; i = v2 < -0.4 ? 3 : v2 < 0.25 ? 2 : 1; }
      if (fxOn && p.glow) { const q = hash(x, y, ft + 11); if (q < 16) i = Math.max(0, i - 1); else if (q > 88) i = Math.min(3, i + 1); }   // migotanie płomienia
      g[y * BW + x] = { r: p.r, i, part: pi };
    }
  });
  // przebiegi szczegółu: kropki futra/łusek, światło krawędziowe z lewej-góry, ciemniejszy spód
  const at = (x, y) => (x >= 0 && y >= 0 && x < BW && y < BH ? g[y * BW + x] : null);
  const snap = g.slice();
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const c = snap[y * BW + x]; if (!c || c.px) continue;
    const up = snap[(y - 1) * BW + x] || null, lf = x > 0 ? snap[y * BW + x - 1] : null, dn = y < BH - 1 ? snap[(y + 1) * BW + x] : null;
    let i = c.i, tex = !def.noTex || !def.noTex.includes(c.r);
    if (tex && i >= 1 && i <= 2 && hash(x, y, c.part) < 15) i += hash(y, x, 7) < 50 ? -1 : 1;   // kropki futra
    if (!up || (up && up.part !== c.part && up.part > c.part)) i = Math.min(3, i + (c.r === def.glow ? 0 : 1));   // światło górnej krawędzi
    else if (!lf && i < 3) i += 1;
    if (!dn && i > 0) i -= 1;   // spód ciemniejszy
    if (fxOn && c.r === def.glow && c.i >= 1 && ((x * 0.7 + y - ft * 5) % 30 + 30) % 30 < 2) i = Math.min(3, i + 1);   // przebiegający błysk po świecących częściach
    g[y * BW + x] = { ...c, i: Math.max(0, Math.min(3, i)) };
  }
  return g;
}


// ---- Klatki ruchu: chód, bieg, lot, skoki (rysowane z tych samych brył, co spoczynek; zwrócone w prawo, w grze odbijane) ----
export const ANIM_FRAMES = { idle: 4, walk: 6, run: 6 };
const KIND = { predator: 'walker', guardian: 'walker', trickster: 'walker', scout: 'fly', seeker: 'hop', healer: 'swim' };
const TAU = Math.PI * 2;
const GAIT = { walk: { sw: 3.4, lift: 2.2, bob: 0.55 }, run: { sw: 5.2, lift: 3.4, bob: 1.1 } };
const HOPS = { walk: [0.8, -0.8, -2.6, -3, -1, 0.6], run: [1, -1.6, -4.2, -4.6, -2, 0.8] };
function poseFor(id, mode, f) {
  const n = ANIM_FRAMES[mode], ph = f / n, s = Math.sin(TAU * ph), c = Math.cos(TAU * ph), run = mode === 'run', kind = KIND[id];
  const pose = { off: {}, all: [0, 0], legs: null, shear: 0, ft: (run ? 20 : 10) + f };
  if (kind === 'walker') {
    const g = GAIT[mode], leg = (p0) => { const a = TAU * (ph + p0); return [g.sw * Math.sin(a), Math.max(0, Math.cos(a)) * g.lift]; };
    pose.legs = [leg(0), leg(0.5), leg(0.5), leg(0)];
    pose.all = [0, -g.bob * Math.cos(2 * TAU * ph)];
    const a2 = TAU * ph + 1;
    pose.off.tail = [-0.4 - (run ? 1.2 : 0) + 0.5 * Math.cos(a2), (run ? -0.8 : 0) + 0.6 * Math.sin(a2)];
    pose.off.tail2 = [-0.4 - (run ? 1.2 : 0) - 0.5 * Math.cos(a2), (run ? -0.8 : 0) - 0.6 * Math.sin(a2)];
    pose.off.head = [run ? 0.5 : 0.1, (run ? 0.5 : 0) + 0.35 * Math.cos(2 * TAU * ph)];
    pose.off.flame = [run ? -0.6 : 0, Math.sin(2 * TAU * ph) * 0.9 - (run ? 0.9 : 0)];
    pose.off.float = [0, -1 + 1.2 * s]; pose.off.float2 = [0, -1 - 1.2 * s];
  } else if (kind === 'fly') {
    const amp = run ? 6.4 : 4;
    pose.shear = -amp * s; pose.all = [0, amp * 0.3 * s - (run ? 0.8 : 0)];
    pose.off.head = [run ? 0.4 : 0, -0.15 * amp * s]; pose.off.float = [0, -1 + s]; pose.off.float2 = [0, -1 - s];
  } else if (kind === 'swim') {
    pose.wave = run ? 2.6 : 1.7; pose.wph = ph; pose.all = [0, -0.6 * Math.sin(2 * TAU * ph)];
    pose.off.float = [0, -1 + 1.4 * s]; pose.off.float2 = [0, -1 - 1.4 * s]; pose.off.head = [0, 0.4 * c]; pose.off.tail = [0, 0];
  } else {
    const h = HOPS[mode][f], air = Math.max(0, -h);
    pose.all = [run ? 0.6 : 0.2, h];
    pose.off.tail = [-0.4 - air * 0.35, 0.3 * air]; pose.off.tail2 = [-0.2 - air * 0.25, 0.2 * air];
    pose.off.head = [air > 2 ? 0.4 : 0, air > 2 ? -0.3 : 0.2];
    pose.off.float = [0, -1 + s]; pose.off.float2 = [0, -1 - s]; pose.off.flame = [0, s];
  }
  return pose;
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cache = {};
// Zwraca { full, sil, eyes:[[x,y]...], eyeCol, w, h } (kanwy BW x BH).
export function beastArt(id, f = 0, v = 0, mode = 'idle') {
  const key = id + mode + f + '_' + v; if (cache[key]) return cache[key];
  const base = BEASTS[id], vr = VARIANTS[id] && VARIANTS[id][v], def = vr ? { ...base, ramps: { ...base.ramps, ...vr.ramps }, eye: vr.eye || base.eye } : base, pose = mode === 'idle' ? null : poseFor(id, mode, f), g = raster(def, f, pose, true), out = hex(def.out);
  const mk = () => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; return c; };
  const full = mk(), sil = mk(), fx = full.getContext('2d'), sx = sil.getContext('2d');
  const fi = fx.createImageData(BW, BH), si = sx.createImageData(BW, BH);
  const put = (im, i, c, a = 255) => { im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = a; };
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const i = y * BW + x, c = g[i];
    if (c) {
      put(fi, i, def.ramps[c.r][c.i]);
      const base = c.i >= 3 ? [46, 46, 84] : c.i === 2 ? [34, 34, 66] : [24, 24, 50];
      if (c.r === def.glow && c.i >= 2) { const a = def.ramps[c.r][c.i]; put(si, i, base.map((v, k) => Math.round(v * 0.55 + a[k] * 0.45))); } else put(si, i, base);
    } else {
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < BW && yy < BH && g[yy * BW + xx]; });
      if (nb) { put(fi, i, out); put(si, i, [12, 10, 28]); }
    }
  }
  // wewnętrzny obrys: pixel części leżącej z tyłu, przy którym zaczyna się część z przodu o innej rampie, dostaje najciemniejszy ton
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const c = g[y * BW + x]; if (!c || c.px) continue;
    const front = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; const n = xx >= 0 && yy >= 0 && xx < BW && yy < BH ? g[yy * BW + xx] : null; return n && !n.px && n.part > c.part && n.r !== c.r; });
    if (front) { const k = (y * BW + x) * 4, d = def.ramps[c.r][0]; fi.data[k] = d[0]; fi.data[k + 1] = d[1]; fi.data[k + 2] = d[2]; }
  }
  fx.putImageData(fi, 0, 0); sx.putImageData(si, 0, 0);
  return (cache[key] = { full, sil, eyes: def.eyes.map(([x, y]) => { const hd = pose ? [(pose.off.head || [0, 0])[0] + pose.all[0], (pose.off.head || [0, 0])[1] + pose.all[1]] : [0, def.parts.some((q) => q.o === 'head') ? OFF.head[f][1] : 0]; return [Math.round((x + (pose ? hd[0] : 0)) * SC) + GX, Math.round((y + hd[1]) * SC) + GY]; }), eyeSize: 2, eyeCol: def.eye, w: BW, h: BH });
}

// Trzy kolory podglądu wariantu (korpus, akcent, oczy) do próbników w kreatorze.
export function beastColors(id, v = 0) {
  const base = BEASTS[id], vr = VARIANTS[id] && VARIANTS[id][v], ramps = { ...base.ramps, ...(vr ? vr.ramps : {}) };
  const body = ramps.b || ramps.f, acc = ramps[base.glow], c = (a) => `rgb(${a[0]},${a[1]},${a[2]})`;
  return [c(body[2]), c(acc[2]), (vr && vr.eye) || base.eye];
}

// Styl walki wariantu: dwa żywioły (klucze elem.* w i18n).
export function beastStyle(id, v = 0) { const vr = VARIANTS[id] && VARIANTS[id][v]; return (vr && vr.elems) || []; }
