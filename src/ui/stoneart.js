// Grafiki kamieni (20x20): każdy ma własną bryłę i motyw, który pokazuje, co robi (płomień, śnieżynka, piorun, motyl, kwiat, pióro).
// Bryła jest cieniowana z wzoru (światło z lewej góry), motyw to mały rysunek z obrysem.
const N = 20;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, m) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * m)).join(',')})`; };

// bryły: czy piksel (x, y) w [-1, 1] należy do kamienia
const SHAPE = {
  drop: (x, y) => (y > -0.05 ? x * x + (y - 0.05) ** 2 <= 0.86 : Math.abs(x) <= 0.93 * Math.pow(Math.max(0, (y + 1) / 0.95), 0.75)),
  hexagon: (x, y) => Math.abs(x) <= 0.86 && Math.abs(y) <= 0.98 - Math.abs(x) * 0.5,
  orb: (x, y) => x * x + y * y <= 0.92,
  oval: (x, y) => (x / 0.99) ** 2 + (y / 0.86) ** 2 <= 1,
  blossom: (x, y) => Math.hypot(x, y) <= 0.84 + 0.13 * Math.cos(5 * (Math.atan2(x, -y))),
  shard: (x, y) => y >= -1 && y <= 1 && x >= -0.82 + Math.max(0, -y - 0.45) * 1.5 + Math.max(0, y - 0.7) * 1.2 && x <= 0.82 - Math.max(0, -y - 0.15) * 0.7 - Math.max(0, y - 0.5) * 1.1,
};
const STONES = {
  ember_shard: { shape: 'drop', base: ['#ffb14a', '#d8401e', '#5a0e14'], pal: { a: '#fff6c0', b: '#ffc23a', c: '#ff6a1a' },
    art: ['.....a.....', '.....a.....', '....ab.....', '....abb.a..', '..a.abba...', '..abbbbbb..', '.cbbaabbbc.', '.cbaaaabbc.', '.cbaaaabc..', '..cbaabc...', '...cccc....'] },
  frost_shard: { shape: 'hexagon', base: ['#bfeeff', '#3f8fd8', '#10285a'], pal: { a: '#ffffff', b: '#cdeeff' },
    art: ['.....a.....', '...b.a.b...', '.b..bab..b.', '..b..a..b..', '.bbb.a.bbb.', 'aaaaaaaaaaa', '.bbb.a.bbb.', '..b..a..b..', '.b..bab..b.', '...b.a.b...', '.....a.....'] },
  storm_shard: { shape: 'orb', base: ['#a48cff', '#46309a', '#140c34'], pal: { a: '#fffbe0', b: '#ffd83a' },
    art: ['......bbbb.', '.....baab..', '....baab...', '...baab....', '..baaabbbb.', '.bbbbaaab..', '....baab...', '...baab....', '...bab.....', '..bab......', '..bb.......'] },
  butterfly_stone: { shape: 'oval', base: ['#ffe2a0', '#c98a2a', '#5a3210'], pal: { a: '#c99aff', b: '#7a48d8', w: '#fff0ff', k: '#24102e' },
    art: ['...k...k...', 'aaa.k.k.aaa', 'awaa.k.aawa', 'aaaabkbaaaa', '.aabbkbbaa.', '..aabkbaa..', '...bbkbb...', '..abakaba..', '.aaab.baaa.', '.awa...awa.', '..a.....a..'] },
  sakura_stone: { shape: 'blossom', base: ['#ffd0e2', '#d8588c', '#6a1840'], pal: { a: '#ffffff', b: '#ffc4da', c: '#ffd23a', d: '#e0789f' },
    art: ['....aaa....', '....aab....', '.aa.abb.aa.', 'aabbdbdbbaa', 'abbbdcdbbba', '.bb.ccc.bb.', '....dcd....', '...abdba...', '..aab.baa..', '..abb.bba..', '...b...b...'] },
  raven_stone: { shape: 'orb', base: ['#7a64c0', '#35265e', '#100a1e'], pal: { a: '#d8ccff', b: '#8f7ad0', q: '#ffffff' },
    art: ['.........aa..', '.......aaaqa.', '......aaaqbb.', '....aaaaqbbb.', '.....aaqbbb..', '...aaaqbb.b..', '..aaaaqbbb...', '....aqbbb....', '..aaqbb......', '...q.b.......', '..q..........', '.q...........'] },
  maple_stone: { shape: 'drop', base: ['#d8a060', '#8a4a20', '#2e160c'], pal: { a: '#f0b050', b: '#d06a28', c: '#8a3016' },
    art: ['.....a.....', '.....a.....', '.a..aab..a.', '.aa.abb.bb.', '..aaabbbb..', 'aaaaacbbbbb', '.aaacbcbbb.', '...acbcb...', '..a..c..b..', '.....c.....', '.....c.....'] },
  firefly_stone: { shape: 'orb', base: ['#8aa070', '#31482e', '#0e180e'], pal: { a: '#fff4b0', b: '#e0b850', k: '#1c1a10' },
    art: ['.a.......b.', '...........', '....k.k....', '.b...k...a.', '....kkk....', '...akkka...', '..a.bab.a..', '....bab....', '.a..bbb....', '.....b...b.', '..b........'] },
  thorn_stone: { shape: 'oval', base: ['#b0b890', '#4e6038', '#172010'], pal: { a: '#9ab868', b: '#56762e', c: '#e8d4a8' },
    art: ['...c.....a.', '....aaa.ab.', '..aab.bbb..', '.ab....c...', '.ab.c......', '..abb......', '...cabb....', '......ab.c.', '.c.....ab..', '...aaabbb..', '..a.....c..'] },
  spark_stone: { shape: 'hexagon', base: ['#8a8690', '#48424e', '#17121a'], pal: { a: '#fff0b0', b: '#f09838', c: '#b8481c', k: '#c8c0c8', d: '#77707e' },
    art: ['..a.....b..', '...b..a....', '.c...aab..c', '....abbc...', '.....bc....', 'kkkkkkkkk..', '.kkkkkkkkk.', '...ddkkd...', '....ddd....', '...ddddd...', '..ddddddd..'] },
  ash_stone: { shape: 'orb', base: ['#c4beb8', '#66605e', '#201c1e'], pal: { a: '#f4f0ea', b: '#a8a29c', c: '#f09040', d: '#b04a20' },
    art: ['....a......', '.......b...', '..b..a.....', '......bb..a', '.a...b.....', '...........', '....ccc....', '..dcccccd..', '.bbdcdcdbb.', 'aabbbbbbbaa', '...........'] },
  hammer_stone: { shape: 'hexagon', base: ['#f0d890', '#a07830', '#33200c'], pal: { a: '#d8d4dc', b: '#8a8494', c: '#f8c850', d: '#7a4a24' },
    art: ['.aaaaaaaaa.', 'aaaaaaaaaab', 'aabcbcbcabb', 'aaacccccabb', 'abbcbcbcbbb', '.bbbbbbbbb.', '.....dd....', '.....dd....', '.....dd....', '....cddc...', '.....cc....'] },
  frost_gleam_stone: { shape: 'shard', base: ['#e8f8ff', '#6aa8cc', '#1c3858'], pal: { a: '#ffffff', b: '#c0e4f8', c: '#4a78a8' },
    art: ['....a....', '...abc...', '...abc...', '.a.abc.b.', 'abcabcabc', 'abcabcabc', '.ccabcbc.', '..cabcc..', '...abc...'] },
  moth_stone: { shape: 'oval', base: ['#9a94b8', '#403a60', '#110e20'], pal: { a: '#eeeaf8', b: '#b4aecc', k: '#3a3450' },
    art: ['...k...k...', '....k.k....', 'aa...k...aa', 'aaaa.k.aaaa', 'abaaakaaaba', '.aabbkbbaa.', '..aaakaaa..', '.abbbkbbba.', '.abab.baba.', '..aa...aa..'] },
  crown_stone: { shape: 'blossom', base: ['#8a84b0', '#332c56', '#0e0a1e'], pal: { a: '#fff4c8', b: '#d8bc70', c: '#8a7040' },
    art: ['.....a.....', '.a..aba..a.', '.b...b...b.', '.bb.bbb.bb.', '.bbbbabbbb.', '.bbabbbabb.', '.ccccccccc.', '.babababab.', '.ccccccccc.'] },
};


export const hasStoneArt = (id) => !!STONES[id];
const cache = {};
export function stoneArt(id) {
  if (cache[id]) return cache[id];
  const S = STONES[id], c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'), inside = (x, y) => x >= 0 && x < N && y >= 0 && y < N && SHAPE[S.shape]((x + 0.5 - 10) / 9.2, (y + 0.5 - 10) / 9.2);
  const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    if (edge) { put(x, y, '#140a14'); continue; }
    const rim = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
    const l = Math.max(0, Math.min(1, ((x - 10) + (y - 10)) / 18 + 0.5));      // 0 = światło, 1 = cień
    const step = Math.round(l * 6) / 6;                                          // schodkowe cieniowanie
    let col = step < 0.5 ? mix(S.base[0], S.base[1], step * 2) : mix(S.base[1], S.base[2], (step - 0.5) * 2);
    if (rim) col = x + y < 19 ? S.base[0] : S.base[2];
    put(x, y, col);
  }
  // motyw na środku, z ciemnym obrysem
  const art = S.art, ox = Math.round((N - art[0].length) / 2), oy = Math.round((N - art.length) / 2);
  const at = (i, j) => S.pal[(art[j] || '')[i]];
  for (let j = -1; j <= art.length; j++) for (let i = -1; i <= art[0].length; i++) {
    if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) && inside(ox + i, oy + j)) put(ox + i, oy + j, 'rgba(20,8,24,.75)');
  }
  art.forEach((row, j) => [...row].forEach((ch, i) => { if (S.pal[ch]) put(ox + i, oy + j, S.pal[ch]); }));
  put(5, 5, '#ffffff'); put(6, 4, '#ffffff'); put(4, 6, '#ffffff');       // błysk
  cache[id] = c;
  return c;
}
// kopia do wstawienia w DOM; css = bok w pikselach (najlepiej wielokrotność 20)
export function stoneCanvas(id, css) {
  const c = document.createElement('canvas');
  c.width = c.height = N; c.className = 'ico stone';
  c.getContext('2d').drawImage(stoneArt(id), 0, 0);
  c.style.width = c.style.height = `${css}px`;
  return c;
}
