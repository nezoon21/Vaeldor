// Test logiki wilka: wycie lidera, chwyt szczęką po trafieniu zębami, puszczenie, brak NaN
globalThis.location = { search: '' }; globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = async (u) => ({ json: async () => JSON.parse(fs.readFileSync(u)) });
const { loadCombat } = await import('../../src/world/combat_rules.js');
await loadCombat();
import { Enemy } from '../../src/entities/enemy.js';
import fs from 'fs';
globalThis.document = globalThis.document || {};
const defs = JSON.parse(fs.readFileSync('data/enemies.json'));
const gfx = { base: { x: -9, y: -6, w: 18, h: 6 }, foot: [20, 28], h: 28, anims: {} };
let fail = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); fail++; } };
const world = { collision: { hit: () => false } };
for (const type of ['wolf', 'wolf_black', 'wolf_white']) {
  const e = new Enemy(0, type, defs[type], gfx, { map: 'm', at: [100, 100] });
  const pl = { x: 160, y: 100, dead: false };
  let jaws = 0, howls = 0; const seen = new Set();
  const env = { enemies: [e], player: pl, world, worldId: 'm', darkness: 0, frozen: false, onStrike: (en) => { return en.move === 'bite' ? 'hit' : 'hit'; }, onJaw: () => jaws++, onHowl: () => howls++ };
  for (let i = 0; i < 60 * 40; i++) { e.update(1 / 60, env); seen.add(e.state); if (e.state === 'clamp') { pl.x = e.x + 11; } ok(Number.isFinite(e.x + e.y), 'NaN'); if (e.state === 'idle' && i > 200) pl.x = e.x + 40; }
  console.log(type.padEnd(11), [...seen].join(','), 'jaws', jaws, 'howls', howls);
  ok(jaws > 0, type + ' nie zaciska szczeki'); ok(seen.has('clamp'), type + ' brak clamp');
  ok((type === 'wolf') === (howls > 0), type + ' wycie');
}
console.log(fail ? 'BŁĘDY ' + fail : 'OK'); process.exit(fail ? 1 : 0);
