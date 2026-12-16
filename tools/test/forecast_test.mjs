// Prognoza: zgadza się z pogodą dni później, a poziom znawstwa ogranicza zasięg. node tools/test/forecast_test.mjs
import assert from 'node:assert';
import * as FC from '../../src/world/forecast.js';
import { weatherFor, dayType } from '../../src/world/weather.js';
import { ensureChar, gainProf } from '../../src/world/character.js';

const PLAN_OF = {};   // typ dnia -> stany, które faktycznie występują w ciągu doby
for (let d = 1; d <= 1500; d++) for (let h = 0; h < 24; h += 6) (PLAN_OF[dayType(d)] ||= new Set()).add(weatherFor(d, h).type);

const flags = {};
for (const [lvl, days] of [[1, 0], [2, 1], [3, 1], [4, 2 + 1], [6, 3], [7, 7], [20, 7]]) {
  ensureChar(flags).prof.weather.lvl = lvl;
  assert.strictEqual(FC.forecast(flags, 10).length, days, `poziom ${lvl}`);
}
for (let today = 1; today < 720; today++) for (const f of FC.forecast(flags, today)) {
  const real = new Set([0, 6, 12, 18].map((h) => weatherFor(f.day, h).type));
  assert.ok([...real].every((t) => PLAN_OF[f.type].has(t)), `dzień ${f.day}`);
  if (['storm', 'blizzard', 'heat', 'rain', 'snow', 'fog'].includes(f.type)) assert.ok(real.has(f.type), `dzień ${f.day}: brak ${f.type}`);
}
// nauka: godzina pod niebem = punkty, z nich rosną poziomy
let xp = 0; for (let i = 0; i < 3600; i++) xp += FC.observe(1, 'clear');
assert.ok(xp >= 4 * 60 - 1 && xp <= 4 * 60, String(xp));
const f2 = {}; gainProf(f2, 'weather', 50); assert.strictEqual(FC.skillOf(f2), 1);
console.log('forecast_test OK');
