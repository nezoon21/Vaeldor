// Dom farmera Pella Marrowa: handel płodami i nasionami zależny od pory roku (kalendarz), skup, dzienne zlecenia.
// Czysta logika (bez DOM), testowalna w node. Liczby w data/farm.json, decyzje w decisions.md.
// Stan w flags.farm = { sold: {day, items}, bought: {day, items}, done: {day, ids: []}, visits }.
import { dateOf } from './calendar.js';
import { buyPrice, sellPrice, ensureInv, addItem, removeItem, count } from './economy.js';
import { levelOf } from './relations.js';

export const NPC_ID = 'farmer';
export const MAP_ID = 'farm_interior';
export const SEASON_INDEX = { spring: 0, summer: 1, autumn: 2, winter: 3 };
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };

export function ensureFarm(flags) {
  const f = flags.farm = flags.farm && typeof flags.farm === 'object' ? flags.farm : {};
  f.sold = f.sold && f.sold.day ? f.sold : { day: 0, items: {} };
  f.bought = f.bought && f.bought.day ? f.bought : { day: 0, items: {} };
  f.done = f.done && f.done.day ? f.done : { day: 0, ids: [] };
  f.visits = f.visits || 0;
  return f;
}
export const isOpen = (cfg, hour) => hour >= cfg.hours[0] && hour < cfg.hours[1];
// Nocą wpuszcza tylko przyjaciół (od poziomu „Przyjaciel”): klucz leży pod kamieniem przy drzwiach
export const isFriend = (rel) => ['rel.friend', 'rel.confidant'].includes(levelOf(rel).key);
export function canEnter(cfg, hour, rel) {
  if (isOpen(cfg, hour)) return { ok: true };
  if (hour >= 18 && hour < 21) return { ok: false, msg: 'farm.door_tavern' };
  return isFriend(rel) ? { ok: true, night: true } : { ok: false, msg: 'farm.door_night' };
}
export const seasonOf = (day) => dateOf(day).season;
export const seasonOfItem = (it, day) => (it.season ? it.season[seasonOf(day)] : 'ok') || 'ok';

// ---- oferta Pella: sezon (świeże taniej, z zapasów drożej, poza sezonem brak), dzień targowy, Dożynki
export function offer(items, cfg, id, rel, day, flags) {
  const it = items[id], d = dateOf(day), f = ensureFarm(flags);
  const season = seasonOfItem(it, day);
  if (season === 'out') return { id, out: true, tags: ['out'], left: 0, price: 0 };
  const base = it.stock ?? (it.cat === 'seed' ? 6 : 8);
  let qty = base + hash(id + day) % 3;
  if (d.market) qty = Math.ceil(qty * 1.5);
  const sold = f.sold.day === day ? (f.sold.items[id] || 0) : 0;
  let mult = 1; const tags = [];
  if (season === 'fresh') { mult *= cfg.mult.fresh; tags.push('fresh'); }
  if (season === 'stored') { mult *= cfg.mult.stored; tags.push('stored'); }
  if (d.market && it.cat !== 'seed') { mult *= cfg.mult.market; tags.push('market'); }
  if (d.holiday === 'harvest') { mult *= cfg.mult.harvest; tags.push('harvest'); }
  return { id, out: false, tags, left: Math.max(0, qty - sold), price: Math.max(1, Math.round(buyPrice(it, id, rel, day) * mult)) };
}
export const produceOffers = (items, cfg, rel, day, flags) => cfg.produce.map((id) => offer(items, cfg, id, rel, day, flags));
export const seedOffers = (items, cfg, rel, day, flags) => cfg.seeds.map((id) => offer(items, cfg, id, rel, day, flags));

export function buy(items, cfg, flags, id, qty, rel, day) {
  const o = offer(items, cfg, id, rel, day, flags), inv = ensureInv(flags), f = ensureFarm(flags);
  if (o.out) return { ok: false, why: 'out' };
  if (o.left < 1) return { ok: false, why: 'left' };
  const n = Math.min(qty, o.left, Math.floor(inv.gold / o.price));
  if (n < 1) return { ok: false, why: 'poor' };
  inv.gold -= n * o.price;
  addItem(inv, id, n);
  if (f.sold.day !== day) f.sold = { day, items: {} };
  f.sold.items[id] = (f.sold.items[id] || 0) + n;
  return { ok: true, n, sum: n * o.price, price: o.price };
}

// ---- skup: sezon zmienia popyt (nadmiar tanieje, rzadkie drożeje), dzienny limit zapasów
export function sellOffer(items, cfg, id, rel, day, flags) {
  const it = items[id], f = ensureFarm(flags);
  const season = seasonOfItem(it, day);
  const sm = cfg.sellMult[season] ?? 1;
  const tags = season === 'fresh' ? ['glut'] : season === 'out' ? ['scarce'] : [];
  const used = f.bought.day === day ? (f.bought.items[id] || 0) : 0;
  return { id, tags, price: Math.max(1, Math.round(sellPrice(it, id, rel, day) * sm)), room: Math.max(0, cfg.buyCap - used) };
}
export function sellRows(items, cfg, flags, rel, day) {
  const inv = ensureInv(flags);
  return cfg.buys.filter((id) => items[id] && count(inv, id) > 0).map((id) => ({ ...sellOffer(items, cfg, id, rel, day, flags), own: count(inv, id) }));
}
export function sell(items, cfg, flags, id, qty, rel, day) {
  const o = sellOffer(items, cfg, id, rel, day, flags), inv = ensureInv(flags), f = ensureFarm(flags);
  if (o.room < 1) return { ok: false, why: 'full' };
  const n = Math.min(qty, count(inv, id), o.room);
  if (n < 1) return { ok: false, why: 'none' };
  inv.gold += n * o.price;
  removeItem(inv, id, n);
  if (f.bought.day !== day) f.bought = { day, items: {} };
  f.bought.items[id] = (f.bought.items[id] || 0) + n;
  return { ok: true, n, sum: n * o.price, price: o.price, tags: o.tags };
}

// ---- zlecenia dnia: 2 z puli, deterministyczne z numeru dnia; Dożynki: nagroda x1,5
export function ordersOf(cfg, day, flags) {
  const f = ensureFarm(flags), pool = cfg.orders.pool, out = [], used = new Set();
  const d = dateOf(day);
  for (let k = 0; out.length < cfg.orders.perDay && k < 20; k++) {
    const p = pool[hash('ord' + day + k) % pool.length];
    if (used.has(p.id)) continue;
    used.add(p.id);
    const n = p.n[0] + hash('n' + day + p.id) % (p.n[1] - p.n[0] + 1);
    const key = `${p.id}`;
    const pay = Math.round(n * p.pay * (d.holiday === 'harvest' ? 1.5 : 1));
    out.push({ key, id: p.id, n, pay, done: f.done.day === day && f.done.ids.includes(key) });
  }
  return out;
}
export function deliver(cfg, flags, key, day) {
  const f = ensureFarm(flags), inv = ensureInv(flags);
  const o = ordersOf(cfg, day, flags).find((x) => x.key === key);
  if (!o || o.done) return { ok: false, why: 'done' };
  if (count(inv, o.id) < o.n) return { ok: false, why: 'lack', o };
  removeItem(inv, o.id, o.n);
  inv.gold += o.pay;
  if (f.done.day !== day) f.done = { day, ids: [] };
  f.done.ids.push(key);
  return { ok: true, o };
}
