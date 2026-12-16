// Postać gracza: poziom, PD, atrybuty, rasa, klasa, zawody, Księga Czynów. Stan w flags.char (zapisywany z grą).
// Liczby z dokumentu świata: 7 atrybutów, 5 wolnych punktów za poziom, 7 zawodów.
// ZAŁOŻENIA (dokument nie podaje liczb): start 5 w każdym atrybucie i poziom 1, krzywa PD, wzory zdrowia/many/kondycji,
// progi rangi rasy, Ludzie jako domyślna rasa (kreatora postaci jeszcze nie ma).

import { addItem, removeItem, count, ensureInv } from './economy.js';
import { env as stoneEnv } from './stones.js';
import { treeBonus } from './skilltree.js';

// 12 slotów. Przedmiot ma slot logiczny (item.slot); 'ring' pasuje do ring1 i ring2.
// Wzór przedmiotu (items.json) pod modułowość: wtype (sword/spear/axe/mace/dagger/bow/staff...), hands 1|2 (dwuręczna blokuje tarczę),
// sockets (liczba gniazd na kamienie), parts (zarezerwowane: człony broni: ostrze/jelec/rękojeść), look (kolory wyglądu).
// Kamień: cat 'gem', gem {elem, power}. W broni daje obrażenia żywiołu, w zbroi/ozdobie odporność na żywioł.
export const SLOTS = ['head', 'chest', 'hands', 'legs', 'boots', 'cloak', 'weapon', 'offhand', 'belt', 'amulet', 'ring1', 'ring2'];
export const ELEMENTS = ['fire', 'frost', 'storm', 'earth'];
const SLOT_ALIAS = { ring: ['ring1', 'ring2'] };
export const slotsOf = (it) => (it && it.slot ? SLOT_ALIAS[it.slot] || [it.slot] : []);
const START_GEAR = { chest: 'linen_shirt', legs: 'wool_trousers', boots: 'leather_boots' };
let ITEMS = {};
const WEAR_LOSS = 0.4;
export const setItemDefs = (defs) => { ITEMS = defs; };
const WEIGHT_BY_CAT = { food: 0.3, goods: 0.5, material: 1, weapon: 1.5, armor: 1.5, jewel: 0.1, quest: 0.1 };
export const itemWeight = (id) => ITEMS[id]?.w ?? WEIGHT_BY_CAT[ITEMS[id]?.cat] ?? 0.5;

export const ATTRS = ['str', 'dex', 'int', 'con', 'per', 'cha', 'luck'];
export const PROFESSIONS = ['mining', 'smithing', 'alchemy', 'cooking', 'farming', 'trade', 'taming', 'weather'];
export const MAX_LEVEL = 100;           // decyzja Anthony’ego 16.12: na razie 100, w razie potrzeby podnieść
export const POINTS_PER_LEVEL = 5;
export const BASE_ATTR = 5;
export const RACES = {                    // MVP: Ludzie i Durgowie; skill rasowy z dokumentu świata
  human: { skill: 'race.human.skill' },
  elar: { skill: 'race.elar.skill' },
  durg: { skill: 'race.durg.skill' },
  mirri: { skill: 'race.mirri.skill' },
  gharn: { skill: 'race.gharn.skill' },
  gnurk: { skill: 'race.gnurk.skill' },
};

export const xpToNext = (level) => 80 * level + 20 * level * level;       // PD potrzebne na wyjście z poziomu
export const raceXpToNext = (rank) => 200 * rank;
export const profXpToNext = (lvl) => 30 + 20 * lvl;

// Postawa z bronią (kreator, zakładka Postawa): wybrana w flags.char.stance; rysuje ją player.js, gdy dzierżysz preferowaną broń.
// STANCE.id odświeża ensureChar (main.js woła go co klatkę), więc player.js nie musi znać flags.
// Postawy odblokowywane czynami z Księgi Czynów (STANCE_UNLOCK); reszta dostępna od startu.
export const STANCE = { id: null };
export const STANCE_UNLOCK = { high: 'first_blood', reverse: 'first_fall' };
export const stanceOpen = (c, id) => !STANCE_UNLOCK[id] || (c.feats || []).some((f) => f.id === STANCE_UNLOCK[id]);

