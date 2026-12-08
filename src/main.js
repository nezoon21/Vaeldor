// Vaeldor: start gry i pętla. Rysowanie: engine/renderer.js, zasady obiektów: engine/objects.js.
// Grafika: assets/ (generowana z tools/art/export_game.py), mapa: data/maps, teksty: data/i18n.
import { loadAssets, TILE } from './gfx/assets.js';
import { loadMap, buildWorld } from './world/map.js';
import { loadTexts, t, nextLanguage } from './core/i18n.js';
import { GameTime } from './world/time.js';
import { Input } from './core/input.js';
import { Camera } from './core/camera.js';
import { Player, SIT_DRINK_FRAME } from './entities/player.js';
import { Hud } from './ui/hud.js';
import { Renderer } from './engine/renderer.js';
import { drawDebug } from './engine/debug.js';
import { snapshot, saveLocal, loadLocal, exportFile, importFile } from './core/save.js';
import { Npc } from './entities/npc.js';
import { Dialogue } from './ui/dialogue.js';
import { Shop } from './ui/shop.js';
import { ensureInv } from './world/economy.js';
import { Notify } from './ui/notify.js';
import { PauseMenu } from './ui/pause.js';
import { toggleSound, play } from './ui/sfx.js';
import { Ambience } from './audio/ambience.js';
import { Music } from './audio/music.js';
import { Sheet } from './ui/sheet.js';
import { CalendarWin } from './ui/calendar.js';
import { WorldMap, ensureMap } from './ui/worldmap.js';
import { setItemDefs, ensureChar, derived, carried, gainXp, gainProf, addFeat } from './world/character.js';
import { ensureVit, tickVitals, restoreAll, applyUse, maxima } from './world/vitals.js';
import { Status } from './ui/status.js';
import { EmoteWheel } from './ui/emotewheel.js';
import { Weather, TYPES as WX_TYPES } from './world/weather.js';
import { WeatherFx } from './gfx/weather_fx.js';
import { AmbientFx } from './gfx/ambient_fx.js';
import { GroundFx } from './gfx/ground_fx.js';
import { dateOf } from './world/calendar.js';
import { Title } from './ui/title.js';
import { SAVE_KEY } from './core/save.js';
import { removeItem, addItem } from './world/economy.js';
import { ShopFloor } from './ui/shopfloor.js';
import { ForgeFloor } from './ui/forgefloor.js';
import * as FG from './world/forge.js';
import { FarmFloor } from './ui/farmfloor.js';
import { HomeFloor } from './ui/homefloor.js';
import * as FM from './world/farm.js';
import { Enemy } from './entities/enemy.js';
import { CombatFx } from './gfx/combat_fx.js';
import { WEAPONS } from './gfx/combat_fx.js';
import { loadCombat, M, modeId, toggleMode, skillFor, skills as skillDefs, stanceOf } from './world/combat_rules.js';
import { Arrow } from './entities/projectile.js';
import { Skillbar } from './ui/skillbar.js';

const STEP = 1 / 60;          // stały krok logiki
const TARGET_TILES_W = 26;    // ile kafelków mniej więcej widać w poziomie
const AUTOSAVE_EVERY = 60;    // sekundy gry między autozapisami

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const hud = new Hud();

