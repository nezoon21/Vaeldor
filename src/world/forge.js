// Kuźnia Brogana: zużycie sprzętu, naprawa, ostrzenie i zamówienia na zamówienie (gotowe wg kalendarza gry).
// Liczby w data/forge.json. Stan w flags.forge = { orders: [{ id, item, readyAt }], nextId } oraz flags.char.wear / flags.char.sharp.
import { ensureChar } from './character.js';
import { count } from './economy.js';
import { env as stoneEnv } from './stones.js';
import { levelOf, LEVELS } from './relations.js';

export const NPC_ID = 'smith';
export const MAP_ID = 'forge_interior';
const ARMOR_SLOTS = ['head', 'chest', 'legs', 'boots', 'offhand'];

export function ensureForge(flags) {
  if (!flags.forge || typeof flags.forge !== 'object') flags.forge = { orders: [], nextId: 1 };
  if (!Array.isArray(flags.forge.orders)) flags.forge.orders = [];
  return flags.forge;
}
export const isOpen = (cfg, hour) => hour >= cfg.hours[0] && hour < cfg.hours[1];
export const absMin = (time) => time.day * 1440 + time.minutes;

// Zużycie: cios bronią zużywa broń (i ostrzenie), otrzymany cios jedną losową część zbroi
export function wearHit(flags, kind, cfg) {
  const c = ensureChar(flags);
  c.wear = c.wear || {};
  if (kind === 'swing') {
    const id = c.equip && c.equip.weapon;
    if (id) c.wear[id] = Math.min(100, (c.wear[id] || 0) + cfg.wear.hit * (stoneEnv.bonus === 'iskra' ? 0.75 : 1));
    if (c.sharp && c.sharp.hits > 0) c.sharp.hits -= 1;
  } else {
    const worn = ARMOR_SLOTS.map((s) => c.equip && c.equip[s]).filter(Boolean);
    if (worn.length) { const id = worn[Math.floor(Math.random() * worn.length)]; c.wear[id] = Math.min(100, (c.wear[id] || 0) + cfg.wear.hurt); }
  }
}

// Mnożnik cen usług wg relacji: wróg odmawia, od Obcego coraz taniej
export function relMult(rel) { return 1 - 0.05 * (LEVELS.indexOf(levelOf(rel)) - 2); }
export function repairCost(item, wear, rel, cfg) { return Math.max(1, Math.round(item.value * cfg.repairRate * (wear / 100) * relMult(rel))); }

// Przedmioty z zużyciem (założone i w plecaku)
export function worn(flags, items, rel, cfg) {
  const c = ensureChar(flags), out = [];
  for (const [id, w] of Object.entries(c.wear || {})) {
    if (w < 1 || !items[id]) continue;
    const eq = Object.values(c.equip || {}).includes(id);
    if (!eq && !count(flags.inv, id)) continue;
    out.push({ id, wear: Math.round(w), eq, cost: repairCost(items[id], w, rel, cfg) });
  }
  return out;
}

export const remainingDays = (o, time) => Math.max(0, Math.ceil((o.readyAt - absMin(time)) / 1440));
export const isReady = (o, time) => o.readyAt <= absMin(time);
export const readyOrders = (flags, time) => ensureForge(flags).orders.filter((o) => isReady(o, time));
export function addOrder(flags, time, recipe) {
  const f = ensureForge(flags);
  f.orders.push({ id: f.nextId++, item: recipe.id, readyAt: (time.day + recipe.days) * 1440 + 8 * 60 });   // gotowe o 8:00 w dniu odbioru
}