export function ensureChar(flags) {
  const c = flags.char = flags.char || {};
  c.level = Number.isInteger(c.level) && c.level > 0 ? c.level : 1;
  c.xp = c.xp > 0 ? c.xp : 0;
  c.race = RACES[c.race] ? c.race : 'human';
  c.raceRank = c.raceRank > 0 ? c.raceRank : 1;
  c.raceXp = c.raceXp > 0 ? c.raceXp : 0;
  c.cls = c.cls || null;                  // 'warrior' | 'mage' | 'archer' | null (przed wyborem)
  c.title = c.title || null;
  c.free = Number.isInteger(c.free) ? c.free : POINTS_PER_LEVEL * c.level;   // nowa postać: 5 punktów na start
  c.attrs = c.attrs || {};
  for (const a of ATTRS) c.attrs[a] = Number.isInteger(c.attrs[a]) ? c.attrs[a] : BASE_ATTR;
  c.prof = c.prof || {};
  for (const p of PROFESSIONS) {
    const s = c.prof[p] = c.prof[p] || {};
    s.lvl = s.lvl > 0 ? s.lvl : 1;
    s.xp = s.xp > 0 ? s.xp : 0;
  }
  if (!c.equip || typeof c.equip !== 'object') c.equip = { ...START_GEAR };
  if (c.equip.ring) { if (!c.equip.ring1) c.equip.ring1 = c.equip.ring; delete c.equip.ring; }   // stary zapis: jeden pierścień
  c.mods = c.mods || {};                  // mods[slot] = { gems: [id|null, ...] } — kamienie wprawione w założony przedmiot
  for (const sl of SLOTS) if (c.equip[sl] && !ITEMS[c.equip[sl]] && Object.keys(ITEMS).length) delete c.equip[sl];
  c.feats = Array.isArray(c.feats) ? c.feats : [];   // Księga Czynów: [{id, day}]
  const st = c.stance || (c.look && c.look.stance) || null;   // wybór z kreatora (look.stance) albo późniejsza zmiana (c.stance)
  STANCE.id = st && st !== 'base' && stanceOpen(c, st) ? st : null;
  return c;
}

// Sprzęt: suma ataku, obrony, premii do atrybutów i wagi założonych przedmiotów
export function gear(c) {
  const g = { atk: 0, def: 0, weight: 0, bonus: {}, elem: {}, res: {} };
  for (const sl of SLOTS) {
    const id = c.equip && c.equip[sl];
    const it = id && ITEMS[id];
    if (!it) continue;
    const k = 1 - WEAR_LOSS * ((c.wear && c.wear[id]) || 0) / 100;          // zużycie (kuźnia): do -40% ataku/obrony
    g.atk += (it.atk || 0) * k; g.def += (it.def || 0) * k; g.weight += itemWeight(id);
    if (sl === 'weapon' && c.sharp && c.sharp.id === id && c.sharp.hits > 0) g.atk += c.sharp.bonus || 2;   // naostrzone u kowala
    for (const [a, v] of Object.entries(it.bonus || {})) g.bonus[a] = (g.bonus[a] || 0) + v;
    for (const gid of (c.mods && c.mods[sl] && c.mods[sl].gems) || []) {          // kamienie żywiołów
      const gm = gid && ITEMS[gid] && ITEMS[gid].gem;
      if (!gm) continue;
      if (!gm.elem) { g.weight += itemWeight(gid); continue; }        // kamień wspomagający (efekty), bez obrażeń
      const tgt = sl === 'weapon' ? g.elem : g.res;
      tgt[gm.elem] = (tgt[gm.elem] || 0) + gm.power;
      g.weight += itemWeight(gid);
    }
  }
  return g;
}
export const effAttr = (c, a) => c.attrs[a] + (gear(c).bonus[a] || 0);

