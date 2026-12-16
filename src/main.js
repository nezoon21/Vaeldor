// Vaeldor: start gry i pętla. Rysowanie: r3d/renderer3d.js (2.5D, HD-2D), zasady obiektów: engine/objects.js.
// Grafika: assets/ (generowana z tools/art/export_game.py), mapa: data/maps, teksty: data/i18n.
import { loadAssets, TILE } from './gfx/assets.js';
import { ironJaw } from './gfx/ironjaw.js';
import { Gear, lookOf } from './gfx/gear.js';
import { loadMap, buildWorld } from './world/map.js';
import { loadTexts, t, nextLanguage } from './core/i18n.js';
import { GameTime, MINUTES_PER_SECOND } from './world/time.js';
import { Input } from './core/input.js';
import { loadKeybinds, keyOf, keyName } from './core/keybinds.js';
import { Camera } from './core/camera.js';
import { Player, SIT_DRINK_FRAME } from './entities/player.js';
import { Hud } from './ui/hud.js';
import { Renderer3D } from './r3d/renderer3d.js';
import { drawDebug } from './engine/debug.js';
import { snapshot, saveLocal, loadLocal, exportFile, importFile, SLOT_KEYS } from './core/save.js';
import { Npc } from './entities/npc.js';
import { Dialogue } from './ui/dialogue.js';
import { Shop } from './ui/shop.js';
import { ensureInv } from './world/economy.js';
import { Notify } from './ui/notify.js';
import { Bubbles } from './ui/bubbles.js';
import { Crowd } from './entities/crowd.js';
import { Fauna } from './entities/fauna.js';
import { Companion } from './entities/companion.js';
import { TavernLife } from './ui/tavernlife.js';
import { PauseMenu } from './ui/pause.js';
import { Chronicle } from './ui/chronicle.js';
import { toggleSound, play } from './ui/sfx.js';
import { Ambience } from './audio/ambience.js';
import { Music } from './audio/music.js';
import { Sheet } from './ui/sheet.js';
import { SkillTree } from './ui/skilltree.js';
import { setTreeData, treeData, ensureTree, points as treePoints, passTrial, grantQuestPoint, resetTree } from './world/skilltree.js';
import { CalendarWin } from './ui/calendar.js';
import { WorldMap, ensureMap } from './ui/worldmap.js';
import { equipItem, unequipSlot, setItemDefs, ensureChar, derived, prefActive, carried, gainXp, gainProf, addFeat } from './world/character.js';
import * as ST from './world/stones.js';
import { setIconLevels } from './ui/stoneart.js';
import { weaponFrame, onSprite, PAD } from './gfx/thorn_fx.js';
import { TRIAL, TRIAL_ALL } from './gfx/trial_fx.js';
import { loadout, onHit as elemOnHit, tick as elemTick, nova as elemNova, CAST as ECAST } from './world/elements.js';
import { ensureVit, tickVitals, restoreAll, applyUse, maxima } from './world/vitals.js';
import { Status } from './ui/status.js';
import { EmoteWheel } from './ui/emotewheel.js';
import { EmoteReactions, EMOTE } from './world/emotes.js';
import { Weather, TYPES as WX_TYPES } from './world/weather.js';
import { WeatherFx } from './gfx/weather_fx.js';
import { AmbientFx } from './gfx/ambient_fx.js';
import { GroundFx } from './gfx/ground_fx.js';
import { dateOf, awayDays, SEASONS } from './world/calendar.js';
import { shelterLevel, visibility } from './world/conditions.js';
import * as FC from './world/forecast.js';
import { MARKET_ON, marketScale } from './world/market.js';
import * as FS from './world/festival.js';
import { Archery } from './world/contest.js';
import { Fairs, hats } from './world/fairs.js';
import { seasonLook, forceSeason, forcedSeason } from './gfx/season_look.js';
import { Title } from './ui/title.js';
import { bootProgress, bootDone } from './ui/boot.js';
import { Creator, loadCreatorData, creatorRamps } from './ui/creator.js';
import { SAVE_KEY } from './core/save.js';
import { removeItem, addItem, count as invCount } from './world/economy.js';
import { ShopFloor } from './ui/shopfloor.js';
import { ForgeFloor } from './ui/forgefloor.js';
import * as FG from './world/forge.js';
import { FarmFloor } from './ui/farmfloor.js';
import { HomeFloor } from './ui/homefloor.js';
import * as FM from './world/farm.js';
import { Enemy } from './entities/enemy.js';
import { CombatFx } from './gfx/combat_fx.js';
import { WEAPONS } from './gfx/combat_fx.js';
import { MOVESET } from './gfx/great.js';
import { loadCombat, M, modeId, toggleMode, skillFor, skills as skillDefs, stanceOf, spearCfg, throwMode } from './world/combat_rules.js';
import { Arrow, Javelin } from './entities/projectile.js';
import { Skillbar } from './ui/skillbar.js';
import { QuickWheel } from './ui/quickwheel.js';
import { entryIcon, entryName, setElemSource } from './ui/quickentry.js';
import { ensureQuick, barEntries, applyAddon, SWAP_CD, SKILL_KEYS } from './world/quickbag.js';
import { Ult } from './gfx/ult.js';
import * as CR from './world/crime.js';
import { LockPick } from './ui/lockpick.js';
import { Gates } from './world/gates.js';
import { setDeckWorld, bridgeLights } from './r3d/bridges.js';
import { Prison } from './ui/prison.js';
import { npcState as relState, changeRelation as relChange } from './world/relations.js';
import { ensureShop } from './world/shopkeep.js';

const STEP = 1 / 60;          // stały krok logiki
const TARGET_TILES_W = 26;    // ile kafelków mniej więcej widać w poziomie
const AUTOSAVE_EVERY = 60;    // sekundy gry między autozapisami

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const hud = new Hud();

