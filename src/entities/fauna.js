// Zwierzęta Hollowmere i farm: ładuje pasy klatek z assets/animals (index: data/animals_sheets.json),
// prowadzi zachowania z entities/animals.js i oddaje sortables/cienie jak Crowd. Zwierzęta NIE blokują
// ruchu (nie trafiają do collision.dynamic), same omijają podstawy obiektów i trasy przechodniów
// (ulica, droga północ-południe, studnia, wejście do tawerny), żeby nie wchodzić im w drogę.
import { loadAtlas } from '../gfx/assets.js';
import { isWeatherOk } from '../world/conditions.js';
import { Animal, spawnGroup } from './animals.js';
import { t, language } from '../core/i18n.js';
import { ensureInv, count, addItem, removeItem } from '../world/economy.js';

const FR = { walk: 0.16, run: 0.1, fly: 0.07, idle: 0.7, busy: 0.5 };
const KEEPOUT = [[0, 366, 1000, 52], [476, 0, 94, 770], [326, 356, 50, 52]];     // ulica E-W, droga N-S, wejście tawerny
const HOME = 'hollowmere';

// Życie w 2.5D (renderer3d czyta tilt/lift/sy z sortables): nachylenie w stronę ruchu, podskok kroku,
// oddech dużych zwierząt, lot ptaków z łukiem. Wartości małe i skwantowane do pikseli, żeby nie migotały.
const BIG = new Set(['cow', 'horse', 'donkey', 'pig', 'sheep', 'goat']);
function lifeFx(a, sh) {
  const sgn = a.dir === 'left' ? 1 : -1;            // dodatni tilt = w lewo (z-obrót)
  const ph = a.t + (a.id || 0) * 1.7;
  const out = { tilt: 0, lift: 0, sy: 1 };
  if (a.state === 'sleep') { if (BIG.has(a.species)) out.sy = 1 + Math.sin(ph * 1.6) * .012; return out; }
  const flying = a.sp && a.sp.flies && a.airborne > 0;
  if (flying) { out.lift = Math.round(8 + 4 * Math.sin(ph * 6) + Math.min(10, a.airborne * 12)); out.tilt = sgn * -.14; return out; }
  if (a.state === 'flee' || a.anim === 'run') { out.tilt = sgn * .1; out.lift = Math.round(Math.abs(Math.sin(ph * 14)) * 1.6); return out; }
  if (a.anim === 'walk' || a.state === 'follow') { out.tilt = Math.sin(ph * 8) * .035; out.lift = Math.round(Math.abs(Math.sin(ph * 8)) * 1.0); return out; }
  if (a.sp && a.sp.hover) { out.lift = Math.round(6 + Math.sin(ph * 3) * 2); return out; }
  if (a.anim === 'hop') out.lift = Math.round(Math.abs(Math.sin(ph * 5)) * 2);
  if (BIG.has(a.species)) out.sy = 1 + Math.sin(ph * 1.4) * .008;
  return out;
}

