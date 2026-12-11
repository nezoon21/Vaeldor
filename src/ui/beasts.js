// Bestie towarzysze z prologu (kreator, zakładka Więź): sześć mitycznych bestii rysowanych z brył w siatce 32x26, twarzą w prawo.
// Każda część ma rampę 4 tonów; światło pada z lewej-góry, cieniowanie warstwowe (ostre pasma, bez gradientów), obrys ciemny.
// Dwa tryby: sylweta (we mgle) i pełny kolor. Oczy świecą osobno (EYES), żeby bestia patrzyła na gracza także w mgle.
export const BW = 54, BH = 42;                   // siatka z miejscem na rogi, aureole, skrzydła i dodatkowe ogony
const GX = 9, GY = 12;                           // przesunięcie rysunku bazowego (32x26) w siatce
const R = (a) => a.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const E = (cx, cy, rx, ry, r, o) => ({ k: 'e', cx, cy, rx, ry, r, ...o });
const P = (pts, r, o) => ({ k: 'p', pts, r, ...o });
const X = (x, y, r, i = 2, o) => ({ k: 'x', x, y, r, i, o });   // pojedynczy piksel w rampie
const ring = (cx, cy, rx, ry, r, n, i = 2, from = 0, to = 6.283) => Array.from({ length: n }, (_, k) => { const a = from + (to - from) * k / n; return X(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), r, i); });
const ribbon = (x0, y0, n, r) => Array.from({ length: n }, (_, k) => { const x = Math.round(x0 + k * 1.1), y = Math.round(y0 - k * 0.7 + Math.sin(k * 0.8) * 2.2); return [X(x, y, r, k % 3 ? 2 : 3), X(x, y + 1, r, 1)]; }).flat();

