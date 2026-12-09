import { Animal, SPECIES, spawnGroup } from '../../src/entities/animals.js';
let fail = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); fail++; } };
// każdy gatunek: 60 s symulacji, zostaje w okolicy domu, nie NaN, animacja z listy
for (const s of Object.keys(SPECIES)) {
  const a = new Animal(s, 100, 100, { home: { x: 100, y: 100, r: SPECIES[s].roam } });
  const seen = new Set();
  for (let i = 0; i < 3600; i++) { a.update(1 / 60, { player: { x: 400, y: 400 }, night: false }); seen.add(a.anim); }
  ok(Number.isFinite(a.x) && Number.isFinite(a.y), s + ' NaN');
  ok(Math.hypot(a.x - 100, a.y - 100) <= SPECIES[s].roam * 2.1 + 5, s + ' ucieka z domu');
  console.log(s.padEnd(8), [...seen].join(','));
}
// ucieczka kury i wzlot gołębia
const hen = new Animal('hen', 100, 100); hen.update(.1, { player: { x: 110, y: 100 } });
ok(hen.state === 'flee' && hen.anim === 'run', 'kura nie ucieka');
const pg = new Animal('pigeon', 100, 100); pg.update(.1, { player: { x: 110, y: 100 } });
ok(pg.anim === 'fly', 'gołąb nie wzlatuje');
// gęś atakuje, pies ignoruje
const gs = new Animal('goose', 100, 100); gs.update(.1, { player: { x: 120, y: 100 } });
ok(gs.state === 'attack', 'gęś nie atakuje');
// noc: kura śpi, kolizja blokuje
const h2 = new Animal('hen', 0, 0); h2.update(.1, { night: true }); ok(h2.state === 'sleep', 'kura nie śpi');
const w = new Animal('cat', 50, 50); for (let i = 0; i < 600; i++) w.update(1 / 60, { blocked: (x) => x > 60 });
ok(w.x <= 60.5, 'kolizja nie działa');
// spawn: warianty i stado
const g = spawnGroup('sheep', 8, { x: 200, y: 200, r: 60 }, 3, 5);
ok(new Set(g.map(a => a.variant)).size > 1, 'warianty'); ok(g[0].herd === g[7].herd, 'stado');
console.log(fail ? 'BŁĘDY: ' + fail : 'OK');
process.exit(fail ? 1 : 0);
