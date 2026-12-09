import fs from 'fs';
import assert from 'assert';
import * as C from '../../src/world/crime.js';
const cfg = JSON.parse(fs.readFileSync(new URL('../../data/crime.json', import.meta.url)));
const items = JSON.parse(fs.readFileSync(new URL('../../data/items.json', import.meta.url)));
const flags = { inv: { gold: 100, items: { bread: 2 } }, char: { equip: { chest: 'tunic' } } };
// zamek: trudniejszy zamek = węższa strefa
assert(C.pickParams(4, 1).zone < C.pickParams(1, 1).zone);
assert(C.pickParams(1, 10).zone > C.pickParams(1, 1).zone);
// widoczność: noc + kucanie zmniejsza zasięg
const p = [{ id: 'a', x: 100, y: 0, facing: 'left', kind: 'npc' }];
const day = C.scan(cfg, { x: 0, y: 0, people: p, darkness: 0 }).rate;
const night = C.scan(cfg, { x: 0, y: 0, people: p, darkness: 1 }).rate;
assert(day > 0 && night === 0, 'noc: świadek 100px nie widzi');
assert(C.scan(cfg, { x: 0, y: 0, people: [{ ...p[0], facing: 'right' }], darkness: 0 }).rate === 0, 'plecami nie widzi');
assert(C.scan(cfg, { x: 0, y: 0, people: p, darkness: 1, lit: true }).rate > 0, 'światło pomaga');
// maska: tylko ubranie
const it = { ...items, mask: { disguise: true, value: 5 }, tunic: { value: 1 } };
flags.char.equip.head = 'mask';
assert(C.isMasked(flags, it));
C.onSpotted(flags, cfg, it, 3, true);
assert(!C.ensureCrime(flags).known && C.ensureCrime(flags).mark);
const sig = C.ensureCrime(flags).mark.sig;
delete flags.char.equip.head;
assert(C.looksLikeSuspect(flags, it, 4, cfg), 'to samo ubranie = podejrzany');
flags.char.equip.chest = 'coat';
assert(!C.looksLikeSuspect(flags, it, 4, cfg), 'zmiana ubrania zaciera ślad');
// bez maski: rozpoznany, poszukiwany
C.onSpotted(flags, cfg, it, 3, false);
assert(C.ensureCrime(flags).known && C.wanted(flags, cfg));
// zanik
C.dayTick(flags, cfg, 3); C.dayTick(flags, cfg, 10);
assert(C.ensureCrime(flags).heat === 0 && !C.ensureCrime(flags).known);
// kradzież, areszt, kaucja
C.addStolen(flags, 'bread', 2);
const r = C.arrest(flags, cfg, it, 10, 14);
assert(r.taken.bread === 2 && flags.inv.items.bread === undefined && C.ensureCrime(flags).jail);
const bailCost = C.ensureCrime(flags).jail.bail; const g = flags.inv.gold;
assert(C.bail(flags) === (g >= bailCost));
// łapówka nie przechodzi bez kasy
flags.inv.gold = 0; C.ensureCrime(flags).jail = { days: 2, until: 12, bail: 50, bribed: 0 };
assert(C.bribe(flags, cfg, 0).why === 'poor');
flags.inv.gold = 200; assert(C.bribe(flags, cfg, 0, () => 0.99).ok === false && C.ensureCrime(flags).jail.until === 13);
assert(C.bribe(flags, cfg, 100, () => 0).ok === true && !C.ensureCrime(flags).jail);
console.log('crime_test OK');
