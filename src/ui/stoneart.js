// Grafiki kamieni (24x24). Odłamki żywiołów: klejnoty z motywem. Wspomagające: „Oprawy krain” (wybór Anthony'ego 13.12),
// wszystkie w jednej siatce: ta sama wielkość, ten sam kaboszon, motyw i kropki mistrzostwa w tych samych miejscach.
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
};

const SIZE = 24;
// ---- „Oprawy krain”: kształt = kraina, metal = rzadkość. Półszerokości wierszy 1..22 (oprawa jest lustrzana, zawsze 22x22).
const SHAPES = {
  west: [5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 8, 8, 7, 5],          // Westerdale: tarcza
  elar: [1, 2, 3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 6, 2],             // Elarowie: liść
  durg: [7, 8, 9, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 9, 8, 7],      // Durgowie: kuty ośmiokąt
  north: [2, 4, 6, 8, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 9, 8, 6, 4],       // północ: sześciokąt
  veil: [4, 6, 7, 9, 11, 10, 9, 11, 11, 11, 11, 11, 10, 9, 11, 11, 10, 9, 9, 8, 7, 4],           // Zasłona: skrzydła
  legend: [2, 4, 6, 8, 9, 10, 10, 10, 10, 11, 11, 11, 11, 10, 10, 10, 10, 9, 8, 8, 5, 2],        // legenda: słońce
};
const METAL = { common: ['#e8bc80', '#b8854c', '#6a4420'], rare: ['#f4f8ff', '#aab4c4', '#545e74'], legend: ['#fff0a8', '#d4a83c', '#765610'] };
const ACCENT = {
  elar: [[1, 4, '#8aae58'], [2, 4, '#8aae58'], [2, 5, '#56763a'], [3, 5, '#8aae58'], [3, 6, '#56763a']],
  durg: [[4, 4, '#2a1a10'], [4, 3, '#fff0d0'], [3, 11, '#2a1a10'], [3, 10, '#fff0d0'], [5, 18, '#2a1a10'], [5, 17, '#fff0d0']],
  north: [[4, 6, '#eaf8ff'], [3, 7, '#9cc8e4'], [4, 16, '#eaf8ff'], [3, 15, '#9cc8e4'], [11, 2, '#eaf8ff']],
  legend: [[1, 2, '#fff0a8'], [2, 3, '#d4a83c'], [1, 20, '#fff0a8'], [2, 19, '#d4a83c'], [3, 11, '#c03848'], [11, 2, '#c03848']],
  west: [[3, 11, '#6a4420'], [11, 2, '#8a5a30']], veil: [[3, 11, '#c8c4d8'], [11, 2, '#c8c4d8']],
};
// motywy 10x10, zawsze w tym samym miejscu (środek kaboszonu)
const FRAMED = {
  butterfly_stone: { kind: 'motyle', shape: 'west', rarity: 'common', core: ['#6a48a8', '#24123c'], pal: { a: '#d8b4ff', b: '#9a68e8', k: '#1c0c28', w: '#ffffff' },
    art: ['...k..k...', '....kk....', 'aaa.kk.aaa', 'awaakkaawa', 'aaaakkaaaa', '.abbkkbba.', '..bbkkbb..', '.abbkkbba.', '.aab..baa.', '..........'] },
  sakura_stone: { kind: 'sakura', shape: 'west', rarity: 'common', core: ['#a8486c', '#40142c'], pal: { a: '#ffffff', b: '#ffc4da', c: '#ffd23a', d: '#e0789f' },
    art: ['....bb....', '...baab...', '.bb.aa.bb.', 'baabaabaab', 'baaaccaaab', '.bbacdabb.', '..baaaab..', '.baab.aab.', '.bab..bab.', '..........'] },
  raven_stone: { kind: 'piora', shape: 'west', rarity: 'rare', core: ['#4a3a80', '#160e2c'], pal: { a: '#e4dcff', b: '#8f7ad0', q: '#ffffff' },
    art: ['.......aa.', '.....aaaqa', '....aaaqab', '...aaaqabb', '..aaaqabb.', '..aaqabbb.', '..aqabb...', '..qab.....', '.q........', 'q.........'] },
  maple_stone: { kind: 'klon', shape: 'elar', rarity: 'common', core: ['#6a5028', '#241806'], pal: { a: '#ffc860', b: '#e07a28', c: '#8a3414' },
    art: ['....aa....', '....ab....', '.a.aacb.b.', '.aaaacbbb.', 'aaaaccbbbb', '.aacbcbbb.', '..abccbb..', '.ab.cc.bb.', '....cc....', '....c.....'] },
  firefly_stone: { kind: 'swietlik', shape: 'elar', rarity: 'common', core: ['#34502e', '#0c160c'], pal: { a: '#fff6b8', b: '#e8b848', k: '#8a7028' },
    art: ['.a........', '.......k..', '...k..k...', '....aa....', '...aaaa..a', '...baab...', '....bb....', 'a.........', '......k...', '...a....b.'] },
  thorn_stone: { kind: 'ciern', shape: 'elar', rarity: 'rare', core: ['#3c6038', '#101c0e'], pal: { a: '#a8c870', b: '#6a8a3a', c: '#f0dcb0', r: '#c04058' },
    art: ['...c....c.', '....aaaab.', '..caa..b..', '..ab..c...', '..abb..rr.', '...aabbrr.', '.c....abb.', '......cab.', '.baaaabb..', '.c....c...'] },
  spark_stone: { kind: 'iskra', shape: 'durg', rarity: 'common', core: ['#5a404a', '#1a0e14'], pal: { a: '#fff4c0', b: '#f8a838', c: '#c8501c' },
    art: ['....bb....', '.c..bb..c.', '...cbbc...', '..cbaabc..', 'bbbaaaabbb', 'bbbaaaabbb', '..cbaabc..', '...cbbc...', '.c..bb..c.', '....bb....'] },
  ash_stone: { kind: 'popiol', shape: 'durg', rarity: 'rare', core: ['#57504e', '#181416'], pal: { a: '#e8e2da', b: '#a49c96', c: '#f8a040', d: '#b84a1c' },
    art: ['...a......', '.......b..', '....b.....', '.a.....a..', '....cc....', '...dccd...', '..dcccdd..', '.bbdddbbb.', 'aabbbbbbaa', '.aaaaaaaa.'] },
  frost_gleam_stone: { kind: 'szron', shape: 'north', rarity: 'common', core: ['#3a78a8', '#0e2444'], pal: { a: '#ffffff', b: '#bfe4fa' },
    art: ['....aa....', '..b.aa.b..', '.bb.aa.bb.', '...baab...', 'aaaaaaaaaa', 'aaaaaaaaaa', '...baab...', '.bb.aa.bb.', '..b.aa.b..', '....aa....'] },
  moth_stone: { kind: 'cma', shape: 'veil', rarity: 'rare', core: ['#4c466c', '#141024'], pal: { a: '#f4f0ff', b: '#b4aecc', k: '#2c2644' },
    art: ['..k....k..', '...k..k...', 'aa..kk..aa', 'aaaakkaaaa', 'abaakkaaba', '.abbkkbba.', '...akka...', '..abkkba..', '..aa..aa..', '..........'] },
  crown_stone: { kind: 'korona', shape: 'legend', rarity: 'legend', core: ['#4a3a78', '#140c2c'], pal: { a: '#fff4c8', b: '#e0c068', c: '#8a6a30', r: '#c83850' },
    art: ['..........', 'a...aa...a', 'b...ab...b', 'bb.abbb.bb', 'bbbbbbbbbb', 'bbrbrrbrbb', 'bbbbbbbbbb', 'cccccccccc', '..........', '..........'] },
  miod_stone: { kind: 'miod', shape: 'west', rarity: 'common', core: ['#8a5a18', '#2c1a06'], pal: { a: '#c87c10', b: '#f0b028', w: '#fff4b0' },
    art: ['....aa....', '...abba...', '..abbbba..', '.abwbbbba.', '.abbbbbba.', '.abbbbbba.', '..abbbba..', '...aaaa...'] },
  wrzos_stone: { kind: 'wrzos', shape: 'west', rarity: 'common', core: ['#5a3a6a', '#1c1024'], pal: { a: '#c898d8', b: '#7a4a90', c: '#5a7438' },
    art: ['....a.....', '...aba..a.', '.a..a..aba', 'aba.c...a.', '.a..c..c..', '..c.c.c...', '...ccc....', '....c.....', '....c.....'] },
  dmuchawiec_stone: { kind: 'dmuchawiec', shape: 'elar', rarity: 'common', core: ['#4a6a58', '#14241c'], pal: { a: '#f4f4e8', b: '#c8b060', c: '#7a9a50' },
    art: ['...a.a....', '.a..a..a..', '..a.a.a...', 'a..aaa..a.', '.aaabaaa..', '...aaa....', '..a.a.a...', '....c.....', '....c...a.', '....c.....'] },
  zniwa_stone: { kind: 'zniwa', shape: 'west', rarity: 'common', core: ['#7a5a1c', '#2a1c08'], pal: { a: '#f8d870', b: '#c89838', r: '#a83028' },
    art: ['.a..a..a..', 'aba.a.aba.', '.a.aba.a..', '.ab.a.ba..', '..b.b.b...', '...bbb....', '..rrrrr...', '...bbb....', '..b.b.b...'] },
  deszcz_stone: { kind: 'deszcz', shape: 'north', rarity: 'common', core: ['#345878', '#0e1c2e'], pal: { a: '#5a90c0', b: '#90c8f0', w: '#ffffff' },
    art: ['....a.....', '....a.....', '...aba....', '..abbba...', '.abwbbba..', '.abwbbba..', '.abbbbba..', '..abbba...', '...aaa....'] },
  mgla_stone: { kind: 'mgla', shape: 'veil', rarity: 'common', core: ['#4a6058', '#141e1a'], pal: { a: '#d0e4d8', b: '#8aa898' },
    art: ['..........', '..aaaa....', '.a....aa..', '....aa....', 'aaaa..aaaa', '..........', '...bbbb...', 'bbb....bb.', '..........'] },
  swiece_stone: { kind: 'swiece', shape: 'veil', rarity: 'rare', core: ['#6a4420', '#201008'], pal: { a: '#fff0a0', b: '#f08a28', w: '#e8dcc0', d: '#8a6a30' },
    art: ['.a....a...', '.b.a..b...', '.w.b..w...', '.wwb..ww..', '.wwwa.ww..', '.wwww.ww..', '.wwwwwww..', 'ddddddddd.'] },
  lancuch_stone: { kind: 'lancuch', shape: 'veil', rarity: 'rare', core: ['#465066', '#12161f'], pal: { a: '#c8d4e4' },
    art: ['.aaa......', 'a...a.....', 'a...a.....', '.aaaaa....', '...a..a...', '....aaaaa.', '.....a...a', '.....a...a', '......aaa.'] },
  runy_stone: { kind: 'runy', shape: 'durg', rarity: 'rare', core: ['#4a2c24', '#160a08'], pal: { a: '#ffac40' },
    art: ['a..a..a..a', '.a.a..a.a.', '..aaaaaa..', '...aaaa...', '....aa....', '....aa....', '...a..a...', '..a....a..'] },
  grzyby_stone: { kind: 'grzyby', shape: 'elar', rarity: 'common', core: ['#2c5448', '#0a1a16'], pal: { a: '#58b898', w: '#e8fff0', b: '#d8d0b8', c: '#c87858' },
    art: ['..aaaa....', '.awaawa...', 'aaaaaaaa..', '...bb.....', '...bb..cc.', '...bb.cwcc', '..bbbb.bb.', '.......bb.'] },
  pajeczyna_stone: { kind: 'pajeczyna', shape: 'veil', rarity: 'common', core: ['#44485a', '#10121a'], pal: { a: '#d0d4dc' },
    art: ['a...a....a', '.a..a...a.', '..aaaaaa..', '..a.a..a..', 'aaaaaaaaaa', '..a.a..a..', '..aaaaaa..', '.a..a...a.', 'a...a....a'] },
  sol_stone: { kind: 'sol', shape: 'north', rarity: 'common', core: ['#3a6a74', '#0e2226'], pal: { a: '#ffffff', b: '#8ab8c0' },
    art: ['....a.....', '...aab....', '...aab....', '.a.aab.a..', 'aabaab.aab', 'aabaabaaab', 'aabaabaab.', '.bbbbbbbb.'] },
  piasek_stone: { kind: 'piasek', shape: 'durg', rarity: 'rare', core: ['#7a5a30', '#281a0a'], pal: { d: '#a07830', g: '#d8eaf0', s: '#e8c070' },
    art: ['ddddddddd.', '.gssssg...', '..gssg....', '...gs.....', '...ss.....', '...gsg....', '..g.s.g...', '.gsssssg..', 'ddddddddd.'] },
  wstegi_stone: { kind: 'wstegi', shape: 'west', rarity: 'common', core: ['#6a2a28', '#220c0c'], pal: { g: '#e0b850', a: '#d85850', b: '#e0b050', c: '#6888c8' },
    art: ['.ggg......', '.gggaaaa..', '..b.a..aa.', '..b..a....', '..b.bbaa..', '.b....bb..', '.b..cc..b.', 'b..c..c...', '...c...c..'] },
  karty_stone: { kind: 'karty', shape: 'west', rarity: 'rare', core: ['#5a4a34', '#1c160c'], pal: { p: '#e8d8a8', k: '#5a4430', d: '#a08858' },
    art: ['pppppppp..', 'pkkkkkpp..', 'pppppppp..', 'pkkkpkkp..', 'pppppppp..', 'pkkkkppp..', 'pppppppp..', 'pkkpppkp..', 'dddddddd..'] },
  kosci_stone: { kind: 'kosci', shape: 'durg', rarity: 'rare', core: ['#5a3a34', '#1c0e0c'], pal: { a: '#e8dcbc' },
    art: ['aa......aa', 'aaa....aaa', '.aaa..aaa.', '...aaaa...', '....aa....', '...aaaa...', '.aaa..aaa.', 'aaa....aaa', 'aa......aa'] },
  gwiazdy_stone: { kind: 'gwiazdy', shape: 'legend', rarity: 'legend', core: ['#2c3470', '#0a0c24'], pal: { a: '#ffffff', b: '#8898e0' },
    art: ['.......a..', '......aaa.', '..a....a..', '.aaa..b...', '..a..b....', '...b.....a', '....b...b.', '.....a.b..', '....aaa...', '.....a....'] },
  cien_stone: { kind: 'cien', shape: 'veil', rarity: 'rare', core: ['#3a2a54', '#0e0818'], pal: { a: '#d8d0e8', b: '#8a70b0', c: '#5a4480' },
    art: ['.......aa.', '.....baaa.', '....baaac.', '...baaacc.', '..baaacc..', '.baaacc...', '.aaacc....', 'aaacc.....', 'a.c.......'] },
  krysztaly_stone: { kind: 'krysztaly', shape: 'durg', rarity: 'rare', core: ['#22585c', '#081a1c'], pal: { a: '#b8f4e8', b: '#3a98a0' },
    art: ['....a.....', '...aab....', '...aab..a.', '.a.aab.aab', 'aabaab.aab', 'aabaabaab.', '.abaabab..', '..bbbbbb..'] },
  dzwonki_stone: { kind: 'dzwonki', shape: 'north', rarity: 'common', core: ['#4a5468', '#141822'], pal: { a: '#c8d0dc', w: '#ffffff', d: '#788090', r: '#b83848' },
    art: ['....rr....', '....aa....', '...awaa...', '..awaaaa..', '..awaaaa..', '.awaaaaaa.', '.aaaaaaaa.', 'dddddddddd', '....dd....'] },
};
// poziom mistrzostwa dla kropek (main podpina zapis gry)
let levelOfIcon = () => 1;
export const setIconLevels = (fn) => { levelOfIcon = fn; };

