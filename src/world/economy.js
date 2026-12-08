// Ekwipunek gracza i ceny. Stan w flags.inv = { gold, items: {id: ilość} } (zapisywany razem z grą).
// Dokument świata: ceny zmieniają się z dnia na dzień i zależą od sytuacji; relacja z kupcem je poprawia.
import { levelOf, LEVELS } from './relations.js';

export const CURRENCY = 'sr';   // srebrniki

export const START_INV = { gold: 25, items: { bread: 2, apple: 1, hunting_knife: 1, wolf_hide: 1, copper_ore: 2, medallion: 1 } };

export function ensureInv(flags) {
  if (!flags.inv || typeof flags.inv !== 'object') flags.inv = JSON.parse(JSON.stringify(START_INV));
  const inv = flags.inv;
  inv.gold = Number.isFinite(inv.gold) ? Math.max(0, Math.floor(inv.gold)) : 0;
  inv.items = inv.items && typeof inv.items === 'object' ? inv.items : {};
  return inv;
}
export const count = (inv, id) => inv.items[id] || 0;
export function addItem(inv, id, n = 1) { inv.items[id] = count(inv, id) + n; }
export function removeItem(inv, id, n = 1) {
  inv.items[id] = Math.max(0, count(inv, id) - n);
  if (!inv.items[id]) delete inv.items[id];
}

// Dzienny dryf ceny towaru: -10%..+10%, ten sam przez cały dzień (stały dla danego id i dnia)
export function drift(id, day) {
  let h = day * 7919;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return 1 + ((h % 21) - 10) / 100;
}

// Mnożniki wg poziomu relacji: wróg odmawia, niechęć dopłata, potem coraz lepiej
const BUY_MULT = [null, 1.25, 1.0, 0.95, 0.9, 0.85];
const SELL_FRAC = [null, 0.4, 0.5, 0.55, 0.6, 0.65];

export function refuses(rel) { return levelOf(rel) === LEVELS[0]; }
export function buyPrice(item, id, rel, day) {
  return Math.max(1, Math.round(item.value * drift(id, day) * BUY_MULT[LEVELS.indexOf(levelOf(rel))]));
}
export function sellPrice(item, id, rel, day) {
  return Math.max(1, Math.round(item.value * drift(id, day) * SELL_FRAC[LEVELS.indexOf(levelOf(rel))]));
}