async function start() {
  await loadTexts();
  hud.setStatic();
  hud.showMessage(t('ui.loading'), 30);
  const MAPS = ['hollowmere', 'tavern_interior', 'tavern_room', 'shop_interior', 'forge_interior', 'farm_interior', 'forester_interior', 'guard_interior'];
  const [assets, npcData, enemyData, , ...maps] = await Promise.all([
    loadAssets(), fetch('data/npcs.json').then((r) => r.json()), fetch('data/enemies.json').then((r) => r.json()), loadCombat(), ...MAPS.map((m) => loadMap(`data/maps/${m}.json`)),
  ]);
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
  const WX_FORCE = { deszcz: 'rain', snieg: 'snow', mgla: 'fog', wiatr: 'windy', chmury: 'cloudy', slonce: 'clear' };
  if (params.has('pogoda')) weather.force(WX_FORCE[params.get('pogoda')] || params.get('pogoda'));
  const hudClock = () => {
    const d = dateOf(time.day);
    const hh = String(Math.floor(time.minutes / 60)).padStart(2, '0'), mm = String(Math.floor(time.minutes % 60)).padStart(2, '0');
    const sub = d.holiday ? t(`cal.holiday.${d.holiday}`) : d.market ? t('cal.market') : `${t(`cal.season.${d.season}`)}, ${t(`wx.${weather.type}`).toLowerCase()}`;
    hud.setTime(`${hh}:${mm}`);
    hud.setDate(`${t(`cal.wd.${d.weekday}`)}, ${d.dom} ${t(`cal.month.${d.month}`)}`, sub, d.holiday ? 'holiday' : d.market ? 'market' : '');
  };
  const input = new Input(canvas);
  const camera = new Camera();
  const renderer = new Renderer(canvas, TILE, TARGET_TILES_W);
  const player = new Player(world.spawn.x, world.spawn.y, assets.hero);
  // NPC z rutynami (data/npcs.json); ich podstawy blokują ruch na każdej mapie
  const npcs = Object.entries(npcData).filter(([id]) => !id.startsWith('_')).map(([id, d]) => new Npc(id, d, assets.npcs[d.sprite]));
  for (const w of Object.values(worlds)) w.collision.dynamic.push(...npcs);
  // Przeciwnicy z data/enemies.json: miejsce lęgowe przesuwane na wolny teren; blokują ich teren i NPC, ale nie ciało gracza (żeby nie utknąć w nakładających się podstawach)
  const fx = new CombatFx();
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
  const items = await fetch('data/items.json').then((r) => r.json());
  setItemDefs(items);
  const shop = new Shop(items);
  const sheet = new Sheet();
  const calwin = new CalendarWin();
  const wmap = new WorldMap();
  let sinceSave = 0;
  let flags = {};             // miejsce na stan fabuły, zadań itp. (zapisywane razem z grą)
  ensureInv(flags);           // ekwipunek: flags.inv (srebrniki + przedmioty)
  ensureChar(flags);          // postać: flags.char (poziom, PD, atrybuty, rasa, zawody, Księga Czynów)
  ensureVit(flags);           // zdrowie, mana, kondycja: flags.vit
  ensureMap(flags);           // mapa świata: flags.map (odkryte kontynenty, mgła)

  let elapsed = 0;
  let fps = 60;
  let debugOn = false;
  let msgKey = null;          // ostatnia wiadomość, żeby przetłumaczyć ją po zmianie języka
  let WORLD_W = world.w * TILE, WORLD_H = world.h * TILE;
  const worldLights = (w) => [...w.objects.flatMap((o) => o.lights), ...((w.indoor && w.indoor.lights) || []).map(([x, y, r, s]) => ({ x, y, r, strength: s }))];
  let lights = worldLights(world);   // stoją w miejscu, wariant C
  let fade = 0, fadeDir = 0, pending = null;              // przejście przez drzwi: ściemnienie i rozjaśnienie

  let floor = null;           // sklep Maeve (ui/shopfloor.js), tworzony niżej
  let forge = null;           // kuźnia Brogana (ui/forgefloor.js)
  let farm = null;            // dom farmera Pella (ui/farmfloor.js)
  let homes = [];             // chata leśnika i strażnica (ui/homefloor.js)
  const homesCfg = await fetch('data/homes.json').then((r) => r.json());
  const farmCfg = await fetch('data/farm.json').then((r) => r.json());
  const forgeCfg = await fetch('data/forge.json').then((r) => r.json());
  function enterWorld(to, at, facing) {
    worldId = to;
    world = worlds[to];
    WORLD_W = world.w * TILE; WORLD_H = world.h * TILE;
    lights = worldLights(world);
    player.seat = null; player.drinkT = -1; player.sleep = null; player.act = null; player.jump = null;
    player.x = at[0]; player.y = at[1]; player.facing = facing || 'down';
    player.ghosts = []; player.dust = [];
    camera.snap(player.x, player.y - 20, WORLD_W, WORLD_H);
    if (floor) floor.onEnterWorld(to);
    if (forge) forge.onEnterWorld(to);
    if (farm) farm.onEnterWorld(to);
    for (const h of homes) h.onEnterWorld(to);
  }
  let fadeRate = 4;
  function travel(link) {
    if (fadeDir) return;
    pending = link;
    fadeRate = link.sleep ? 1.1 : 4;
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
  // PD, zawody i czyny: jedno miejsce, które zgłasza awanse oknami Systemu
  function giveXp(n) {
    const r = gainXp(flags, n);
    giveXp.last = r.gain;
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
    leave: () => travel({ to: 'hollowmere', at: [436, 562], facing: 'down', fromShop: true }),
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
  dialogue.visible = (k) => (['orderReady', 'hasOrders'].includes(k) ? forge.visible(k) : floor.visible(k));
  dialogue.onAction = (npc, tp) => (npc.id === FG.NPC_ID ? forge.onAction(npc, tp) : npc.id === FM.NPC_ID ? farm.onAction(npc, tp) : floor.onAction(npc, tp));
  dialogue.onLevelUp = (npc, level) => { sys('sys.relation', 'good', { name: t(npc.def.name), level: t(level.key) }); giveXp(25); };


  // ---- pokoje w tawernie: wynajem u karczmarza, łóżko, sen do rana
  const absMin = () => time.day * 1440 + time.minutes;
  const roomPaid = () => !!(flags.inn && absMin() < flags.inn.until);
  const BED_SPOT = { world: 'tavern_room', at: [44, 106], facing: 'down' };
  dialogue.onRoom = (npc) => {
    const inv = ensureInv(flags), K = `npc.${npc.id}.`;
    const price = (npc.def.room && npc.def.room.price) || 15;
    if (roomPaid()) return [K + 'room_have'];
    if (inv.gold < price) return [K + 'room_poor'];
    inv.gold -= price;
    // ważny do 10:00 następnego ranka (albo tego samego, gdy wynajmujesz przed 10:00)
    flags.inn = { until: (time.minutes < 600 ? time.day : time.day + 1) * 1440 + 600 };
    flags.respawn = { ...BED_SPOT };
    play('coin');
    sys('inn.rented', 'good', { price });
    return [K + 'room_ok1', K + 'room_ok2'];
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
    if (!bed || player.sleep || !player.hero.sleep) { travel({ to: worldId, at: BED_SPOT.at, facing: 'down', sleep: true }); return; }
    // Kładzie się w łóżku (nakładka z oddechem), po chwili ściemnienie i poranek
    player.crouch = false; player.act = null; player.sleep = { bed, t: 0, sent: false }; player.animTime = 0;
    play('tick');
  }
  // Sen: czas przeskakuje na 7:00 rano, łóżko zostaje punktem odrodzenia, gra się zapisuje (travel zapisuje po przejściu)
  function sleepUntilMorning() {
    if (time.minutes >= 7 * 60) time.day += 1;
    time.minutes = 7 * 60;
    flags.respawn = { ...BED_SPOT };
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
    if (input.wasPressed('KeyZ')) { player.crouch = !player.crouch; if (player.crouch) player.act = null; play('tick'); }
    if (input.wasPressed('KeyX')) {
      const v = ensureVit(flags);
      const dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
      if (v.sta >= 8 && player.startJump(dx, dy)) { v.sta -= 8; play('tick'); }
    }
    if (input.wasPressed('KeyV') && !player.act && !player.jump && !player.atk && !player.roll) { player.moving = false; player.running = false; emoteWheel.show(); }
  }
  function playEmote(act) {
    if (act === 'dance' && !worldId.startsWith('tavern')) { say('emote.nodance', 3); return; }
    player.startAct(act);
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
  const arrows = [], cds = { dash: 0, whirl: 0, smash: 0 };           // strzały łuczników; odnowienia umiejętności (s)
  const weaponKind = () => {
    const id = ensureChar(flags).equip.weapon, it = id && items[id];
    return !it ? 'fist' : it.swing || (id === 'oak_club' ? 'club' : id === 'hunting_knife' ? 'knife' : 'sword');
  };
  const weaponItem = () => { const id = ensureChar(flags).equip.weapon; return id ? items[id] : null; };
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
    if (!player.startAttack(kind, big, { durMul: st.durMul, force: true })) return;
    spend(v, cost);
    player.lastKind = kind; player.lastBig = big; player.lastTiming = timing; player.lastStance = st; player.lastSkill = null;
    combo = step; comboT = 1.5; sinceSwing = 0;
    if (timing === 'perfect') {
      v.sta = Math.min(maxima(flags).sta, v.sta + R.refund);
      fx.cue(player.x, player.y, 'ping'); play('cue');
    }
    play(big ? 'finish' : 'swing');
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
    spend(v, tune.rollCost);
    let dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
    if (!dx && !dy) { const f = FACING[player.facing]; dx = -f[0]; dy = -f[1]; }       // bez kierunku: krok w tył
    player.stumble = 0;
    player.startRoll(dx, dy, tune.rollInv);
    fx.burst(player.x, player.y - 1, 'dust', 8);
    play('swing');
  }

  // ---- umiejętności (data/combat.json): Q Doskok, R Wir, G Rozbicie. Koszt kondycji, odnowienie, modyfikatory broni.
  const SKILL_ORDER = ['dash', 'whirl', 'smash'];
  function trySkill(id) {
    if (dying || dialogue.open || fadeDir || player.dead || player.seat || player.jump || player.sleep || player.roll || player.dash || whirl || player.stumble > 0) return;
    const kind = weaponKind(), S = skillFor(id, kind), v = ensureVit(flags);
    if (player.atk && !(player.atk.t / player.atk.dur > 0.5)) return;
    if (cds[id] > 0) { play('error'); skills_ui.deny(id); return; }
    if (v.sta < S.cost) { warnTired(); skills_ui.deny(id); return; }
    const st = stanceOf(kind, weaponItem());
    player.lastKind = kind; player.lastStance = st; player.lastTiming = 'ok';
    if (id === 'dash') {
      let dx = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0), dy = (input.isDown('KeyS', 'ArrowDown') ? 1 : 0) - (input.isDown('KeyW', 'ArrowUp') ? 1 : 0);
      if (!dx && !dy) [dx, dy] = FACING[player.facing];
      let len = S.reach, dl = Math.hypot(dx, dy) || 1, best = null;
      for (const e of enemies) {                                              // samonaprowadzanie na wroga w stożku ruchu
        if (!e.present) continue;
        const vx = e.x - player.x, vy = e.y - player.y, d = Math.hypot(vx, vy) || 1;
        if (d < 90 && (vx * dx + vy * dy) / (d * dl) > 0.6 && (!best || d < best.d)) best = { e, d, vx, vy };
      }
      if (best) { dx = best.vx; dy = best.vy; len = Math.max(10, Math.min(len, best.d - 15)); }
      const heavy = () => {
        player.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        player.startAttack(kind, true, { force: true, durMul: 0.8, skill: 'dash' });
        player.lastBig = true; player.lastSkill = 'dash'; play('finish');
      };
      player.startDash(dx, dy, len, 0.17, M().dashInv, heavy);
      fx.burst(player.x, player.y - 1, 'dust', 10); play('whoosh');
    } else if (id === 'whirl') {
      whirl = { t: 0, n: 0, hit: false, S, kind, face0: player.facing };
      play('whoosh');
    } else {
      player.startAttack(kind, true, { force: true, durMul: 1.5, skill: 'smash' });
      player.lastBig = true; player.lastSkill = 'smash';
      fx.cue(player.x, player.y, 'charge'); play('whoosh');
    }
    spend(v, S.cost); cds[id] = S.cd; skills_ui.used(id);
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
    const raw = d.atk * (0.85 + Math.random() * 0.3) * (crit ? 1.6 : 1) * o.mult * (open ? 1.5 : 1);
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
    fx.hit(ex - ux * 4, ey, ux, uy, { crit });
    fx.number(ex, e.y - e.gfx.h + 6, String(dmg), crit || o.big || o.perfect ? '#ffd24a' : '#ffffff', crit || o.big || o.perfect);
    fx.slash(ex - ux * 2, ey, ux, uy, o.big);
    fx.splat(ex, e.y, ux, uy, o.big ? 12 : killed ? 10 : 5);
    if (crit || o.big) { fx.flashWhite(o.big ? 0.4 : 0.22); fx.wave(ex - ux * 3, ey, o.big); }
    hitstop = Math.max(hitstop, o.big ? 7 : crit || killed ? 5 : 4);
    fx.shake(o.big ? 4.5 : crit || killed ? 3 : 1.6);
    play(o.big ? 'finish' : crit ? 'crit' : 'hit');
    if (killed) onKill(e);
    return killed;
  }
  function resolveSwing() {
    const hadRiposte = riposteT > 0;
    const kind = player.lastKind || 'fist', w = WEAPONS[kind], big = !!player.lastBig, R = M().rhythm;
    const skId = player.lastSkill, S = skId ? skillFor(skId, kind) : null, st = player.lastStance || stanceOf(kind, null);
    const perfect = player.lastTiming === 'perfect', [fx_, fy_] = FACING[player.facing], cx = player.x, cy = player.y - 8;
    const reach = w.reach + 8 + (big ? 5 : 0) + (skId === 'dash' ? 8 : 0);
    for (const e of enemies) {
      if (!e.present) continue;
      const ex = e.x, ey = e.centerY(), vx = ex - cx, vy = ey - cy, dist = Math.hypot(vx, vy) || 1;
      if (dist > reach) continue;
      if (dist > 13 && (vx * fx_ + vy * fy_) / dist < 0.34) continue;           // poza łukiem zamachu (około ±70°)
      const mult = (big ? 1.6 : 1) * st.dmgMul * (perfect ? 1 + R.bonus : 1) * (S ? S.dmg : 1);
      const poise = (S ? S.poise : big ? 26 : 12) * st.poiseMul * (perfect ? 1.4 : 1);
      hitEnemy(e, { cx, cy, big, mult, poise, perfect, skill: skId, stun: skId === 'smash' ? S.stun : 0, riposte: riposteT > 0 });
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
    play('hurt');
    return 'hit';
  }
  const enemyStrike = (e) => damagePlayer(e, e.def.atk, e.x, e.y, e.def.knock);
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
  function enemyAlert(e) {
    play(e.type === 'wolf' ? 'growl' : 'alert');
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
  const currentState = () => snapshot({ worldId, player: player.seat ? { ...standSpot(player.seat), facing: player.facing } : player, time, flags });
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
    flags = { ...s.flags };
    ensureInv(flags);
    ensureChar(flags);
    ensureVit(flags);
    ensureMap(flags);
    fade = 0; fadeDir = 0; pending = null;
    sinceSave = 0;
    return true;
  }

  if (errorCount) sys('ui.validator', 'warn', { n: errorCount });
  if (saved && applySave(saved)) sys('ui.continued', 'info', { day: saved.time.day });
  else say('ui.intro', 7);

  // ---- interfejs: paski, szybkie sloty, ekran tytułowy
  function useSlot(i) {
    const id = status.usable(ensureInv(flags))[i];
    if (!id) return;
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
  const skills_ui = new Skillbar(skillDefs(), (id, kind) => skillFor(id, kind), () => modeId());
  const sheetHooks = {
    items, hero: assets.hero,
    onApply: (n) => { sys('sheet.applied', 'good'); if (!forced) save(false); },
    onEquip: () => { ensureVit(flags); if (!forced) save(false); },
  };
  // Przeciążenie zwalnia ruch; sprzęt zmienia maksima zdrowia/many/kondycji
  const speedCheck = () => { player.speedMul = carried(flags) > derived(ensureChar(flags)).carry ? 0.7 : 1; };

  const title = new Title({
    hasSave: () => !!saved,
    cont: () => {},
    fresh: () => { noSave = true; localStorage.removeItem(SAVE_KEY); sessionStorage.setItem('vaeldor.skiptitle', '1'); location.reload(); },
    language: () => actions.language(),
  });
  if (!forced && !sessionStorage.getItem('vaeldor.skiptitle')) title.show();
  sessionStorage.removeItem('vaeldor.skiptitle');

  // ---- akcje wspólne dla klawiszy i menu pauzy
  const actions = {
    save: () => { if (!fadeDir) save(true); },
    load: () => {
      const s = loadLocal();
      if (s && applySave(s)) { sys('ui.loaded', 'good'); return true; }
      sys('ui.no_save', 'warn');
      return false;
    },
    exportFile: () => { if (!fadeDir) { exportFile(currentState()); sys('ui.exported', 'good'); } },
    importFile: () => {
      importFile().then((s) => {
        if (s === undefined) return;
        if (s && applySave(s)) { save(false); sys('ui.imported', 'good'); if (pause.open) pause.hide(); }
        else sys('ui.bad_file', 'warn');
      });
    },
    language: () => {
      nextLanguage();
      hud.setStatic();
      if (msgKey) hud.showMessage(t(msgKey[0], msgKey[1]), 3);
      dialogue.refresh();
      shop.refresh();
      sheet.refresh(); calwin.refresh(); wmap.refresh();
      pause.refresh();
      title.refresh();
      status.refresh();
    },
    sound: () => { toggleSound(); },
  };
  const pause = new PauseMenu(actions);
  const shade = document.getElementById('pause-shade');

  // Autozapis przy zamknięciu karty / przełączeniu okna
  const saveOnLeave = () => { if (!fadeDir && !forced && !title.open) save(false); };   // podgląd z adresu nie nadpisuje zapisu
  window.addEventListener('pagehide', saveOnLeave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveOnLeave(); });

  // Dźwięk: otoczenie i muzyka zależą od mapy, pogody i pory dnia (src/audio/)
  const amb = new Ambience(), music = new Music();
  let nightMusic = false;
  function audioTick(dt) {
    const dark = time.darkness();
    if (dark > 0.6) nightMusic = true; else if (dark < 0.4) nightMusic = false;   // histereza, żeby motyw nie skakał
    const id = world.id, house = world.indoor && id !== 'tavern_interior';
    amb.update(dt, { mapId: id, indoor: !!world.indoor, weather, dark, season: dateOf(time.day).season });
    const mode = id === 'tavern_interior' || id === 'tavern_room' ? 'tavern' : nightMusic ? 'night' : 'day';
    const muffle = id === 'tavern_room' ? 0.85 : house ? 0.7 : 0;
    const gain = (house ? 0.6 : id === 'tavern_room' ? 0.6 : 1) * (pause.open ? 0.55 : 1) * (1 - 0.3 * weather.rain);
    music.update(dt, { mode, gain, muffle });
  }

  function update(dt) {
    audioTick(dt);
    if (slowT > 0) { slowT -= dt; dt *= 0.35; }
    comboT = Math.max(0, comboT - dt); riposteT = Math.max(0, riposteT - dt);
    staLock = Math.max(0, staLock - dt); if (!player.atk) sinceSwing += dt; else sinceSwing = 0;
    for (const k of SKILL_ORDER) cds[k] = Math.max(0, cds[k] - dt);
    status.setVisible(!(pause.open || sheet.open || calwin.open || wmap.open || shop.open || dialogue.open || title.open));
    status.update(flags, dt, player.facing, time);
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
      hud.setLocation(t(world.regionAt(Math.floor(player.x / TILE), Math.floor(player.y / TILE))));
      hudClock();
      hud.update(dt);
      input.endFrame();
      return;
    }
    hud.setGold(ensureInv(flags).gold);
    if (sheet.open) {
      hud.setHint('');
      hud.hideMessage();
      sheet.update(input);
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
    if (input.wasPressed('KeyC') && !dialogue.open && !fadeDir) {
      sheet.show(flags, sheetHooks);
      input.endFrame();
      return;
    }
    if (input.wasPressed('KeyM') && !dialogue.open && !fadeDir) { wmap.show(flags, world, player); input.endFrame(); return; }
    if (input.wasPressed('KeyO') && !dialogue.open && !fadeDir) { calwin.show(time.day, weather.type, time.minutes); input.endFrame(); return; }
    if (input.wasPressed('KeyI') && !dialogue.open && !fadeDir) { sheet.show(flags, sheetHooks, 'equip'); input.endFrame(); return; }
    if (input.wasPressed('Escape') && !dialogue.open && !fadeDir) {
      pause.show();
      input.endFrame();
      return;
    }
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
    if (input.wasPressed('KeyP')) { const i = WX_TYPES.indexOf(weather.forced || weather.type); weather.force(WX_TYPES[(i + 1) % WX_TYPES.length]); sys('wx.forced', 'info', { name: t(`wx.${WX_TYPES[(i + 1) % WX_TYPES.length]}`) }); }
    tickVitals(flags, dt, { running: player.running, moving: player.moving, noRegen: staLock > 0 || (M().regenMul < 1 && player.guardT >= 0), staMul: M().regenMul });
    player.tired = ensureVit(flags).tired;
    wmap.track(flags, world, player);
    if (!dialogue.open && !fadeDir) for (let i = 0; i < 5; i++) if (input.wasPressed(`Digit${i + 1}`)) useSlot(i);

    if (input.wasPressed('KeyN')) {
      // Szybki podgląd: dzień <-> noc
      time.minutes = time.darkness() > 0.5 ? 9 * 60 : 22 * 60;
    }
    if (input.wasPressed('KeyL')) actions.language();
    for (const n of npcs) n.update(dt, time, worldId, player);
    for (const h of homes) h.update(dt);
    fx.update(dt);
    const env = { enemies, player, world, worldId, darkness: time.darkness(), frozen: !!fadeDir || dying, onStrike: enemyStrike, onAlert: enemyAlert, onTell: enemyTell, onShoot: enemyShoot };
    for (const e of enemies) e.update(dt, env);
    arrowsUpdate(dt);
    if (!dying && !fadeDir && ensureVit(flags).hp <= 0) die();

    if (fadeDir) {
      fade = Math.max(0, Math.min(1, fade + fadeDir * dt * fadeRate));
      if (fade === 1 && pending) { if (pending.sleep) sleepUntilMorning(); if (pending.death) respawnFromDeath(pending); enterWorld(pending.to, pending.at, pending.facing); pending = null; fadeDir = -1; if (!forced) save(false); }
      if (fade === 0 && fadeDir < 0) fadeDir = 0;
    } else if (dialogue.update(input, dt)) {
      player.anim = 'idle';
    } else if (emoteWheel.open) {
      player.moving = false; player.running = false;
      emoteWheel.update(input);
    } else if (player.sleep) {
      const sl = player.sleep;
      sl.t += dt; player.update(dt, input, world);
      if (!sl.zT || sl.t - sl.zT > 1.1) { sl.zT = sl.t; fx.number(sl.bed.x + 5, sl.bed.y - 28, 'z', '#9ab6ee', false); }
      if (!sl.sent && sl.t > 1.7) { sl.sent = true; travel({ to: worldId, at: BED_SPOT.at, facing: 'down', sleep: true }); }
    } else if (player.seat) {
      seatedUpdate();
      if (player.seat) player.update(dt, input, world);
    } else {
      if (input.wasPressed('KeyK') && !dying) tryRoll();
      if (!dying && !dialogue.open) heroExtraKeys();
      const guarding = input.isDown('KeyF') && !dying && !player.atk && !player.roll && ensureVit(flags).sta > 2;
      player.guardT = guarding ? (player.guardT < 0 ? 0 : player.guardT + dt) : -1;
      player.guardKind = weaponKind();
      for (const id of SKILL_ORDER) if (input.wasPressed(skillDefs()[id].key) && !guarding) trySkill(id);
      if (input.wasPressed('F8')) { const m = toggleMode(); sys('combat.mode', 'info', { mode: m, name: t(`combat.mode.${m}`) }); skills_ui.refresh(); }
      const pressed = input.wasPressed('KeyJ', 'Space') || input.mouse.clicked || atkQueue > 0, fromBuf = !pressed && player.buffer > 0 && !player.atk;
      if ((pressed || fromBuf) && !dying && !guarding) { atkQueue = 0; if (fromBuf) player.buffer = 0; tryAttack(fromBuf); }
      if (whirl) whirlUpdate(dt);
      player.update(dt, input, world);
      heroEnv(dt);
      if (player.consumeHit()) resolveSwing();
      const exit = world.exitAt(player.baseRect());
      if (exit) { if (exit.bell) floor.beforeExit(); travel(exit); }
    }
    {                                                       // pierścień rytmu pod stopami: zbliża się i zapala w oknie „w punkt”
      const R = M().rhythm, a = player.atk;
      let st = null, u = 0;
      if (player.stumble > 0) st = 'stumble';
      else if (a && !a.skill && a.t / a.dur >= R.mash) { const p = a.t / a.dur; u = Math.min(1, (p - R.mash) / (R.perfect - R.mash)); st = p >= R.perfect ? 'open' : 'close'; }
      else if (!a && comboT > 0 && sinceSwing <= R.grace) st = sinceSwing <= R.perfectGrace ? 'open' : 'late';
      fx.setCue(player.x, player.y, st, u, a && a.skill === 'smash' ? a.t / a.dur : -1);
      skills_ui.update(dt, cds, ensureVit(flags).sta, weaponKind());
    }
    camera.follow(player.x, player.y - 20, WORLD_W, WORLD_H, dt);
    renderer.updateFades(world.objects, player, dt);

    floor.update(dt);
    forge.update(dt);
    farm.update(dt);
    const p = player.facingPoint();
    const talkTo = dialogue.open || player.sleep ? null : npcs.find((n) => {
      if (!n.present) return false;
      const r = n.talkRect();
      return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
    });
    const target = talkTo || dialogue.open || player.seat || player.sleep ? null : world.interactableAt(p.x, p.y);
    const seatHere = !talkTo && !target && !player.seat && !player.sleep && !dialogue.open && !fadeDir && !player.atk ? seatNear(p.x, p.y) : null;
    hud.setStatic();
    const hintAt = { x: (player.x - camera.x) * renderer.cssScale, y: (player.y - 58 - camera.y) * renderer.cssScale };
    if (player.seat && !fadeDir && !dialogue.open) hud.setHint(t(hasAle() ? 'seat.hint_drink' : 'seat.hint'), hintAt);
    else if (seatHere) hud.setHint(t('ui.sit'), hintAt);
    else if (talkTo && !fadeDir) hud.setHint(t('ui.talk', { name: t(talkTo.def.name) }), hintAt);
    else hud.setHint(target && !fadeDir ? t(target.enter ? 'ui.enter' : 'ui.hint', { name: t(target.name) }) : '', hintAt);
    if (seatHere && input.wasPressed('KeyE')) {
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
    } else if (!player.seat && target && !fadeDir && input.wasPressed('KeyE')) {
      // Miejsce pracy NPC, którego teraz nie ma (rutyna): osobny tekst
      const away = npcs.find((n) => !n.present && n.def.absent && n.def.absent.object === target.name && n.def.routine.some((r) => r.map === worldId));
      if (target.def.name === 'bed') useBed(target);
      else if (target.enter && target.gate === 'inn' && !roomPaid()) say('inn.locked', 6);
      else if (target.enter && target.gate === 'shop' && !floor.canEnter().ok) say(floor.canEnter().msg, 7);
      else if (target.enter && target.gate === 'forge' && !forge.canEnter().ok) say(forge.canEnter().msg, 7);
      else if (target.enter && target.gate === 'farm' && !farm.canEnter().ok) say(farm.canEnter().msg, 7);
      else if (target.enter && homes.some((h) => h.cfg.gate === target.gate && !h.canEnter().ok)) say(homes.find((h) => h.cfg.gate === target.gate).canEnter().msg, 7);
      else if (target.def.name === 'farm_bed' && farm.sleeping()) say('farm.sleeping', 5);
      else if (homes.some((h) => h.cfg.bed === target.def.name && h.inHome() && h.sleeping())) say(homes.find((h) => h.cfg.bed === target.def.name).cfg.msgs.sleeping, 5);
      else if (target.station) floor.openStation(target);
      else if (target.baskets) floor.toggleBasket();
      else if (target.enter) travel(target.enter);
      else say(away ? away.def.absent.text : target.text, 6);
    }

    // F5 zapis, F9 wczytanie, F6 eksport do pliku, F7 import z pliku
    sinceSave += dt;
    if (sinceSave >= AUTOSAVE_EVERY && !fadeDir && !forced) save(false);
    if (input.wasPressed('F5')) actions.save();
    if (input.wasPressed('F9')) actions.load();
    if (input.wasPressed('F6')) actions.exportFile();
    if (input.wasPressed('F7')) actions.importFile();

    if (input.wasPressed('F3')) {
      debugOn = !debugOn;
      hud.toggleDebug();
    }

    const ptx = Math.floor(player.x / TILE), pty = Math.floor(player.y / TILE);
    hud.setLocation(t(world.regionAt(ptx, pty)));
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
  const afxInfo = (camX, camY) => ({ world, season: dateOf(time.day).season, darkness: time.darkness(), weather, player, camX, camY, viewW: renderer.viewW, viewH: renderer.viewH, hour: time.hour });
  let fxDt = 0, lastRender = performance.now();
  function render() {
    const nowMs = performance.now();
    fxDt = Math.min(0.05, (nowMs - lastRender) / 1000);
    lastRender = nowMs;
    const [shx, shy] = fx.shakeOffset();
    const camX = Math.round(camera.x) + shx, camY = Math.round(camera.y) + shy;
    renderer.render({
      world, camX, camY, time: elapsed,
      // Wnętrza: stały półmrok (światło z kominka i świec), okna jak na zewnątrz
      darkness: world.indoor ? Math.max(world.indoor.ambient, time.darkness()) : Math.max(time.darkness(), weather.dim),
      nightImages: time.darkness(), dusk: world.indoor ? 0 : time.duskGlow(), lights: [...lights, ...fx.lights(), ...forge.lights(), ...farm.lights(), ...homes.flatMap((h) => h.lights())], fade,
      sortables: [...player.sortables(), ...farm.sortables(), ...npcs.flatMap((n) => n.sortables()), ...enemies.flatMap((e) => e.sortables()), ...arrows.flatMap((a) => a.sortables())],
      underlay: (ctx) => { if (!world.indoor) gfx.draw(ctx, fxDt, world, weather, camX, camY, renderer.viewW, renderer.viewH, time.darkness()); for (const n of npcs) n.drawUnderlay(ctx); fx.drawGround(ctx); for (const e of enemies) e.drawUnderlay(ctx); for (const a of arrows) a.drawGround(ctx); player.drawUnderlay(ctx); fx.drawCue(ctx); },
      wind: world.indoor ? null : { amp: weather.strength * weather.dir * 1.6, t: elapsed },
      effects: (ctx) => {
        fx.drawWorld(ctx);
        floor.drawWorld(ctx, world);
        forge.drawWorld(ctx);
        farm.drawWorld(ctx);
        for (const h of homes) h.drawWorld(ctx);
        for (const e of enemies) e.drawBar(ctx);
        if (world.indoor) return;
        wfx.drawSmoke(ctx, fxDt, smokeEmitters(), weather, dateOf(time.day).season, time.darkness(), camX, camY, renderer.viewW, renderer.viewH);
        afx.world(ctx, fxDt, afxInfo(camX, camY));
      },
      post: (ctx, w, h) => {
        fx.drawPost(ctx, w, h, ensureVit(flags).hp / maxima(flags).hp);
        afx.glow(ctx, fxDt, afxInfo(camX, camY));
        if (!world.indoor) wfx.draw(ctx, fxDt, weather, w, h, camX, camY, dateOf(time.day).season, time.darkness());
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
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Do podglądu w konsoli przeglądarki
  window.vaeldor = { amb, music, farm, forge, weather, wfx, afx, gfx, get world() { return world; }, player, camera, renderer, time, assets, save: () => save(true), state: currentState, npcs, enemies, fx, dialogue, shop, sheet, calwin, wmap, status, title, notify, pause, giveXp, giveProf, feat, get flags() { return flags; } };
}

start().catch((e) => {
  console.error(e);
  hud.showMessage(`Błąd startu: ${e.message}. Uruchom grę przez Live Server (nie z pliku).`, 9999);
});