function framed(g, S, lvl) {
  const W = SHAPES[S.shape], M = METAL[S.rarity];
  const inside = (x, y) => y >= 1 && y <= 22 && x >= 12 - W[y - 1] && x <= 11 + W[y - 1];
  const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (inside(x, y)) {
      const tl = !inside(x - 1, y) || !inside(x, y - 1), br = !inside(x + 1, y) || !inside(x, y + 1);
      put(x, y, tl ? M[0] : br ? M[2] : M[1]);
    } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => inside(x + i, y + j))) put(x, y, '#140a12');
  }
  for (const [x, y, col] of ACCENT[S.shape]) { put(x, y, col); put(23 - x, y, col); }
  // kaboszon: środek (11.5, 10.5), ten sam we wszystkich oprawach
  for (let y = 2; y < 20; y++) for (let x = 3; x < 21; x++) {
    const d = Math.hypot(x - 11.5, y - 10.5);
    if (d <= 7.9) put(x, y, d > 6.9 ? '#140a12' : Math.hypot(x - 9.5, y - 8.5) < 5.6 ? S.core[0] : S.core[1]);
  }
  const at = (i, j) => S.pal[(S.art[j] || '')[i]];
  const oy = (10 - S.art.length) >> 1;                                  // niższe motywy wyśrodkowane w pionie
  for (let j = -1; j <= 10; j++) for (let i = -1; i <= 10; i++) {
    if (at(i, j)) put(7 + i, 6 + oy + j, at(i, j));
    else if ((at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) && Math.hypot(7 + i - 11.5, 6 + oy + j - 10.5) <= 6.9) put(7 + i, 6 + oy + j, '#160a18');
  }
  put(8, 5, '#ffffff'); put(7, 6, '#ffffff');
  for (let k = 0; k < 3; k++) {                                         // mistrzostwo: trzy gniazdka, zapalone wg poziomu
    const x = 7 + k * 4;
    g.fillStyle = '#140a12'; g.fillRect(x - 1, 19, 4, 3);
    g.fillStyle = k < lvl ? '#ffe478' : '#4a3424'; g.fillRect(x, 19, 2, 2);
  }
}

export const hasStoneArt = (id) => !!STONES[id] || !!FRAMED[id];
const cache = {};
export function stoneArt(id) {
  const lvl = FRAMED[id] ? levelOfIcon(FRAMED[id].kind) : 0, key = id + lvl;
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  if (FRAMED[id]) framed(c.getContext('2d'), FRAMED[id], lvl);
  else c.getContext('2d').drawImage(shardArt(id), (SIZE - N) / 2, (SIZE - N) / 2);
  return (cache[key] = c);
}
// odłamki żywiołów: zwykłe klejnoty (bez oprawy), żeby różniły się od wspomagających
function shardArt(id) {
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
  return c;
}
// kopia do wstawienia w DOM; css = 20, 40 albo 60 (skala 1-3, przy ikonie 24x24)
export function stoneCanvas(id, css) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE; c.className = 'ico stone';
  c.getContext('2d').drawImage(stoneArt(id), 0, 0);
  c.style.width = c.style.height = `${Math.round(css / 20) * SIZE}px`;
  return c;
}
