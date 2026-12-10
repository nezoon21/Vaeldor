// Żelazna szczęka (efekt chwytu wilka): stalowa paszcza z dwoma rzędami zębów zaciśnięta na tułowiu gracza.
// Rysowana pikselami (cache), światło z lewej-góry, rdzawe zacieki; close = 0..1 domykanie, flash = biały błysk przy uderzeniu.
const W = 21, H = 12, cache = new Map();
const C = { o: '#10101a', d: '#2c2e3c', m: '#555a6c', l: '#8e95aa', h: '#dfe6f2', r: '#7a3a22', R: '#a8582e' };

export function ironJaw(close = 1, flash = false) {
  const key = `${Math.round(close * 4)}${flash ? 'f' : ''}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const px = (x, y, k) => { g.fillStyle = flash ? '#ffffff' : C[k]; g.fillRect(x, y, 1, 1); };
  const gap = Math.round((1 - close) * 3);
  const band = (y0, up) => {                                           // pas stali z zębami (up = dolna szczęka, zęby w górę)
    for (let x = 1; x < W - 1; x++) {
      const edge = x === 1 || x === W - 2;
      for (let j = 0; j < 2; j++) { const y = y0 + j; px(x, y, edge ? 'o' : j === 0 ? (x < 8 ? 'l' : 'm') : 'd'); }
      px(x, up ? y0 + 2 : y0 - 1, 'o');
    }
    for (let x = 3; x < W - 3; x += 3) {                               // zęby: trójkąty o wysokości 3 px
      const dir = up ? -1 : 1, by = up ? y0 - 1 : y0 + 2;
      px(x, by, 'm'); px(x + 1, by, 'd'); px(x, by + dir, 'l'); px(x + 1, by + dir, 'm'); px(x, by + dir * 2, 'h'); px(x + 1, by + dir * 2, 'o');
      px(x - 1, by, 'o'); px(x + 2, by, 'o');
    }
  };
  band(1 + gap, false); band(H - 3 - gap, true);
  px(0, 4, 'o'); px(0, 5, 'd'); px(0, 6, 'd'); px(0, 7, 'o'); px(W - 1, 4, 'o'); px(W - 1, 5, 'd'); px(W - 1, 6, 'd'); px(W - 1, 7, 'o');   // zawias
  if (!flash) { px(6, 2 + gap, 'h'); px(13, H - 4 - gap, 'r'); px(14, H - 3 - gap, 'R'); px(5, 2 + gap, 'l'); }
  cache.set(key, c);
  return c;
}