// gatunek -> pasy (warianty) i miejsca życia: [x, y, promień, liczba]
const F = 'npc.farmer.name';      // właściciel większości zwierząt gospodarskich
const PLAN = [
  // [gatunek, pasy wyglądu, [x, y, promień, liczba], box|null, imiona]; imię: [PL, EN, klucz właściciela|null]
  // zagrody (box = twardy zakres ruchu): kurnik, chlewik, pastwisko, wybieg przy stajni (wszystko gospodarstwo Pella)
  ['hen', ['hen_brown', 'hen_white', 'hen_speckled', 'hen_black'], [976, 1124, 30, 3], [942, 1096, 1010, 1146], [['Mama Kwoka', 'Old Biddy', F], ['Ruda', 'Rusty', F], ['Pestka', 'Pip', F]]],
  ['rooster', ['rooster'], [976, 1124, 30, 1], [942, 1096, 1010, 1146], [['Sir Grzebień', 'Sir Combwell', F]]],
  ['duck', ['duck_mallard', 'duck_hen', 'duck_pekin', 'duck_brown'], [976, 1126, 30, 2], [942, 1116, 1010, 1146], [['Pluskwa', 'Puddle', F], ['Bulgot', 'Mudwing', F]]],
  ['pig', ['pig_pink', 'pig_spotted', 'pig_brown', 'pig_dark'], [1072, 1134, 24, 2], [1046, 1122, 1098, 1146], [['Kartofel', 'Tater', F], ['Baron Boczek', 'Baron Bacon', F]]],
  ['cow', ['cow_holstein', 'cow_brown', 'cow_brownwhite', 'cow_red'], [432, 1138, 70, 2], [352, 1096, 512, 1162], [['Mleczna Dama', 'Lady Milk', F], ['Burka', 'Brownie', F]]],
  ['sheep', ['sheep_white', 'sheep_cream', 'sheep_grey', 'sheep_black'], [432, 1138, 70, 4], [352, 1096, 512, 1162], [['Chmurka', 'Cloud', F], ['Wełna', 'Fleece', F], ['Kędziorek', 'Curly', F], ['Smolik', 'Sooty', F]]],
  ['goat', ['goat_white', 'goat_brown', 'goat_pied', 'goat_black'], [432, 1138, 70, 1], [352, 1096, 512, 1162], [['Rogal', 'Hornet', F]]],
  ['horse', ['horse_chestnut'], [1038, 1230, 40, 1], [950, 1190, 1090, 1258], [['Żar', 'Ember', F]]],
  ['horse', ['horse_bay'], [1038, 1230, 40, 1], [950, 1190, 1090, 1258], [['Burza', 'Storm', 'npc.guard.name']]],      // wierzchowiec Sery z wybiegu
  ['donkey', ['donkey_grey'], [1038, 1230, 40, 1], [950, 1190, 1090, 1258], [['Marudek', 'Grumble', F]]],
  // po wiosce swobodnie chodzą tylko psy, koty i ptaki, każdy blisko swojego domu
  ['dog', ['dog_blacktan'], [650, 330, 50, 1], null, [['Skra', 'Spark', 'npc.smith.name']]],                    // pies Brogana przy kuźni
  ['hound', ['hound_hound1'], [830, 332, 40, 1], null, [['Cień', 'Shade', 'npc.guard.name']]],                   // ogar straży
  ['cat', ['cat_ginger'], [330, 334, 45, 1], null, [['Kufel', 'Tankard', 'npc.innkeeper.name']]],                // kot Odo przy tawernie
  ['cat', ['cat_calico'], [440, 622, 50, 1], null, [['Szelma', 'Rascal', 'npc.shopkeeper.name']]],               // kot Maeve przy sklepie
  ['pigeon', ['pigeon_grey', 'pigeon_white', 'pigeon_brown', 'pigeon_dark'], [440, 450, 50, 3], null, []],
  ['sparrow', ['sparrow_house', 'sparrow_tree'], [300, 330, 60, 3], null, []],
];


// ---------------------------------------------------------------- przyjaźń ze zwierzętami (głaskanie E, karmienie)
// Kto chowa się przed pogodą (warunki: world/conditions.js); reszta zostaje w zagrodach i na dworze
const BAD = ['rain', 'storm', 'blizzard', 'snow'];
const OUT_RULE = { pigeon: { notWeather: BAD }, sparrow: { notWeather: BAD }, cat: { notWeather: BAD }, hen: { notWeather: ['rain', 'storm', 'blizzard'] }, rooster: { notWeather: ['rain', 'storm', 'blizzard'] } };
const PETTABLE = new Set(['cat', 'dog', 'hound', 'hen', 'rooster', 'duck', 'pig', 'cow', 'sheep', 'goat', 'horse', 'donkey']);
const FOOD = {   // co lubi jeść (pierwszy dostępny w plecaku zostaje zużyty)
  cat: ['cheese'], dog: ['bread', 'cheese'], hound: ['bread', 'cheese'], hen: ['wheat'], rooster: ['wheat'], duck: ['wheat', 'bread'],
  pig: ['potato', 'carrot', 'apple', 'turnip'], cow: ['carrot', 'cabbage', 'wheat', 'apple'], sheep: ['carrot', 'wheat', 'cabbage'],
  goat: ['cabbage', 'carrot', 'apple'], horse: ['apple', 'carrot', 'wheat'], donkey: ['carrot', 'apple', 'wheat'],
};
const SOUND = { cat: ['Mrrr', 'Purr'], dog: ['Hau!', 'Woof!'], hound: ['Hau!', 'Woof!'], hen: ['Ko ko', 'Cluck'], rooster: ['Kukuryku!', 'Cock-a-doodle!'], duck: ['Kwa', 'Quack'],
  pig: ['Chrum', 'Oink'], cow: ['Muu', 'Moo'], sheep: ['Beee', 'Baa'], goat: ['Mee', 'Meh'], horse: ['Prrr', 'Neigh'], donkey: ['I-aa', 'Hee-haw'] };
