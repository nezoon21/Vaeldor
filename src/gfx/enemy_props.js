// Rekwizyty wrogów rysowane pikselami z map znaków: tarcza rozbójnika i łuk łucznika (+ strzała).
// Kolory: kontur ciemny, żelazna obręcz, drewno, jaśniejszy bos tarczy. Obrazy są cache'owane.
const PAL = {
  o: '#1a0e14', r: '#4a4a58', R: '#a8acbc', W: '#7a4e2a', w: '#4e3018', b: '#8a8a9a', B: '#e4e4ee', x: '#2a1a10',
  s: '#c8a060', S: '#e8d098', h: '#d8d8e4', f: '#a02a2a', t: '#d8d0b8', n: '#4a2c16', N: '#7a4a24', e: '#a8683a',
};
const SHIELD = {
  front: ['.ooooooo.', 'oRRRRRRRo', 'orWWwWWro', 'orWbBbWro', 'orwBBBwro', 'orWbBbWro', 'orWWwWWro', '.orWWWWro', '..orWWro.', '...orro..', '....oo...'],
  side: ['..oo.', '.oRRo', 'orWWo', 'orWWo', 'orbBo', 'orBBo', 'orbBo', 'orWWo', 'orWWo', '.orro', '..oo.'],
  back: ['.ooooooo.', 'oxwwNwwxo', 'oxwNwwNxo', 'oxNwwNwxo', 'oxwwNwwxo', 'oxwNwwNxo', 'oxNwwNwxo', '.oxwwNxo.', '..oxwxo..', '...ooo...'],
};
const BOW = {
  side: ['..oo', '.onN', 'onNo', 'onNo', 'oNn.', 'oNn.', 'oNn.', 'oNn.', 'oNn.', 'oNn.', 'onNo', 'onNo', '.onN', '..oo'],
  front: ['.ooo', 'onNo', 'onNo', 'oNn.', 'oNn.', 'oNn.', 'oNn.', 'oNn.', 'onNo', 'onNo', '.ooo'],
};
const cache = new Map();

function paint(rows, flip = false, tint = null) {
  const w = rows[0].length, h = rows.length, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || !PAL[ch]) return;
    g.fillStyle = tint || PAL[ch];
    g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
  }));
  return c;
}

// Tarcza w czterech kierunkach; opuszczona = niżej i przygaszona; flash = biały błysk po trafieniu / pęknięciu
export function shieldImg(face, lowered, flash) {
  const key = `s${face}${lowered ? 1 : 0}${flash ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const rows = face === 'up' ? SHIELD.back : face === 'down' ? SHIELD.front : SHIELD.side;
  let c = paint(rows, face === 'left', flash ? '#ffffff' : null);
  if (lowered && !flash) {                                                   // przygaszona i przechylona
    const d = document.createElement('canvas'); d.width = c.width + 4; d.height = c.height;
    const g = d.getContext('2d'); g.translate(d.width / 2, c.height / 2); g.rotate(face === 'left' ? -0.5 : 0.5); g.globalAlpha = 0.85; g.drawImage(c, -c.width / 2, -c.height / 2);
    c = d;
  }
  cache.set(key, c);
  return c;
}

// Łuk; drawn 0..1 = stopień naciągu (cięciwa i strzała)
export function bowImg(face, drawn) {
  const step = Math.round(drawn * 3), key = `b${face}${step}`;
  if (cache.has(key)) return cache.get(key);
  const rows = face === 'up' || face === 'down' ? BOW.front : BOW.side;
  const base = paint(rows, face === 'left');
  const c = document.createElement('canvas'); c.width = base.width + 6; c.height = base.height + 1;
  const g = c.getContext('2d'), left = face === 'left';
  g.drawImage(base, left ? 6 : 0, 0);
  g.fillStyle = '#d8d0b8';                                                    // cięciwa: prosta, przy naciągu odciągnięta w stronę ciała
  const sx = left ? 6 + 0 : base.width - 1, pull = step * (left ? 1 : -1);
  for (let y = 1; y < base.height - 1; y++) g.fillRect(sx + (step ? pull * (1 - Math.abs(y - base.height / 2) / (base.height / 2)) * 1.5 : 0), y, 1, 1);
  if (step >= 2) { g.fillStyle = PAL.s; g.fillRect(left ? 1 : 2, Math.floor(base.height / 2), 5, 1); g.fillStyle = PAL.h; g.fillRect(left ? 0 : 7, Math.floor(base.height / 2), 1, 1); }
  cache.set(key, c);
  return c;
}

// Strzała w locie (kierunek jednostkowy ux,uy): drzewce, grot i lotki, rysowana pikselami
export function arrowImg(ux, uy) {
  const a = Math.round(Math.atan2(uy, ux) / (Math.PI / 8)), key = `a${a}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d'), th = a * Math.PI / 8, cx = 8, cy = 8;
  for (let i = -5; i <= 5; i++) {
    const x = Math.round(cx + Math.cos(th) * i), y = Math.round(cy + Math.sin(th) * i);
    g.fillStyle = i >= 4 ? PAL.h : i <= -4 ? PAL.f : PAL.s; g.fillRect(x, y, 1, 1);
  }
  const tx = Math.round(cx + Math.cos(th) * 5), ty = Math.round(cy + Math.sin(th) * 5);
  g.fillStyle = PAL.B; g.fillRect(tx, ty, 1, 1);
  cache.set(key, c);
  return c;
}
