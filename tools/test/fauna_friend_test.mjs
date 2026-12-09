globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Fauna } = await import('../../src/entities/fauna.js');
const { Animal } = await import('../../src/entities/animals.js');
const { ensureInv, addItem } = await import('../../src/world/economy.js');
let fail = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); fail++; } };
const f = new Fauna(); f.active = true; f.sheets.dog_x = { w: 30, h: 22, anims: {} };
const a = new Animal('dog', 100, 100); a.names = ['Skra', 'Spark', 'npc.smith.name']; a.sheet = 'dog_x'; a.id = 1; f.list.push(a);
const flags = {}; ensureInv(flags).items = {}; const shown = []; const bubbles = { show: (o, t) => shown.push(t) };
const ctx = { flags, day: 5, bubbles, play: () => {}, player: { x: 90, y: 100 } };
ok(f.at(100, 95) === a, 'at()');
for (let i = 0; i < 4; i++) f.interact(a, ctx);                 // 3 pogłaskania + 1 ponad limit
ok(flags.animals['dog:Skra'].f === 3, 'cap 3/dzień: ' + flags.animals['dog:Skra'].f);
addItem(ensureInv(flags), 'bread', 2);
f.interact(a, { ...ctx, day: 6 });                                // karmienie
ok(flags.animals['dog:Skra'].f === 6 && flags.animals['dog:Skra'].fed === 6, 'karmienie');
for (let d = 7; d < 14; d++) f.interact(a, { ...ctx, day: d });   // kilka dni głaskania i chleb
ok(a.tame >= 1, 'poziom oswojenia ' + a.tame);
a.tame = 2; a.update(.1, { player: { x: 200, y: 100 } }); ok(a.state === 'follow', 'pies idzie za graczem');
console.log(shown.slice(0, 3).join(' | '), fail ? 'BŁĘDY' : 'OK'); process.exit(fail ? 1 : 0);