// Ciężar plecaka + założonego sprzętu (kg)
export function carried(flags) {
  const c = ensureChar(flags), inv = ensureInv(flags);
  let w = gear(c).weight;
  for (const [id, n] of Object.entries(inv.items)) w += itemWeight(id) * n;
  return Math.round(w * 10) / 10;
}

// Kamienie z założonego przedmiotu wracają do plecaka (przy zdejmowaniu / wymianie)
function returnGems(flags, slot) {
  const c = ensureChar(flags), inv = ensureInv(flags), m = c.mods[slot];
  if (m) for (const g of m.gems) if (g) addItem(inv, g, 1);
  delete c.mods[slot];
}
const takeOff = (flags, slot) => {
  const c = ensureChar(flags), inv = ensureInv(flags);
  if (!c.equip[slot]) return;
  returnGems(flags, slot);
  addItem(inv, c.equip[slot], 1);
  delete c.equip[slot];
};
// Slot docelowy dla przedmiotu: wskazany, pierwszy wolny z możliwych albo pierwszy możliwy
export function targetSlot(c, id, want) {
  const opts = slotsOf(ITEMS[id]);
  if (want && opts.includes(want)) return want;
  return opts.find((sl) => !c.equip[sl]) || opts[0] || null;
}
// Zakłada przedmiot z plecaka (zdejmowany wraca do plecaka). Broń dwuręczna zdejmuje tarczę, tarcza zdejmuje dwuręczną.
// Zwraca nazwę slotu albo false.
export function equipItem(flags, id, want) {
  const c = ensureChar(flags), inv = ensureInv(flags), it = ITEMS[id];
  if (!it || !it.slot || !count(inv, id)) return false;
  const sl = targetSlot(c, id, want);
  if (!sl) return false;
  removeItem(inv, id, 1);
  takeOff(flags, sl);
  if (sl === 'weapon' && it.hands === 2) takeOff(flags, 'offhand');
  if (sl === 'offhand' && c.equip.weapon && ITEMS[c.equip.weapon] && ITEMS[c.equip.weapon].hands === 2) takeOff(flags, 'weapon');
  c.equip[sl] = id;
  const n = it.sockets || 0;
  if (n) c.mods[sl] = { gems: Array(n).fill(null) };
  return sl;
}
export function unequipSlot(flags, slot) {
  const c = ensureChar(flags);
  if (!c.equip[slot]) return false;
  takeOff(flags, slot);
  return true;
}
// Wprawia kamień z plecaka w gniazdo założonego przedmiotu (zajęty kamień wraca do plecaka)
export function socketGem(flags, slot, idx, gemId) {
  const c = ensureChar(flags), inv = ensureInv(flags), m = c.mods[slot];
  if (!m || idx < 0 || idx >= m.gems.length || !ITEMS[gemId] || !ITEMS[gemId].gem || !count(inv, gemId)) return false;
  // jeden kamień wspomagający na broń
  if (ITEMS[gemId].gem.support && m.gems.some((g, k) => k !== idx && g && ITEMS[g] && ITEMS[g].gem.support)) return false;
  removeItem(inv, gemId, 1);
  if (m.gems[idx]) addItem(inv, m.gems[idx], 1);
  m.gems[idx] = gemId;
  return true;
}
export function unsocketGem(flags, slot, idx) {
  const c = ensureChar(flags), inv = ensureInv(flags), m = c.mods[slot];
  if (!m || !m.gems[idx]) return false;
  addItem(inv, m.gems[idx], 1);
  m.gems[idx] = null;
  return true;
}
// Wspomagający żywioł broni: kamień z gem.support w gnieździe broni (motyle, sakura, piora) albo null
export function weaponSupport(flags) {
  const m = ensureChar(flags).mods, g = (m && m.weapon && m.weapon.gems) || [];
  for (const id of g) if (id && ITEMS[id] && ITEMS[id].gem && ITEMS[id].gem.support) return ITEMS[id].gem.support;
  return null;
}
// Żywioł broni (dominujący kamień) albo null
export function weaponElement(flags) {
  const e = gear(ensureChar(flags)).elem;
  let best = null;
  for (const k of Object.keys(e)) if (!best || e[k] > e[best]) best = k;
  return best;
}

