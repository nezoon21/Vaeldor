// Ikony przedmiotów 10x10 (pixel art rysowany z mapek znaków). Paleta: kontur ciemny + 3 odcienie.
const PAL = {
  o: '#2a1a10', // obrys
  w: '#8a5a2c', W: '#c08a48', // drewno / skóra
  y: '#d8a838', Y: '#f4d878', // złoto, ser
  r: '#a02a2a', R: '#d85a4a', // czerwień (jabłko)
  g: '#4a7a30', G: '#7aaa48', // zieleń
  c: '#b8b8b0', C: '#e8e8e0', // stal, sukno
  b: '#6a6a78', B: '#8a8a98', // ruda
  u: '#a85a2a', U: '#d88a4a', // miedź
  n: '#6a4a3a', N: '#a08a78', // skóra wilka, lina
  k: '#3a2a20',
  P: '#8a5aa8', p: '#5a3478', // śliwka
  q: '#c8541a', Q: '#ee8030', // dynia, marchew
  E: '#f4ead0', F: '#d8c8a0', // jajko, kremowy
  l: '#3a6ab0', L: '#7aaae8', // woda, lód (kalendarz)
  l: '#2a5a9a', L: '#6aa8e8', // woda, mana
};
const ICONS = {
  sun: ['....oo....', '.o.oYYo.o.', '..oYYYYo..', '.oYYYYYYo.', 'ooYYYYYYoo', 'ooYYYYYYoo', '.oYYYYYYo.', '..oYYYYo..', '.o.oYYo.o.', '....oo....'],
  moon: ['...oooo...', '..oCCCo...', '.oCCCo....', 'oCCCCo....', 'oCCCCo....', 'oCCCCCo...', '.oCCCCCooo', '..oCCCCCCo', '...ooCCCco', '.....oooo.'],
  heart: ['..oo..oo..', '.oRRooRRRo', 'oRRRRRRRro', 'oRRRRRRrro', '.oRRRRrro.', '..oRRrro..', '...oRro...', '....oo....', '..........', '..........'],
  drop: ['....oo....', '...oLlo...', '..oLLllo..', '.oLLLLllo.', '.oLLLlllo.', '.oLLllllo.', '..ollllo..', '...oooo...', '..........', '..........'],
  bolt: ['.....oo...', '....oGGo..', '...oGGo...', '..oGGGGo..', '....oGGo..', '...oGGo...', '..oGGo....', '..oGo.....', '...oo.....', '..........'],
  bread: ['..........', '...oooo...', '..oWWWWo..', '.oWWwWWWo.', '.oWwWWwWo.', '.oWWWWWWo.', '.owWWWWwo.', '..oowwoo..', '..........', '..........'],
  cheese: ['..........', '..........', '...ooooo..', '..oYYYYYo.', '.oYYoYYYYo', '.oYYYYoYYo', '.oyyyyyyyo', '..ooooooo.', '..........', '..........'],
  ale: ['..oooooo..', '.oCCCCCCo.', '.owWWWWwo.', '.owWWWWwoo', '.oyyyyyyow', '.owWWWWwoo', '.owWWWWwo.', '.owwwwwwo.', '..oooooo..', '..........'],
  apple: ['....og....', '...ogg....', '..oo.ooo..', '.orRRrRro.', '.oRRRRRro.', '.orRRRrro.', '.orrRRrro.', '..orrrro..', '...oooo...', '..........'],
  pear: ['....og....', '....og....', '...oGGo...', '..oGGGGo..', '..oGGgGo..', '.oGGGggGo.', '.oGGGgggo.', '.ogGggggo.', '..oogggoo.', '....oo....'],
  plum: ['....og....', '...oogo...', '..oPPpPo..', '.oPPPPppo.', '.oPpPPppo.', '.oPPPpppo.', '.oPPpppppo'.slice(0,10), '..oppppo..', '...oooo...', '..........'],
  preserves: ['..oooooo..', '..oWWWWo..', '..oooooo..', '.occCCcco.', '.ocRRRRco.', '.ocRrRRco.', '.ocRRrRco.', '.occccccо.', '..oooooo..', '..........'].map(s => s.replace('о', 'o')),
  cloth: ['..........', '.oooooooo.', '.oCCCCCco.', '.oCcCcCco.', '.oCCCCCco.', '.oCcCcCcoo', '.oCCCCCcCo', '.oooooooo.', '..........', '..........'],
  rope: ['..oooooo..', '.oNnNnNNo.', '.oNooooNo.', '.onoNNonо.'.replace('о', 'o'), '.oNoNNoNo.', '.onoooonо.'.replace('о', 'o'), '.oNnNnNNo.', '..oooooo..', '..........', '..........'],
  torch: ['....yY....', '...yYYy...', '...oyYyo..', '....oyo...', '....owo...', '....owo...', '....owo...', '....owo...', '....owo...', '.....oo...'],
  herb: ['..........', '...og.....', '..oGgo.og.', '.ogGGgoGgo', '..ogGggo..', '...ogggo..', '....og....', '....og....', '....og....', '....oo....'],
  wolf_hide: ['..oo..oo..', '.onNnnNno.', 'onNnNNnNno', 'onnNnnNnno', '.onNnNnNno', '.onnNnnno.', 'onNnnNnNno', 'on.onnno.o', '.o..ono..o', '..........'],
  copper_ore: ['..........', '...oooo...', '..oUUuuo..', '.oUuUUuUo.', '.ouUuuUuo.', '.oUuUUuuo.', '..ouuuuo..', '...oooo...', '..........', '..........'],
  iron_ore: ['..........', '...oooo...', '..oBBbbo..', '.oBbBBbBo.', '.obBbbBbo.', '.oBbBBbbo.', '..obbbbo..', '...oooo...', '..........', '..........'],
  hunting_knife: ['........oo', '.......oCo', '......oCco', '.....oCco.', '....oCco..', '...oCco...', '..owoo....', '.owWo.....', '.ooo......', '..........'],
  medallion: ['...oooo...', '..oyyyyo..', '.oyYYYYyo.', '.oyY..Yyo.', '.oyY.rYyo.', '.oyYYYYyo.', '..oyyyyo..', '...oooo...', '....oo....', '..........'],
  short_sword: ['.......ooo', '......oCCo', '.....oCCco', '....oCCco.', '.o.oCCco..', '.oyoCco...', '..oyyo....', '.owoyyo...', 'owWo.ooo..', '.oo.......'],
  oak_club: ['.....ooo..', '....oWWwo.', '...oWWWwwo', '...oWwWwwo', '...oWWwwo.', '....owwo..', '...owwo...', '..owWo....', '.owWo.....', '.ooo......'],
  wooden_shield: ['..oooooo..', '.oWwWwWwo.', '.oWwooWwo.', '.owwoCowo.', '.oWwoCowo.', '.owWwwWwo.', '..owWwWo..', '...owWo...', '....oo....', '..........'],
  leather_cap: ['..........', '...oooo...', '..onNNno..', '.onNNNNno.', '.onNnnNno.', '.onNnnNno.', '.onnnnnno.', '..oo..oo..', '..........', '..........'],
  iron_cap: ['..........', '...oooo...', '..oCCCco..', '.oCCCCCco.', '.oCcCCcCo.', '.oCcooCcCo'.slice(0, 10), '.occoocco.', '.oc.oo.co.', '.oo....oo.', '..........'],
  linen_shirt: ['..........', '.oo.oo.oo.', 'oCCoCCoCCo', 'oCcCCCCcCo', '.oCCCCCCo.', '.oCcCCcCo.', '.oCCCCCCo.', '.oCcCCcCo.', '..oooooo..', '..........'],
  leather_jerkin: ['..........', '.oo.oo.oo.', 'oWwoWWowWo', 'oWwWWWWwWo', '.oWwkkwWo.', '.oWwWWwWo.', '.oWwWWwWo.', '.oWkWWkWo.', '..oooooo..', '..........'],
  wool_trousers: ['..........', '.oooooooo.', '.oNnNNnNo.', '.oNnNNnNo.', '.oNnooNNo.', '.oNno.oNo.', '.oNno.oNo.', '.onno.onoo'.slice(0, 10), '.ooo..ooo.', '..........'],
  leather_boots: ['..........', '..ooo.....', '..oWWo....', '..oWWo....', '..oWwo....', '.ooWwooo..', '.oWWWWWWo.', '.owwwwwwo.', '..oooooo..', '..........'],
  traveler_boots: ['..........', '..ooo.....', '..oWWo....', '..oyWo....', '..oWwo....', '.ooWwooo..', '.oWWWWWWo.', '.okkkkkko.', '..oooooo..', '..........'],
  copper_ring: ['..........', '...oooo...', '..oUUuuo..', '.oUo..ouo.', '.oUo..ouo.', '.oUo..ouo.', '..oUuuuo..', '...oooo...', '..........', '..........'],
  coin: ['..........', '...oooo...', '..oyYYyo..', '.oyYoyYyo.', '.oyYyoYyo.', '.oyYYYyyo.', '..oyyyyo..', '...oooo...', '..........', '..........'],
};
// Monety: miedziak, srebrnik, złota korona (kolejne waluty z dokumentu świata dojdą tu)
const COIN = ['..........', '...oooo...', '..oAAaao..', '.oAAooaao.', '.oAAoAaao.', '.oAAAAaao.', '..oaaaao..', '...oooo...', '..........', '..........'];
for (const [k, l, d] of [['copper', 'U', 'u'], ['silver', 'C', 'c'], ['gold', 'Y', 'y']]) ICONS['coin_' + k] = COIN.map((r) => r.replace(/A/g, l).replace(/a/g, d));

