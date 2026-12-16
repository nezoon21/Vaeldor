import { stoneCanvas, hasStoneArt } from './stoneart.js';
import { COINGFX } from './compassart.js';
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
  s: '#b8683c', S: '#e09868', // skóra (pięść)
  m: '#2a1c1a', M: '#46322c', q: '#1c1210', // medalion
  a: '#8a5a18', h: '#a8d070', j: '#b8dcff', e: '#f8c898', z: '#8a8a98', // złoto cień, jasna zieleń, błysk, skóra, stal cień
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
  spiced_cider: ['...e..e...', '....ee....', '..oooooo..', '..owwwwooo', '..oWWWWo.o', '..oWWwWo.o', '..oWWWWooo', '..owwwwo..', '...oooo...', '..........'],
  solstice_bread: ['..........', '..........', '...oooo...', '.ooWwWWoo.', 'oWWoWWoWWo', 'oWwWooWwWo', 'owWWWWWWwo', '.oowwwwoo.', '...oooo...', '..........'],
  harvest_bread: ['..........', '...oooo...', '..oWWWWo..', '.oWwWwWWo.', 'oWWwWwWwWo', 'oWWWWWWWWo', '.oGGGGGGo.', '..oooooo..', '..........', '..........'],
  harvest_pie: ['..........', '..........', '...oooo...', '..oWwwWo..', '.oWwWWwWo.', 'oWWWWWWWWo', 'oGwGwGwGGo', '.oooooooo.', '..........', '..........'],
  nettle_broth: ['..........', '..s....s..', '...s..s...', '.oooooooo.', 'oGgGGgGGgo', '.oWWWWWWo.', '.oWwwwwWo.', '..oooooo..', '..........', '..........'],
  honey_kolach: ['..........', '...oooo...', '..oWwwWo..', '.oWo..oWo.', '.oWo..oWo.', '.oWWooWWo.', '..oWWWWo..', '...oooo...', '..........', '..........'],
  fair_sickle: ['..........', '...oooo...', '..oGGGGo..', '.oGo..oGo.', '......oGo.', '.....oGo..', '....oGo...', '..oWo.....', '.oWo......', '..........'],
  fair_horseshoe: ['..........', '..oooooo..', '.oGGGGGGo.', '.oGo..oGo.', '.oGo..oGo.', '.oGo..oGo.', '.oGGooGGo.', '..oGooGo..', '..oo..oo..', '..........'],
  archer_fletching: ['.......oo.', '......oWo.', '..o..oWo..', '.oGooWo...', '.oGGWoo...', '..oWGGGo..', '..oW.oGo..', '.oW...oo..', '.oo.......', '..........'],
  fair_ribbon: ['..........', '...oooo...', '..oGGGGo..', '.oGWWWWGo.', '.oGWwwWGo.', '..oGGGGo..', '..oWooWo..', '..oWooWo..', '..oo..oo..', '..........'],
  hunter_fang: ['..oooooo..', '.o......o.', '..o....o..', '...oooo...', '...oWWo...', '...oWwo...', '....oWo...', '....oWo...', '.....o....', '..........'],
  lantern_cake: ['..........', '...oooo...', '..oGGGGo..', '.oGWGGWGo.', '.oGGWWGGo.', '.oGGWWGGo.', '.oGWGGWGo.', '..owGGwo..', '...oooo...', '..........'],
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
  scheme_sakura: ['.oooooooo.', 'oWWWWWWWWo', '.oWkkkkWo.', '.oWWWWWWo.', '.oWkkWWWo.', '.oWWWRWWo.', '.oWWRRRWo.', '.oWWWRWWo.', 'oWWWWWWWWo', '.oooooooo.'],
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

// Monety (tools/art/hud_compass.py -> compassart.js): miedź jak dotąd, srebro z podniesionym rantem, złoto z koroną.
Object.assign(PAL, COINGFX.pal);
for (const k of ['copper', 'silver', 'gold']) ICONS['coin_' + k] = COINGFX[k];
for (const k of ['maple', 'spark', 'frost']) ICONS['scheme_' + k] = ICONS.scheme_sakura;