const LEVELS = [[0, 'Obcy', 'Stranger'], [10, 'Oswojony', 'Tame'], [25, 'Przyjaciel', 'Friend'], [50, 'Oddany', 'Devoted']];
const L = (pl, en) => (language() === 'en' ? en : pl);
function levelOf(f) { let k = 0; LEVELS.forEach(([min], i) => { if (f >= min) k = i; }); return k; }

function loadImg(src) { return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export class Fauna {
  constructor() { this.sheets = {}; this.list = []; this.ready = false; this.uid = 0; this.spawned = false; }

  async load() {
    const [idx, atlas] = await Promise.all([fetch('data/animals_sheets.json').then((r) => r.json()), loadAtlas('animals')]);
    await Promise.all(Object.entries(idx).map(async ([name, d]) => {
      const img = atlas.get(`animals/${name}.png`) || await loadImg(`assets/animals/${name}.png`);
      if (!img) return;
      const frames = { right: [], left: [] };
      for (let k = 0; k < d.frames; k++) {
        const r = canvasOf(d.w, d.h), l = canvasOf(d.w, d.h);
        r.getContext('2d').drawImage(img, k * d.w, 0, d.w, d.h, 0, 0, d.w, d.h);
        const lc = l.getContext('2d'); lc.translate(d.w, 0); lc.scale(-1, 1); lc.drawImage(r, 0, 0);
        frames.right.push(r); frames.left.push(l);
      }
      this.sheets[name] = { ...d, frames };
    }));
    this.ready = true;
  }

  blocked(world) {
    return (x, y) => {
      for (const [kx, ky, kw, kh] of KEEPOUT) if (x >= kx && x < kx + kw && y >= ky && y < ky + kh) return true;
      return !!world.collision.hit({ x: x - 4, y: y - 3, w: 8, h: 4 });
    };
  }

  spawnAll(world) {
    const blocked = this.blocked(world);
    this.list = [];
    let seed = 11;
    for (const [sp, variants, [x, y, r, n], box, names] of PLAN) {
      const home = { x, y, r, box };
      let gi = 0;
      for (const a of spawnGroup(sp, n, home, variants.length, seed++)) {
        const nm = names && names[gi++]; if (nm) { a.names = nm; }
        let ok = false;
        for (let k = 0; k < 20 && !ok; k++) { if (!blocked(a.x, a.y)) ok = true; else if (box) { a.x = box[0] + Math.random() * (box[2] - box[0]); a.y = box[1] + Math.random() * (box[3] - box[1]); } else { a.x = x + (Math.random() - .5) * r * 2; a.y = y + (Math.random() - .5) * r; } }
        if (!ok) continue;
        a.sheet = variants[a.variant % variants.length]; a.id = 5000 + this.uid++; a.follow = false;
        a.herdOf = sp === 'sheep' ? 1 : 0;
        this.list.push(a);
      }
    }
    this.all = this.list;
    this.spawned = true;
  }

  label(a) {
    const [pl, en, owner] = a.names, nm = language() === 'en' ? en : pl;
    return owner ? `${nm} · ${t(owner)}` : nm;
  }

  update(dt, { worldId, world, hour, player, bubbles, flags, sky }) {
    if (!this.ready) return;
    if (worldId !== HOME) return;
    if (!this.spawned) this.spawnAll(world);
    if (sky) this.list = this.all.filter((a) => a.follow || isWeatherOk(OUT_RULE[a.species], sky));
    this.syncCd = (this.syncCd || 0) - dt;
    if (flags && this.syncCd <= 0) { this.syncTame(flags); this.syncCd = 3; }
    const night = hour >= 21 || hour < 5;
    const ctx = { player: { x: player.x, y: player.y, running: !!(player.running && player.moving) }, night, blocked: this.blocked(world) };
    for (const a of this.list) {
      a.update(dt, ctx);
      // imię i właściciel pojawiają się, gdy gracz podejdzie blisko (raz na ~20 s)
      if (bubbles && a.names && a.state !== 'sleep') {
        a.nameCd = (a.nameCd || 0) - dt;
        if (a.nameCd <= 0 && Math.hypot(a.x - player.x, a.y - player.y) < 36) {
          const sh = this.sheets[a.sheet]; a.lift = 46 - ((sh ? sh.h : 20) + 6);
          bubbles.show(a, this.label(a), 3.2); a.nameCd = 20;
        }
      }
    }
    this.active = true;
  }


  // Reakcja zwierząt w pobliżu na emotkę gracza (world/emotes.js): groźba i hałas płoszą, psy i koty cieszą się z miłych gestów
  react(e, p, bubbles) {
    if (!this.active) return 0;
    let n = 0, said = 0;
    for (const a of this.list) {
      const d = Math.hypot(a.x - p.x, a.y - p.y), loud = e.loud || e.cls === 'mock';
      if (d > (loud ? 80 : 46) || a.state === 'sleep') continue;
      const friendly = e.tone === 'friendly' || e.tone === 'joy' || e.tone === 'respect';
      const pet = a.species === 'dog' || a.species === 'hound' || a.species === 'cat' || a.tame;
      if ((e.cls === 'hostile' || (loud && !friendly)) && !a.tame && a.sp.fear) {
        a._set('flee', a.sp.flies ? 'fly' : 'run', 1.4 + a.rand() * 1);
        if (a.sp.flies) a.airborne = a.timer + .4;
        a.target = { x: a.x + (a.x - p.x) * 3, y: a.y + (a.y - p.y) * 3 }; n++;
      } else if (pet && friendly && said < 2 && !bubbles.has(a)) {
        const sh = this.sheets[a.sheet]; a.lift = 46 - ((sh ? sh.h : 20) + 6);
        bubbles.show(a, '', 2.4, a.species === 'cat' ? 'note' : 'heart'); said++; n++;
      } else if (e.cls === 'hostile' && pet && said < 2 && !bubbles.has(a)) {
        const sh = this.sheets[a.sheet]; a.lift = 46 - ((sh ? sh.h : 20) + 6);
        bubbles.show(a, '', 2.4, 'sweat'); said++; n++;
      }
    }
    return n;
  }

  // zwierzę przed graczem (punkt twarzą do zwierzęcia): do głaskania i karmienia
  at(x, y) {
    if (!this.active) return null;
    let best = null, bd = 1e9;
    for (const a of this.list) {
      if (!PETTABLE.has(a.species)) continue;
      const sh = this.sheets[a.sheet]; if (!sh) continue;
      const dx = Math.abs(x - a.x), dy = y - a.y;
      if (dx <= Math.max(10, sh.w * .45) && dy >= -sh.h * .8 && dy <= 8) { const d = dx + Math.abs(dy); if (d < bd) { bd = d; best = a; } }
    }
    return best;
  }

  key(a) { return a.names ? `${a.species}:${a.names[0]}` : `${a.species}:${a.id}`; }
  stateOf(flags, a) { const s = (flags.animals ||= {}); return (s[this.key(a)] ||= { f: 0, pet: -1, petN: 0, fed: -1 }); }
  foodFor(a, inv) { return (FOOD[a.species] || []).find((id) => count(inv, id) > 0) || null; }

  // przywraca poziomy przyjaźni po wczytaniu gry
  syncTame(flags) { for (const a of this.all || []) { const s = (flags.animals || {})[this.key(a)]; a.tame = s ? levelOf(s.f) : 0; } }

  hint(a, flags) {
    const inv = ensureInv(flags), name = a.names ? (language() === 'en' ? a.names[1] : a.names[0]) : L('zwierzę', 'animal');
    const food = this.foodFor(a, inv), s = this.stateOf(flags, a);
    return food ? L(`Nakarm: ${name}`, `Feed ${name}`) : L(`Pogłaszcz: ${name}`, `Pet ${name}`) + ` (${LEVELS[levelOf(s.f)][language() === 'en' ? 2 : 1]})`;
  }

  interact(a, { flags, day, bubbles, play, player }) {
    const inv = ensureInv(flags), s = this.stateOf(flags, a), before = levelOf(s.f);
    const nm = a.names ? (language() === 'en' ? a.names[1] : a.names[0]) : '';
    const snd = (SOUND[a.species] || ['♥', '♥'])[language() === 'en' ? 1 : 0];
    let text, gain = 0;
    const food = this.foodFor(a, inv);
    if (food && s.fed !== day) {
      removeItem(inv, food, 1); s.fed = day; gain = 3;
      text = `${snd} ♥ ${L('(zjadł' + (a.species === 'hen' || a.species === 'duck' || a.species === 'cow' || a.species === 'sheep' || a.species === 'goat' ? 'a' : '') + ')', '(ate)')}`;
    } else if (s.pet !== day || s.petN < 3) {
      if (s.pet !== day) { s.pet = day; s.petN = 0; }
      s.petN++; gain = 1; text = `${snd} ♥`;
      if ((a.species === 'hen' || a.species === 'duck') && before >= 1 && s.egg !== day) { s.egg = day; addItem(inv, 'egg', 1); text += L('  (jajko!)', '  (an egg!)'); }
    } else text = `${snd}`;
    s.f += gain; a.tame = levelOf(s.f);
    if (a.tame > before) text = `${nm ? nm + ': ' : ''}${LEVELS[a.tame][language() === 'en' ? 2 : 1]} ♥♥`;
    // reakcja: zwierzę przystaje, patrzy na gracza, pokazuje dymek
    a._set('idle', 'idle', 2.5); a.dir = player.x > a.x ? 'right' : 'left';
    const sh = this.sheets[a.sheet]; a.lift = 46 - ((sh ? sh.h : 20) + 6);
    bubbles.show(a, text, 2.6); a.nameCd = 20;
    if (play) play('select');
  }

  animFor(a, sh) {
    const n = a.anim, has = (k) => sh.anims[k];
    const alias = { run: 'walk', sleep: 'sleep', fly: 'fly', attack: 'walk' };
    let k = alias[n] || n;
    if (!has(k)) {
      const busy = ['peck', 'graze', 'busy', 'sit', 'idle'];
      k = (n === 'walk' || n === 'run' || n === 'follow') ? 'walk' : (n === 'fly' ? 'walk' : busy.find(has) || 'idle');
      if (n === 'sleep') k = has('sleep') ? 'sleep' : 'idle';
      if (['sit', 'lick', 'sniff', 'scratch', 'honk', 'crow', 'coo', 'hop', 'preen', 'root', 'chew', 'headbutt', 'bray', 'swish'].includes(n) && !has(n)) k = has('busy') ? 'busy' : (has('graze') ? 'graze' : (has('peck') ? 'peck' : 'idle'));
    }
    return k;
  }

  sortables(worldId) {
    if (worldId !== HOME || !this.active) return [];
    const out = [];
    for (const a of this.list) {
      const sh = this.sheets[a.sheet]; if (!sh) continue;
      const k = this.animFor(a, sh), idxs = sh.anims[k];
      const fr = FR[a.anim === 'run' || a.state === 'flee' ? 'run' : (k === 'walk' ? 'walk' : (k === 'fly' ? 'fly' : 'idle'))];
      const f = idxs[Math.floor(a.t / fr) % idxs.length];
      const img = sh.frames[a.dir === 'left' ? 'left' : 'right'][f];
      out.push({ footY: Math.round(a.y), footX: Math.round(a.x), id: a.id, alpha: 1, x: Math.round(a.x) - sh.foot[0], y: Math.round(a.y) - sh.foot[1] + 1, img, ...lifeFx(a, sh) });
    }
    return out;
  }

  drawUnderlay(ctx, worldId) {
    if (worldId !== HOME || !this.active) return;
    ctx.fillStyle = 'rgba(29,26,51,0.34)';
    for (const a of this.list) {
      const sh = this.sheets[a.sheet]; if (!sh) continue;
      const rx = Math.max(3, Math.round(sh.w * .32)), ry = Math.max(1, Math.round(sh.h * .08));
      if (a.anim === 'fly' && a.airborne > 0) { ctx.globalAlpha = .5; }
      ctx.beginPath(); ctx.ellipse(Math.round(a.x), Math.round(a.y), rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
}
