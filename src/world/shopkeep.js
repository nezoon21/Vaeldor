// Sklep z koszykami (Maeve): stan w flags.shop, oferta dnia, kasa, targowanie, kradzież i jej skutki.
// Czysta logika (bez DOM), testowalna w node. Decyzje projektowe: decisions.md.
import { MARKET_ON } from './market.js';
import { isFestivalDay } from './festival.js';
import { dateOf } from './calendar.js';
import { buyPrice, ensureInv, addItem, removeItem, count } from './economy.js';
import { npcState, changeRelation } from './relations.js';

export const NPC_ID = 'shopkeeper';
export const OPEN = [8, 19];
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };

// Wyprzedane/wykradzione towary wracają na półki stopniowo: 1 sztuka na dzień gry (wspólne dla Maeve i Pella)
export function soldNow(h, id, day) { const s = h.sold; if (!s || !s.day) return 0; return Math.max(0, (s.items[id] || 0) - Math.max(0, day - s.day)); }
export function markSold(h, id, n, day) {
  const s = h.sold, d = s.day ? Math.max(0, day - s.day) : 0;
  for (const k of Object.keys(s.items)) { s.items[k] = Math.max(0, s.items[k] - d); if (!s.items[k]) delete s.items[k]; }
  s.day = day; s.items[id] = (s.items[id] || 0) + n;
}

export function ensureShop(flags) {
  const s = flags.shop = flags.shop && typeof flags.shop === 'object' ? flags.shop : {};
  s.basket = !!s.basket;                       // czy gracz trzyma koszyk
  s.items = s.items || {};                     // zawartość koszyka (niezapłacona)
  s.sold = s.sold && s.sold.day ? s.sold : { day: 0, items: {} };
  s.thefts = s.thefts || 0;                    // zauważone kradzieże (pamięć Maeve)
  s.owed = s.owed || 0;                        // wartość niezapłaconego towaru, o którym Maeve wie
  s.unseen = s.unseen || 0;                    // wartość towaru wyniesionego niezauważenie (może wyjść na jaw)
  s.stolen = s.stolen || {};                   // co dokładnie wyniesiono (do zwrotu)
  s.banUntil = s.banUntil || 0;                // zakaz wstępu do końca dnia (numer dnia)
  s.reports = s.reports || 0;                  // zgłoszenia strażniczce
  s.pocket = s.pocket || {};                   // towar schowany do kieszeni (niezapłacony)
  s.warns = s.warns || 0;
  s.haggleDay = s.haggleDay || 0;
  s.lastVisit = s.lastVisit || 0;
  return s;
}

export const isOpen = (hour) => hour >= OPEN[0] && hour < OPEN[1];
export const isBanned = (flags, day) => ensureShop(flags).banUntil > day;

// ---- oferta: sezon, dostawa, okazja dnia, ceny
export function dealOf(day, ids) {
  return ids[hash('deal' + day) % ids.length];
}

export function offer(items, id, def, rel, day, flags) {
  const it = items[id], d = dateOf(day), sh = ensureShop(flags);
  const season = it.season ? it.season[d.season] : 'ok';
  if (season === 'out') return { id, out: true, tags: ['out'], left: 0, price: 0 };
  const base = it.stock ?? (it.cat === 'food' ? 7 : 4);
  let qty = base + hash(id + day) % 3;
  if (d.market) qty = Math.ceil(qty * 1.5);            // dzień targowy: dostawa
  const sold = soldNow(sh, id, day);
  const left = Math.max(0, qty - sold);
  let mult = 1; const tags = [];
  if (season === 'fresh') { mult *= 0.85; tags.push('fresh'); }
  if (season === 'stored') { mult *= 1.15; tags.push('stored'); }
  if (d.market && it.cat === 'food') { mult *= 0.92; tags.push('market'); }
  const all = (def.stations ? Object.values(def.stations).flat() : def.stock).filter((x) => !items[x].season || items[x].season[d.season] !== 'out');
  if (dealOf(day, all) === id) { mult *= 0.75; tags.push('deal'); }
  const price = Math.max(1, Math.round(buyPrice(it, id, rel, day) * mult));
  return { id, out: false, tags, left, price };
}

export function stationOffers(items, def, station, rel, day, flags) {
  const extra = [...(MARKET_ON && dateOf(day).market ? def.market?.[station] || [] : []), ...(def.festival?.[isFestivalDay(day)]?.[station] || [])];    // towary tylko na targ i na święto
  return [...def.stations[station], ...extra].map((id) => offer(items, id, def, rel, day, flags));
}

export function cheapest(items, def, station, rel, day, flags) {
  const list = stationOffers(items, def, station, rel, day, flags).filter((o) => !o.out);
  return list.length ? Math.min(...list.map((o) => o.price)) : null;
}

// ---- koszyk
export function inBasket(flags, id) { return ensureShop(flags).items[id] || 0; }
export function basketCount(flags) { return Object.values(ensureShop(flags).items).reduce((a, b) => a + b, 0); }

export function addToBasket(flags, o, n) {
  const s = ensureShop(flags);
  const room = o.left - (s.items[o.id] || 0);
  const k = Math.min(n, room);
  if (k > 0) s.items[o.id] = (s.items[o.id] || 0) + k;
  return k;
}
export function takeOut(flags, id, n = 1) {
  const s = ensureShop(flags);
  s.items[id] = Math.max(0, (s.items[id] || 0) - n);
  if (!s.items[id]) delete s.items[id];
}
export function clearBasket(flags) { ensureShop(flags).items = {}; }