// Pogoda (kalendarz) i znaczniki dni
Object.assign(ICONS, {
  wx_clear: ICONS.sun,
  wx_cloudy: ['..........', '...ooo....', '..oCCCo.o.', '.oCCCCCoCo', 'oCCCCCCCCo', 'oCcCCCCCco', 'oCccccccco', '.ooooooooo', '..........', '..........'],
  wx_rain: ['...ooo....', '..oBBBo.o.', '.oBBBBBoBo', 'oBBBBBBBBo', 'oBbBBBBBbo', '.ooooooooo', '..L..L..L.', '.L..L..L..', '..l..l..l.', '.l..l..l..'],
  wx_fog: ['..........', '.oCCCCCo..', 'oCccccCCCo', '.oooooooo.', '..........', 'oCCCCCCCo.', '.occcccco.', '..oooooo..', '.oCCCCCo..', '..oooooo..'],
  wx_snow: ['...ooo....', '..oBBBo.o.', '.oBBBBBoBo', 'oBBBBBBBBo', '.ooooooooo', '..C..C..C.', '.CCC.CCC..', '..C..C..C.', '.C..C..C.C', '..........'],
  wx_windy: ['..........', '..ooooo...', '.oCCCCCCo.', '..oooooCCo', '.......oCo', '.oooooooo.', 'oCCCCCCo..', '.ooooCCCo.', '.....oooo.', '..........'],
  wx_storm: ['...ooo....', '..oBbbo.o.', '.oBbbbbobo', 'oBbbbbbbbo', '.ooooooooo', '....oYo...', '...oYo....', '..oYYYo...', '....oYo...', '...oo.....'],
  wx_blizzard: ['..C....C..', '.oooooo...', '......oC..', 'C.ooooo...', '..........', 'ooooooooC.', '.C......o.', '...oooooo.', '..o...C...', '.C..C...C.'],
  wx_heat: ['....oo....', '.o.oRRo.o.', '..oRYYRo..', '.oRYYYYRo.', 'ooRYYYYRoo', '.oRYYYYRo.', '..oRYYRo..', '...oRRo...', '.R..R..R..', '..R..R..R.'],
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

// Atrybuty (karta postaci): medaliony 18x18 (złota obwódka) z pięścią, strzałą, księgą, tarczą z sercem, okiem, koroną, koniczyną
Object.assign(ICONS, {
  attr_str: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYooooooooyyo..', '.oYYoeSseSseSoyyo.', '.oYoeSSseSSseSoyo.', 'oYqoSSsssSSsSsoqao', 'oYqoSSsssSSsSsoqao', 'oYqoSSSSSSSSSsoqao', 'oYqoeeSSSSSSSsoqao', 'oYqmoeSSSSSSsomqao', 'oyqmmorRRRRRromqao', '.oyqmorRrRrRroqao.', '.oyyqooooooooqaao.', '..oyyqmmmmmmqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_dex: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYqMMmMmooCco..', '.oYYqMMMMmooCjCyo.', '.oYqMMMMMooCcccyo.', 'oYqMMMMMMocccooqao', 'oYqMMMMMooWwoomqao', 'oYqmMMMooWwoommqao', 'oYqMmMooYwoommmqao', 'oYqooooWwoommmmqao', 'oyqorRWwoommmmmqao', '.oyrRYroommmmmqao.', '.oyRWRrommmmmqaao.', '..oRrroommmmqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_int: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYooomMoooyyo..', '.oYYoEEEooEEEoyyo.', '.oYoEcccoocccEoyo.', 'oYqoEEEEooEEEEoqao', 'oYqoEcccoocccEoqao', 'oYqoEEEEooEEEEoqao', 'oYqoEcccoocccEoqao', 'oYqoFFFFooFFFFoqao', 'oyqowwwwRRwwwwoqao', '.oyowWWyRRyWWwoao.', '.oyyooooooooooaao.', '..oyyqmmmmmmqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_con: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYooooooooooyo..', '.oYoYYYYYYYYYaoyo.', '.oYoCCCCCCCCCzoyo.', 'oYqoCCRRCCRRCzoqao', 'oYqoCRRRRRRRRzoqao', 'oYqoCCRRRRRRCzoqao', 'oYqMoCCRRRRCzomqao', 'oYqmoCCCRRCCzomqao', 'oyqmmoCCCCCzommqao', '.oyqmmoCCCzommqao.', '.oyyqmmoCzommqaao.', '..oyyqmmoommqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_per: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYqMMmMmmqyyo..', '.oYYqMMMMmMmmqyyo.', '.oYqMMoooooommqyo.', 'oYqMooFFFFFFoomqao', 'oYqoEEEllllEEEoqao', 'oYqoEElLLLLlEEoqao', 'oYqoEElLjooLlEoqao', 'oYqoEElLLooLlEoqao', 'oyqmooEEllEEoomqao', '.oyqmmoooooommqao.', '.oyyqmmmmmmmmqaao.', '..oyyqmmmmmmqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_cha: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYqMMmMmmqyyo..', '.oYYqMMMMmMmmqyyo.', '.oYqoMMMoommmoqyo.', 'oYqoYoMoYYomoYoqao', 'oYqoYYoYYYYoYYoqao', 'oYqoYYYYYYYYYyoqao', 'oYqoYRYYYLYYRyoqao', 'oYqoyyyyyyyyyaoqao', 'oyqoaaaaaaaaaaoqao', '.oyqooooooooooqao.', '.oyyqmmmmmmmmqaao.', '..oyyqmmmmmmqaao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
  attr_luck: ['......oooooo......', '....ooYYYYYyoo....', '...oYYqqqqqqyyo...', '..oYYqoomMmooyyo..', '.oYYqoGGomoGGoyyo.', '.oYqohhGGohhGgoyo.', 'oYqoGhhGGGhhGgkqao', 'oYqoGGGGgGGGGgkqao', 'oYqmoggggogggkoqao', 'oYqMohhGGohhGgoqao', 'oYqmohhGGGhhGGoqao', 'oyqoGhhGGghhGgkqao', '.oyqoGGGggGGGgoao.', '.oyyogggkogggkoao.', '..oyyooooogoooao..', '...oyyqqqqqqaao...', '....ooaaaaaaoo....', '......oooooo......'],
});
Object.assign(ICONS, {   // ekwipunek v2: rękawice, płaszcz, pas, obrączka, włócznia, kamienie żywiołów
  leather_gloves: ['..........', '.oo.oo.oo.', '.oWoWoWoWo', '.oWWWWWWwo', '.oWWWWWWwo', '..oWWWWwo.', '..oWWWWwo.', '..oyyyywo.', '..oooooo..', '..........'],
  traveler_cloak: ['...oooooo.', '..ogGGGGgo', '.ogGggGGgo', '.ogGgggGgo', '.ogGgggGgo', 'ogGgggggGo', 'ogGgggggGo', 'ogGgggggGo', 'oggggggggo', '.oo.oo.oo.'],
  leather_belt: ['..........', '..........', 'oooooooooo', 'owWWWWWWWo', 'owWoyyoWWo', 'owWoyYoWWo', 'owWoyyoWWo', 'oowWWWWWwo', '.ooooooooo', '..........'],
  silver_ring: ['..........', '...oooo...', '..oCCcco..', '.oCo..oco.', '.oCo..oco.', '.oCo..oco.', '..occcco..', '...oooo...', '..........', '..........'],
  worn_staff: ['.....ooo..', '....oLCLo.', '....oLlko.', '....ooyoo.', '....owWo..', '...owWo...', '..owWo....', '.owWo.....', 'owWo......', 'oo........'],
  worn_bow: ['..ooo.....', '.oWwo.n...', 'oWwo..n...', 'oWo...n...', 'ow....n...', 'ow....n...', 'oWo...n...', 'oWwo..n...', '.oWwo.n...', '..ooo.....'],
  worn_totem: ['.rR..oo...', '.rRo.ons..', '..go.onso.', '..goonsso.', '...ounso..', '....onso..', '....onsuo.', '....ooyoo.', '.....rr...', '.....rr...'],
  hunting_spear: ['.......ooo', '......oCCo', '.....oCCCo', '....oCCCo.', '....ooCco.', '...owoo...', '..owWo....', '.owWo.....', 'owWo......', 'oo........'],
  javelin: ['.........oo', '........oYCo', '.......oCCco', '......oCCco.', '.....owoo...', '....owWo....', '...owWo.....', '.orwWo......', 'orRrWo......', '.orro.......'],
  boar_spear: ['.......ooo', '......oCCo', '.....oCCCo', '....oCCCo.', '...ooCCo..', '..oCCoCo..', '..ooWwoo..', '.owWo.....', 'owWo......', 'oo........'],
  ember_shard: ['..........', '....oo....', '...oYRo...', '..oYYRro..', '.oYYRRrro.', '.oRRRRrro.', '..orrrro..', '...oooo...', '..........', '..........'],
  frost_shard: ['..........', '....oo....', '...ojLo...', '..ojLLlo..', '.ojLLLllo.', '.oLLLllLo.', '..olllllo.', '...oooo...', '..........', '..........'],
  storm_shard: ['..........', '....oo....', '...oPYo...', '..oPYYpo..', '.oPYYPppo.', '.oPPYPppo.', '..oppppo..', '...oooo...', '..........', '..........'],
});
Object.assign(ICONS, {   // włamania: wytrych, maska, kaptur złodzieja
  lockpick: ['..........', '.......oo.', '......oCco', '.....oCco.', '....oCco..', '.oo.oco...', 'oBbooo....', 'oBbo......', '.oo.......', '..........'],
  mask: ['..........', '.oooooooo.', 'okkkkkkkko', 'okMkkkkMko', 'okoCkkCoko', 'okkkooEkko', '.okkkkkko.', '..ooEEoo..', '...oooo...', '..........'],
  thief_hood: ['...oooo...', '..okkkko..', '.okMkkMko.', '.okkkkkko.', '.okqooqko.', '.okoCCoko.', '.okkkkkko.', 'okkMkkMkko', 'okkkkkkkko', '.oooooooo.'],
});
const cache = {};

Object.assign(ICONS, {   // duże miecze i kamienie wspomagające (wcześniej rysowały się jako chleb)
  split_blade: ['.......o.o', '......oCoCo', '.....oCoCo', '....oCoCo.', '...oCoCo..', '.y.oCoo...', '.yyooo....', '..oyy.....', '.owo.y....', 'oy........'].map((r) => r.slice(0, 10)),
  fang_blade: ['......oooo', '....ooCCCo', '...oCoCoo.', '..oCooCo..', '..oCoCo...', '.oCoCoo...', '.soCoos...', '..sss.....', '.owo.s....', 'os........'],
});

Object.assign(ICONS, { iron_ingot: ICONS.iron_ore, iron_dagger: ICONS.hunting_knife, iron_sword: ICONS.short_sword, war_axe: ICONS.oak_club, chain_vest: ICONS.leather_jerkin || ICONS.cloth, iron_shield: ICONS.wooden_shield || ICONS.cloth });
// Czarny Rycerz i katana (9.12.2026): czerniona stal D/d/x/X, karmazyn r/R. Katana: dwie wersje rysunku jak w combat_fx (krzywizna, owinięta rękojeść, tsuba)
Object.assign(PAL, { D: '#14121e', d: '#32324c', x: '#5e6086', X: '#9496b8' });
const recolor = (rows, map) => rows.map((r) => [...r].map((ch) => map[ch] || ch).join(''));
Object.assign(ICONS, {
  katana: ['........oo', '.......oCo', '.......oCo', '......oCco', '.....oCCo.', '....oCco..', '...oCco...', '..oddyo...', '.okrRo....', 'orkRoo....'],
  black_helm: ['....rr....', '..oooooo..', '.odxXdddo.', '.odXddddDo', '.oooxxooo.', '.odxxdddDo', '.odxdodDDo', '.oddddodDo', '..oddddo..', '...oooo...'],
  black_plate: ['.ooo..ooo.', 'oXXxooddDo', 'oxxdddddDo', '.oddXxdddo', '.odxXrdddo', '.oooooooo.', '.odxdddddo', '.ooddddoo.', '..oodddo..', '...oooo...'],
  black_greaves: ['.oooooooo.', '.odxddddDo', '.odxdooddo', '.oXxdooddo', '.odxdooddo', '.oddxooddo', '.oxXdooxdo', '.oddoooddo', '.odd.o.ddo', '.ooo...ooo'],
  black_boots: recolor(['..........', '..ooo.....', '..orro....', '..oWWo....', '..oWwo....', '.ooWwooo..', '.oWWWWWWo.', '.owwwwwwo.', '..oooooo..', '..........'], { W: 'x', w: 'd' }),
  black_gauntlets: recolor(['..........', '.oo.oo.oo.', '.oWoWoWoWo', '.oWWWWWWwo', '.oWWWWWWwo', '..oWWWWwo.', '..oWWWWwo.', '..oyyyywo.', '..oooooo..', '..........'], { W: 'x', w: 'd', y: 'r' }),
  black_cloak: ['...oooooo.', '..odxxxxdo', '.odxddxxdo', '.odxdddxdo', '.odxdddxdo', 'odxdddddxo', 'odxdddddxo', 'odxdddddxo', 'oddddddddo', '.rr.rr.rr.'],
});

export function icon(id, scale = 3) {
  if (hasStoneArt(id)) return stoneCanvas(id, scale >= 5 ? 60 : scale >= 3 ? 40 : 20);
  const key = id + scale;
  if (cache[key]) return copyCanvas(cache[key]);
  const rows = ICONS[id] || ICONS.bread;
  const c = document.createElement('canvas');
  c.width = (rows[0].length) * scale; c.height = rows.length * scale;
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