async function start() {
  window.__started = true;          // strażnik startu w index.html
  bootProgress(0.08);
  await loadTexts();
  bootProgress(0.18);
  hud.setStatic();
  hud.showMessage(t('ui.loading'), 30);
  const MAPS = ['hollowmere', 'tavern_interior', 'tavern_hall', 'tavern_room', 'tavern_room2', 'tavern_room3', 'tavern_room4', 'tavern_room5', 'tavern_room6', 'shop_interior', 'forge_interior', 'farm_interior', 'forester_interior', 'guard_interior', 'guard_jail', 'fence_cellar'];
  const jget = (u) => fetch(u).then((r) => r.json());
  // Wszystkie małe pliki danych naraz (wcześniej część czekała po kolei dalej w starcie)
  const early = Promise.all(['data/crowd.json', 'data/items.json', 'data/homes.json', 'data/farm.json', 'data/forge.json', 'data/crime.json', 'data/stones.json'].map(jget));
  const creatorP = loadCreatorData();
  const [assets, npcData, enemyData, , ...maps] = await Promise.all([
    loadAssets(), jget('data/npcs.json'), jget('data/enemies.json'), loadCombat(), ...MAPS.map((m) => loadMap(`data/maps/${m}.json`)),
  ]);
  const [crowdCfg, itemsData, homesData, farmData, forgeData, crimeData, stonesData] = await early;
  bootProgress(0.6);
  const worlds = {};
  MAPS.forEach((m, i) => { worlds[m] = buildWorld(maps[i], assets, { testBlockedEntrance: params.get('test') === 'wejscie' }); });
  // Start jak w dokumencie świata: w tawernie. ?mapa=hollowmere zaczyna na zewnątrz.
  // Jeśli jest zapis, gra go kontynuuje (chyba że adres wymusza podgląd: ?mapa, ?czas, albo ?nowa=1).
  const forced = params.has('mapa') || params.has('czas') || params.has('nowa') || params.has('test');
  const saved = forced ? null : loadLocal();
  let worldId = worlds[params.get('mapa')] ? params.get('mapa') : 'tavern_interior';
  let world = worlds[worldId];
  const errorCount = Object.values(worlds).reduce((n, w) => n + w.report.errors.length, 0);

  // ?czas=22 ustawia godzinę startu (podgląd nocy); domyślnie 9:00
  const startHour = params.has('czas') ? Number(params.get('czas')) : 9;
  const time = new GameTime(1, startHour * 60);
  // Pogoda (zależna od pory roku, deterministyczna) i jej efekty. ?pogoda=rain|snow|fog|windy|cloudy|clear wymusza podgląd, P przełącza.
  const weather = new Weather();
  const wfx = new WeatherFx();
  const afx = new AmbientFx();
  const gfx = new GroundFx();
  const WX_FORCE = { burza: 'storm', sniezyca: 'blizzard', upal: 'heat', deszcz: 'rain', snieg: 'snow', mgla: 'fog', wiatr: 'windy', chmury: 'cloudy', slonce: 'clear' };
  if (params.has('pogoda')) weather.force(WX_FORCE[params.get('pogoda')] || params.get('pogoda'));
  // Podgląd pory roku (wygląd i długość dnia): ?pora=wiosna|lato|jesien|zima albo Shift+P
  const SUN = { spring: 0, summer: 1, autumn: 0, winter: -1 };
  const setSeason = (s) => { forceSeason(s); time.sunForce = forcedSeason() ? SUN[forcedSeason()] : undefined; };
  const PORA = { wiosna: 'spring', lato: 'summer', jesien: 'autumn', zima: 'winter' };
  if (params.has('pora')) setSeason(PORA[params.get('pora')] || params.get('pora'));
  let slipTold = false, warnDay = 0, newsDay = 0, bannerDay = 0, festNews = 0, festBanner = 0;
  const hudClock = () => {
    const d = dateOf(time.day);
    const hh = String(Math.floor(time.minutes / 60)).padStart(2, '0'), mm = String(Math.floor(time.minutes % 60)).padStart(2, '0');
    const sky = t(`wx.${weather.type}`).toLowerCase() + (weather.wind > 0.7 && weather.type !== 'blizzard' && weather.type !== 'storm' ? `, ${t('wx.windy').toLowerCase()}` : '');
    const extra = d.holiday ? t(`cal.holiday.${d.holiday}`) : d.market ? t('cal.market') : sky;
    const sub = `${t(`cal.season.${d.season}`)} · ${extra}`;
    hud.setTime(`${hh}:${mm}`);
    hud.setDate(`${t(`cal.wd.${d.weekday}`)}, ${d.dom} ${t(`cal.monthg.${d.month}`)}`, sub, d.holiday ? 'holiday' : d.market ? 'market' : '',
      `${d.dom} ${t(`cal.monthg.${d.month}`)} · ${t(`cal.season.${d.season}`)}`, `wx_${weather.type}`);
  };
  loadKeybinds();
  const input = new Input(canvas);
  const camera = new Camera();
  // Renderer 2.5D (HD-2D, src/r3d, docs/plan_25d.md); stary renderer 2D usunięty 10.12.2026
  const renderer = new Renderer3D(canvas, TILE, TARGET_TILES_W);
  const player = new Player(world.spawn.x, world.spawn.y, assets.hero);
  // NPC z rutynami (data/npcs.json); ich podstawy blokują ruch na każdej mapie
  const npcs = Object.entries(npcData).filter(([id]) => !id.startsWith('_')).map(([id, d]) => new Npc(id, d, assets.npcs[d.sprite]));
  for (const w of Object.values(worlds)) w.collision.dynamic.push(...npcs);
  // NPC tła: dymki, tłum na ulicach (data/crowd.json) i życie tawerny (kości, nuty barda, śpiący)
  const bubbles = new Bubbles(renderer);
  const companion = new Companion();
  const fauna = new Fauna(); fauna.load();      // zwierzęta Hollowmere (assets/animals, entities/animals.js)
  const crowd = new Crowd({ npcGfx: assets.npcs, sprites: assets.sprites, cfg: crowdCfg, bubbles, t });
  const festival = new FS.Festival(assets.sprites);
  festival.npcGfx = assets.npcs; festival.bubbles = bubbles; festival.say = t;
  const archery = new Archery(assets.sprites), fairs = new Fairs(assets.sprites);
  if (params.has('swieto')) FS.forceFestival({ latarnie: 'lanterns', przesilenie: 'solstice', dozynki: 'harvest', odwilz: 'thaw', kowale: 'smiths', turniej: 'archery', targ: 'farmfair', lowy: 'hunt' }[params.get('swieto')] || null);
  const tavernLife = new TavernLife(npcs, bubbles, t);
  // Przeciwnicy z data/enemies.json: miejsce lęgowe przesuwane na wolny teren; blokują ich teren i NPC, ale nie ciało gracza (żeby nie utknąć w nakładających się podstawach)
  const fx = new CombatFx();
  player.greatFx = fx.great;
  const enemies = enemyData.spawns.map((sp, i) => {
    const def = enemyData[sp.type], e = new Enemy(i, sp.type, def, assets.npcs[def.sprite], sp), w = worlds[sp.map];
    outer: for (let r = 0; r <= 60; r += 6) for (let a = 0; a < 8; a++) {
      const x = sp.at[0] + Math.cos(a * Math.PI / 4) * r, y = sp.at[1] + Math.sin(a * Math.PI / 4) * r;
      if (x < 12 || y < 12 || x > w.w * TILE - 12 || y > w.h * TILE - 12) continue;
      if (!w.collision.hit(e.baseRect(x, y))) { e.home = { x, y }; e.reset(); break outer; }
    }
    return e;
  });
  const dialogue = new Dialogue();
  bootProgress(0.72);
  const items = itemsData;
  setItemDefs(items);
  ST.setup(stonesData, items);
  setIconLevels((kind) => ST.levelOfStone(flags, kind));   // kropki mistrzostwa na ikonach kamieni
  const gear = new Gear(assets.hero); gear.load().catch((e) => console.warn('gear', e));
  const creatorData = await creatorP; gear.addRamps(creatorRamps(creatorData));   // wygląd sprzętu na bohaterze (tools/art/export_gear.py)
  let gearT = 0;
  window.__gear = gear;
  const shop = new Shop(items);
  shop.stolenOf = (id) => CR.stolenOf(flags, id);
  const sheet = new Sheet();
  const tree = new SkillTree();
  setTreeData(await (await fetch('data/skilltree.json')).json());
  const calwin = new CalendarWin();
  const wmap = new WorldMap();
  let sinceSave = 0;
  window.__getFlags = () => flags;
  let flags = {};             // miejsce na stan fabuły, zadań itp. (zapisywane razem z grą)
  ensureInv(flags);           // ekwipunek: flags.inv (srebrniki + przedmioty)
  // Do testów: ?srebro=500 w adresie dodaje srebrniki przy starcie, a w konsoli przeglądarki vaeldor.giveMoney(500) w dowolnej chwili
  const giveMoney = (n) => { ensureInv(flags).gold += Number(n) || 0; play('coin'); return ensureInv(flags).gold; };
  // Debug: wszystkie przedmioty wyposażenia i kamienie do plecaka. ?wszystko=1 (raz przy starcie) albo w konsoli: vaeldor.giveAll()
  const giveAll = (n = 1) => {
    const inv = ensureInv(flags), got = [];
    for (const [id, it] of Object.entries(items)) if (it && (it.slot || it.gem || id === 'lockpick') && !String(id).startsWith('_')) { if (!invCount(inv, id)) addItem(inv, id, n); got.push(id); }
    if (inv.gold < 100000) inv.gold = 500099;      // dużo kasy na testy: 5000 złotych i 99 srebrników
    play('select');
    return got.length;
  };
  window.vaeldor = Object.assign(window.vaeldor || {}, { giveAll });
  if (params.has('srebro')) ensureInv(flags).gold += Number(params.get('srebro')) || 0;
  ensureChar(flags);          // postać: flags.char (poziom, PD, atrybuty, rasa, zawody, Księga Czynów)
  ensureVit(flags);           // zdrowie, mana, kondycja: flags.vit
  ensureMap(flags);           // mapa świata: flags.map (odkryte kontynenty, mgła)

  let elapsed = 0;
  let fps = 60;
  let debugOn = false;
  let msgKey = null;          // ostatnia wiadomość, żeby przetłumaczyć ją po zmianie języka
  let WORLD_W = world.w * TILE, WORLD_H = world.h * TILE;
  const worldLights = (w) => [...w.objects.flatMap((o) => o.lights), ...(w.id === 'hollowmere' ? bridgeLights() : []), ...((w.indoor && w.indoor.lights) || []).map(([x, y, r, s]) => ({ x, y, r, strength: s }))];
  setDeckWorld(world.id);
  let lights = worldLights(world);   // stoją w miejscu, wariant C
  let fade = 0, fadeDir = 0, pending = null;              // przejście przez drzwi: ściemnienie i rozjaśnienie

  let floor = null;           // sklep Maeve (ui/shopfloor.js), tworzony niżej
  let forge = null;           // kuźnia Brogana (ui/forgefloor.js)
  let farm = null;            // dom farmera Pella (ui/farmfloor.js)
  let homes = [];             // chata leśnika i strażnica (ui/homefloor.js)
  const homesCfg = homesData;
  const farmCfg = farmData;
  const forgeCfg = forgeData;
  function enterWorld(to, at, facing) {
    worldId = to;
    world = worlds[to];
    WORLD_W = world.w * TILE; WORLD_H = world.h * TILE;
    camera.resize(renderer.viewW, renderer.viewH);
    lights = worldLights(world); setDeckWorld(to);
    player.seat = null; player.drinkT = -1; player.sleep = null; player.act = null; player.jump = null;
    player.x = at[0]; player.y = at[1]; player.facing = facing || 'down';
    player.ghosts = []; player.dust = [];
    camera.snap(player.x, player.y - 20, WORLD_W, WORLD_H);
    if (floor) floor.onEnterWorld(to);
    if (forge) forge.onEnterWorld(to);
    if (farm) farm.onEnterWorld(to);
    for (const h of homes) h.onEnterWorld(to);
    if (to === 'guard_jail' && CR.ensureCrime(flags).jail) prison.show(prisonCtx());
  }
  let fadeRate = 4;
  function travel(link) {
    if (fadeDir) return;
    pending = link;
    fadeRate = link.sleep ? 1.1 : 7;
    fadeDir = 1;
  }

  function resize() {
    renderer.resize();
    camera.resize(renderer.viewW, renderer.viewH);
  }
  window.addEventListener('resize', resize);
  resize();
  camera.snap(player.x, player.y - 20, WORLD_W, WORLD_H);

  const say = (key, seconds = 6, vars) => { msgKey = [key, vars]; hud.showMessage(t(key, vars), seconds); };
  // Komunikaty Systemu „Vaeldor Online” (zapis, wczytanie, relacje): osobne, chłodne okienka
  const notify = new Notify();
  const sys = (key, kind = 'info', vars) => notify.push(t(key, vars), { kind });

  // ---- włamania, straż i cela (world/crime.js, ui/lockpick.js, ui/prison.js, dane data/crime.json)
  bootProgress(0.88);
  const crimeCfg = crimeData;
  const lockpick = new LockPick();
  // Mury i bramy Hollowmere (world/gates.js). „Swój” = wynajęty pokój u Odo albo znajomość ze strażą/karczmarzem.
  const gates = new Gates({
    gfx: assets.npcs.guard, bubbles, dialogue, player: () => player,
    isLocal: () => roomPaid() || ['guard', 'innkeeper'].some((id) => relState(flags, id).rel >= 30),
    wanted: () => CR.wanted(flags, crimeCfg),
    pay: (n) => { const inv = ensureInv(flags); if (inv.gold < n) return false; inv.gold -= n; play('coin'); return true; },
    say: (key, vars) => say(key, 5, vars),
    warp: (x, y) => { player.x = x; player.y = y; },
  });
  gates.attach(worlds.hollowmere);
  const prison = new Prison();
  const OWNER_OF_MAP = { forester_interior: 'forester', farm_interior: 'farmer', forge_interior: 'smith', shop_interior: 'shopkeeper' };
  const JAIL_EXIT = { to: 'hollowmere', at: [990, 798], facing: 'down' };
  const pickStyle = (key) => Number(params.get('zamek')) || (crimeCfg.locks[key] && crimeCfg.locks[key].style) || 1;
  let alarm = null;               // {t, world, x, y, masked}: ktoś krzyczy, straż nadchodzi
  let breakIn = null;             // {gate, snap}: włamanie w toku, po wyjściu nowe przedmioty = kradzione
  let lastCrimeDay = 0, susT = 0;
  // ?wytrychy=N: uzupełnia wytrychy do N po starcie i po każdym wczytaniu zapisu (Kontynuuj, F9)
  const giveLockpicks = () => { if (!params.has('wytrychy')) return; const inv = ensureInv(flags), n = Number(params.get('wytrychy')) || 3, have = invCount(inv, 'lockpick'); if (have < n) addItem(inv, 'lockpick', n - have); };
  giveLockpicks();
  const gateState = (gate) => {
    if (gate === 'shop') return floor.canEnter();
    if (gate === 'forge') return forge.canEnter();
    if (gate === 'farm') return farm.canEnter();
    const h = homes.find((x) => x.cfg.gate === gate);
    return h ? h.canEnter() : null;
  };
  const lockKey = (tg) => {
    if (!tg) return null;
    if (tg.lock) return tg.lock;
    if (tg.enter && tg.gate && crimeCfg.locks[tg.gate]) { const g = gateState(tg.gate); if (g && !g.ok) return tg.gate; }
    return null;
  };
  // Kto widzi gracza: NPC w tej mapie, przechodnie, strażnik; właściciel w swoim domu widzi zawsze
  function witnessScan(key, spec) {
    const L = crimeCfg.locks[key] || {}, owner = L.owner || OWNER_OF_MAP[worldId];
    const people = [];
    for (const n of npcs) if (n.present && n.mapId === worldId) people.push({ id: n.id, ref: n, x: n.x, y: n.y - 6, facing: n.facing, kind: n.id === 'guard' ? 'guard' : 'npc', owner: !!world.indoor && n.id === owner });
    if (worldId === 'hollowmere') for (const w of crowd.walkers) people.push({ id: 'w' + w.id, ref: w, x: w.x, y: w.y - 6, facing: w.facing, kind: 'walker' });
    const lit = lights.some((l) => l.strength >= 0.3 && Math.hypot(l.x - player.x, l.y - player.y) < l.r * 0.75);
    return CR.scan(crimeCfg, { x: player.x, y: player.y, people, darkness: world.indoor ? 0.3 : time.darkness(), lit, crouch: spec.sneaking, masked: spec.masked, vis: world.indoor ? 1 : visibility(weather) });
  }
  function startPick(key, onOpen, after) {
    const inv = ensureInv(flags), c = CR.ensureCrime(flags), L = crimeCfg.locks[key];
    if (!invCount(inv, 'lockpick')) { say('crime.door_nopick', 6); return false; }
    if (L.lvl - c.lp.lvl >= 4) { say('crime.too_hard', 6); return false; }
    const spec = { sneaking: player.crouch, masked: CR.isMasked(flags, items) };
    player.moving = false; player.running = false; player.crouch = true; player.act = null;
    hud.hideMessage();
    lockpick.start({
      style: pickStyle(key), lvl: L.lvl, skill: c.lp.lvl, picks: invCount(inv, 'lockpick'),
      rate: () => witnessScan(key, spec).rate,
      onBreak: () => { removeItem(inv, 'lockpick'); return invCount(inv, 'lockpick'); },
      onTick: (dt) => time.update(dt, 4),
      onEnd: (res) => {
        player.crouch = spec.sneaking;
        if (res === 'open') {
          const ups = CR.gainLockXp(flags, 6 + L.lvl * 6);
          if (ups) sys('crime.skill_up', 'good', { lvl: c.lp.lvl });
          onOpen();
        } else if (res === 'spotted') { if (key !== 'cell') startAlarm(witnessScan(key, spec).best, spec.masked, key); }
        else if (res === 'nopicks') say('crime.failed', 6);
        else say('crime.cancel', 4);
        if (after) after(res);
      },
    });
    return true;
  }
  function pickDoor(tg) {
    const key = tg.gate;
    startPick(key, () => {
      say('crime.opened', 4);
      breakIn = { gate: key, snap: { ...ensureInv(flags).items } };
      travel(tg.enter);
    });
  }
  function chestInteract(tg) {
    const k = `${worldId}:${tg.x},${tg.y}`, c = CR.ensureCrime(flags);
    if (c.opened[k] && time.day - c.opened[k] < 3) { say('crime.chest_empty', 5); return; }
    if (!invCount(ensureInv(flags), 'lockpick')) { say('crime.chest_nopick', 5); return; }
    startPick(tg.lock, () => {
      c.opened[k] = time.day;
      const loot = CR.rollLoot(crimeCfg, tg.lock), inv = ensureInv(flags), list = [];
      for (const [id, n] of Object.entries(loot)) {
        if (id === '_gold') { inv.gold += n; list.push(`${n} sr`); continue; }
        addItem(inv, id, n); CR.addStolen(flags, id, n); if (breakIn) breakIn.snap[id] = (breakIn.snap[id] || 0) + n;
        list.push(`${t(`item.${id}`)} ×${n}`);
      }
      say('crime.loot', 7, { list: list.join(', ') }); play('select');
    });
  }
  function finishBreakIn() {                    // nowe przedmioty po włamaniu do budynku = kradzione
    if (!breakIn) return;
    const inv = ensureInv(flags);
    let took = 0;
    for (const [id, n] of Object.entries(inv.items)) { const d = n - (breakIn.snap[id] || 0); if (d > 0) { CR.addStolen(flags, id, d); took += d; } }
    if (took && breakIn.gate === 'shop') ensureShop(flags).sure = true;      // po włamaniu do sklepu Maeve na pewno zauważy braki następnego dnia
    breakIn = null;
  }
  function startAlarm(spotter, masked, key) {
    CR.onSpotted(flags, crimeCfg, items, time.day, masked);
    const who = (spotter && spotter.ref) || { x: player.x, y: player.y - 30 };
    bubbles.show(who, t(masked ? 'crime.shout_masked' : `crime.shout_${1 + Math.floor(Math.random() * 3)}`), 4.5);
    alarm = { t: 7, world: worldId, x: player.x, y: player.y, masked };
    let gd = npcs.filter((n) => n.id === 'guard' && n.present && n.mapId === worldId)[0];       // strażnik biegnie po gracza
    if (!gd) {                                                                                    // brak strażnika na mapie: wpada przez wyjście
      gd = npcs.find((n) => n.id === 'guard');
      if (gd) { const ex = (world.exits && world.exits[0]) ? world.exits[0].rect : null; gd.x = ex ? ex.x + ex.w / 2 : player.x + 120; gd.y = ex ? ex.y + ex.h / 2 : player.y; gd.chase = { t: 16, dist: 999, map: worldId }; }
    }
    if (gd) { gd.chase = { ...(gd.chase || {}), t: 16, dist: 999 }; alarm.guard = gd; bubbles.show(gd, t('crime.guard_run'), 3.5); fx.shake(1.5); }
    sys('crime.spotted', 'bad'); sys(masked ? 'crime.suspect_masked' : 'crime.suspect_known', masked ? 'info' : 'bad');
    const owner = (crimeCfg.locks[key] || {}).owner || OWNER_OF_MAP[worldId];
    if (!masked && owner) {
      relChange(relState(flags, owner), -20);
      if (owner === 'shopkeeper') { const sh = ensureShop(flags); sh.thefts += 1; sh.banUntil = time.day + 3; }
    }
    play('alarm');
  }
  function arrestPlayer() {
    alarm = null; finishBreakIn();
    const r = CR.arrest(flags, crimeCfg, items, time.day, time.hour);
    sys('crime.caught', 'bad');
    const list = Object.entries(r.taken).map(([id, n]) => `${t(`item.${id}`)} ×${n}`).join(', ');
    if (list) sys('crime.confiscated', 'bad', { list });
    if (r.fine) sys('crime.fined', 'bad', { n: r.fine });
    sys('crime.rep_down', 'warn', { n: CR.ensureCrime(flags).rep });
    player.atk = null; player.crouch = false; player.act = null; player.moving = false;
    travel({ to: 'guard_jail', at: [100, 106], facing: 'down' });
    fadeRate = 1.2; play('cell');
  }
  function alarmTick(dt) {
    if (!alarm) return;
    alarm.t -= dt;
    const gd = alarm.guard;
    if (gd) {
      if (worldId !== alarm.world || !gd.present || !gd.chase) { gd.chase = null; alarm.guard = null; }
      else if (gd.chase.dist < 22 && !alarm.caught) {                 // scenka: chwyt, okrzyk, wygaszenie
        alarm.caught = 1; gd.chase.t = 99; player.speedMul = 0; player.atk = null; player.moving = false;
        bubbles.show(gd, t('crime.caught_line'), 2.4); fx.shake(4); fx.flashWhite && fx.flashWhite(0.25); play('hit');
        alarm.t = 0.9;
      }
      else if (alarm.caught) { if (alarm.t <= 0) { gd.chase = null; player.speedMul = 1; arrestPlayer(); return; } return; }
      else if (gd.chase.t <= 0) { gd.chase = null; alarm.guard = null; }
    }
    if (alarm.t > 0 || (alarm.guard && alarm.guard.chase)) return;
    const a = alarm; alarm = null;
    if (worldId === a.world && Math.hypot(player.x - a.x, player.y - a.y) < 280) { alarm = a; arrestPlayer(); } else sys('crime.escaped', 'good');
  }
  function wantedTick() {
    if (!CR.wanted(flags, crimeCfg) || fadeDir || alarm || worldId === 'guard_jail' || CR.isMasked(flags, items)) return;
    for (const n of npcs) if (n.id === 'guard' && n.present && n.mapId === worldId && Math.hypot(n.x - player.x, n.y - player.y) < 64) { say('crime.wanted_guard', 4); arrestPlayer(); return; }
  }
  function suspicionTick(dt) {
    susT -= dt; if (susT > 0) return; susT = 4;
    if (!CR.looksLikeSuspect(flags, items, time.day, crimeCfg)) return;
    for (const n of npcs) {
      if (!n.present || n.mapId !== worldId || Math.hypot(n.x - player.x, n.y - player.y) > 70) continue;
      const st = relState(flags, n.id, n.def.startRelation ?? 0);
      if (st.daily.sus === time.day) continue;
      st.daily.sus = time.day; relChange(st, crimeCfg.suspicion.relPerMeet);
      bubbles.show(n, t('crime.suspicion', { name: t(n.def.name) }), 3.5);
    }
  }
  // ---- cela
  const guardRel = () => { const g = npcs.find((n) => n.id === 'guard'); return relState(flags, 'guard', g ? g.def.startRelation ?? 0 : 0).rel; };
  const leaveJail = (msgKey) => { prison.hide(); say(msgKey, 7); travel({ ...JAIL_EXIT }); };
  function prisonCtx() {
    const c = CR.ensureCrime(flags), inv = ensureInv(flags);
    return {
      intro: t('jail.arrive', { days: c.jail ? c.jail.days : 0 }),
      info: () => (c.jail ? t('jail.sentence', { days: c.jail.days, until: c.jail.until }) + ' · ' + t('jail.rep', { rep: c.rep }) + ` · ${inv.gold} sr` : ''),
      rows: () => {
        const j = c.jail; if (!j) return [];
        const bribeCost = crimeCfg.jail.bribeBase + j.days * 12 + c.record * 5;
        return [
          { id: 'serve', label: t('jail.serve'), desc: t('jail.serve_d') },
          { id: 'bail', label: t('jail.bail', { n: j.bail }), desc: t('jail.bail_d'), off: inv.gold < j.bail ? t('jail.bail_poor') : '' },
          { id: 'bribe', label: t('jail.bribe', { n: bribeCost }), desc: t('jail.bribe_d'), off: inv.gold < bribeCost ? t('jail.bail_poor') : '' },
          { id: 'escape', label: t('jail.escape'), desc: t('jail.escape_d'), off: invCount(inv, 'lockpick') ? '' : t('jail.escape_no') },
        ];
      },
      act: (id) => {
        if (id === 'serve') {
          const days = CR.serve(flags, time.day);
          time.day += days; time.minutes = 8 * 60; restoreAll(flags);
          leaveJail('jail.served'); return { close: true };
        }
        if (id === 'bail') { if (CR.bail(flags)) { leaveJail('jail.free'); return { close: true }; } return { msg: t('jail.bail_poor') }; }
        if (id === 'bribe') {
          const r = CR.bribe(flags, crimeCfg, guardRel());
          if (r.ok) { leaveJail('jail.bribe_ok'); return { close: true }; }
          return { msg: r.why === 'poor' ? t('jail.bail_poor') : t('jail.bribe_fail') };
        }
        if (id === 'escape') {
          prison.hide();
          const started = startPick('cell', () => { CR.release(flags, true); say('jail.escape_ok', 7); travel({ ...JAIL_EXIT }); }, (res) => {
            if (res === 'open') return;                              // wynik inny niż otwarcie: wracamy do okna celi
            if (res === 'nopicks' || res === 'spotted') { CR.failEscape(flags, crimeCfg); sys('jail.escape_fail', 'bad'); }
            prison.show(prisonCtx());
          });
          if (!started) { prison.show(prisonCtx()); return { close: false }; }
          return { close: false };
        }
        return {};
      },
    };
  }
  // PD, zawody i czyny: jedno miejsce, które zgłasza awanse oknami Systemu
  function giveXp(n) {
    const r = gainXp(flags, n);
    giveXp.last = r.gain;
    if (r.levels && treeData() && r.level >= treeData().openLevel && r.level - r.levels < treeData().openLevel) sys('tree.opened', 'good');
    if (r.levels) sys('sys.levelup', 'good', { level: r.level, n: ensureChar(flags).free });
    if (r.ranks) sys('sys.rank', 'good', { rank: ensureChar(flags).raceRank });
    return r.gain;
  }
  function giveProf(id, n) { if (gainProf(flags, id, n)) sys('sys.prof', 'good', { name: t(`prof.${id}`), lvl: ensureChar(flags).prof[id].lvl }); }
  function feat(id, xp = 10) { if (addFeat(flags, id, time.day)) { sys('sys.feat', 'good', { name: t(`feat.${id}`) }); giveXp(xp); } }
  dialogue.onShop = (npc) => shop.show(flags, time, npc, (n, r) => {
    feat('first_trade'); giveProf('trade', 5); giveXp(5);
    if (r.levelUp) { sys('sys.relation', 'good', { name: t(n.def.name), level: t(r.levelUp.key) }); giveXp(20); }
  });
  // Sklep Maeve: koszyk, stoiska, kasa, kradzież (ui/shopfloor.js)
  floor = new ShopFloor({
    assets, items, shop, npcs, time, player, say, sys, feat, giveProf, giveXp,
    flags: () => flags, worldId: () => worldId,
    leave: () => travel({ to: 'hollowmere', at: [855, 590], facing: 'down', fromShop: true }),
  });
  forge = new ForgeFloor({
    assets, items, shop, cfg: forgeCfg, npcs, time, player, say, sys, feat, giveProf, giveXp,
    flags: () => flags, worldId: () => worldId, world: () => world,
  });
  farm = new FarmFloor({
    assets, items, shop, cfg: farmCfg, npcs, time, player, say, sys, feat, giveProf, giveXp,
    flags: () => flags, worldId: () => worldId, world: () => world,
  });
  homes = Object.values(homesCfg).map((cfg) => new HomeFloor({
    cfg, npcs, time, player, say, flags: () => flags, worldId: () => worldId, world: () => world,
  }));
  for (const h of homes) h.onEnterWorld(worldId);
  farm.onEnterWorld(worldId);     // start bezpośrednio w domu farmera (?mapa=farm_interior) też podpina animacje
  dialogue.visible = (k) => (k.startsWith('stone:') ? ST.questOpen(flags, k.slice(6)) : ['orderReady', 'hasOrders'].includes(k) ? forge.visible(k) : floor.visible(k));
  // ---- paser: skup kradzionych rzeczy i zlecenia (data/crime.json: fence.jobs)
  shop.onFenceSale = (id, n) => { const c = CR.ensureCrime(flags); c.stolen[id] = Math.max(0, (c.stolen[id] || 0) - n); if (c.job) c.job.got += n; CR.cleanStolen(flags); };
  function fenceAction(npc, tp) {
    if (tp.action !== 'fence_job') return null;
    const c = CR.ensureCrime(flags), jobs = crimeCfg.fence.jobs, done = c.jobsDone || 0;
    if (c.job && c.job.got >= c.job.need) {
      ensureInv(flags).gold += c.job.reward; sys('fence.sys_job', 'good', { n: c.job.reward }); play('coin');
      const r = c.job.reward; c.job = null; c.jobsDone = done + 1;
      return { lines: [{ key: 'fence.job_done', vars: { reward: r } }] };
    }
    if (c.job) return { lines: [{ key: 'fence.job_open', vars: c.job }] };
    const j = jobs[done];
    if (!j) return { lines: ['fence.job_all'] };
    if (c.rep > j.rep) return { lines: ['fence.job_none'] };
    c.job = { need: j.need, reward: j.reward, got: 0 };
    return { lines: [{ key: 'fence.job_new', vars: c.job }] };
  }
  dialogue.onAction = (npc, tp) => (tp.action === 'weather' ? { lines: FC.talkLines(npc.id, npc.def.order, time.day, weather.type) } : tp.action === 'stone_quest' ? stoneQuest(tp) : npc.id === 'fence' ? fenceAction(npc, tp) : npc.id === FG.NPC_ID ? forge.onAction(npc, tp) : npc.id === FM.NPC_ID ? farm.onAction(npc, tp) : floor.onAction(npc, tp));
  function stoneQuest(tp) {
    const r = ST.talk(flags, tp.quest);
    if (r.got) { sys('stone.got', 'good', { name: t(`item.${r.got}`) }); play('coin'); giveXp(30); }
    return { lines: r.lines };
  }
  // do oceny efektów: ] i [ wkładają kolejny kamień próbny (poziom 3) w duży miecz
  const TRYOUT = params.has('probne') || params.has('wszystko');
  let trialAt = -1;
  function cycleTrial(d) {
    const c = ensureChar(flags);
    trialAt = trialAt < 0 && d < 0 ? TRIAL.length - 1 : (trialAt + d + TRIAL.length) % TRIAL.length;
    const k = TRIAL[trialAt];
    const inv = ensureInv(flags);
    if (c.equip.weapon !== 'split_blade' && c.equip.weapon !== 'fang_blade') { addItem(inv, 'split_blade', 1); equipItem(flags, 'split_blade', 'weapon'); }   // stara broń i tarcza wracają do plecaka
    const gems = (c.mods.weapon && c.mods.weapon.gems) || [null, null], old = gems[1];
    if (old && items[old] && !items[old].trial) addItem(inv, old, 1);       // zdobyty kamień nie ginie
    c.mods.weapon = { gems: [gems[0] === old ? null : gems[0] || null, `${k}_stone`] };
    if (!flags.stones) flags.stones = { xp: {} };
    flags.stones.xp[k] = 600; elemLc = null; elemL();
    sys('stone.trial', 'good', { n: TRIAL_ALL.indexOf(k) + 1, all: TRIAL_ALL.length, name: t('support.' + k) });
  }
  dialogue.onLevelUp = (npc, level) => { sys('sys.relation', 'good', { name: t(npc.def.name), level: t(level.key) }); giveXp(25); };


  // ---- pokoje w tawernie: wynajem u karczmarza, łóżko, sen do rana
  const absMin = () => time.day * 1440 + time.minutes;
  const roomPaid = () => !!(flags.inn && absMin() < flags.inn.until);
  // numer pokoju przydziela karczmarz przy wynajmie (flags.inn.room 1-6); każdy pokój ma własną mapę i łóżko
  const ROOM_MAPS = { 1: ['tavern_room', 44, 106], 2: ['tavern_room2', 50, 104], 3: ['tavern_room3', 44, 104], 4: ['tavern_room4', 116, 106], 5: ['tavern_room5', 110, 104], 6: ['tavern_room6', 116, 104] };
  const bedSpot = () => { const [world, x, y] = ROOM_MAPS[(flags.inn && flags.inn.room) || 1]; return { world, at: [x, y], facing: 'down' }; };
  dialogue.onRoom = (npc) => {
    const inv = ensureInv(flags), K = `npc.${npc.id}.`;
    const price = (npc.def.room && npc.def.room.price) || 15;
    if (roomPaid()) return [K + 'room_have', K + 'room_num' + ((flags.inn && flags.inn.room) || 1)];
    if (inv.gold < price) return [K + 'room_poor'];
    inv.gold -= price;
    // ważny do 10:00 następnego ranka (albo tego samego, gdy wynajmujesz przed 10:00)
    flags.inn = { until: (time.minutes < 600 ? time.day : time.day + 1) * 1440 + 600, room: 1 + Math.floor(Math.random() * 6) };
    flags.respawn = { ...bedSpot() };
    play('coin');
    sys('inn.rented', 'good', { price });
    return [K + 'room_ok1', K + 'room_ok2', K + 'room_num' + flags.inn.room];
  };
  // Kufel: Odo pierwszy dnia daje gratis (def.ale.free), kolejne i cały kufel od Revy płatne (def.ale.price, domyślnie 4 sr)
  dialogue.onAle = (npc, fresh) => {
    const inv = ensureInv(flags), K = `npc.${npc.id}.`, cfg = npc.def.ale || {};
    const price = cfg.price ?? 4;
    if (fresh && cfg.free !== false) { addItem(inv, 'ale', 1); play('select'); return [K + 'ale1', K + 'ale_take']; }
    if (inv.gold < price) return [K + 'ale_again'];
    inv.gold -= price; addItem(inv, 'ale', 1); play('coin');
    return [K + (fresh ? 'ale_take' : 'ale_buy')];
  };
  function useBed() {
    if (!roomPaid()) { say('inn.bed_no', 6); return; }
    if (time.darkness() < 0.3) { say('inn.not_tired', 6); return; }
    const bed = world.objects.find((o) => o.name === 'obj.bed');
    if (!bed || player.sleep || !player.hero.sleep) { travel({ to: worldId, at: bedSpot().at, facing: 'down', sleep: true }); return; }
    // Kładzie się w łóżku (nakładka z oddechem), po chwili ściemnienie i poranek
    player.crouch = false; player.act = null; player.sleep = { bed, t: 0, sent: false }; player.animTime = 0;
    play('tick');
  }
  // Sen: czas przeskakuje na 7:00 rano, łóżko zostaje punktem odrodzenia, gra się zapisuje (travel zapisuje po przejściu)
  function sleepUntilMorning() {
    if (time.minutes >= 7 * 60) time.day += 1;
    time.minutes = 7 * 60;
    flags.respawn = { ...bedSpot() };
    restoreAll(flags);
    say('inn.woke', 7);
  }

  // ---- siedzenie (E przy stołku/ławie, data/maps/*.json -> seats) i picie z kufla
  const DRINK_FRAMES = 8;
  let drinkApplied = false;
  const seatFree = (st) => !npcs.some((n) => n.present && Math.hypot(n.x - st.at[0], n.y - st.at[1]) < 9);
  function seatNear(px, py) {
    let best = null, bd = 15;
    for (const st of world.seats || []) {
      if (!seatFree(st)) continue;
      const u = st.use || [st.at[0], st.at[1] - 4], d = Math.hypot(px - u[0], py - u[1]);
      if (d < bd) { bd = d; best = st; }
    }
    return best;
  }
  function standSpot(st) {
    const list = [...(st.exit || []), [st.at[0], st.at[1] + 8]];
    for (const [x, y] of list) if (!world.collision.hit(player.baseRect(x, y))) return { x, y };
    return { x: list[0][0], y: list[0][1] };
  }
  function sitDown(st) {
    player.seat = st; player.drinkT = -1; drinkApplied = false;
    player.x = st.at[0]; player.y = st.at[1]; player.facing = st.facing;
    player.animTime = 0; player.atk = null; player.guardT = -1;
    play('tick');
  }
  function standUp() {
    const sp = standSpot(player.seat);
    player.seat = null; player.drinkT = -1;
    player.x = sp.x; player.y = sp.y;
  }
  const hasAle = () => (ensureInv(flags).items.ale || 0) > 0;
  function startDrink() {
    if (!player.seat) return false;
    if (player.drinkT >= 0) return true;
    if (!hasAle()) { say('seat.no_mug', 5); return false; }
    player.drinkT = 0; drinkApplied = false;
    return true;
  }
  function seatedUpdate() {
    if (input.wasPressed('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'Space')) { standUp(); return; }
    if (input.wasPressed('KeyE')) startDrink();
    if (player.drinkT >= 0) {
      if (!drinkApplied && player.drinkT >= 4 * SIT_DRINK_FRAME) {       // łyk: efekt w połowie animacji
        drinkApplied = true;
        applyUse(flags, items.ale.use);
        removeItem(ensureInv(flags), 'ale', 1);
        play('select');
        sys('ui.ate', 'info', { name: t('item.ale') });
      }
      if (player.drinkT >= DRINK_FRAMES * SIT_DRINK_FRAME) player.drinkT = -1;
    }
  }

  // ---- dodatkowe animacje bohatera (tools/art/hero_extra.py): Z kucanie, X skok, V koło emotek (przytrzymaj)
  const emoteWheel = new EmoteWheel(player.hero, (id) => playEmote(id));
  const FIRE_KINDS = new Set(['fireplace', 'hearth', 'stove']);
  function heroExtraKeys() {
    if (input.wasPressed('KeyZ') && !player.roll) {
      if (player.running && !player.atk && !player.jump) trySlide();
      else { player.crouch = !player.crouch; if (player.crouch) player.act = null; play('tick'); }
    }
    if (input.wasPressed('KeyX')) {
      const v = ensureVit(flags);
      const dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
      if (v.sta >= 8 && player.startJump(dx, dy)) { v.sta -= 8; play('tick'); }
    }
    if (input.wasPressed('KeyV') && !player.jump && !player.atk && !player.roll) { player.moving = false; player.running = false; emoteWheel.show(); }
  }
  // reakcje NPC, przechodniów i zwierząt na emotki (world/emotes.js)
  const emoteReact = new EmoteReactions({
    npcs, crowd, fauna, companion, bubbles, t, player, worldId: () => worldId, hour: () => time.hour, day: () => time.day,
    relState: (id) => relState(flags, id, (npcs.find((n) => n.id === id) || { def: {} }).def.startRelation ?? 0), relChange,
  });
  function playEmote(act) {
    if (act === 'dance' && !worldId.startsWith('tavern')) { say('emote.nodance', 3); return; }
    player.act = null;                                  // przerywa losową animację bezczynności
    if (player.startAct(act) && EMOTE[act]) { const wait = { wave: 0.5, bow: 0.7, salute: 0.5, toast: 1.0, laugh: 0.4 }[act] ?? 0.3; setTimeout(() => emoteReact.trigger(act), wait * 1000); }
  }
  function heroEnv(dt) {
    const dark = time.darkness(), winter = dateOf(time.day).season === 'winter';
    const cold = winter || weather.snow > 0.2 || player.wetT > 3 || dark > 0.5;
    const fireNear = player.facing === 'up' && world.objects.some((o) => FIRE_KINDS.has(o.kind) && Math.abs(player.x - o.x) < 30 && player.y - o.y >= 4 && player.y - o.y < 24);
    player.envUpdate(dt, { rain: !world.indoor && weather.rain > 0.25, fire: fireNear && cold, cold: cold && (winter || player.wetT > 3 || weather.snow > 0.2), night: dark > 0.5, outdoor: !world.indoor, weapon: !!ensureChar(flags).equip.weapon });
  }

  // ---- walka: cios gracza (atak = 1 + broń + Siła×0,5, minus obrona wroga), cios wroga (atak - obrona z ekwipunku)
  const FACING = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  let hitstop = 0, dying = false, atkQueue = 0, combo = 0, comboT = 0, slowT = 0, riposteT = 0;
  let sinceSwing = 99, staLock = 0, whirl = null;                       // rytm: czas od końca zamachu; blokada regeneracji kondycji; trwający Wir
  const arrows = [], javs = [], cds = { dash: 0, whirl: 0, smash: 0, throw: 0, elem: 0 };           // strzały łuczników; odnowienia umiejętności (s)
  const weaponKind = () => {
    const id = ensureChar(flags).equip.weapon, it = id && items[id];
    return !it ? 'fist' : it.swing || (id === 'oak_club' ? 'club' : id === 'hunting_knife' ? 'knife' : 'sword');
  };
  const weaponItem = () => { const id = ensureChar(flags).equip.weapon; return id ? items[id] : null; };
  // Chowanie/wyjmowanie broni (klawisz „schowaj broń”, domyślnie Y). Atak lub umiejętność przy schowanej broni najpierw ją wyjmuje.
  const toggleSheath = (to = !player.sheathed) => {
    if (weaponKind() === 'fist') { if (to) { say('combat.nowpn', 2); return false; } to = false; }
    if (player.setSheathed(to)) { flags.sheathed = to; play('tick'); say(to ? 'combat.sheathed' : 'combat.drawn', 2); }
    return true;
  };
  const warnTired = () => { if (!tryAttack.warned || performance.now() - tryAttack.warned > 2500) { say('combat.tired', 2); tryAttack.warned = performance.now(); } play('error'); };
  const spend = (v, n) => { v.sta = Math.max(0, v.sta - n); staLock = Math.max(staLock, M().regenDelay); };
  // Cios: rytm serii. Za wcześnie (przed R.mash zamachu) = potknięcie; w środku = zapamiętany (bez premii);
  // w oknie tuż przed końcem zamachu i chwilę po nim = „w punkt” (premia do obrażeń i kondycji). Po R.grace seria zaczyna się od nowa.
  function tryAttack(queued = false) {
    const kind = weaponKind(), v = ensureVit(flags), tune = M(), R = tune.rhythm, a = player.atk;
    if (player.stumble > 0 || player.dash || whirl || player.roll || player.dead) return;
    let timing = 'ok';
    if (a && !a.skill) {
      const p = a.t / a.dur;
      if (p < R.mash) { stumbleNow(a); return; }
      if (p < R.perfect) { player.buffer = 0.32; return; }
      timing = 'perfect';
    } else if (a) { player.buffer = 0.25; return; }
    else if (queued) timing = 'ok';
    else if (comboT > 0 && sinceSwing <= R.perfectGrace) timing = 'perfect';
    else if (comboT > 0 && sinceSwing <= R.grace) timing = 'ok';
    else timing = 'fresh';
    const prev = timing === 'fresh' ? 0 : combo;
    let step;
    if (timing === 'fresh') step = 0;
    else if (tune.finisher === 'chain') step = (prev + 1) % 3;
    else step = prev >= 2 ? (timing === 'perfect' ? 1 : 0) : timing === 'perfect' ? prev + 1 : Math.min(1, prev + 1);
    const big = step === 2, st = stanceOf(kind, weaponItem()), cost = Math.round(WEAPONS[kind].stamina * tune.staCost * st.staMul * (big ? 1.5 : 1));
    if (v.sta < cost) { warnTired(); return; }
    if (!player.startAttack(kind, big, { durMul: st.durMul, force: true, step })) return;
    spend(v, cost);
    player.lastKind = kind; player.lastBig = big; player.lastTiming = timing; player.lastStance = st; player.lastSkill = null;
    combo = step; comboT = 1.5; sinceSwing = 0;
    if (timing === 'perfect') {
      v.sta = Math.min(maxima(flags).sta, v.sta + R.refund);
      fx.cue(player.x, player.y, 'ping'); play('cue');
    }
    play('swing_' + kind);
    if (big) play('finish');
  }
  // Potknięcie: bicie bez rytmu. Kondycja ucieka, bohater traci chwilę po zamachu na odzyskanie równowagi
  function stumbleNow(a) {
    const R = M().rhythm, v = ensureVit(flags);
    player.stumble = (a ? a.dur - a.t : 0) + R.stumble;
    spend(v, R.stumbleSta); combo = 0; comboT = 0;
    fx.cue(player.x, player.y, 'stumble'); fx.burst(player.x, player.y - 1, 'dust', 5); play('error');
    if (!flags.seenRhythm) { flags.seenRhythm = true; say('combat.rhythm', 7); }
  }
  function tryRoll() {
    const v = ensureVit(flags), tune = M();
    if (player.roll || player.dead || player.dash || whirl || v.sta < tune.rollCost) { if (v.sta < tune.rollCost) play('error'); return; }
    spend(v, tune.rollCost * (ST.env.bonus === 'sakura' ? 0.92 : 1));
    let dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
    if (!dx && !dy) { const f = FACING[player.facing]; dx = -f[0]; dy = -f[1]; }       // bez kierunku: krok w tył
    player.stumble = 0;
    player.startRoll(dx, dy, tune.rollInv);
    fx.burst(player.x, player.y - 1, 'dust', 8);
    play('roll');
  }

  function trySlide() {
    const v = ensureVit(flags), cost = M().rollCost;
    if (player.dead || player.dash || whirl || player.stumble > 0 || v.sta < cost) { if (v.sta < cost) play('error'); return; }
    spend(v, cost);
    const dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
    const f = FACING[player.facing];
    player.startSlide(dx || dy ? dx : f[0], dx || dy ? dy : f[1]);
    fx.burst(player.x, player.y - 1, 'dust', 6);
    play('slide');
  }

  // ---- umiejętności (data/combat.json): Q Doskok, R Wir, G Rozbicie. Koszt kondycji, odnowienie, modyfikatory broni.
  const SKILL_ORDER = ['dash', 'whirl', 'smash', 'throw'];
  const bigSkills = (kind) => !!(WEAPONS[kind] && WEAPONS[kind].big && player.hero.great && player.hero.great[player.facing][MOVESET[kind] || kind]?.skills);
  function trySkill(id) {
    if (player.sheathed) { toggleSheath(false); return; }
    if (dying || dialogue.open || fadeDir || player.dead || player.seat || player.jump || player.sleep || player.roll || player.dash || whirl || player.stumble > 0) return;
    const kind = weaponKind(), S = skillFor(id, kind), v = ensureVit(flags);
    if (player.atk && !(player.atk.t / player.atk.dur > (player.atk.great && player.atk.skill ? 0.85 : 0.5))) return;
    if (cds[id] > 0) { play('error'); skills_ui.deny(id); return; }
    if (v.sta < S.cost) { warnTired(); skills_ui.deny(id); return; }
    const st = stanceOf(kind, weaponItem());
    player.lastKind = kind; player.lastStance = st; player.lastTiming = 'ok';
    if (id === 'throw') {
      if (!tryThrow(S, st)) return;
    } else if (id === 'dash') {
      let dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
      if (!dx && !dy) [dx, dy] = FACING[player.facing];
      let len = S.reach, dl = Math.hypot(dx, dy) || 1, best = null;
      for (const e of enemies) {                                              // samonaprowadzanie na wroga w stożku ruchu
        if (!e.present) continue;
        const vx = e.x - player.x, vy = e.y - player.y, d = Math.hypot(vx, vy) || 1;
        if (d < 90 && (vx * dx + vy * dy) / (d * dl) > 0.6 && (!best || d < best.d)) best = { e, d, vx, vy };
      }
      if (best) { dx = best.vx; dy = best.vy; len = Math.max(10, Math.min(len, best.d - 15)); }
      if (bigSkills(kind)) {                                                  // duży miecz: wyskok i rąbnięcie, droga = do wroga
        player.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        const l = Math.hypot(dx, dy) || 1;
        player.startAttack(kind, true, { force: true, skill: 'dash', vec: [dx / l, dy / l], xk: (best ? len : S.reach) / 50 });
        player.lastBig = true; player.lastSkill = 'dash'; play('whoosh');
        spend(v, S.cost); cds[id] = S.cd; skills_ui.used(id); return;
      }
      const heavy = () => {
        player.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        player.startAttack(kind, true, { force: true, durMul: 0.8, skill: 'dash' });
        player.lastBig = true; player.lastSkill = 'dash'; play('finish');
      };
      player.startDash(dx, dy, len, 0.17, M().dashInv, heavy);
      fx.burst(player.x, player.y - 1, 'dust', 10); play('whoosh');
    } else if (id === 'whirl' && bigSkills(kind)) {
      player.startAttack(kind, true, { force: true, skill: 'whirl' });
      player.lastBig = false; player.lastSkill = 'whirl'; play('whoosh');
    } else if (id === 'whirl') {
      whirl = { t: 0, n: 0, hit: false, S, kind, face0: player.facing };
      play('whoosh');
    } else {
      player.startAttack(kind, true, { force: true, durMul: 1.5, skill: 'smash' });
      player.lastBig = true; player.lastSkill = 'smash';
      if (!bigSkills(kind)) fx.cue(player.x, player.y, 'charge'); play('whoosh');
    }
    spend(v, S.cost); cds[id] = S.cd; skills_ui.used(id);
  }
  // Rzut (B): oszczep z plecaka (tryb 1) albo własna włócznia (tryb 2, leży na ziemi do podniesienia). Wymaga włóczni w dłoniach.
  const THROW = throwMode();
  function tryThrow(S, st) {
    const c = ensureChar(flags), inv = ensureInv(flags), wid = c.equip.weapon, wi = wid && items[wid];
    if (!wi || wi.wtype !== 'spear') { say('combat.throw_need', 2); play('error'); return false; }
    let itemId = 'javelin', dmg = items.javelin.throw.atk; const hitBase = derived(c).hit;   // siła z włócznią w dłoni (przed jej zdjęciem)
    if (THROW === 'javelin') { if (!invCount(inv, 'javelin')) { say('combat.nojav', 2); play('error'); return false; } removeItem(inv, 'javelin', 1); }
    else { itemId = wid; dmg = wi.atk; unequipSlot(flags, 'weapon'); removeItem(inv, wid, 1); c.thrown = wid; }
    let ux = FACING[player.facing][0], uy = FACING[player.facing][1], best = null;
    for (const e of enemies) {                                               // lekkie samonaprowadzanie w stożku przed bohaterem
      if (!e.present) continue;
      const vx = e.x - player.x, vy = e.y - player.y, d = Math.hypot(vx, vy) || 1;      // cel na płaszczyźnie ziemi (stopy), wysokość to tylko rysunek
      if (d < S.range && (vx * ux + vy * uy) / d > 0.8 && (!best || d < best.d)) best = { vx, vy, d };
    }
    if (best) { ux = best.vx / best.d; uy = best.vy / best.d; } else { const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; }
    player.startAttack('spear', false, { force: true, durMul: 0.7, noMove: true, skill: 'throw' });
    if (player.atk) player.atk.hit = true;
    const jv = new Javelin(player.x + ux * 8, player.y + uy * 4, ux, uy, S.speed, S.range, worldId, itemId, dmg); jv.hitBase = hitBase; javs.push(jv);
    play('whoosh'); return true;
  }
  function javBack(j, say_) {
    const c = ensureChar(flags), inv = ensureInv(flags);
    addItem(inv, j.itemId, 1);
    if (j.itemId !== 'javelin') { c.thrown = null; if (!c.equip.weapon) equipItem(flags, j.itemId); }
    if (say_) { sys('combat.javback', 'info'); play('select'); }
  }
  function javsUpdate(dt) {
    const c = ensureChar(flags), SP = spearCfg();
    if (c.pref && c.pref.wtype === 'spear' && !flags.javGift) { flags.javGift = true; addItem(ensureInv(flags), 'javelin', 6); }   // łowca zaczyna z kilkoma oszczepami
    if (!javs.length && c.thrown) { addItem(ensureInv(flags), c.thrown, 1); if (!c.equip.weapon) equipItem(flags, c.thrown); c.thrown = null; }
    for (const j of javs) {
      if (j.mapId !== worldId) { javBack(j, false); j.dead = true; continue; }
      const res = j.update(dt, world, player);
      if (res === 'wall') { fx.burst(j.x, j.gy - 6, 'dust', 4); play('thock'); }
      if (j.state === 'fly') {
        for (const e of enemies) {
          if (!e.present || Math.hypot(e.x - j.x, (e.y - j.gy) * 1.25) > 12) continue;                      // trafienie liczone na ziemi (stopy wroga), z lekką tolerancją na boki
          const mult = skillFor('throw', 'spear').dmg * (1 + 0.02 * j.dmg), S2 = skillFor('throw', 'spear');
          hitEnemy(e, { cx: j.x - j.ux * 10, cy: j.gy - 8, big: false, mult, poise: S2.poise, skill: 'throw', push: 40, base: j.hitBase });
          if (j.itemId === 'javelin' && Math.random() > SP.recover) { j.dead = true; fx.burst(j.x, j.gy - 6, 'dust', 6); }
          else { j.x = e.x; j.gy = e.y + 2; j.land(); }
          break;
        }
      } else if (j.state === 'ground' && j.age > 0.25 && Math.hypot(player.x - j.x, player.y - j.gy) < SP.pickupR) { javBack(j, true); j.dead = true; }
    }
    for (let i = javs.length - 1; i >= 0; i--) if (javs[i].dead) javs.splice(i, 1);
  }
  // Wir: cztery krótkie cięcia obrotem (kierunki po kolei), obrażenia wokół w połowie obrotu
  function whirlUpdate(dt) {
    const w = whirl, order = ['down', 'left', 'up', 'right'], i0 = order.indexOf(w.face0);
    w.t += dt;
    if (w.n < 4 && w.t >= w.n * 0.12) {
      player.facing = order[(i0 + w.n) % 4];
      player.startAttack(w.kind, false, { force: true, durMul: 0.42, noMove: true, skill: 'whirl' });
      if (player.atk) player.atk.hit = true;
      w.n++;
    }
    if (!w.hit && w.t >= 0.24) {
      w.hit = true;
      const st = player.lastStance;
      let any = false;
      for (const e of enemies) {
        if (!e.present) continue;
        const dist = Math.hypot(e.x - player.x, e.centerY() - (player.y - 8));
        if (dist > w.S.radius + 8) continue;
        any = true; hitEnemy(e, { cx: player.x, cy: player.y - 8, big: false, mult: w.S.dmg * st.dmgMul, poise: w.S.poise * st.poiseMul, skill: 'whirl' });
      }
      fx.wave(player.x, player.y - 8, true); fx.cue(player.x, player.y - 4, 'whirl'); fx.burst(player.x, player.y - 2, 'dust', 14); fx.shake(any ? 3 : 1.2); if (any) hitstop = Math.max(hitstop, 4);
    }
    if (w.t >= 0.52) { player.facing = w.face0; whirl = null; }
  }
  // Trafienie wroga: tarcza blokuje z frontu (poise), z boku i z tyłu cios wchodzi w pełni; pęknięta garda = x1,5 i pewny krytyk
  // o: { cx, cy, big, mult (mnożnik obrażeń), poise (obrażenia gardy), perfect, skill, stun, riposte }
  function hitEnemy(e, o) {
    const d = derived(ensureChar(flags)), tune = M();
    const ex = e.x, ey = e.centerY(), vx = ex - o.cx, vy = ey - o.cy, dist = Math.hypot(vx, vy) || 1, ux = vx / dist, uy = vy / dist;
    const open = e.state === 'broken';
    const crit = !!o.riposte || open || Math.random() * 100 < d.crit;
    const raw = (o.base || d.hit || d.atk) * (0.85 + Math.random() * 0.3) * (crit ? 1.6 : 1) * o.mult * (open ? 1.5 : 1);
    if (e.shieldBlocks(o.cx, o.cy)) {
      const dmg = Math.max(0, Math.round(raw * (1 - tune.shieldReduce)) - e.def.def);
      e.hp = Math.max(1, e.hp - dmg);
      const broke = e.blockHit(o.poise, o.cx, o.cy);
      fx.hit(ex - ux * 5, ey, ux, uy, { crit: false, blood: false });
      fx.number(ex, e.y - e.gfx.h + 6, dmg ? String(dmg) : '0', '#9ab0d8', false);
      FG.wearHit(flags, 'swing', forgeCfg);
      if (tune.shieldReduce > 0.9) { player.kx = -ux * 55; player.ky = -uy * 35; }       // ciężka walka: odbicie od tarczy
      if (broke) {
        fx.wave(ex, ey, true); fx.flashWhite(0.34); fx.number(ex, e.y - e.gfx.h - 6, '!', '#58c8d8', true); fx.shake(4); slowT = 0.4;
        hitstop = Math.max(hitstop, 7); play('shatter');
      } else { fx.shake(1.3); hitstop = Math.max(hitstop, 3); play('block'); }
      return false;
    }
    const dmg = Math.max(1, Math.round(raw - e.def.def));
    const killed = e.hurt(dmg, o.cx, o.cy, crit, o.big ? 2.2 : 1);
    FG.wearHit(flags, 'swing', forgeCfg);
    if (!killed && o.stun) e.heavyStun(o.stun);
    if (!killed && o.push) { e.kx += ux * o.push; e.ky += uy * o.push * 0.6; }
    fx.hit(ex - ux * 4, ey, ux, uy, { crit });
    fx.number(ex, e.y - e.gfx.h + 6, String(dmg), crit || o.big || o.perfect ? '#ffd24a' : '#ffffff', crit || o.big || o.perfect);
    fx.slash(ex - ux * 2, ey, ux, uy, o.big);
    fx.splat(ex, e.y, ux, uy, o.big ? 12 : killed ? 10 : 5);
    if (crit || o.big) { fx.flashWhite(o.big ? 0.4 : 0.22); fx.wave(ex - ux * 3, ey, o.big); }
    hitstop = Math.max(hitstop, o.big ? 7 : crit || killed ? 5 : 4);
    fx.shake(o.big ? 4.5 : crit || killed ? 3 : 1.6);
    play(o.big ? 'finish' : crit ? 'crit' : 'hit');
    ult.onDeal(!!o.big, !!o.perfect, killed);
    if (!o.noElem) stoneHit(e, o, ex, ey, killed);
    if (!killed && !o.noElem) {                                              // żywioł broni: statusy i reakcje
      const L = elemL();
      if (L.main) { play('touch_' + L.main); fx.eBlast(ex, ey, L.main); if (L.sub) fx.eBlast(ex, ey, L.sub); fx.boost = Math.max(fx.boost, 0.6); }
      if (L.list.length) elemOnHit(e, { dmg, crit, big: o.big }, L, elemEnv());
    }
    if (killed) onKill(e);
    return killed;
  }
  // ---- żywioły broni (src/world/elements.js): kamienie w gniazdach -> statusy na trafieniu, cząsteczki na dłoni, umiejętność H
  let elemLc = null, elemLt = 0, elemCast = null;
  // kamień wspomagający: mistrzostwo za trafienia, reakcja na cios (poz. 2), bonusy trafień (poz. 3)
  function stoneHit(e, o, x, y, killed) {
    const up = ST.addHit(flags);
    if (up) { sys('stone.level_up', 'good', { name: t('support.' + up.kind), l: up.lvl }); play('select'); elemLc = null; }
    const k = ST.equippedSupport(flags);
    if (!k) return;
    const lvl = ST.levelOfStone(flags, k);
    if (lvl >= 2 && !(fx.blade && fx.blade.big)) fx.great.add('burst', { x, y, kind: k, big: !!o.big, lvl });
    if (lvl < 3 || killed) return;
    if (k === 'ciern') e.thorn = { t: 3, acc: 0 };
  }
  function thornTick(e, dt) {
    const s = e.thorn;
    if (!e.alive) { e.thorn = null; return; }
    s.t -= dt; s.acc += dt;
    if (s.acc >= 1) { s.acc -= 1; elemDmg(e, 1, '#8aa858'); }
    if (s.t <= 0) e.thorn = null;
  }
  function elemL() { if (!elemLc || performance.now() - elemLt > 250) { elemLc = loadout(flags); elemLt = performance.now(); player.weaponElem = elemLc.main; player.support = elemLc.support; elemLc.lvl = elemLc.support ? ST.levelOfStone(flags, elemLc.support) : 1; fx.great.stoneLvl = elemLc.lvl; } return elemLc; }
  function elemDmg(e, n, color) {                                           // obrażenia bez odrzutu (podpalenie, łuk, fala): liczba, błysk, zabójstwo
    if (!e.alive) return;
    e.hp = Math.max(0, e.hp - n); e.flash = 0.1; e.barT = 4;
    fx.number(e.x + (Math.random() - 0.5) * 8, e.y - e.gfx.h + 4, String(n), color, false);
    if (e.hp <= 0) { e.alive = false; e.deadT = 0; onKill(e); }
  }
  const elemEnv = () => ({ fx, enemies, dmg: elemDmg, t });
  function playerSortables() {                                              // aura żywiołu przy klindze w spoczynku (oś klingi z gear.js)
    const s = player.sortables(), e0 = s[0], b = e0 && e0.img && e0.img.blade, L = elemLc;
    fx.setBlade(b && L && (L.main || L.support) && !player.dead && !dying ? { x0: e0.x + b.bx, y0: e0.y + b.by, x1: e0.x + b.tx, y1: e0.y + b.ty, big: b.big, elem: L.main, sub: L.sub, lvl: L.lvl, support: onSprite(L.support) ? null : L.support } : null);
    const AT = params.get('aura');                                          // aura mistrzostwa: ?aura=sakura|klon|kruk&alvl=1..3 (do testów, potem z mistrzostwa broni)
    fx.aura.density = renderer.q === 'niska' ? 0.5 : 1;
    fx.aura.set(AT && e0 && !player.dead && !dying ? { x: player.x, y: player.y, theme: AT, lvl: +(params.get('alvl') || 3), combat: !player.sheathed, blade: b ? { x0: e0.x + b.bx, y0: e0.y + b.by, x1: e0.x + b.tx, y1: e0.y + b.ty } : null } : null);
    // cierń i kamienie próbne są dorysowane w klatce bohatera, żeby trzymały się broni
    if (b && L && onSprite(L.support) && !player.dead && !dying) {
      e0.img = weaponFrame(e0.img, L.support, performance.now() / 1000, L.lvl, e0.footY - e0.y);
      e0.x -= PAD; e0.y -= PAD;
    }
    return s;
  }
  function tryElemCast() {
    if (player.sheathed) { toggleSheath(false); return; }
    if (dying || dialogue.open || fadeDir || player.dead || player.seat || player.jump || player.sleep || player.roll || player.dash || whirl || elemCast) return;
    const L = elemL(), v = ensureVit(flags);
    if (!L.main) { say('elem.none', 5); return; }
    if (cds.elem > 0) { play('error'); skills_ui.deny('elem'); return; }
    if (v.mana < ECAST.mana || v.sta < ECAST.sta) { play('error'); skills_ui.deny('elem'); return; }
    v.mana -= ECAST.mana; v.sta -= ECAST.sta; cds.elem = ECAST.cd; skills_ui.used('elem');
    fx.faceDir = player.facing; elemCast = { t: 0, elem: L.main, p: L.pw[L.main] }; play('charge_' + L.main);
  }
  function elemCastUpdate(dt) {
    const c = elemCast;
    if (!c) return;
    c.t += dt;
    fx.boost = Math.max(fx.boost, Math.min(1, c.t / ECAST.charge) * 0.9);   // ładowanie: aura klingi rośnie
    if (c.t >= ECAST.charge) { elemCast = null; elemNova(c.elem, c.p, player.x, player.y - 4, elemEnv(), FACING[player.facing]); fx.flashWhite(0.12); play('nova_' + c.elem); }
  }
  function resolveSwing() {
    const hadRiposte = riposteT > 0;
    const kind = player.lastKind || 'fist', w = WEAPONS[kind], big = !!player.lastBig, R = M().rhythm;
    const skId = player.lastSkill, S = skId ? skillFor(skId, kind) : null, st = player.lastStance || stanceOf(kind, null);
    const perfect = player.lastTiming === 'perfect', [fx_, fy_] = FACING[player.facing], cx = player.x, cy = player.y - 8;
    const SP = kind === 'spear' && !skId ? spearCfg() : null;                  // włócznia: pchnięcie (wąski stożek, daleko) i szeroki zamach (finisher)
    const great = !!(skId && w.big), around = great && skId === 'whirl';        // duży miecz: R bije dookoła, G sięga po kolce
    const reach = around ? S.radius + 16 : SP ? w.reach + 8 + (big ? SP.sweepReach : 0) : w.reach + 8 + (big ? 5 : 0) + (skId === 'dash' ? 8 : 0) + (great && skId === 'smash' ? 22 : 0);
    const cosT = around ? -1.1 : SP ? (big ? SP.sweepCos : SP.thrustCos) : 0.34;
    for (const e of enemies) {
      if (!e.present) continue;
      const ex = e.x, ey = e.centerY(), vx = ex - cx, vy = ey - cy, dist = Math.hypot(vx, vy) || 1;
      if (dist > reach) continue;
      if (dist > 13 && (vx * fx_ + vy * fy_) / dist < cosT) continue;           // poza łukiem zamachu (około ±70°, włócznia: wąsko albo szeroko)
      let mult = (big ? 1.6 : 1) * st.dmgMul * (perfect ? 1 + R.bonus : 1) * (S ? S.dmg : 1), push = 0;
      if (SP && big) { mult *= SP.sweepMul; push = 45; }
      else if (SP) {                                                             // utrzymanie dystansu: koniec drzewca mocniej, przy ciele słabiej i odpycha
        if (dist < SP.closeDist) { mult *= SP.closeMul; push = SP.closePush; }
        else if (dist > reach * SP.tipFrom) { mult *= SP.tipMul; push = SP.tipKnock * 30; fx.cue(ex, ey - 6, 'ping'); }
      }
      const poise = (S ? S.poise : big ? 26 : 12) * st.poiseMul * (perfect ? 1.4 : 1);
      hitEnemy(e, { cx, cy, big, mult, poise, perfect, skill: skId, stun: skId === 'smash' ? S.stun : 0, riposte: riposteT > 0, push });
    }
    if (hadRiposte) riposteT = 0;
  }
  function onKill(e) {
    fx.burst(e.x, e.y - 4, 'dust', 16); fx.pool(e.x, e.y); fx.wave(e.x, e.y - 8, true); fx.flashWhite(0.3);
    slowT = 0.55;                                   // krótkie slow-mo przy zabójstwie
    play('die');
    const gain = giveXp(e.def.xp);
    fx.number(e.x, e.y - e.gfx.h - 6, `+${gain}`, '#58c8d8', false);
    const inv = ensureInv(flags), got = [];
    for (const [id, chance, mn, mx] of e.def.loot) {
      if (Math.random() >= chance) continue;
      const n = mn + Math.floor(Math.random() * (mx - mn + 1));
      if (id === 'gold') { inv.gold += n; got.push(`${n} sr`); }
      else { addItem(inv, id, n); got.push(n > 1 ? `${t(`item.${id}`)} ×${n}` : t(`item.${id}`)); }
    }
    if (got.length) { sys('combat.loot', 'good', { name: t(e.def.name), list: got.join(', ') }); play('coin'); }
    else sys('combat.loot_none', 'info', { name: t(e.def.name) });
    feat('first_blood');
  }
  // Cios z zewnątrz: wręcz (wróg) albo strzała (ranged). atk = siła ataku przed obroną, (ax, ay) = skąd leci, knock = odrzut
  function damagePlayer(e, atk, ax, ay, knock, ranged = false) {
    const tune = M();
    if (player.atk && player.atk.great && player.atk.skill === 'dash' && player.atk.t < 0.65 && !player.dead) return;   // w wyskoku (Q) nie da się go trafić
    if (player.roll && player.roll.t < player.roll.inv && !player.dead) {          // idealny unik: slow-mo i fala
      slowT = 0.7; fx.wave(player.x, player.y - 14, true); fx.flashWhite(0.2); fx.number(player.x, player.y - 36, '!', '#58c8d8', true); play('crit');
      return 'dodged';
    }
    if (player.invuln > 0 || player.dead || dying) return 'ignored';
    const d = derived(ensureChar(flags)), v = ensureVit(flags);
    let dmg = Math.max(1, Math.round(atk * tune.enemyDmg * (0.85 + Math.random() * 0.3) - d.def));
    if (player.guardT >= 0) {                       // gard: wróg musi być przed graczem
      const f = FACING[player.facing], gx = ax - player.x, gy = ay - player.y, gl = Math.hypot(gx, gy) || 1;
      if ((gx * f[0] + gy * f[1]) / gl > 0.2) {
        const mx = player.x + gx / gl * 12, my = player.y - 14 + gy / gl * 6;
        if (player.guardT <= 0.22) {                // PAROWANIE w dobrym momencie: brak obrażeń, wróg ogłuszony, riposta = pewny krytyk
          if (!ranged) e.parried(player.x, player.y);
          fx.hit(mx, my, gx / gl, gy / gl, { crit: true, blood: false }); fx.wave(mx, my, true); fx.flashWhite(0.38);
          fx.number(player.x, player.y - 36, '!', '#ffd24a', true);
          slowT = 0.5; hitstop = Math.max(hitstop, 6); fx.shake(3.5); riposteT = 1.6; v.sta = Math.min(maxima(flags).sta, v.sta + 12);
          play('parry');
          return 'parried';
        }
        if (v.sta >= tune.guardCost) {              // zwykła osłona: 70% mniej, koszt kondycji, mały odrzut
          spend(v, tune.guardCost); dmg = Math.max(1, Math.round(dmg * 0.3));
          v.hp = Math.max(0, v.hp - dmg);
          player.hurt(ax, ay, 45); player.flash = 0; player.invuln = 0.35;
          fx.hit(mx, my, gx / gl, gy / gl, { crit: false, blood: false }); fx.number(player.x, player.y - 34, String(dmg), '#9ab0d8', false);
          fx.shake(1.5); hitstop = Math.max(hitstop, 3); play('hit');
          return 'blocked';
        }
      }
    }
    v.hp = Math.max(0, v.hp - dmg);
    FG.wearHit(flags, 'hurt', forgeCfg);
    if (player.seat) standUp();
    player.hurt(ax, ay, 80 + knock * 8);
    player.atk = null; player.stumble = 0; whirl = null; player.dash = null;
    const vx = player.x - ax, vy = player.y - ay, dl = Math.hypot(vx, vy) || 1;
    fx.hit(player.x, player.y - 16, vx / dl, vy / dl, { crit: false });
    fx.number(player.x, player.y - 34, String(dmg), '#ff5a5a', false);
    fx.flashHurt(); fx.shake(3); hitstop = Math.max(hitstop, 3);
    play('hurt'); ult.onHurt();
    return 'hit';
  }
  const enemyStrike = (e) => damagePlayer(e, e.def.atk * (e.move === 'bite' ? 1.15 : 1), e.x, e.y, e.def.knock);
  // Zaciśnięcie szczęki wilka: żelazna szczęka na graczu, spowolnienie (player.jaw), ratunek: ranny wilk puszcza
  function enemyJaw(e) {
    player.jaw = { src: e, t: e.def.jawT || 2.8, age: 0 }; player.dash = null;
    fx.number(player.x, player.y - 46, 'ŻELAZNA SZCZĘKA', '#a8b0c8', true); fx.shake(4); play('thock');
    sys('combat.jaw', 'warn');
  }
  function enemyHowl(e) { play('howl'); fx.number(e.x, e.y - e.gfx.h - 2, '♪', '#e8f0ff', true); }
  function enemyShoot(e, ux, uy, ox, oy) { arrows.push(new Arrow(ox, oy, ux, uy, M().arrowSpeed, e.def.atk, e, worldId)); play('twang'); }
  function enemyTell(e) {                                    // wykrzyknik nad wrogiem w chwili zapowiedzi ciosu
    fx.number(e.x, e.y - e.gfx.h - 2, '!', e.ai === 'archer' ? '#ff9a3a' : '#ff4a30', true); play('tell');
  }
  function arrowsUpdate(dt) {
    for (const a of arrows) {
      if (a.mapId !== worldId) { a.dead = true; continue; }
      const res = a.update(dt, world);
      if (a.dead) { if (res === 'wall') { fx.burst(a.x, a.gy - 10, 'dust', 4); play('thock'); } continue; }
      if (Math.hypot(player.x - a.x, (player.y - 2) - a.gy) < 8) {
        const r = damagePlayer(a.owner, a.dmg, a.x - a.ux * 12, a.gy - a.uy * 12, 4, true);
        if (r !== 'ignored') a.dead = true;
      }
    }
    for (let i = arrows.length - 1; i >= 0; i--) if (arrows[i].dead) arrows.splice(i, 1);
  }
  function jawSortable() {
    const j = player.jaw; if (!j) return [];
    const img = ironJaw(Math.min(1, j.age / 0.12), j.age < 0.08);
    return [{ footY: Math.round(player.y) + 0.6, footX: Math.round(player.x), id: 1999, x: Math.round(player.x) - 10, y: Math.round(player.y) - 22 + (Math.floor(j.age / 0.09) % 2), img, alpha: 1 }];
  }
  function enemyAlert(e) {
    play(e.type.startsWith('wolf') ? 'growl' : 'alert');
    fx.number(e.x, e.y - e.gfx.h + 4, '!', '#ffd24a', false);
    if (!flags.seenFight) { flags.seenFight = true; say('combat.hint', 8); }
  }
  // Śmierć: ściemnienie, odrodzenie w łóżku z wynajętego pokoju (flags.respawn) albo w tawernie; strata 10% srebrników
  function die() {
    dying = true; player.dead = true; player.atk = null;
    sys('combat.fell', 'warn');
    play('die');
    const rs = flags.respawn && worlds[flags.respawn.world] ? flags.respawn : null;
    const ti = worlds.tavern_interior;
    travel(rs ? { to: rs.world, at: rs.at, facing: rs.facing || 'down', death: true, bed: true }
      : { to: 'tavern_interior', at: [ti.spawn.x, ti.spawn.y], facing: 'down', death: true, bed: false });
    fadeRate = 0.7;
  }
  function respawnFromDeath(link) {
    const inv = ensureInv(flags), lost = Math.floor(inv.gold * 0.1), m = maxima(flags), v = ensureVit(flags);
    inv.gold -= lost;
    v.hp = Math.max(1, Math.ceil(m.hp * 0.5)); v.mana = m.mana; v.sta = m.sta; v.tired = false;
    time.minutes += 240;
    if (time.minutes >= 1440) { time.minutes -= 1440; time.day += 1; }
    dying = false; player.dead = false; player.invuln = 1.5; player.kx = player.ky = 0;
    for (const e of enemies) if (e.alive && e.state !== 'idle') e.enter('return');
    say(link.bed ? 'combat.woke_bed' : 'combat.woke_inn', 9, { n: lost });
    feat('first_fall');
  }

  // ---- zapis gry
  // Zapis w trakcie siedzenia: pozycja to miejsce, w którym gracz wstanie (nie wnętrze stołka)
  const placeKey = () => world.regionAt(Math.floor(player.x / TILE), Math.floor(player.y / TILE));
  const currentState = () => ({ ...snapshot({ worldId, player: player.seat ? { ...standSpot(player.seat), facing: player.facing } : player, time, flags, weather }), place: placeKey(), indoor: !!world.indoor, portrait: portraitOf === flags ? portrait : loadedPortrait });
  let portrait = null, portraitOf = null, loadedPortrait = saved?.portrait;
  let noSave = false;          // po „Nowej grze” nic nie może nadpisać skasowanego zapisu
  function save(manual) {
    if (noSave) return false;
    const ok = saveLocal(currentState());
    sinceSave = 0;
    if (manual) sys(ok ? 'ui.saved' : 'ui.save_failed', ok ? 'good' : 'warn');
    return ok;
  }
  // Wczytuje zapis. Pozycję sprawdza z mapą: jeśli mapa się zmieniła i miejsce jest zajęte, wraca na spawn.
  function applySave(s) {
    if (!s || !worlds[s.world]) return false;
    const w = worlds[s.world];
    let at = [s.player.x, s.player.y];
    const inside = at[0] > 0 && at[1] > 0 && at[0] < w.w * TILE && at[1] < w.h * TILE;
    if (!inside || w.collision.hit(player.baseRect(at[0], at[1]))) at = [w.spawn.x, w.spawn.y];
    enterWorld(s.world, at, s.player.facing);
    time.day = s.time.day;
    time.minutes = s.time.minutes;
    const forced = weather.forced;            // ?pogoda= zostaje po wczytaniu
    weather.load(s.weather, time);
    if (params.has('pogoda')) weather.force(forced);
    flags = { ...s.flags };
    loadedPortrait = s.portrait;
    ensureInv(flags);
    ensureChar(flags);
    ensureVit(flags);
    ensureMap(flags);
    if (params.has('wszystko')) giveAll();      // ?wszystko=1: sprzęt po każdym wczytaniu (Kontynuuj, F9)
    giveLockpicks();
    fade = 0; fadeDir = 0; pending = null;
    sinceSave = 0;
    return true;
  }

  if (errorCount) sys('ui.validator', 'warn', { n: errorCount });
  if (saved && applySave(saved)) {
    // Świat nie czekał: data przesuwa się o czas nieobecności (całe dni, godzina zostaje ta z zapisu)
    const away = awayDays(saved.savedAt);
    time.day += away;
    if (away) weather.load(null, time);        // minęły dni: stan ziemi liczony od nowa z kalendarza
    sys('ui.continued', 'info', { day: time.day });
    if (away) sys('ui.away', 'info', { n: away });
  }
  if (params.has('wszystko')) giveAll();
  else say('ui.intro', 7);

  // ---- interfejs: paski, szybkie sloty, ekran tytułowy
  function useSlot(i) {
    const e = barEntries(flags, items)[i];
    if (e) useEntry(e, i);
  }
  // Użycie wpisu z paska, z Q/R/G albo z koła (Tab)
  function useEntry(e, i = -1) {
    if (dying || dialogue.open || fadeDir || player.dead || player.sleep) return;
    if (e.k === 'skill') { if (e.id === 'elem') tryElemCast(); else trySkill(e.id); return; }
    if (e.k === 'gem' || e.k === 'stance') {                             // dodatek broni: krótki cooldown
      if (cds.swap > 0) { play('error'); say('quick.wait', 2); return; }
      const r = applyAddon(flags, items, e);
      if (!r.ok) { play('error'); sys(r.msg, 'warn', r.vars); return; }
      cds.swap = SWAP_CD; elemLc = null; ensureVit(flags); play('select');
      sys('quick.swapped', 'info', { name: entryName(e, quickPose().wtype, creatorData.poses) });
      if (!forced) save(false);
      return;
    }
    const id = e.id;
    if (!invCount(ensureInv(flags), id)) { play('error'); say('quick.none', 2); return; }
    if (!items[id].use) { trySkill('throw'); return; }                   // oszczep
    if (id === 'ale' && player.seat) { startDrink(); return; }          // siedząc: z animacją picia
    const consume = () => {
      if (!applyUse(flags, items[id].use)) { say('ui.noeffect', 3); return; }
      removeItem(ensureInv(flags), id, 1);
      play('select');
      status.flash(i);
      sys('ui.ate', 'info', { name: t(`item.${id}`) });
    };
    if (id === 'ale' && player.startAct('drink', consume)) return;      // stojąc: łyk z bukłaka, efekt w połowie animacji
    consume();
  }
  const status = new Status(items, useSlot);
  const quickPose = () => ({ wtype: ensureChar(flags).pref?.wtype, poses: creatorData.poses });
  status.bar = () => barEntries(flags, items);
  status.elem = () => elemL().main;
  setElemSource(() => elemL().main);
  status.iconOf = (e) => entryIcon(items, e);
  status.nameOf = (e) => entryName(e, quickPose().wtype, creatorData.poses);
  const quickWheel = new QuickWheel(items, {
    flags: () => flags, pose: quickPose, tick: () => play('tick'), use: (e) => useEntry(e),
    assigned: (key, where, at) => {
      play('select'); status.refresh(); sys('quick.assigned', 'info', { key });
      if (where === 'bar') { status.update(flags, 0, player.facing, time); status.flash(at); } else { skills_ui.refresh(); skills_ui.used(SKILL_KEYS[at]); }
      if (!forced) save(false);
    },
  });
  const skills_ui = new Skillbar(skillDefs(), (id, kind) => skillFor(id, kind), () => modeId());
  skills_ui.override = (key) => flags.quick && flags.quick.keys && flags.quick.keys[key];
  skills_ui.overrideIcon = (e) => entryIcon(items, e);
  // Ult broni (src/gfx/ult.js): osobny moduł, tu tylko podpięcie
  const NOINPUT = { isDown: () => false, wasPressed: () => false, mouse: {} };
  const ult = new Ult({
    player, fx, renderer, enemies: () => enemies, vit: () => ensureVit(flags), say: (m) => hud.showMessage(m, 3), play,
    weaponOk: () => { const it = weaponItem(); return it && it.wtype === 'staff' ? 'staff' : weaponKind() === 'spear' ? 'spear' : ['sword', 'klinga', 'kiel'].includes(weaponKind()) ? 'sword' : null; }, facingVec: () => FACING[player.facing],
    move: (dx, dy) => { player.tryMove(dx, 0, world); player.tryMove(0, dy, world); },
    blocked: (x, y) => world.collision.hit({ x: x - 4, y: y - 3, w: 8, h: 6 }, player),
    hit: (e, mult, cx, cy) => { hitEnemy(e, { cx, cy, big: true, mult, poise: 40, perfect: false, skill: 'ult', stun: 1.2, push: 90 }); hitstop = 0; slowT = 0; },
  });
  const sheetHooks = {
    items, hero: assets.hero,
    onApply: (n) => { sys('sheet.applied', 'good'); if (!forced) save(false); },
    stoneMsg: (key, kind, vars) => sys(key, kind, vars),
    onEquip: () => { elemLc = null; ensureVit(flags); if (!forced) save(false); },
    onQuick: () => { status.refresh(); skills_ui.refresh(); if (!forced) save(false); },
  };
  const treeHooks = { onApply: () => { ensureVit(flags); if (!forced) save(false); } };
  sheet.onTree = () => { sheet.hide(); tree.show(flags, treeHooks); };
  // podgląd i testy: Próby u mistrzów i questy z punktami jeszcze nie istnieją w grze
  window.vaeldorTree = {
    trial: (r) => { passTrial(ensureChar(flags), r); tree.refresh(); },
    quest: (id) => { grantQuestPoint(ensureChar(flags), id); tree.refresh(); },
    reset: () => { resetTree(ensureChar(flags)); tree.refresh(); },
    points: () => treePoints(ensureChar(flags)),
  };
  // Przeciążenie zwalnia ruch; sprzęt zmienia maksima zdrowia/many/kondycji
  const speedCheck = () => { player.speedMul = carried(flags) > derived(ensureChar(flags)).carry ? 0.7 : 1; };

  // wczytanie dowolnego zapisu (slot Kroniki, plik): staje się też autozapisem
  function loadState(s) {
    if (fadeDir || !s || !applySave(s)) return false;
    noSave = false;
    save(false);
    return true;
  }
  const afterLoad = (key) => { sys(key, 'good'); if (pause.open) pause.hide(); if (title.open) title.hide(); };
  const chron = new Chronicle({
    hero: assets.hero,
    list: () => [SAVE_KEY, ...SLOT_KEYS].map((key) => ({ key, state: loadLocal(key) })),
    load: (key) => { if (loadState(loadLocal(key))) { afterLoad('ui.loaded'); return true; } return false; },
    save: (key) => { if (fadeDir) return false; const ok = saveLocal(currentState(), key); sys(ok ? 'ui.saved' : 'ui.save_failed', ok ? 'good' : 'warn'); return ok; },
    exportFile: () => actions.exportFile(),
    importFile: () => actions.importFile(),
  });
  const heroInfo = () => ({ flags, state: currentState() });
  const title = new Title({
    chron, hero: assets.hero,
    saved: () => saved,
    hasSave: () => !!saved,
    cont: () => {},
    fresh: () => { noSave = true; localStorage.removeItem(SAVE_KEY); sessionStorage.setItem('vaeldor.skiptitle', '1'); sessionStorage.setItem('vaeldor.creator', '1'); location.reload(); },
    language: () => actions.language(),
  });
  const creator = new Creator({
    data: creatorData, gear, hero: assets.hero, items,
    onDone: (r) => {   // wynik kreatora trafia do flags.char; nowa postać dostaje premie ras/klasy i startową broń
      const c = ensureChar(flags);
      Object.assign(c, { name: r.name, race: r.race, cls: r.cls, attrs: r.attrs, look: r.look, pref: r.pref, beast: r.beast, axes: r.axes, created: true });
      for (const [sl, id] of Object.entries(r.equip)) c.equip[sl] = id;
      if (!forced) save(false);
      sys('creator.welcome', 'good', { name: r.name });
    },
  });
  window.__dbg = { gear, creator, player, enemies, flags };   // podgląd z konsoli
  if (params.has('kreator') || sessionStorage.getItem('vaeldor.creator')) creator.show();
  else if (!forced && !sessionStorage.getItem('vaeldor.skiptitle')) title.show();
  sessionStorage.removeItem('vaeldor.skiptitle'); sessionStorage.removeItem('vaeldor.creator');

  // ---- akcje wspólne dla klawiszy i menu pauzy
  const actions = {
    save: () => { chron.api.save(SLOT_KEYS[0]); },
    load: () => { if (!chron.api.load(SLOT_KEYS[0])) sys('ui.no_save', 'warn'); },
    exportFile: () => { if (!fadeDir) { exportFile(currentState()); sys('ui.exported', 'good'); } },
    importFile: () => {
      importFile().then((s) => {
        if (s === undefined) return;
        if (loadState(s)) { chron.close(); afterLoad('ui.imported'); }
        else sys('ui.bad_file', 'warn');
      });
    },
    toTitle: () => { if (!forced && !save(false)) { sys('ui.save_failed', 'warn'); return; } location.href = location.pathname; },
    language: () => {
      nextLanguage();
      hud.setStatic();
      if (msgKey) hud.showMessage(t(msgKey[0], msgKey[1]), 3);
      dialogue.refresh();
      shop.refresh();
      sheet.refresh(); calwin.refresh(); wmap.refresh();
      pause.refresh();
      title.refresh();
      chron.refresh();
      status.refresh();
    },
    sound: () => { toggleSound(); },
  };
  const pause = new PauseMenu(actions, { chron, hero: assets.hero, info: heroInfo, maxima: () => maxima(flags) });
  const shade = document.getElementById('pause-shade');

  // Autozapis przy zamknięciu karty / przełączeniu okna
  const saveOnLeave = () => { if (!fadeDir && !forced && !title.open) save(false); };   // podgląd z adresu nie nadpisuje zapisu
  window.addEventListener('pagehide', saveOnLeave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveOnLeave(); });

  // Dźwięk: otoczenie i muzyka zależą od mapy, pogody i pory dnia (src/audio/)
  const amb = new Ambience(), music = new Music();
  let nightMusic = false, fightT = 0;
  // Dźwięk startuje przy pierwszym geście gracza (i tak wymaga go przeglądarka), więc nie liczymy go podczas wczytywania
  let audioOn = false;
  for (const ev of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(ev, () => { audioOn = true; }, { once: true, capture: true });
  function audioTick(dt) {
    if (!audioOn) return;
    const dark = time.darkness();
    if (dark > 0.6) nightMusic = true; else if (dark < 0.4) nightMusic = false;   // histereza, żeby motyw nie skakał
    const id = world.id, house = world.indoor && id !== 'tavern_interior';
    amb.update(dt, { mapId: id, indoor: !!world.indoor, weather, dark, season: seasonLook(time.day).season, market: Math.max(marketScale(time.day, time.hour, weather), FS.phase(time.day, time.hour) === 2 ? 0.8 : 0) });
    // walka: któryś wróg w pobliżu jest czujny; po walce muzyka trzyma się jeszcze chwilę
    if (!player.dead && enemies.some((e) => e.present && e.state !== 'idle' && e.state !== 'return' && Math.hypot(e.x - player.x, e.y - player.y) < 260)) fightT = 4;
    else fightT = Math.max(0, fightT - dt);
    const mode = title.open ? 'day' :      // ekran tytułowy: zawsze któryś z dużych utworów, nie muzyka miejsca z zapisu
      fightT > 0 ? 'combat' : id === 'tavern_interior' || id.startsWith('tavern_') || (id === 'hollowmere' && FS.phase(time.day, time.hour) === 2) ? 'tavern' : nightMusic ? 'night' : 'day';
    const muffle = id.startsWith('tavern_room') ? 0.85 : house ? 0.7 : 0;
    const gain = (house ? 0.6 : id.startsWith('tavern_room') ? 0.6 : id === 'tavern_hall' ? 0.8 : 1) * (pause.open ? 0.55 : 1) * (1 - 0.3 * weather.rain);
    music.update(dt, { mode, gain, muffle, rain: weather.rain });
  }

  // wygląd sprzętu na bohaterze; odświeża otwarte okna, gdy się zmienił.
  // Portret idzie do zapisu, żeby „Kontynuuj” i Kronika pokazywały postać z tego zapisu.
  function syncGear() {
    gearT = 0.08;
    if (!gear.ready) return;
    const who = flags;
    gear.useRace(ensureChar(who).race).then(() => gear.set(lookOf(ensureChar(who).equip, items, ensureChar(who).look))).then((ch) => {
      if (who !== flags || !gear.sig || gear.drawn !== gear.sig) return;
      if (ch || portraitOf !== who) { portraitOf = who; portrait = assets.hero.anims.down.idle[0].toDataURL(); }
      if (ch) { if (sheet.open) sheet.refresh(); title.refresh(); pause.refresh(); chron.refresh(); }
    });
  }

  // Koło szybkiego plecaka: świat na 20% czasu, a sterowanie należy do koła (bohater go nie słyszy)
  const TAB_HOLD = 230;                                              // ms
  let tabWait = false;
  function update(dt) {
    if (!quickWheel.open) { step(dt); return; }
    if (dying || fadeDir || dialogue.open) quickWheel.hide(); else quickWheel.update(input);
    const down = input.down;
    input.down = new Set(); input.pressed.clear(); input.mouse.clicked = false; atkQueue = 0;
    step(quickWheel.open ? dt * 0.2 : dt);
    input.down = down;
  }
  function step(dt) {
    audioTick(dt);
    if ((title.open || pause.open) && (gearT -= dt) <= 0) syncGear();
    if (slowT > 0) { slowT -= dt; dt *= 0.35; }
    comboT = Math.max(0, comboT - dt); riposteT = Math.max(0, riposteT - dt);
    staLock = Math.max(0, staLock - dt); if (!player.atk) sinceSwing += dt; else sinceSwing = 0;
    for (const k of SKILL_ORDER) cds[k] = Math.max(0, cds[k] - dt);
    cds.elem = Math.max(0, cds.elem - dt); cds.swap = Math.max(0, (cds.swap || 0) - dt);
    status.setVisible(!(tree.open || pause.open || sheet.open || calwin.open || wmap.open || shop.open || dialogue.open || title.open || creator.open));
    ult.setHidden(tree.open || pause.open || sheet.open || calwin.open || wmap.open || shop.open || dialogue.open || title.open || creator.open || lockpick.open);   // pasek ulta nie zasłania okien
    status.update(flags, dt, player.facing, time);
    if (creator.open) { creator.update(input, dt); input.endFrame(); return; }
    // Ekran tytułowy: świat stoi
    if (title.open) {
      title.update(input);
      hud.setGold(ensureInv(flags).gold);
    speedCheck();
      input.endFrame();
      return;
    }
    // Menu pauzy: świat stoi, działa tylko menu
    shade.classList.toggle('hidden', !pause.open);
    if (pause.open) {
      pause.update(input);
      hud.setLocation(t(world.regionAt(Math.floor(player.x / TILE), Math.floor(player.y / TILE))), !world.indoor);
      hudClock();
      hud.update(dt);
      input.endFrame();
      return;
    }
    hud.setGold(ensureInv(flags).gold);
    if (lockpick.open) {                      // minigra zamka: świat żyje (świadkowie chodzą), gracz stoi
      hud.setHint(''); hud.hideMessage();
      Npc.shelter = shelterLevel(weather, Npc.shelter); Npc.festival = FS.eveningId(time.day, time.hour);
      for (const n of npcs) n.update(dt, time, worldId, player);
      { const dd = dateOf(time.day); crowd.update(dt, { worldId, world, hour: time.hour, season: dd.season, weather, player, npcs, market: MARKET_ON && dd.market, festival: FS.phase(time.day, time.hour) === 2, day: time.day, gameMin: time.day * 1440 + time.minutes }); }
      lockpick.update(input, dt);
      hud.update(dt); input.endFrame();
      return;
    }
    if (prison.open) {
      hud.setHint(''); hud.hideMessage();
      if (fadeDir < 0) { fade = Math.max(0, fade + fadeDir * dt * fadeRate); if (fade === 0) fadeDir = 0; }   // rozjaśnienie po wejściu do celi
      prison.update(input);
      hud.update(dt); input.endFrame();
      return;
    }
    if ((gearT -= dt) <= 0) syncGear();
    if (sheet.open) {
      hud.setHint('');
      hud.hideMessage();
      sheet.update(input);
      hud.update(dt);
      input.endFrame();
      return;
    }
    if (tree.open) {
      hud.setHint('');
      hud.hideMessage();
      tree.update(input);
      hud.update(dt);
      input.endFrame();
      return;
    }
    if (wmap.open) {
      hud.setHint('');
      hud.hideMessage();
      wmap.update(input);
      hud.update(dt);
      input.endFrame();
      return;
    }
    if (calwin.open) {
      hud.setHint('');
      hud.hideMessage();
      calwin.update(input);
      hud.update(dt);
      input.endFrame();
      return;
    }
    if (shop.open) {
      hud.setHint('');
      hud.hideMessage();
      shop.update(input);
      hud.update(dt);
      input.endFrame();
      return;
    }
    if (TRYOUT && !dialogue.open && !fadeDir) { const d = input.wasPressed('BracketRight') ? 1 : input.wasPressed('BracketLeft') ? -1 : 0; if (d) cycleTrial(d); }
    if (input.wasPressed('KeyC') && !dialogue.open && !fadeDir) {
      sheet.show(flags, sheetHooks);
      input.endFrame();
      return;
    }
    if (input.wasPressed('KeyP') && !dialogue.open && !fadeDir) { tree.show(flags, treeHooks); input.endFrame(); return; }
    if (input.wasPressed('KeyM') && !dialogue.open && !fadeDir) { wmap.show(flags, world, player); input.endFrame(); return; }
    if (input.wasPressed('KeyO') && !dialogue.open && !fadeDir) { calwin.skill = FC.skillOf(flags), calwin.show(time.day, weather.type, time.minutes); input.endFrame(); return; }
    // Tab: krótkie kliknięcie otwiera ekwipunek, przytrzymanie koło szybkiego plecaka
    if (input.wasPressed('Tab') && !dialogue.open && !fadeDir && !dying) tabWait = true;
    if (tabWait) {
      if (dialogue.open || fadeDir || dying || input.wasPressed('Escape')) tabWait = false;
      else if (!input.isDown('Tab')) {
        tabWait = false;
        if (input.heldFor.Tab < TAB_HOLD) { sheet.show(flags, sheetHooks, 'equip'); input.endFrame(); return; }
      } else if (performance.now() - input.downAt.Tab >= TAB_HOLD && !player.sleep && !emoteWheel.open && !shop.open && !lockpick.open) { tabWait = false; atkQueue = 0; quickWheel.show(); }
    }
    if (input.wasPressed('KeyI') && !dialogue.open && !fadeDir) { sheet.show(flags, sheetHooks, 'equip'); input.endFrame(); return; }
    if (input.wasPressed('Escape') && !dialogue.open && !fadeDir) {
      pause.show();
      input.endFrame();
      return;
    }
    { const us = ult.update(dt); slowT = ult.active ? 0 : slowT; dt *= us; if (ult.active) hitstop = 0; }
    if (hitstop > 0) {          // zatrzymanie gry po trafieniu (3-5 klatek): świat stoi, iskry ledwo drgają
      hitstop--;
      if (input.wasPressed('KeyJ', 'Space') || input.mouse.clicked) atkQueue = 0.2;
      fx.update(dt * 0.2);
      hud.update(dt);
      input.endFrame();
      return;
    }
    atkQueue = Math.max(0, atkQueue - dt);
    elapsed += dt;
    time.update(dt, input.isDown('KeyT') ? 30 : 1);
    weather.update(dt, time);
    if (MARKET_ON && time.day !== newsDay && time.hour >= 6) {      // ogłoszenie serwera: dzień wcześniej i w sam dzień
      newsDay = time.day;
      if (dateOf(time.day + 1).market) sys('market.tomorrow', 'info');
      if (dateOf(time.day).market && time.hour < 18) sys('market.today', 'info');
    }
    if (time.day !== bannerDay && worldId === 'hollowmere' && marketScale(time.day, time.hour, weather)) {
      bannerDay = time.day;
      say(marketScale(time.day, time.hour, weather) < 1 ? 'market.banner_wet' : 'market.banner', 7);
    }
    festival.update(dt, { worldId, world, day: time.day, hour: time.hour, weather, player });
    if (FS.FEST_ON && time.day !== festNews && time.hour >= 6) {     // ogłoszenie serwera: trzy dni, dzień wcześniej i w sam dzień
      festNews = time.day;
      for (const n of [3, 1]) { const id = FS.isFestivalDay(time.day + n); if (id && !FS.isFestivalDay(time.day)) sys('fest.soon', 'info', { n, name: t(`cal.holiday.${id}`) }); }
      if (FS.isFestivalDay(time.day)) sys(`fest.today.${FS.isFestivalDay(time.day)}`, 'good');
    }
    if (festBanner !== time.day && festival.phase === 2) { festBanner = time.day; say(['smiths', 'archery'].includes(festival.id) && weather.storm > 0.5 ? `fest.banner.${festival.id}_storm` : `fest.banner.${festival.id}`, 7);
      if (festival.id === 'farmfair' || festival.id === 'hunt') sys(`fest.rank.${festival.id}`, 'good');
      if (festival.id === 'smiths' || (festival.id === 'archery' && weather.storm <= 0.5)) sys(`fest.rank.${festival.id}`, 'good', { name: ['Żelazna_Maja', 'Borys_Młot', 'Aldric77'].map((n, k) => festival.id === 'archery' ? ['Sokole_Oko', 'Lena_Strzała', 'Tomm_Kruk'][k] : n)[dateOf(time.day).year % 3] });   // ranking graczy MMO (symulowany)
    }
    {                                              // Znawstwo pogody rośnie pod gołym niebem; na szczycie ostrzega przed burzą i upałem
      const xp = world.indoor ? 0 : FC.observe(dt * MINUTES_PER_SECOND, weather.type, ensureChar(flags).prof.farming.lvl);
      if (xp) giveProf('weather', xp);
      if (time.day !== warnDay) { warnDay = time.day; const w = FC.warning(flags, time.day); if (w) sys('wx.warn', 'warn', { n: w.day - time.day, name: t(`wx.${w.type}`).toLowerCase() }); }
    }
    // Debug: F4 przełącza wymuszoną pogodę (wszystkie stany, sam wiatr, powrót do kalendarza)
    if (input.wasPressed('F4') && (input.isDown('ShiftLeft') || input.isDown('ShiftRight'))) {
      const list = [...SEASONS, null];
      setSeason(list[(list.indexOf(forcedSeason()) + 1) % list.length]);
      sys('season.forced', 'info', { name: t(forcedSeason() ? `cal.season.${forcedSeason()}` : 'wx.auto') });
    } else if (input.wasPressed('F4')) {
      const list = [...WX_TYPES, 'windy', null], next = list[(list.indexOf(weather.forced) + 1) % list.length];
      weather.force(next);
      sys('wx.forced', 'info', { name: t(next ? `wx.${next}` : 'wx.auto') });
    }
    ST.env.forge = worldId === 'forge_interior'; ST.env.night = time.darkness() > 0.5; ST.env.bonus = ST.bonus(flags);
    if (ST.env.bonus === 'korona') { const v = ensureVit(flags); v.mana = Math.min(maxima(flags).mana, v.mana + 0.3 * dt); }
    tickVitals(flags, dt, { running: player.running, moving: player.moving, noRegen: staLock > 0 || (M().regenMul < 1 && player.guardT >= 0), staMul: M().regenMul * (ST.env.bonus === 'motyle' ? 1.05 : 1) });
    player.tired = ensureVit(flags).tired;
    wmap.track(flags, world, player);
    if (!dialogue.open && !fadeDir) for (let i = 0; i < 6; i++) if (!quickWheel.open && input.wasPressed(`Digit${i + 1}`)) useSlot(i);

    if (input.wasPressed('KeyN') && (input.isDown('ShiftLeft') || input.isDown('ShiftRight'))) {      // debug: Noc Latarni
      const id = FS.forceFestival();
      if (id) time.minutes = (['harvest', 'smiths', 'archery', 'farmfair', 'hunt'].includes(id) ? 12 : 20) * 60;
      setSeason({ solstice: 'winter', harvest: 'summer', thaw: 'spring', smiths: 'summer', archery: 'spring', farmfair: 'summer', hunt: 'autumn' }[id] || null);   // święto ogląda się w swojej porze roku
      sys('fest.debug', 'info', { v: id ? t(`cal.holiday.${id}`) : 'OFF' });
    } else if (input.wasPressed('KeyN')) {
      // Szybki podgląd: dzień <-> noc
      time.minutes = time.darkness() > 0.5 ? 9 * 60 : 22 * 60;
    }
    if (input.wasPressed('KeyL')) actions.language();
    Npc.shelter = shelterLevel(weather, Npc.shelter); Npc.festival = FS.eveningId(time.day, time.hour);
      for (const n of npcs) n.update(dt, time, worldId, player);
    if (!dialogue.open && !title.open) {
      const dd = dateOf(time.day);
      crowd.update(dt, { worldId, world, hour: time.hour, season: dd.season, weather, player, npcs, market: MARKET_ON && dd.market, festival: FS.phase(time.day, time.hour) === 2, day: time.day, gameMin: time.day * 1440 + time.minutes });
      tavernLife.update(dt, worldId, player);
      fauna.update(dt, { worldId, world, hour: time.hour, sky: { type: weather.type, season: dd.season }, player, bubbles, flags });
      companion.update(dt, { worldId, world, player, flags });
    }
    for (const h of homes) h.update(dt);
    if (time.day !== lastCrimeDay) { CR.dayTick(flags, crimeCfg, time.day); CR.cleanStolen(flags); lastCrimeDay = time.day; }
    alarmTick(dt); wantedTick(); suspicionTick(dt);
    fx.update(dt);
    const env = { enemies, player, world, worldId, vis: world.indoor ? 1 : visibility(weather), darkness: time.darkness(), frozen: !!fadeDir || dying, onStrike: enemyStrike, onAlert: enemyAlert, onTell: enemyTell, onShoot: enemyShoot, onJaw: enemyJaw, onHowl: enemyHowl };
    for (const e of enemies) e.update(dt, env);
    if (!env.frozen) { for (const e of enemies) { if (e.st) elemTick(e, dt, elemEnv()); if (e.thorn) thornTick(e, dt); } elemCastUpdate(dt); }
    { const L = elemL(), B = fx.blade; if (L.main && !dying && Math.random() < dt * (B ? (player.atk ? 70 : 22) : 9)) { const f = Math.random(); if (B) fx.eSpark(B.x0 + (B.x1 - B.x0) * (player.atk ? 0.7 + 0.3 * f : f), B.y0 + (B.y1 - B.y0) * f, Math.random() < 0.3 && L.sub ? L.sub : L.main, 1, Math.random() < 0.5 ? 2 : 1); else { const sd = player.facing === 'right' ? 1 : player.facing === 'left' ? -1 : 0; fx.eSpark(player.x + sd * 6 + (Math.random() - 0.5) * 5, player.y - 15 + (Math.random() - 0.5) * 8, L.main, 1); } } }
    if (player.jaw) {                                                        // szczęka trzyma, dopóki wilk ją zaciska; po uwolnieniu krótki ogon spowolnienia
      const j = player.jaw; j.age += dt;
      if (j.src.state === 'clamp' && j.src.alive) j.t = j.src.def.jawT || 1.4; else j.t -= dt;   // uwolniony: ogon spowolnienia
      if (j.t <= 0 || player.dead) player.jaw = null;
    }
    arrowsUpdate(dt); javsUpdate(dt);
    if (!dying && !fadeDir && ensureVit(flags).hp <= 0) die();

    if (fadeDir) {
      fade = Math.max(0, Math.min(1, fade + fadeDir * dt * fadeRate));
      if (fade === 1 && pending) { if (pending.sleep) sleepUntilMorning(); if (pending.death) respawnFromDeath(pending); enterWorld(pending.to, pending.at, pending.facing); pending = null; fadeDir = -1; if (!forced) save(false); }
      if (fade === 0 && fadeDir < 0) fadeDir = 0;
    } else if (dialogue.update(input, dt)) {
      player.anim = 'idle';
    } else if (emoteWheel.open) {
      player.moving = false; player.running = false;
      emoteWheel.update(input, dt);
    } else if (player.sleep) {
      const sl = player.sleep;
      sl.t += dt; player.update(dt, input, world);
      if (!sl.zT || sl.t - sl.zT > 1.1) { sl.zT = sl.t; fx.number(sl.bed.x + 5, sl.bed.y - 28, 'z', '#9ab6ee', false); }
      if (!sl.sent && sl.t > 1.7) { sl.sent = true; travel({ to: worldId, at: bedSpot().at, facing: 'down', sleep: true }); }
    } else if (player.seat) {
      seatedUpdate();
      if (player.seat) player.update(dt, input, world);
    } else {
      if (input.wasPressed('KeyK') && !dying) tryRoll();
      if (!dying && !dialogue.open) heroExtraKeys();
      const guarding = input.isDown('KeyF') && !dying && !player.atk && !player.roll && ensureVit(flags).sta > 2;
      player.guardT = guarding ? (player.guardT < 0 ? 0 : player.guardT + dt) : -1;
      player.guardKind = weaponKind();
      player.noHand = ['bow', 'staff', 'totem'].find((w) => w === weaponItem()?.wtype) || null;   // w dłoni mają własny rysunek, cios rysuje nóż/pałkę
      if (player.drawT < 0 && player.sheathed !== !!flags.sheathed) player.sheathed = !!flags.sheathed;     // po wczytaniu gry
      if (input.wasPressed('KeyY') && !dying && !player.atk && !player.roll && !ult.active && !guarding) toggleSheath();
      { const c = ensureChar(flags); player.stance = prefActive(c) ? (creatorData.poses[c.pref.wtype] || null) : null; }
      if (input.wasPressed('KeyU') && !dying) { if (ult.active) ult.skip(); else ult.tryCast(); }
      else if (ult.active && input.wasPressed('Space', 'KeyJ')) ult.skip();
      if (input.wasPressed('F10')) { if (input.isDown('ShiftLeft', 'ShiftRight')) ult.toggleMode(); else ult.toggleStyle(); }
      for (const id of SKILL_ORDER) {
        const key = skillDefs()[id].key;
        if (!input.wasPressed(key) || guarding || ult.active) continue;
        const own = flags.quick && flags.quick.keys && flags.quick.keys[key];
        if (own) useEntry(own); else trySkill(id);
      }
      if (input.wasPressed(skillDefs().elem.key) && !guarding && !ult.active) tryElemCast();
      if (input.wasPressed('F8')) { const m = toggleMode(); sys('combat.mode', 'info', { mode: m, name: t(`combat.mode.${m}`) }); skills_ui.refresh(); }
      const pressed = input.wasPressed('KeyJ', 'Space') || input.mouse.clicked || atkQueue > 0, fromBuf = !pressed && player.buffer > 0 && !player.atk;
      if ((pressed || fromBuf) && !dying && !guarding && !ult.active) {
        if (player.sheathed) { toggleSheath(false); atkQueue = 0.6; }                       // najpierw wyjmij broń
        else if (player.drawT >= 0 && player.drawDir === 'draw' && player.drawT < 0.24) atkQueue = 0.3;
        else { atkQueue = 0; if (fromBuf) player.buffer = 0; tryAttack(fromBuf); }
      }
      if (whirl) whirlUpdate(dt);
      // ślisko na drodze i moście po deszczu lub w śniegu
      const under = world.indoor ? '' : world.kindAt(Math.floor(player.x / TILE), Math.floor((player.y - 2) / TILE));
      player.slippery = (under === 'path' || under === 'bridge') && (weather.wet > 0.45 || weather.cover > 0.3);
      player.update(dt, ult.active ? NOINPUT : input, world);
      if (player.sliding && !slipTold) { slipTold = true; say('wx.slip', 4); }
      heroEnv(dt);
      if (player.consumeHit() && !ult.active) resolveSwing();
      const exit = world.exitAt(player.baseRect());
      if (exit) { if (exit.bell) floor.beforeExit(); finishBreakIn(); travel(exit); }
    }
    {                                                       // pierścień rytmu pod stopami: zbliża się i zapala w oknie „w punkt”
      const R = M().rhythm, a = player.atk;
      let st = null, u = 0;
      if (player.stumble > 0) st = 'stumble';
      else if (a && !a.skill && a.t / a.dur >= R.mash) { const p = a.t / a.dur; u = Math.min(1, (p - R.mash) / (R.perfect - R.mash)); st = p >= R.perfect ? 'open' : 'close'; }
      else if (!a && comboT > 0 && sinceSwing <= R.grace) st = sinceSwing <= R.perfectGrace ? 'open' : 'late';
      fx.setCue(player.x, player.y, st, u, a && a.skill === 'smash' ? a.t / a.dur : -1);
      skills_ui.elemMain = elemL().main;
      skills_ui.update(dt, cds, ensureVit(flags).sta, weaponKind());
    }
    camera.follow(player.x, player.y - 20, WORLD_W, WORLD_H, dt);
    renderer.updateFades(world.objects, player, dt);

    floor.update(dt);
    forge.update(dt);
    farm.update(dt);
    gates.update(dt, time.hour, worldId);
    const p = player.facingPoint();
    const talkTo = dialogue.open || player.sleep ? null : npcs.find((n) => {
      if (!n.present) return false;
      const r = n.talkRect();
      return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
    });
    const target = talkTo || dialogue.open || player.seat || player.sleep ? null : world.interactableAt(p.x, p.y);
    const pet = !talkTo && !target && !player.seat && !player.sleep && !dialogue.open && worldId === 'hollowmere' && !gates.near ? fauna.at(p.x, p.y) : null;   // przy bramie [E] woła strażnika, nie głaszcze psa
    const seatHere = !talkTo && !target && !player.seat && !player.sleep && !dialogue.open && !fadeDir && !player.atk ? seatNear(p.x, p.y) : null;
    hud.setStatic();
    // 2.5D (src/r3d): pozycje nad głową i u stóp rzutowane z kamery 3D
    const hintAt = renderer.toScreen(player.x, player.y, 58);
    status.anchor(renderer.toScreen(player.x, player.y, 0), renderer.cssScale);
    if (player.seat && !fadeDir && !dialogue.open) hud.setHint(t(hasAle() ? 'seat.hint_drink' : 'seat.hint'), hintAt);
    else if (seatHere) hud.setHint(t('ui.sit'), hintAt);
    else if (talkTo && !fadeDir) hud.setHint(t('ui.talk', { name: t(talkTo.def.name) }), hintAt);
    else if (pet && !fadeDir) hud.setHint(fauna.hint(pet, flags), hintAt);
    else if (target && !fadeDir && lockKey(target) && invCount(ensureInv(flags), 'lockpick') && target.name !== 'obj.jail_door') hud.setHint(t('crime.pick_hint', { name: t(target.name) }), hintAt);
    else if (!target && !fadeDir && gates.hint()) hud.setHint(gates.hint(), hintAt);
    else hud.setHint(target && !fadeDir ? t(target.enter ? 'ui.enter' : 'ui.hint', { name: t(target.name) }) : '', hintAt);
    // jedna drobna czynność na święto, raz w roku: lampion, gałązka do ognia albo dar z plonów
    const fid = festival.id, solst = fid === 'solstice', yearKey = { lanterns: 'lanternYear', solstice: 'solsticeYear', harvest: 'harvestYear', thaw: 'thawYear', smiths: 'smithsYear' }[fid], spot = fid === 'thaw' ? FS.RIVER : fid === 'smiths' ? FS.EXHIBIT : FS.TABLE;
    const atTable = festival.phase === 2 && !['archery', 'farmfair', 'hunt'].includes(fid) && !fadeDir && !dialogue.open && !talkTo && Math.hypot(player.x - spot[0], player.y - spot[1]) < 38 && flags[yearKey] !== dateOf(time.day).year;
    {
      const inv = ensureInv(flags);
      fairs.update(dt, {
        id: festival.id, phase: festival.phase, npcGfx: assets.npcs, player, weather, year: dateOf(time.day).year, flags, inv, count: invCount, removeItem, addItem,
        press: input.wasPressed('KeyE'), ready: !fadeDir && !dialogue.open && !talkTo, play,
        say: (k, secs, p) => say(k, secs, p?.veg ? { item: t(`item.${p.veg}`) } : p), win: (id) => { feat(id, 25); giveXp(10); },
      });
      if (fairs.hint) hud.setHint(t(fairs.hint), hintAt);
    }
    // zawody: strzelanie do tarczy przy linii na rynku
    {
      const free = !fadeDir && !dialogue.open && !talkTo, on = festival.id === 'archery' && festival.phase > 0;
      const can = free && weather.storm <= 0.5 && festival.phase === 2 && flags.archeryYear !== dateOf(time.day).year;
      archery.update(dt, {
        active: on, open: festival.phase === 2, world, weather, player, npcGfx: assets.npcs, bubbles, t, play, say, ready: can, press: input.wasPressed('KeyE'),
        done: (total) => {
          flags.archeryYear = dateOf(time.day).year;
          const inv = ensureInv(flags);
          if (total >= 35) addItem(inv, 'archer_fletching', 1); else if (total >= 20) inv.gold += 15;
          feat('archery_contest', 25); giveXp(10);
          say(total >= 35 ? 'contest.win' : total >= 20 ? 'contest.good' : 'contest.poor', 9, { total });
        },
      });
      if (on && can && !archery.busy && Math.hypot(player.x - 684, player.y - 668) < 22) hud.setHint(t('fest.hint.archery'), hintAt);
    }
    if (atTable) hud.setHint(t(fid === 'lanterns' ? 'fest.hint' : `fest.hint.${fid}`), hintAt);
    // na wystawę trzeba coś przynieść; bez surowca nie tracisz rocznej szansy
    const metal = fid === 'smiths' ? ['iron_ingot', 'iron_ore', 'copper_ore'].find((id) => invCount(ensureInv(flags), id)) : null;
    if (atTable && input.wasPressed('KeyE') && fid === 'smiths' && !metal) say('fest.wish.smiths_empty', 8);
    else if (atTable && input.wasPressed('KeyE')) {
      flags[yearKey] = dateOf(time.day).year;
      let gift = null;
      if (fid === 'harvest') {                  // oddaje coś z plonów, jeśli ma; jak nie, snop od Pella
        const inv = ensureInv(flags);
        gift = ['pumpkin', 'cabbage', 'wheat', 'potato', 'carrot', 'onion', 'turnip', 'apple', 'pear', 'plum', 'egg', 'bread'].find((id) => invCount(inv, id)) || null;
        if (gift) removeItem(inv, gift, 1);
        relChange(relState(flags, 'farmer'), gift ? 3 : 1);
      } else if (fid === 'smiths') {
        const inv = ensureInv(flags);
        removeItem(inv, metal, 1); addItem(inv, 'fair_horseshoe', 1);
        relChange(relState(flags, 'smith'), 3);
      } else if (fid === 'thaw') festival.launch();
      else if (!solst) festival.release(player.x, player.y);
      else for (let i = 0; i < 26; i++) festival.sparks.push({ x: FS.TABLE[0] + (Math.random() - 0.5) * 22, y: FS.TABLE[1], lift: 16, v: 30 + Math.random() * 40, ph: Math.random() * 7 });   // ogień bucha iskrami
      feat({ lanterns: 'lantern_night', solstice: 'solstice_wish', harvest: 'harvest_gift', thaw: 'thaw_wreath', smiths: 'fair_exhibit' }[fid], 25); giveXp(10); play('select');
      if (fid === 'harvest') say(gift ? 'fest.wish.harvest' : 'fest.wish.harvest_empty', 8, gift ? { item: t(`item.${gift}`) } : {});
      else if (fid === 'smiths') say('fest.wish.smiths', 9, { item: t(`item.${metal}`) });
      else say(fid === 'thaw' ? 'fest.wish.thaw' : solst ? 'fest.wish.solstice' : 'fest.wish', fid === 'thaw' ? 11 : 8);
    } else if (!talkTo && !target && !pet && !seatHere && !fadeDir && !dialogue.open && !gates.talk && gates.near && input.wasPressed('KeyE')) {
      gates.openTalk();
    } else if (seatHere && input.wasPressed('KeyE')) {
      sitDown(seatHere);
    } else if (!player.seat && talkTo && !fadeDir && input.wasPressed('KeyE') && talkTo.def.bark) {
      // NPC tła: krótka zaczepka lub plotka, bez relacji i okna rozmowy
      const lines = talkTo.def.bark;
      talkTo.barkIdx = ((talkTo.barkIdx ?? Math.floor(Math.random() * lines.length)) + 1) % lines.length;
      say(lines[talkTo.barkIdx], 6, { who: t(talkTo.def.name) });
      play('tick');
    } else if (!player.seat && talkTo && !fadeDir && input.wasPressed('KeyE')) {
      hud.hideMessage();
      dialogue.start(talkTo, flags, time);
      feat('first_talk');
    } else if (pet && !fadeDir && input.wasPressed('KeyE')) {
      fauna.interact(pet, { flags, day: time.day, bubbles, play, player });
    } else if (!player.seat && target && !fadeDir && input.wasPressed('KeyE')) {
      // Miejsce pracy NPC, którego teraz nie ma (rutyna): osobny tekst
      const away = npcs.find((n) => !n.present && n.def.absent && n.def.absent.object === target.name && n.def.routine.some((r) => r.map === worldId));
      if (target.name === 'obj.bed') useBed(target);
      else if (target.name === 'obj.jail_door') { if (CR.ensureCrime(flags).jail) prison.show(prisonCtx()); else say('jail.cell_text', 5); }
      else if (target.fence && !(CR.ensureCrime(flags).rep <= -2 || Object.keys(CR.ensureCrime(flags).stolen).length || invCount(ensureInv(flags), 'lockpick'))) say('fence.hatch_plain', 5);
      else if (target.lock) chestInteract(target);
      else if (lockKey(target) && invCount(ensureInv(flags), 'lockpick')) pickDoor(target);
      else if (target.enter && target.gate === 'inn' && !roomPaid()) say('inn.locked', 6);
      else if (target.enter && /^room\d$/.test(target.gate || '') && !(roomPaid() && ((flags.inn && flags.inn.room) || 1) === Number(target.gate.slice(4)))) say('inn.room_locked', 5);
      else if (target.enter && target.gate === 'shop' && !floor.canEnter().ok) say(floor.canEnter().msg, 7);
      else if (target.enter && target.gate === 'forge' && !forge.canEnter().ok) say(forge.canEnter().msg, 7);
      else if (target.enter && target.gate === 'farm' && !farm.canEnter().ok) say(farm.canEnter().msg, 7);
      else if (target.enter && homes.some((h) => h.cfg.gate === target.gate && !h.canEnter().ok)) say(homes.find((h) => h.cfg.gate === target.gate).canEnter().msg, 7);
      else if (target.def.name === 'farm_bed' && farm.sleeping()) say('farm.sleeping', 5);
      else if (homes.some((h) => h.cfg.bed === target.def.name && h.inHome() && h.sleeping())) say(homes.find((h) => h.cfg.bed === target.def.name).cfg.msgs.sleeping, 5);
      else if (target.station) floor.openStation(target);
      else if (target.baskets) floor.toggleBasket();
      else if (target.enter) travel(target.enter);
      else if (!away && target.text === 'text.board') say('wx.board', 9, { news: t('text.board'), wx: t(`wx.board.${weather.type}`) });
      else say(away ? away.def.absent.text : target.text, 6);
    }

    // F5 / F9: szybki zapis i wczytanie (Zapis I w Kronice)
    sinceSave += dt;
    if (sinceSave >= AUTOSAVE_EVERY && !fadeDir && !forced) save(false);
    if (input.wasPressed('F5')) actions.save();
    if (input.wasPressed('F9')) actions.load();

    if (input.wasPressed('F3')) {
      debugOn = !debugOn;
      hud.toggleDebug();
    }

    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);
    hud.setLocation(t(world.regionAt(ptx, pty)), !world.indoor);
    hudClock();
    if (debugOn) {
      const rep = world.report;
      const list = [...rep.errors.map((e) => `✖ ${e}`), ...rep.warnings.map((w) => `⚠ ${w}`)].slice(0, 8);
      hud.setDebug(
        `FPS ${fps.toFixed(0)}\nskala ×${renderer.scale} (bufor ${renderer.viewW}×${renderer.viewH})\n` +
        `stopy ${player.x.toFixed(1)}, ${player.y.toFixed(1)}\nkafelek ${ptx}, ${pty}\n` +
        `ciemność ${time.darkness().toFixed(2)}\n` +
        `walidator: ${rep.errors.length} błędów, ${rep.warnings.length} ostrzeżeń\n` +
        (list.length ? list.join('\n') + '\n' : '') +
        `\nczerwone: podstawy (kolizje)\nżółte: punkty stóp\nniebieskie: strefy wejść\nzielone: ścieżki\ncyjan: dachy i korony`,
      );
    }
    hud.update(dt);
    input.endFrame();
  }

  // Dym z kominów budynków (punkt z manifestu: smoke) w widoku
  const emitterCache = new Map();
  function smokeEmitters() {
    if (!emitterCache.has(world.id)) {
      emitterCache.set(world.id, world.objects.filter((o) => o.def.smoke).map((o) => {
        const p = o.drawPos();
        return { id: o.id, x: p.x + o.def.smoke[0], y: p.y + o.def.smoke[1] + 1 };
      }));
    }
    return emitterCache.get(world.id);
  }
  const afxInfo = (camX, camY) => ({ world, season: seasonLook(time.day).season, darkness: time.darkness(), weather, player, camX, camY, viewW: renderer.viewW, viewH: renderer.viewH, hour: time.hour });
  let fxDt = 0, lastRender = performance.now();
  function render() {
    if (title.open) { lastRender = performance.now(); return; }   // ekran tytułowy zasłania świat: nie rysujemy go (oszczędza GPU/CPU, koniec lagów menu)
    const nowMs = performance.now();
    fxDt = Math.min(0.05, (nowMs - lastRender) / 1000);
    lastRender = nowMs;
    const [shx, shy] = fx.shakeOffset();
    const camX = Math.round(camera.x) + shx, camY = Math.round(camera.y) + shy;
    emoteReact.update(fxDt);
    bubbles.update(fxDt, camX, camY, !!(dialogue.open || title.open || pause.open || sheet.open || tree.open || shop.open));
    renderer.render({
      world, camX, camY, c: 1, hour: time.lightHour, season: seasonLook(time.day), time: elapsed,
      // Wnętrza: stały półmrok (światło z kominka i świec), okna jak na zewnątrz
      darkness: world.indoor ? Math.max(world.indoor.ambient, time.darkness()) : Math.max(time.darkness(), weather.dim),
      nightImages: time.darkness(), dusk: world.indoor ? 0 : time.duskGlow(), gates: gates.view(), lights: [...lights, ...gates.lights(worldId), ...fx.lights(), ...(ST.env.night && ST.env.bonus === 'swietlik' ? [{ x: player.x, y: player.y - 16, r: 70, strength: 0.9 }] : []), ...ult.lights(), ...forge.lights(), ...farm.lights(), ...festival.lights(), ...homes.flatMap((h) => h.lights())], fade,
      strings: festival.phase ? festival.strings : [], mounted: festival.phase ? festival.mounted : [],
      sortables: [...playerSortables(), ...ult.sortables(), ...farm.sortables(), ...gates.sortables(worldId), ...npcs.flatMap((n) => n.sortables()), ...crowd.sortables(seasonLook(time.day).season === 'winter'), ...festival.sortables(crowd.walkers), ...archery.sortables(), ...fairs.sortables(), ...(festival.phase ? hats(assets.sprites, festival.id, [...npcs.filter((n) => n.present), ...crowd.walkers.filter((w) => w.id % 2 === 0 || w.vendor)]) : []), ...fauna.sortables(worldId), ...companion.sortables(worldId), ...enemies.flatMap((e) => e.sortables()), ...jawSortable(), ...arrows.flatMap((a) => a.sortables()), ...javs.flatMap((a) => a.sortables())],
      underlay: (ctx) => { if (!world.indoor) gfx.draw(ctx, fxDt, world, weather, camX, camY, renderer.viewW, renderer.viewH, time.darkness()); for (const n of npcs) n.drawUnderlay(ctx); crowd.drawUnderlay(ctx); fauna.drawUnderlay(ctx, worldId); companion.drawUnderlay(ctx, worldId); fx.drawGround(ctx); fairs.drawGround(ctx); for (const e of enemies) e.drawUnderlay(ctx); for (const a of arrows) a.drawGround(ctx); for (const a of javs) a.drawGround(ctx); player.drawUnderlay(ctx); fx.drawCue(ctx); },
      wind: world.indoor ? null : { amp: weather.strength * weather.dir * 1.6, t: elapsed },
      effects: (ctx) => {
        fx.drawWorld(ctx);
        ult.drawGround(ctx);
        tavernLife.draw(ctx, worldId);
        crowd.drawWorld(ctx);
        floor.drawWorld(ctx, world);
        forge.drawWorld(ctx);
        farm.drawWorld(ctx);
        for (const h of homes) h.drawWorld(ctx);
        for (const e of enemies) e.drawBar(ctx);
        if (world.indoor) return;
        wfx.drawSmoke(ctx, fxDt, smokeEmitters(), weather, seasonLook(time.day).season, time.darkness(), camX, camY, renderer.viewW, renderer.viewH);
        afx.world(ctx, fxDt, afxInfo(camX, camY));
      },
      post: (ctx, w, h) => {
        fx.drawPost(ctx, w, h, ensureVit(flags).hp / maxima(flags).hp);
        afx.glow(ctx, fxDt, afxInfo(camX, camY));
        ult.drawPost(ctx, w, h);
        wfx.density = renderer.q === 'niska' ? 0.5 : 1;   // F8: mniej cząsteczek na niskiej jakości
        if (!world.indoor) wfx.draw(ctx, fxDt, weather, w, h, camX, camY, seasonLook(time.day).season, time.darkness());
      },
      debug: debugOn ? (ctx) => drawDebug(ctx, {
        world, player, view: { x: camX, y: camY, w: renderer.viewW, h: renderer.viewH }, blink: Math.floor(elapsed * 3) % 2 === 0,
      }) : null,
    });
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const delta = Math.min(0.25, (now - last) / 1000);
    last = now;
    fps = fps * 0.9 + (1 / Math.max(delta, 0.0001)) * 0.1;
    acc += delta;
    requestAnimationFrame(frame);   // zamawiamy od razu: błąd w jednej klatce nie może zatrzymać gry
    try {
      while (acc >= STEP) {
        update(STEP);
        acc -= STEP;
      }
      render();
    } catch (e) {
      acc = 0;
      window.vaeldorLog?.('klatka', e.stack ? `${e.message} | ${e.stack.split('\n').slice(0, 3).join(' < ')}` : String(e));
    }
  }
  bootProgress(0.9);
  await renderer.prebuild(Object.values(worlds), (k) => bootProgress(0.9 + k * 0.08));
  await renderer.warm(world);   // shadery kompilowane przy ekranie wczytywania, nie w pierwszej klatce gry
  bootProgress(1); bootDone();
  requestAnimationFrame(frame);

  // Do podglądu w konsoli przeglądarki
  window.vaeldor = { tree, quickWheel, gates, cds, ult, startAlarm, giveAll, giveMoney, amb, music, farm, forge, weather, wfx, afx, gfx, get world() { return world; }, player, camera, renderer, time, assets, save: () => save(true), state: currentState, npcs, crowd, fauna, companion, bubbles, enemies, fx, dialogue, shop, sheet, calwin, wmap, status, title, notify, pause, giveXp, giveProf, feat, get flags() { return flags; } };
}

start().catch((e) => {
  console.error(e); bootDone();
  hud.showMessage(`Błąd startu: ${e.message}. Uruchom grę przez Live Server (nie z pliku).`, 9999);
});