export function total(items, def, flags, rel, day) {
  const s = ensureShop(flags);
  let sum = 0;
  for (const [id, n] of Object.entries(s.items)) sum += offer(items, id, def, rel, day, flags).price * n;
  return Math.max(0, Math.round(sum * (1 - (s.discount && s.discountDay === day ? s.discount : 0))));
}

export function pay(items, def, flags, rel, day) {
  const s = ensureShop(flags), inv = ensureInv(flags);
  const sum = total(items, def, flags, rel, day);
  if (!sum) return { ok: false, empty: true };
  if (inv.gold < sum) return { ok: false, poor: true, sum };
  inv.gold -= sum;
  for (const [id, n] of Object.entries(s.items)) { addItem(inv, id, n); markSold(s, id, n, day); }
  clearBasket(flags);
  return { ok: true, sum };
}

// Targowanie przy ladzie: raz dziennie; szansa zależy od relacji i Charyzmy
export function haggle(flags, rel, cha, day, rnd = Math.random()) {
  const s = ensureShop(flags);
  if (s.haggleDay === day) return { tried: true };
  s.haggleDay = day;
  const chance = Math.max(0.05, Math.min(0.85, 0.22 + rel / 250 + (cha - 5) * 0.03));
  if (rnd < chance) { s.discount = rel >= 50 ? 0.15 : 0.1; s.discountDay = day; return { ok: true, pct: Math.round(s.discount * 100) }; }
  return { ok: false };
}

// ---- czujność Maeve
const ANIM_ATTENTION = { idle: 0.5, weigh: 0.35, angry: 0.95, walk: 0.4, sweep: 0.25, tidy: 0.05, wipe: 0.4 };
export function noticeChance({ anim, dist, rel, dex }) {
  let c = ANIM_ATTENTION[anim] ?? 0.4;
  c *= dist < 70 ? 1 : dist < 140 ? 0.75 : 0.45;
  c *= 1 - Math.max(0, rel) * 0.003;                  // przyjaciółce ufa
  c -= (dex - 5) * 0.02;                              // zręczność pomaga się wymknąć
  return Math.max(0.04, Math.min(0.95, c));
}

// ---- kradzież
export function valueOf(items, id, n) { return Math.max(1, items[id].value) * n; }

// Wynosisz towar (z koszyka albo z kieszeni): seen = czy Maeve zauważyła
export function commitTheft(items, flags, loot, seen, day) {
  const s = ensureShop(flags), npc = npcState(flags, NPC_ID, 5);
  const value = Object.entries(loot).reduce((a, [id, n]) => a + valueOf(items, id, n), 0);
  if (!value) return null;
  for (const [id, n] of Object.entries(loot)) s.stolen[id] = (s.stolen[id] || 0) + n;
  if (!seen) { s.unseen += value; return { kind: 'unseen', value }; }
  s.thefts += 1; s.owed += value;
  const r = changeRelation(npc, -Math.round(6 + value / 3));
  let banned = false;
  if (s.thefts >= 3) { s.banUntil = day + 7; s.reports += 1; banned = true; }
  return { kind: 'seen', value, delta: r.delta, banned, thefts: s.thefts };
}

// Nowy dzień wizyty: Maeve mogła zauważyć braki na półkach
export function visit(flags, day, rnd = Math.random()) {
  const s = ensureShop(flags);
  let out = null;
  if ((s.lastVisit || 0) < day && s.unseen > 0 && (rnd < 0.6 || s.sure)) {
    s.sure = false;
    s.owed += s.unseen; s.thefts += 1;
    const r = changeRelation(npcState(flags, NPC_ID, 5), -3);
    out = { suspect: true, value: s.unseen, delta: r.delta };
    s.unseen = 0;
  }
  s.lastVisit = day;
  return out;
}

// Przeprosiny: kara 1,5x wartości albo zwrot towaru
export function fineAmount(flags) { return Math.ceil(ensureShop(flags).owed * 1.5); }
function forgive(flags, relGain) {
  const s = ensureShop(flags);
  s.owed = 0; s.unseen = 0; s.stolen = {}; s.banUntil = 0; s.thefts = Math.max(0, s.thefts - 1);
  return changeRelation(npcState(flags, NPC_ID, 5), relGain);
}
export function apologizePay(flags) {
  const inv = ensureInv(flags), fine = fineAmount(flags);
  if (inv.gold < fine) return { ok: false, fine };
  inv.gold -= fine;
  return { ok: true, fine, rel: forgive(flags, 6) };
}
export function apologizeReturn(flags) {
  const s = ensureShop(flags), inv = ensureInv(flags);
  for (const [id, n] of Object.entries(s.stolen)) if (count(inv, id) < n) return { ok: false };
  for (const [id, n] of Object.entries(s.stolen)) removeItem(inv, id, n);
  return { ok: true, rel: forgive(flags, 10) };
}
export const hasDebt = (flags) => { const s = ensureShop(flags); return s.owed > 0 || s.unseen > 0 || s.banUntil > 0; };