// Pogoda (kalendarz) i znaczniki dni
Object.assign(ICONS, {
  wx_clear: ICONS.sun,
  wx_cloudy: ['..........', '...ooo....', '..oCCCo.o.', '.oCCCCCoCo', 'oCCCCCCCCo', 'oCcCCCCCco', 'oCccccccco', '.ooooooooo', '..........', '..........'],
  wx_rain: ['...ooo....', '..oBBBo.o.', '.oBBBBBoBo', 'oBBBBBBBBo', 'oBbBBBBBbo', '.ooooooooo', '..L..L..L.', '.L..L..L..', '..l..l..l.', '.l..l..l..'],
  wx_fog: ['..........', '.oCCCCCo..', 'oCccccCCCo', '.oooooooo.', '..........', 'oCCCCCCCo.', '.occcccco.', '..oooooo..', '.oCCCCCo..', '..oooooo..'],
  wx_snow: ['...ooo....', '..oBBBo.o.', '.oBBBBBoBo', 'oBBBBBBBBo', '.ooooooooo', '..C..C..C.', '.CCC.CCC..', '..C..C..C.', '.C..C..C.C', '..........'],
  wx_windy: ['..........', '..ooooo...', '.oCCCCCCo.', '..oooooCCo', '.......oCo', '.oooooooo.', 'oCCCCCCo..', '.ooooCCCo.', '.....oooo.', '..........'],
  wx_unknown: ['..........', '...oooo...', '..oBbbBo..', '.oBo..oBo.', '.....oBo..', '....oBo...', '...oBo....', '..........', '...oBo....', '...ooo....'],
  star: ['....oo....', '....oYo...', '...oYYYo..', 'ooooYYYoooo'.slice(0, 10), '.oYYYYYYo.', '..oYYYYo..', '..oYYYYo..', '.oYYooYYo.', '.oYo..oYo.', '..oo..oo..'],
});