// Wartości pochodne (wzory do zrównoważenia przy walce); atrybuty liczone razem z premią ze sprzętu
// Preferowana broń (kreator): c.pref = { wtype, mods }. Premia z klasy działa tylko, gdy w ręku jest broń tego rodzaju.
export const prefActive = (c) => !!(c.pref && c.equip && c.equip.weapon && ITEMS[c.equip.weapon] && ITEMS[c.equip.weapon].wtype === c.pref.wtype);
export function derived(c) {
  const g = gear(c), pm = prefActive(c) ? c.pref.mods : {}, e = (a) => c.attrs[a] + (g.bonus[a] || 0) + (pm[a] || 0);
  const sb = stoneEnv.bonus, res = { ...g.res };                                  // bonus kamienia wspomagającego (poziom 3)
  const sr = { klon: 'earth', popiol: 'fire', szron: 'frost' }[sb];
  if (sr) res[sr] = (res[sr] || 0) + 2;
  const tb = treeBonus(c), up = (v, pct) => Math.round(v * (1 + (pct || 0) / 100));      // pasywy z Sieci Zasłony
  for (const [k, el] of [['resFire', 'fire'], ['resFrost', 'frost'], ['resStorm', 'storm'], ['resEarth', 'earth']]) if (tb[k]) res[el] = (res[el] || 0) + tb[k];
  const atkK = 1 + (tb.atkPct || 0) / 100;
  return {
    hp: up(50 + e('con') * 10 + c.level * 5, tb.hpPct),
    mana: up(20 + e('int') * 6 + c.level * 2, tb.manaPct),
    stamina: up(80 + e('con') * 4 + e('dex') * 2, tb.staPct),
    carry: 20 + e('str') * 3 + (tb.carry || 0),
    crit: Math.min(50, 2 + e('per') * 0.8 + e('luck') * 0.3 + (sb === 'piora' ? 3 : 0) + (tb.crit || 0)),
    atk: Math.round((1 + g.atk + e('str') * 0.5) * atkK * 10) / 10,
    def: Math.round((g.def + (tb.def || 0)) * 10) / 10,
    elem: g.elem, res,
    hit: Math.round(((1 + g.atk + e('str') * 0.5) * atkK + Object.values(g.elem).reduce((a, b) => a + b, 0)) * 10) / 10,   // atak + obrażenia żywiołu (używa walka)
  };
}

// Dodaje PD (Ludzie: Determinacja +10%). Zwraca liczbę zdobytych poziomów i rang rasy.
export function gainXp(flags, amount) {
  const c = ensureChar(flags);
  const gain = Math.max(0, Math.round(amount * (c.race === 'human' ? 1.1 : 1)));
  let levels = 0, ranks = 0;
  c.xp += gain;
  while (c.level < MAX_LEVEL && c.xp >= xpToNext(c.level)) {
    c.xp -= xpToNext(c.level);
    c.level++; c.free += POINTS_PER_LEVEL; levels++;
  }
  if (c.level >= MAX_LEVEL) c.xp = Math.min(c.xp, xpToNext(c.level) - 1);
  c.raceXp += gain;
  while (c.raceRank < 10 && c.raceXp >= raceXpToNext(c.raceRank)) { c.raceXp -= raceXpToNext(c.raceRank); c.raceRank++; ranks++; }
  return { gain, levels, ranks, level: c.level };
}

// Doświadczenie zawodu (rośnie przez wykonywanie, nie zabiera punktów)
export function gainProf(flags, id, amount) {
  const c = ensureChar(flags);
  const p = c.prof[id];
  if (!p) return 0;
  let ups = 0;
  p.xp += amount;
  while (p.lvl < 100 && p.xp >= profXpToNext(p.lvl)) { p.xp -= profXpToNext(p.lvl); p.lvl++; ups++; }
  return ups;
}

// Wpis do Księgi Czynów (tylko raz na id)
export function addFeat(flags, id, day = 1) {
  const c = ensureChar(flags);
  if (c.feats.some((f) => f.id === id)) return false;
  c.feats.push({ id, day });
  return true;
}
