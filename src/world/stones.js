// Kamienie wspomagające (docs/kamienie_efektow.md): mistrzostwo kamienia, bonus poziomu 3, opłata za wyjęcie u kowala
// i proste zadania z rozmów (data/stones.json). Stan: flags.stones = { xp: { rodzaj: trafienia } }, flags.quests = { id: krok }.
import { ensureChar } from './character.js';
import { ensureInv, count, addItem, removeItem } from './economy.js';

export const CFG = { levels: [0, 150, 600], pullPrice: 10, quests: {}, items: {} };
// miejsce i pora: ustawia main (kuźnia, noc)
export const env = { forge: false, night: false };
export function setup(cfg, items) { Object.assign(CFG, cfg); CFG.items = items; }

const xpOf = (flags) => { if (!flags.stones) flags.stones = { xp: {} }; return flags.stones.xp; };
export function levelOfStone(flags, kind) {
  const x = xpOf(flags)[kind] || 0;
  return CFG.levels.reduce((l, need, i) => (x >= need ? i + 1 : l), 1);
}
export const stoneProgress = (flags, kind) => { const l = levelOfStone(flags, kind); return { lvl: l, xp: Math.floor(xpOf(flags)[kind] || 0), next: CFG.levels[l] || null }; };
// kamień wspomagający w założonej broni
export function equippedSupport(flags) {
  const m = ensureChar(flags).mods, g = (m && m.weapon && m.weapon.gems) || [];
  for (const id of g) if (id && CFG.items[id] && CFG.items[id].gem && CFG.items[id].gem.support) return CFG.items[id].gem.support;
  return null;
}
// trafienie bronią z kamieniem; zwraca nowy poziom, gdy właśnie wzrósł
export function addHit(flags, n = 1) {
  const k = equippedSupport(flags);
  if (!k) return null;
  const before = levelOfStone(flags, k);
  xpOf(flags)[k] = (xpOf(flags)[k] || 0) + n;
  const after = levelOfStone(flags, k);
  return after > before ? { kind: k, lvl: after } : null;
}
// rodzaj kamienia, którego bonus teraz działa (poziom 3 i włożony w założoną broń), albo null
export function bonus(flags) { const k = equippedSupport(flags); return k && levelOfStone(flags, k) >= CFG.levels.length ? k : null; }

// Wyjęcie lub podmiana kamienia wspomagającego: tylko u kowala, za 10 sr × poziom. Zwykłe kamienie żywiołów: bez zmian.
export const pullFee = (flags, id) => { const g = CFG.items[id] && CFG.items[id].gem; return g && g.support ? CFG.pullPrice * levelOfStone(flags, g.support) : 0; };
export function checkPull(flags, id) {
  const fee = id ? pullFee(flags, id) : 0;
  if (!fee) return { ok: true, fee: 0 };
  if (!env.forge) return { ok: false, fee, msg: 'stone.pull_smith' };
  if (ensureInv(flags).gold < fee) return { ok: false, fee, msg: 'stone.pull_poor' };
  return { ok: true, fee };
}

// ---- zadania z rozmów: każda rozmowa na temat przesuwa najwyżej o jeden krok
const stage = (flags, id) => (flags.quests && flags.quests[id]) || 0;
export const questDone = (flags, id) => { const q = CFG.quests[id]; return !!q && stage(flags, id) > q.steps.length; };
export const questOpen = (flags, id) => { const q = CFG.quests[id]; return !!q && (q.after || []).every((a) => questDone(flags, a)) && (!q.flag || !!flags[q.flag]); };
const met = (flags, need) => (!need.night || env.night) && Object.entries(need.items || {}).every(([id, n]) => count(ensureInv(flags), id) >= n);
// Zwraca { lines, got } — got = id przedmiotu nagrody, gdy właśnie przyznana.
export function talk(flags, id) {
  const q = CFG.quests[id];
  if (!q) return { lines: [] };
  if (!flags.quests) flags.quests = {};
  const s = stage(flags, id), K = `quest.${id}.`;
  if (s > q.steps.length) return { lines: [K + 'again'] };
  if (s === 0) { flags.quests[id] = 1; return { lines: [K + 'start1', K + 'start2'] }; }
  const step = q.steps[s - 1];
  if (!met(flags, step)) return { lines: [K + 'wait' + s] };
  const inv = ensureInv(flags);
  for (const [it, n] of Object.entries(step.items || {})) removeItem(inv, it, n);
  flags.quests[id] = s + 1;
  if (s < q.steps.length) return { lines: [K + 'step' + (s + 1)] };
  addItem(inv, q.reward, 1);
  return { lines: [K + 'done1', K + 'done2'], got: q.reward };
}