// Plony i nasiona (dom farmera)
const seedIcon = (a, b) => ['..........', '.oooooooo.', '.oCCCCCCo.', `.oC${a}${a}${a}${a}Co.`, `.oC${a}${b}${b}${a}Co.`, `.oC${a}${a}${a}${a}Co.`, '.oCCCCCCo.', `.oCC${b}${b}CCo.`, '.oooooooo.', '..........'];
Object.assign(ICONS, {
  potato: ['..........', '..oooooo..', '.oWWWwWWo.', 'oWWwWWWWwo', 'oWWWWwWWWo', 'oWwWWWWwWo', '.owWWWWwwo', '..owwwwwo.', '...oooooo.', '..........'],
  carrot: ['......gG..', '.....gGg..', '....oqQo..', '...oQQqo..', '...oQqqo..', '..oQQqo...', '..oQqo....', '.oQqo.....', '.oqo......', '..o.......'],
  cabbage: ['....oo....', '..ooGGoo..', '.oGGgGGGo.', 'oGGgGGgGGo', 'oGgGGGgGGo', 'oGGGgGGgGo', 'oGgGGgGGGo', '.oGGgGGGo.', '..ooGGoo..', '....oo....'],
  onion: ['....oo....', '....uo....', '...oUUo...', '..oUUUUo..', '.oUUuUUUo.', '.oUUUuUUo.', '.oUuUUUuo.', '..oUUuUUo.', '...oUUUo..', '....ooo...'],
  pumpkin: ['....og....', '...oggo...', '.ooQQQQoo.', 'oQqQQqQQqo', 'oQQqQQqQQo', 'oQqQQqQQqo', 'oQQqQQqQQo', '.oQqQQqQo.', '..oooooo..', '..........'],
  turnip: ['....gG....', '...gGGg...', '..oPPPPo..', '.oPPPPPpo.', '.oPPPPppo.', '.oFFFFFFo.', '..oFFFFo..', '...oFFo...', '....oo....', '..........'],
  egg: ['..........', '...ooo....', '..oEEEo...', '.oEEEEFo..', '.oEEEEFo..', '.oEEEFFo..', '.oEEFFFo..', '..oFFFo...', '...ooo....', '..........'],
  wheat: ['....oyo...', '...oYYyo..', '..oYyYyo..', '...oYyYo..', '..oYyYyo..', '...oYyo...', '....oy....', '....w.....', '....w.....', '...ww.....'],
  seed_wheat: seedIcon('y', 'Y'), seed_carrot: seedIcon('q', 'Q'), seed_cabbage: seedIcon('g', 'G'),
  seed_potato: seedIcon('w', 'W'), seed_pumpkin: seedIcon('F', 'E'), seed_turnip: seedIcon('p', 'P'),
});
const cache = {};

