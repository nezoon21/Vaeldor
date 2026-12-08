// Symulacja AI wrogów w node (bez przeglądarki): stado wilków, łucznik, rozbójnik z tarczą, w obu trybach walki.
// Uruchom: node tools/combat_sim.mjs   (nie testuje main.js: rytmu i umiejętności, te wymagają gry w przeglądarce)
import fs from 'node:fs';
globalThis.location = { search: '' };
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
globalThis.fetch = async (p) => ({ json: async () => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url))) });
const R = await import('../src/world/combat_rules.js');
const { Enemy } = await import('../src/entities/enemy.js');
await R.loadCombat();
const defs = JSON.parse(fs.readFileSync(new URL('../data/enemies.json', import.meta.url)));
const gfx = (w = 24, h = 40) => ({ base: { x: -5, y: -5, w: 10, h: 5 }, foot: { x: 12, y: 40 }, h, anims: Object.fromEntries(['down', 'up', 'left', 'right'].map((d) => [d, { idle: [{}], walk: [{}], attack: [{}] }])) });
const world = { collision: { hit: () => null } };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

function run(modeKey, label) {
  while (R.modeId() !== modeKey) R.toggleMode();
  const pl = { x: 300, y: 300, dead: false, crouch: false, atk: null, stumble: 0, tired: false, guardT: -1, roll: null };
  const wolves = [0, 1, 2].map((i) => new Enemy(i, 'wolf', defs.wolf, gfx(46, 28), { map: 'm', at: [300 + 60 + i * 12, 300 + i * 10] }));
  const strikes = [], env = { player: pl, world, worldId: 'm', darkness: 0, enemies: wolves, onStrike: (e) => strikes.push(e.n), onAlert: () => {}, onTell: () => {} };
  let maxAtk = 0, circled = 0, dists = [], t = 0;
  for (; t < 40; t += 1 / 60) {
    for (const e of wolves) e.update(1 / 60, env);
    maxAtk = Math.max(maxAtk, wolves.filter((e) => ['windup', 'strike'].includes(e.state)).length);
    if (wolves.some((e) => e.state === 'circle')) { circled++; for (const e of wolves) if (e.state === 'circle') dists.push(Math.hypot(e.x - pl.x, e.y - pl.y)); }
  }
  const avg = dists.reduce((a, b) => a + b, 0) / (dists.length || 1);
  ok(circled > 100, `[${label}] wilki krążą (${circled} klatek w stanie circle, średni promień ${avg.toFixed(0)} px)`);
  ok(maxAtk <= R.M().packMax, `[${label}] naraz atakuje najwyżej ${R.M().packMax} (max ${maxAtk})`);
  ok(strikes.length >= 1, `[${label}] wilki w ogóle atakują (${strikes.length} ciosów w 40 s, bez reakcji gracza)`);
  const by = [0, 1, 2].map((i) => strikes.filter((x) => x === i).length);
  ok(by.filter((n) => n > 0).length >= 2, `[${label}] atakują różne wilki: ${by.join('/')}`);
}
run('A', 'A zwinna'); run('B', 'B ciężka');

// łucznik
for (const m of ['A', 'B']) {
  while (R.modeId() !== m) R.toggleMode();
  const pl = { x: 300, y: 300, dead: false, crouch: false };
  const a = new Enemy(7, 'archer', defs.archer, gfx(), { map: 'm', at: [380, 300] });
  const shots = [], env = { player: pl, world, worldId: 'm', darkness: 0, enemies: [a], onStrike: () => {}, onAlert: () => {}, onTell: () => {}, onShoot: (e, ux, uy) => shots.push([ux, uy, (pl.x - e.x) / Math.hypot(pl.x - e.x, pl.y - e.y), (pl.y - e.y) / Math.hypot(pl.x - e.x, pl.y - e.y)]) };
  let minD = 999, maxD = 0;
  for (let t = 0; t < 20; t += 1 / 60) { a.update(1 / 60, env); const d = Math.hypot(a.x - pl.x, a.y - pl.y); if (t > 3) { minD = Math.min(minD, d); maxD = Math.max(maxD, d); } }
  ok(shots.length >= 3, `[${m}] łucznik strzela (${shots.length} strzałów w 20 s)`);
  ok(minD > 40 && maxD < 150, `[${m}] łucznik trzyma dystans ${minD.toFixed(0)}..${maxD.toFixed(0)} px`);
  ok(shots.every(([x, y, gx, gy]) => x * gx + y * gy > 0.93), `[${m}] strzały lecą w stronę gracza`);
}

// rozbójnik z tarczą: blok z frontu, nie z tyłu; pęknięcie gardy
for (const m of ['A', 'B']) {
  while (R.modeId() !== m) R.toggleMode();
  const pl = { x: 200, y: 300, dead: false, crouch: false };
  const b = new Enemy(9, 'bandit_shield', defs.bandit_shield, gfx(), { map: 'm', at: [240, 300] });
  const env = { player: pl, world, worldId: 'm', darkness: 0, enemies: [b], onStrike: () => {}, onAlert: () => {}, onTell: () => {} };
  for (let t = 0; t < 0.3; t += 1 / 60) b.update(1 / 60, env);
  ok(b.state === 'chase' && b.guardUp, `[${m}] tarcza: goni z podniesioną gardą (${b.state})`);
  ok(b.shieldBlocks(pl.x, pl.y), `[${m}] tarcza blokuje cios z frontu`);
  { const c = new Enemy(10, 'bandit_shield', defs.bandit_shield, gfx(), { map: 'm', at: [215, 300] }); const e2 = { ...env, enemies: [c] }; let w = false; for (let t = 0; t < 2.2; t += 1 / 60) { c.update(1 / 60, e2); if (c.state === 'windup') { w = true; break; } } ok(w && !c.guardUp && !c.shieldBlocks(pl.x, pl.y), `[${m}] w zamachu tarcza opuszczona, cios z frontu wchodzi`); }
  ok(!b.shieldBlocks(b.x + (b.x - pl.x), b.y + (b.y - pl.y)), `[${m}] tarcza NIE blokuje ciosu z tyłu`);
  const side = [b.x + Math.sin(b.ang) * 30, b.y - Math.cos(b.ang) * 30];
  ok(!b.shieldBlocks(side[0], side[1]), `[${m}] tarcza NIE blokuje ciosu z boku (prostopadle)`);
  let hits = 0; while (!b.blockHit(12, pl.x, pl.y) && hits < 50) hits++;
  ok(b.state === 'broken' && !b.guardUp && hits >= 3, `[${m}] garda pęka po ${hits + 1} zwykłych blokach, stan ${b.state}`);
  for (let t = 0; t < R.M().brokenTime + 0.1; t += 1 / 60) b.update(1 / 60, env);
  ok(b.state !== 'broken' && b.poise === b.maxPoise, `[${m}] po ${R.M().brokenTime}s garda wraca (${b.state}, poise ${b.poise.toFixed(0)}/${b.maxPoise.toFixed(0)})`);
  // turn rate: ile czasu zajmuje obrót tarczy o 180°
  b.state = 'chase'; b.ang = 0; pl.x = b.x - 50; pl.y = b.y; let tt = 0; while (Math.cos(b.ang) > -0.2 && tt < 5) { b.update(1 / 60, env); tt += 1 / 60; b.state = 'chase'; }
  ok(tt < 5, `[${m}] obrót tarczy o ~100° w ${tt.toFixed(2)} s (okno na obejście)`);
}
console.log(fails ? `\n${fails} BŁĘDÓW` : '\nwszystko OK');
process.exit(fails ? 1 : 0);
