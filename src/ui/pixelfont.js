// Pikselowe wersaliki 5x7 z polskimi znakami (tytuły i nazwy w Sieci Zasłony). Wiersze glifu w base32.
const G = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih',
  L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4',
  W: 'hhhllla', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'u11e11u', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe',
  7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '.': '00000cc', ',': '0000448', ':': '0cc0cc0', '-': '000e000', '%': 'op248j3', '+': '044v440', '?': 'eh12404',
  '!': '4444404', "'": '4480000', 'Ł': 'ggkoggv', '·': '0004000', ' ': '0000000',
};
const ACUTE = [[3, -2], [2, -1]], DOT = [[2, -2]], TAIL = [[3, 7], [4, 8]];
const MARKS = { 'Ą': ['A', TAIL], 'Ć': ['C', ACUTE], 'Ę': ['E', TAIL], 'Ń': ['N', ACUTE], 'Ó': ['O', ACUTE], 'Ś': ['S', ACUTE], 'Ź': ['Z', ACUTE], 'Ż': ['Z', DOT] };

const cache = new Map();
// Zwraca płótno 1:1 (skaluj bez wygładzania). top/bottom = dwa odcienie liter, wokół ciemny obrys.
export function pixelText(text, top = '#fff3c8', bottom = '#e0a838', outline = '#14090c') {
  const key = `${text}|${top}|${bottom}`;
  if (cache.has(key)) return cache.get(key);
  const chars = [...String(text).toUpperCase()], px = new Set();
  chars.forEach((ch, i) => {
    const [base, mark] = MARKS[ch] || [ch, []], rows = G[base] || G['?'];
    [...rows].forEach((r, y) => { const v = parseInt(r, 32); for (let x = 0; x < 5; x++) if (v & (16 >> x)) px.add(`${i * 6 + x},${y}`); });
    for (const [x, y] of mark) px.add(`${i * 6 + x},${y}`);
  });
  const cv = document.createElement('canvas'); cv.width = chars.length * 6 + 2; cv.height = 13;
  const g = cv.getContext('2d'), pts = [...px].map((p) => p.split(',').map(Number));
  g.fillStyle = outline;
  for (const [x, y] of pts) { g.fillRect(x, y + 2, 3, 3); g.fillRect(x + 1, y + 3, 3, 3); }
  for (const [x, y] of pts) { g.fillStyle = y < 3 ? top : bottom; g.fillRect(x + 1, y + 3, 1, 1); }
  cache.set(key, cv);
  return cv;
}
// Dzieli nazwę na wiersze do ~n znaków
export function wrap(text, n) {
  const out = [''];
  for (const w of String(text).split(' ')) {
    const last = out[out.length - 1];
    if (last && (last + ' ' + w).length > n) out.push(w); else out[out.length - 1] = last ? `${last} ${w}` : w;
  }
  return out;
}