Object.assign(ICONS, { iron_ingot: ICONS.iron_ore, iron_dagger: ICONS.hunting_knife, iron_sword: ICONS.short_sword, war_axe: ICONS.oak_club, chain_vest: ICONS.leather_jerkin || ICONS.cloth, iron_shield: ICONS.wooden_shield || ICONS.cloth });

export function icon(id, scale = 3) {
  const key = id + scale;
  if (cache[key]) return copyCanvas(cache[key]);
  const rows = ICONS[id] || ICONS.bread;
  const c = document.createElement('canvas');
  c.width = c.height = 10 * scale;
  c.className = 'ico';
  const g = c.getContext('2d');
  // wyśrodkowanie w pionie: ikony mają puste wiersze u góry lub u dołu, przez co „siedziały” za wysoko/nisko względem tekstu
  const filled = rows.map((row) => [...row].some((ch) => PAL[ch]));
  const first = filled.indexOf(true), last = filled.lastIndexOf(true);
  const dy = first < 0 ? 0 : Math.round((rows.length - 1 - (first + last)) / 2);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x * scale, (y + dy) * scale, scale, scale); }
  }));
  cache[key] = c;
  return copyCanvas(c);
}

// cloneNode kopiuje kanwę bez pikseli (puste ikony), więc kopiujemy ją przez drawImage
function copyCanvas(src) {
  if (!src.dataset.ready) { src.dataset.ready = '1'; }
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height; c.className = src.className;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

// Kwota w srebrnikach jako monety: 100 sr = 1 korona złota. Zwraca element <span> z ikonami i liczbami.
export function money(n, scale = 2) {
  const el = document.createElement('span');
  el.className = 'money';
  const g = Math.floor(n / 100), s = n % 100;
  const part = (kind, v) => { const sp = document.createElement('span'); sp.append(icon('coin_' + kind, scale), String(v)); el.appendChild(sp); };
  if (g) part('gold', g);
  if (s || !g) part('silver', s);
  el.title = `${n} sr`;
  return el;
}
