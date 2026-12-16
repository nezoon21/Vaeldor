// Szybki plecak (docs: koło pod Tab). Tylko przypisania: przedmiot zostaje w głównym plecaku, tu jest wskaźnik na niego.
// Wpis: { k: 'item'|'skill'|'gem'|'stance', id }. Stan: flags.quick = { slots[12], bar[6], keys: { KeyQ, KeyR, KeyG } }.
import { ensureChar, socketGem, stanceOpen, STANCE } from './character.js';
import { ensureInv, count } from './economy.js';
import { checkPull } from './stones.js';

export const MAX_SLOTS = 12;
export const BASE_SLOTS = 6;
export const BAR_SLOTS = 6;
export const SKILL_KEYS = { KeyQ: 'dash', KeyR: 'whirl', KeyG: 'smash' };   // klawisz -> domyślna umiejętność
export const SKILL_IDS = ['dash', 'whirl', 'smash', 'throw', 'elem'];
export const SWAP_CD = 4;                                                     // odnowienie zmiany dodatku broni (s)

// PROPOZYCJA (do zrównoważenia): +1 miejsce za każde 2 wpisy Księgi Czynów i za każdy zawód na poziomie 3+
export function capacity(flags) {
  const c = ensureChar(flags);
  const prof = Object.values(c.prof).filter((p) => p.lvl >= 3).length;
  return Math.min(MAX_SLOTS, BASE_SLOTS + Math.floor(c.feats.length / 2) + prof);
}

export const same = (a, b) => !!a && !!b && a.k === b.k && a.id === b.id;
export const allowed = (items, e) => !!e && (e.k === 'skill' ? SKILL_IDS.includes(e.id)
  : e.k === 'item' ? !!(items[e.id] && (items[e.id].use || items[e.id].throw))
  : e.k === 'gem' ? !!(items[e.id] && items[e.id].gem) : e.k === 'stance');

const usableIds = (items, flags) => { const inv = ensureInv(flags); return Object.keys(items).filter((id) => items[id] && items[id].use && inv.items[id] > 0); };

export function ensureQuick(flags, items) {
  let q = flags.quick;
  if (!q) q = flags.quick = {};
  const fit = (a, n) => Array.from({ length: n }, (_, i) => (a && allowed(items, a[i]) ? a[i] : null));
  q.slots = fit(q.slots, MAX_SLOTS);
  q.bar = fit(q.bar, BAR_SLOTS);
  q.keys = q.keys || {};
  if (q.v !== 2) { fillStart(flags, items, q); q.v = 2; }
  return q;
}

// Domyślne wyposażenie koła: tylko w puste miejsca (nic, co gracz ułożył, nie znika), raz na zapis
function fillStart(flags, items, q) {
  const inv = ensureInv(flags), c = ensureChar(flags), have = (id) => inv.items[id] > 0;
  const gem = Object.keys(items).find((id) => items[id] && items[id].gem && items[id].gem.elem && have(id));
  const start = [
    ...Object.values(SKILL_KEYS).map((id) => ({ k: 'skill', id })),
    { k: 'item', id: 'bread' },                                     // zostaje nawet po zjedzeniu (wyszarzony)
    ...(have('javelin') ? [{ k: 'item', id: 'javelin' }] : []),
    ...(gem ? [{ k: 'gem', id: gem }] : []),
    ...usableIds(items, flags).filter((id) => id !== 'bread').slice(0, 1).map((id) => ({ k: 'item', id })),
    { k: 'stance', id: stanceOpen(c, c.stance) && c.stance ? c.stance : 'base' },
    { k: 'skill', id: 'throw' },
  ].filter((e) => allowed(items, e));
  const n = capacity(flags);
  for (const e of start) {
    if (q.slots.some((s) => same(s, e))) continue;
    const i = q.slots.findIndex((s, k) => k < n && !s);
    if (i < 0) break;
    q.slots[i] = e;
  }
}

// Pasek 1-6: przypięte wpisy, a puste miejsca jak dawniej zapełniają posiadane przedmioty użytkowe
export function barEntries(flags, items) {
  const q = ensureQuick(flags, items);
  const rest = usableIds(items, flags).filter((id) => !q.bar.some((e) => e && e.k === 'item' && e.id === id));
  return q.bar.map((e) => e || (rest.length ? { k: 'item', id: rest.shift(), auto: true } : null));
}

// Przypisanie: where = 'slots' | 'bar' | 'keys'. Ten sam wpis w jednym miejscu tylko raz; zajęte miejsca się zamieniają.
export function assign(flags, items, where, at, entry) {
  const q = ensureQuick(flags, items);
  const box = q[where];
  if (entry && !allowed(items, entry)) return false;
  const e = entry ? { k: entry.k, id: entry.id } : null;
  if (e) for (const i of Object.keys(box)) if (same(box[i], e) && String(i) !== String(at)) box[i] = box[at] || null;
  box[at] = e;
  if (where === 'keys' && !e) delete box[at];
  return true;
}

export const weaponHas = (flags, gemId) => { const m = ensureChar(flags).mods.weapon; return !!(m && m.gems.includes(gemId)); };

// Ile tego jest (przedmioty, kamienie); null = bez licznika
export const amount = (flags, e) => (e.k === 'item' || e.k === 'gem' ? count(ensureInv(flags), e.id) : null);
export function spent(flags, e) {
  if (e.k === 'item') return !count(ensureInv(flags), e.id);
  if (e.k === 'gem') return !count(ensureInv(flags), e.id) && !weaponHas(flags, e.id);
  if (e.k === 'stance') return !stanceOpen(ensureChar(flags), e.id);
  return false;
}

// Gniazdo dla kamienia: wspomagający zastępuje wspomagający, żywioł idzie w wolne albo zastępuje inny żywioł
function gemIndex(items, gems, id) {
  const sup = !!items[id].gem.support, isSup = (g) => !!(g && items[g] && items[g].gem.support);
  if (sup) { const i = gems.findIndex(isSup); if (i >= 0) return i; }
  const free = gems.indexOf(null);
  if (free >= 0) return free;
  return gems.findIndex((g) => isSup(g) === sup);
}

// Zmiana kamienia w broni albo postawy. Zwraca { ok, msg?, vars? }
export function applyAddon(flags, items, e) {
  const c = ensureChar(flags);
  if (e.k === 'stance') {
    if (!stanceOpen(c, e.id)) return { ok: false, msg: 'stance.locked' };
    c.stance = e.id;
    STANCE.id = e.id !== 'base' ? e.id : null;
    return { ok: true };
  }
  const m = c.mods.weapon;
  if (!m || !m.gems.length) return { ok: false, msg: 'quick.nosocket' };
  if (m.gems.includes(e.id)) return { ok: false, msg: 'quick.already' };
  if (!count(ensureInv(flags), e.id)) return { ok: false, msg: 'quick.none' };
  const idx = gemIndex(items, m.gems, e.id);
  if (idx < 0) return { ok: false, msg: 'quick.nosocket' };
  const pull = checkPull(flags, m.gems[idx]);          // wspomagający z poziomem: wyjęcie tylko u kowala, za opłatą
  if (!pull.ok) return { ok: false, msg: pull.msg, vars: { sum: pull.fee } };
  if (!socketGem(flags, 'weapon', idx, e.id)) return { ok: false, msg: 'quick.nosocket' };
  if (pull.fee) ensureInv(flags).gold -= pull.fee;
  return { ok: true };
}