export const BEASTS = {
  predator: {   // Iskrowilk: smukły wilk o stalowej sierści, na grzbiecie żar iskier
    eye: '#ff9a2a', eyes: [[26, 10], [27, 10]], out: '#161420',
    glow: 'a',
    ramps: { b: R(['#262c3c', '#414c64', '#66789a', '#9fb2d0']), l: R(['#403f52', '#747a90', '#a6aebf', '#dde2ec']), a: R(['#8a2c0c', '#e0701a', '#ffb43a', '#fff2a8']) },
    parts: [
      P([[9, 12], [6, 2], [11, 8], [13, 12]], 'a', { glow: 1, o: 'flame' }), P([[12, 11], [11, -3], [16, 6], [18, 11]], 'a', { glow: 1, o: 'flame' }), P([[16, 10], [18, -7], [22, 4], [23, 10]], 'a', { glow: 1, o: 'flame' }),
      P([[19, 9], [16, -10], [23, 1], [24, 8]], 'a', { glow: 1, o: 'flame' }),
      P([[12, 18], [15, 18], [15, 25], [12, 25]], 'b', { far: 1 }), P([[16, 18], [19, 18], [19, 25], [16, 25]], 'b', { far: 1 }),
      P([[8, 15], [4, 9], [1, 7], [0, 10], [3, 14], [9, 19]], 'b', { o: 'tail' }), E(1.6, 9, 1.5, 1.8, 'a', { o: 'tail' }),
      E(14, 15.5, 8.5, 5, 'b'), E(14, 19, 6, 2, 'l'),
      P([[7, 18], [11, 18], [11, 25], [7, 25]], 'b'), P([[19, 18], [23, 18], [23, 25], [19, 25]], 'b'),
      P([[7, 24], [12, 24], [12, 25], [7, 25]], 'l'), P([[19, 24], [24, 24], [24, 25], [19, 25]], 'l'),
      E(21, 14.5, 4.5, 4.6, 'b'), E(22.5, 17, 2, 2.6, 'l', { o: 'head' }),
      E(24.5, 10, 5.2, 4.3, 'b', { o: 'head' }), E(28.8, 12.2, 3.4, 2.1, 'l', { o: 'head' }), E(28.4, 13.8, 2.6, 1, 'l', { o: 'head' }),
      P([[20, 8], [21, 1], [25, 6]], 'b', { o: 'head' }), P([[24, 6], [27, 0], [29, 7]], 'b', { o: 'head' }), P([[21.5, 7], [21.8, 3.6], [23.6, 6.2]], 'l', { o: 'head' }),
      X(31, 11, 'b', 0), X(10, 10, 'a', 2), X(13, 9, 'a', 3), X(16, 10, 'a', 2), X(19, 11, 'a', 1), X(21, 22, 'a', 1),
      P([[24, 6], [24.4, -6], [27, 2]], 'a', { glow: 1, o: 'flame' }), P([[22, 7], [19, -3], [23, 4]], 'a', { glow: 1, o: 'flame' }),
      X(12, 15, 'a', 3), X(13, 16, 'a', 2), X(14, 15, 'a', 3), X(15, 16, 'a', 3), X(16, 17, 'a', 2), X(17, 16, 'a', 3), X(9, 17, 'a', 2), X(10, 18, 'a', 3),
      X(4, 5, 'a', 3, 'float'), X(26, -9, 'a', 3, 'float2'), X(30, -3, 'a', 2, 'float'), X(1, 12, 'a', 3, 'float2'), X(15, -12, 'a', 2, 'float'), X(21, -11, 'a', 3, 'float2'), X(8, -4, 'a', 2, 'float2'),
    ],
  },
  guardian: {   // Kamienny Niedźwiadek: przysadzisty, z płytami skały na grzbiecie
    eye: '#d8c060', eyes: [[27, 11], [28, 11]], out: '#1a1612',
    glow: 'a',
    ramps: { f: R(['#3c2c1e', '#6a4c30', '#9a7448', '#c8a272']), s: R(['#2e2a28', '#54504a', '#807a70', '#aaa292']), a: R(['#22402a', '#3e7436', '#6ca844', '#aadc6c']), l: R(['#5a4430', '#8a6c48', '#b89468', '#e2c898']) },
    parts: [
      E(9.5, 8.4, 2.4, 1.1, 'a'), E(19.4, 8, 2.2, 1, 'a'),
      P([[11, 18], [14, 18], [14, 25], [11, 25]], 'f', { far: 1 }), P([[15, 18], [18, 18], [18, 25], [15, 25]], 'f', { far: 1 }),
      E(14, 14.5, 8.4, 6.8, 'f', { o: 'body' }), E(14, 19.4, 5.5, 1.8, 'l'),
      E(10, 9.6, 3, 2, 's', { o: 'body' }), E(14.5, 8.4, 3.2, 2.2, 's', { o: 'body' }), E(18.6, 9.4, 2.8, 2, 's', { o: 'body' }), X(9, 9, 'a', 2), X(14, 7, 'a', 3), X(15, 8, 'a', 1), X(19, 9, 'a', 2),
      P([[5, 17], [10, 17], [10, 25], [5, 25]], 'f'), P([[18, 17], [23, 17], [23, 25], [18, 25]], 'f'),
      P([[5, 24], [10, 24], [10, 25], [5, 25]], 'l'), P([[18, 24], [23, 24], [23, 25], [18, 25]], 'l'), X(6, 25, 's', 3), X(8, 25, 's', 3), X(19, 25, 's', 3), X(21, 25, 's', 3),
      E(21, 12.5, 3.6, 4, 'f'),
      E(25.8, 11.5, 4.6, 4.2, 'f', { o: 'head' }), E(22.8, 7, 1.9, 1.9, 'f', { o: 'head' }), E(28.6, 7.3, 1.9, 1.9, 'f', { o: 'head' }), X(22, 7, 'l', 2), X(28, 7, 'l', 2),
      E(29.8, 13.2, 2.8, 2, 'l', { o: 'head' }), X(31, 12, 's', 0), E(25.4, 8, 3, 1.2, 's', { o: 'head' }), X(24, 8, 'a', 2),
      P([[22.4, 7], [21.4, -1], [25, 6]], 's', { o: 'head' }), P([[25.6, 6], [26, -4], [29, 6]], 's', { o: 'head' }), P([[28.6, 7], [31, 0], [31.6, 8]], 's', { o: 'head' }),
      X(21.5, 0, 'a', 3, 'head'), X(26, -3, 'a', 3, 'head'), X(31, 1, 'a', 3, 'head'),
      P([[9, -2], [11, -6], [13, -2], [11, 2]], 's', { o: 'float' }), X(11, -2, 'a', 3, 'float'), P([[17, -9], [19, -13], [21, -9], [19, -5]], 's', { o: 'float2' }), X(19, -9, 'a', 3, 'float2'), P([[1, 3], [3, -1], [5, 3], [3, 7]], 's', { o: 'float' }), X(3, 3, 'a', 3, 'float'),
      X(11, 14, 'a', 3), X(12, 14, 'a', 2), X(12, 15, 'a', 3), X(12, 16, 'a', 2), X(14, 15, 'a', 3), X(15, 15, 'a', 2), X(10, 16, 'a', 2), X(16, 17, 'a', 3), X(8, 19, 'a', 2), X(18, 19, 'a', 2),
    ],
  },
  scout: {   // Mgłosowa: sowa z mgły, wielkie oczy
    eye: '#7af0ff', eyes: [[13, 9], [14, 9], [19, 9], [20, 9]], out: '#141828',
    glow: 'a',
    ramps: { b: R(['#262e4a', '#44567c', '#7890b8', '#b4c8e8']), f: R(['#56668a', '#98a8c8', '#cddaf0', '#f2f8ff']), a: R(['#7a5a1c', '#c09a2c', '#eecc58', '#fff0a8']), w: R(['#1e2640', '#344466', '#566a94', '#8aa0c8']) },
    parts: [
      P([[10, 12], [3, 17], [-3, 16], [-8, 11], [-9, 3], [-6, -6], [-1, -1], [4, 3], [9, 7]], 'w', { o: 'wing' }), P([[9, 11], [3, 14], [-2, 12], [-5, 7], [-5, 1], [-2, 3], [3, 6]], 'b', { o: 'wing' }),
      P([[23, 12], [30, 17], [36, 16], [41, 11], [42, 3], [39, -6], [34, -1], [29, 3], [24, 7]], 'w', { o: 'wing' }), P([[24, 11], [30, 14], [35, 12], [38, 7], [38, 1], [35, 3], [30, 6]], 'b', { o: 'wing' }),
      X(-4, 4, 'f', 3, 'wing'), X(-1, 9, 'f', 3, 'wing'), X(-6, -1, 'f', 3, 'wing'), X(1, 12, 'f', 2, 'wing'), X(37, 4, 'f', 3, 'wing'), X(34, 9, 'f', 3, 'wing'), X(39, -1, 'f', 3, 'wing'), X(32, 12, 'f', 2, 'wing'), X(-2, 2, 'f', 2, 'wing'), X(35, 1, 'f', 2, 'wing'),
      P([[6, 12], [9, 11], [10, 22], [7, 24]], 'w'), P([[26, 12], [23, 11], [22, 22], [25, 24]], 'w'),
      E(16.5, 16, 7, 8.6, 'b'), E(16.5, 18.4, 3.8, 5.2, 'f'),
      E(9.4, 17, 3.2, 6, 'w'), E(23.6, 17, 3.2, 6, 'w'),
      E(16.5, 9, 8.2, 6.2, 'b'),
      P([[9, 7], [8, 0], [13, 5]], 'b'), P([[20, 5], [25, 0], [24, 7]], 'b'),
      E(13, 9, 3.4, 3.2, 'f'), E(20, 9, 3.4, 3.2, 'f'), P([[15.4, 10], [17.6, 10], [16.5, 13.6]], 'a'),
      X(13, 24, 'a', 1), X(14, 24, 'a', 1), X(19, 24, 'a', 1), X(20, 24, 'a', 1), X(12, 25, 'w', 1), X(21, 25, 'w', 1),
      ...ring(16.5, -5, 8, 2.4, 'a', 26, 3), X(16, 4, 'a', 3), X(17, 4, 'a', 3), X(16, 5, 'a', 2),
      X(-3, -8, 'f', 3, 'float'), X(12, -12, 'f', 3, 'float2'), X(24, -11, 'f', 3, 'float'), X(40, -7, 'f', 3, 'float2'), X(16, -10, 'a', 3, 'float'),
    ],
  },
  trickster: {   // Mglisty Lis: liliowy lis z puszystym ogonem o jasnej końcówce
    eye: '#ffd24a', eyes: [[25, 10], [26, 10]], out: '#1a1226',
    glow: 'a',
    ramps: { b: R(['#2c1c3c', '#5a3a6c', '#8c62a0', '#c098d0']), l: R(['#58406c', '#9478a8', '#c8b4d8', '#f2eaf8']), d: R(['#14101c', '#241c34', '#38304c', '#52486c']), a: R(['#1c3a8a', '#3a70e0', '#80b8ff', '#e8f4ff']) },
    parts: [
      P([[10, 17], [1, 17], [-6, 13], [-7, 7], [-2, 10], [3, 12], [9, 13]], 'b', { far: 1, o: 'tail2' }), P([[-7, 7], [-2, 10], [-3, 12], [-7.8, 10]], 'l', { o: 'tail2' }),
      P([[10, 15], [3, 10], [-2, 3], [-2, -3], [3, 1], [8, 7], [10, 12]], 'b', { far: 1, o: 'tail' }), P([[-2, -3], [3, 1], [1.5, 2.4], [-3, -0.6]], 'l', { o: 'tail' }),
      P([[10, 14], [6, 6], [5, -3], [9, -8], [11, -1], [11, 8]], 'b', { far: 1, o: 'tail2' }), P([[5, -3], [9, -8], [10, -5], [6, -1]], 'l', { o: 'tail2' }),
      P([[11, 14], [11, 5], [15, -3], [18, -6], [17, 0], [14, 9]], 'b', { far: 1, o: 'tail' }), P([[15, -3], [18, -6], [17.4, -3.4], [15.4, -1.6]], 'l', { o: 'tail' }),
      P([[12, 19], [14.5, 19], [14.5, 25], [12, 25]], 'd', { far: 1 }), P([[17, 19], [19.5, 19], [19.5, 25], [17, 25]], 'd', { far: 1 }),
      P([[10, 18], [4, 17], [1, 12], [2, 6], [6, 3], [9, 5], [7, 9], [9, 13]], 'b', { o: 'tail' }), P([[2, 6], [6, 3], [9, 5], [7, 7.4], [3, 9]], 'l', { o: 'tail' }),
      E(15, 17.5, 6.6, 3.6, 'b'), E(19.8, 17, 2.4, 3, 'l'),
      P([[9, 19], [11.5, 19], [11.5, 25], [9, 25]], 'd'), P([[19.5, 19], [22, 19], [22, 25], [19.5, 25]], 'd'),
      E(20.8, 14, 3, 4, 'b'), E(24, 10.5, 4.4, 3.8, 'b', { o: 'head' }), E(28.3, 12.2, 3.4, 1.7, 'l', { o: 'head' }), X(31, 11, 'd', 1),
      P([[20, 8], [20.4, 0], [24, 6]], 'b', { o: 'head' }), P([[24, 6], [27.4, 0], [28.6, 8]], 'b', { o: 'head' }), P([[21.2, 6.6], [21.4, 2.8], [23, 5.8]], 'd', { o: 'head' }), P([[25.5, 5.4], [27.2, 2.6], [27.7, 6.8]], 'd', { o: 'head' }),
      P([[22, 12], [25.6, 14.6], [21.4, 14.8]], 'l', { o: 'head' }),
      E(-6.5, 5, 1.7, 1.7, 'a', { o: 'float' }), E(-3, -6, 1.6, 1.6, 'a', { o: 'float2' }), E(10, -11, 1.7, 1.7, 'a', { o: 'float' }), E(19, -9, 1.5, 1.5, 'a', { o: 'float2' }), E(-9, 14, 1.3, 1.3, 'a', { o: 'float' }),
      X(24, 5, 'a', 3, 'head'), X(25, 4, 'a', 3, 'head'), X(25, 5, 'a', 2, 'head'), X(26, 5, 'a', 3, 'head'),
      X(28, -5, 'a', 3, 'float2'), X(33, 2, 'a', 3, 'float'), X(-10, 8, 'a', 2, 'float2'),
    ],
  },
  healer: {   // Źródlana Wydra: długa, ciepłobrązowa z wodnym odcieniem, nad łapami unosi się kropla
    eye: '#7ad8f0', eyes: [[27, 11]], out: '#10202a',
    glow: 'a',
    ramps: { b: R(['#243238', '#3c5a60', '#5e8c90', '#8cc0b8']), l: R(['#58665c', '#92a088', '#c4cca8', '#ecf0d4']), a: R(['#14507a', '#3496c0', '#78d0e8', '#dcf8ff']) },
    parts: [
      ...ring(15, 14, 22, 14, 'a', 34, 1), ...ribbon(0, 14, 20, 'a'),
      P([[14, 20], [17, 20], [17, 25], [14, 25]], 'b', { far: 1 }), P([[20, 20], [23, 20], [23, 25], [20, 25]], 'b', { far: 1 }),
      P([[9, 16], [1, 20], [0, 24], [4, 24], [11, 21]], 'b', { o: 'tail' }),
      E(14.5, 17.4, 10.5, 4.4, 'b'), E(14.5, 20.2, 8, 1.8, 'l'),
      P([[9, 20], [12, 20], [12, 25], [9, 25]], 'b'), P([[22, 19], [26, 19], [26, 25], [22, 25]], 'b'),
      E(23.5, 14.8, 4, 4.4, 'b'), E(26, 11.4, 4.9, 4.5, 'b', { o: 'head' }), E(29.6, 13.4, 3, 2.2, 'l', { o: 'head' }), X(31, 12, 'b', 0), X(30, 13, 'l', 0),
      E(22.6, 8, 1.6, 1.6, 'b'), E(28.2, 8.2, 1.4, 1.4, 'b'),
      E(26, 15.6, 2.6, 2, 'l'),
      X(28, 4, 'a', 3), X(28, 5, 'a', 2), X(27, 5, 'a', 2), X(29, 5, 'a', 2), X(28, 6, 'a', 1), X(6, 9, 'a', 2), X(6, 10, 'a', 1), X(12, 6, 'a', 3),
      P([[24, 7], [22, 1], [18, -4], [20, -4.6], [24, -0.6], [24.6, -6.6], [26.4, -6], [26, 1], [26.4, 7]], 'a', { glow: 1, o: 'head' }), P([[28.6, 7], [29.6, 0], [33, -4], [34.6, -3], [31, 1], [32.4, -5.6], [34, -6.4], [32, 1], [30.4, 7]], 'a', { glow: 1, o: 'head' }),
      X(8, 16, 'a', 3), X(9, 17, 'a', 2), X(11, 16, 'a', 3), X(13, 17, 'a', 2), X(15, 16, 'a', 3), X(17, 17, 'a', 2), X(19, 16, 'a', 3),
      X(28, 4, 'a', 3, 'float'), X(28, 5, 'a', 2, 'float'), X(6, 6, 'a', 2, 'float2'), X(34, -9, 'a', 3, 'float'), X(10, -8, 'a', 3, 'float2'), X(36, 8, 'a', 2, 'float2'),
    ],
  },
  seeker: {   // Kryształowa Wiewiórka: siedząca, wielki zakręcony ogon, w łapkach kryształ
    eye: '#ff9ae8', eyes: [[21, 9], [22, 9]], out: '#1c1024',
    glow: 'c',
    ramps: { b: R(['#3a2236', '#6a3c4a', '#a0645c', '#d4a07c']), l: R(['#6a4a48', '#a47e68', '#d4b496', '#f4e4c8']), c: R(['#4a2a86', '#8458d0', '#c496f8', '#f6e4ff']) },
    parts: [
      P([[9, 14], [2, 9], [-3, 2], [-1, -4], [5, 5], [7, 9]], 'c', { glow: 1, o: 'tail2' }), P([[8, 12], [3, 3], [4, -6], [10, 2], [11, 9]], 'c', { glow: 1, o: 'tail' }),
      P([[10, 10], [12, -1], [17, -9], [18, 3], [13, 10]], 'c', { glow: 1, o: 'tail2' }), P([[7, 17], [-1, 20], [-8, 18], [-2, 14], [5, 14]], 'c', { glow: 1, o: 'tail' }),
      P([[11, 22], [4, 20], [1, 13], [3, 5], [8, 1], [12, 4], [10, 8], [9, 14], [11, 18]], 'b', { o: 'tail' }), P([[5, 4], [8, 1.6], [10, 4.4], [7, 6]], 'l', { o: 'tail' }), E(4.4, 14, 1.2, 4.6, 'l', { o: 'tail' }),
      E(15.5, 17.5, 5.2, 6.5, 'b'), E(17.6, 18.6, 3, 4.8, 'l'),
      P([[11, 23], [18.5, 23], [19, 25.6], [10, 25.6]], 'b'), P([[10, 25], [15, 25], [15, 25.6], [10, 25.6]], 'l'),
      E(19.5, 9.8, 4.4, 3.9, 'b', { o: 'head' }), E(23.6, 11.6, 2.2, 1.6, 'l', { o: 'head' }), X(25, 10, 'b', 0), E(20, 12.4, 2.4, 1.2, 'l', { o: 'head' }),
      P([[16.2, 7.6], [16.4, 1.4], [20, 5.8]], 'b', { o: 'head' }), P([[19.4, 5.6], [22.6, 1], [23.4, 8]], 'b', { o: 'head' }), X(16, 0, 'b', 3), X(22, 0, 'b', 3), X(17, 4, 'l', 2),
      E(21.6, 16.8, 2.2, 2, 'b'), P([[22, 18], [24.6, 13.6], [27.2, 18], [24.6, 23.4]], 'c'), X(24, 16, 'c', 3),
      X(3, 6, 'c', 2), X(2, 7, 'c', 3), X(3, 8, 'c', 1), X(1, 14, 'c', 2), X(1, 15, 'c', 3), X(2, 15, 'c', 1),
      P([[19.6, 5.4], [20.8, -8], [22.4, 5.4]], 'c', { glow: 1, o: 'head' }), P([[18, 6], [15, -3], [19.6, 4]], 'c', { glow: 1, o: 'head' }), P([[23, 6], [26, -2], [22.6, 4]], 'c', { glow: 1, o: 'head' }),
      P([[28, 0], [30, -4], [32, 0], [30, 5]], 'c', { glow: 1, o: 'float' }), P([[-3, -5], [-1, -9], [1, -5], [-1, -1]], 'c', { glow: 1, o: 'float2' }), P([[25, -9], [27, -13], [29, -9], [27, -5]], 'c', { glow: 1, o: 'float2' }), P([[34, 12], [35.6, 9], [37.2, 12], [35.6, 16]], 'c', { glow: 1, o: 'float' }),
      X(14, 17, 'c', 3), X(15, 18, 'c', 2), X(16, 19, 'c', 3), X(12, 20, 'c', 2), X(18, 21, 'c', 3),
    ],
  },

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
function raster(def, f = 0) {
  const g = new Array(BW * BH).fill(null);
  def.parts.forEach((p, pi) => {
    let cx, cy, hw, hh, hit; const [ox, oy] = p.o ? OFF[p.o][f] : [0, 0];
    if (p.k === 'x') { const [qx, qy] = p.o ? OFF[p.o][f] : [0, 0], x = p.x + 1 + GX + qx, y = p.y + 1 + GY + qy; if (x >= 0 && x < BW && y >= 0 && y < BH) g[y * BW + x] = { r: p.r, i: p.i, part: pi, px: 1 }; return; }
    if (p.k === 'e') { cx = p.cx + 1 + GX + ox; cy = p.cy + 1 + GY + oy; hw = p.rx; hh = p.ry; hit = (x, y) => ((x - cx) / hw) ** 2 + ((y - cy) / hh) ** 2 <= 1; }
    else {
      const pts = p.pts.map(([x, y]) => [x + 1 + GX + ox, y + 1 + GY + oy]), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      cx = (Math.min(...xs) + Math.max(...xs)) / 2; cy = (Math.min(...ys) + Math.max(...ys)) / 2; hw = (Math.max(...xs) - Math.min(...xs)) / 2 || 1; hh = (Math.max(...ys) - Math.min(...ys)) / 2 || 1;
      hit = (x, y) => inPoly(pts, x, y);
    }
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      if (!hit(x + 0.5, y + 0.5)) continue;
      const u = (x + 0.5 - cx) / hw, v = (y + 0.5 - cy) / hh, r2 = Math.min(1, u * u + v * v);
      const s = -(0.55 * u + 0.85 * v) * 0.8 + 0.42 * (1 - r2) - 0.15;
      let i = s > 0.5 ? 3 : s > 0.08 ? 2 : s > -0.4 ? 1 : 0;
      if (p.far) i = Math.max(0, i - 1);
      if (p.glow) { const v2 = (y + 0.5 - cy) / hh; i = v2 < -0.4 ? 3 : v2 < 0.25 ? 2 : 1; }
      g[y * BW + x] = { r: p.r, i, part: pi };
    }
  });
  return g;
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cache = {};
// Zwraca { full, sil, eyes:[[x,y]...], eyeCol, w, h } (kanwy BW x BH).
export function beastArt(id, f = 0) {
  const key = id + f; if (cache[key]) return cache[key];
  const def = BEASTS[id], g = raster(def, f), out = hex(def.out);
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
  return (cache[key] = { full, sil, eyes: def.eyes.map(([x, y]) => [x + 1 + GX, y + 1 + GY + (def.parts.some((q) => q.o === 'head') ? OFF.head[f][1] : 0)]), eyeCol: def.eye, w: BW, h: BH });
}
