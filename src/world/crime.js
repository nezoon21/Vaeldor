// System włamań: czysta logika (bez DOM), testowalna w node. Stan w flags.crime (zapisywany z grą).
//  rep     reputacja −100..100 (niska otwiera ciemne drogi, wysoka daje zaufanie)
//  heat    „poszukiwany” 0..100, spada z dniami; od progu straż zatrzymuje na widok
//  known   czy ktoś rozpoznał TWARZ (bez maski = tak; w masce świadek zapamiętuje tylko ubranie)
//  mark    {sig, day}: sygnatura ubrania zapamiętana przez świadków; zmiana ubrania zaciera ślad
//  stolen  {id: ilość} kradzione przedmioty w plecaku (uczciwi kupcy ich nie kupią)
//  jail    {since, until, bail, bribed} gdy gracz siedzi w celi
//  lp      umiejętność otwierania zamków {lvl, xp}
import { ensureInv, count, removeItem, addItem } from './economy.js';

export const lpXpToNext = (lvl) => 20 + 15 * lvl;

export function ensureCrime(flags) {
  const c = flags.crime = flags.crime && typeof flags.crime === 'object' ? flags.crime : {};
  c.rep = Number.isFinite(c.rep) ? c.rep : 0;
  c.heat = Number.isFinite(c.heat) ? c.heat : 0;
  c.known = !!c.known;
  c.mark = c.mark || null;
  c.stolen = c.stolen || {};
  c.evidence = c.evidence || {};
  c.jail = c.jail || null;
  c.lp = c.lp && c.lp.lvl ? c.lp : { lvl: 1, xp: 0 };
  c.opened = c.opened || {};          // skrzynie już splądrowane: {klucz: dzień}
  c.record = c.record || 0;           // ile razy siedział
  c.lastDecay = c.lastDecay || 0;
  c.bans = c.bans || {};              // brama -> dzień końca zakazu
  return c;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const repLevel = (rep) => (rep <= -60 ? 'rogue' : rep <= -20 ? 'shady' : rep < 20 ? 'neutral' : 'honest');

// ---- umiejętność
export function gainLockXp(flags, n) {
  const p = ensureCrime(flags).lp; p.xp += n; let ups = 0;
  while (p.lvl < 20 && p.xp >= lpXpToNext(p.lvl)) { p.xp -= lpXpToNext(p.lvl); p.lvl++; ups++; }
  return ups;
}

// Parametry minigry. Zapadki: ile ich, szerokość strefy trafienia (0..1), prędkość igły. Napięcie: tolerancja kąta, wytrzymałość wytrycha.
export function pickParams(lockLvl, skill) {
  const gap = lockLvl - skill;                       // dodatnie = zamek trudniejszy niż umiejętność
  return {
    pins: clamp(2 + lockLvl, 3, 6),
    zone: clamp(0.2 - 0.02 * lockLvl + 0.01 * skill, 0.11, 0.3),
    speed: clamp(0.7 + 0.1 * lockLvl - 0.02 * skill, 0.55, 1.3),
    tol: clamp(12.5 - 1.9 * lockLvl + 0.6 * skill, 3, 18),       // stopnie
    durability: clamp(3.6 + skill * 0.35 - lockLvl * 0.6, 1.6, 7),   // „życie” wytrycha
    hard: gap >= 3,
  };
}

// ---- ubranie i maska
const OUTFIT_SLOTS = ['head', 'chest', 'legs', 'cloak', 'boots'];
export function outfitSig(flags, items) {
  const eq = (flags.char && flags.char.equip) || {};
  return OUTFIT_SLOTS.map((s) => (eq[s] && !(items[eq[s]] && items[eq[s]].disguise) ? eq[s] : '-')).join('|');
}
export function isMasked(flags, items) {
  const eq = (flags.char && flags.char.equip) || {};
  return Object.values(eq).some((id) => id && items[id] && items[id].disguise);
}
// Czy gracz jest rozpoznawany po ubraniu zapamiętanym przez świadków
export function looksLikeSuspect(flags, items, day, cfg) {
  const c = ensureCrime(flags);
  if (!c.mark || day - c.mark.day > cfg.suspicion.days) return false;
  return !isMasked(flags, items) && outfitSig(flags, items) === c.mark.sig;
}

// ---- wykrywanie
// people: [{id, x, y, facing, owner?, kind}] ; zwraca tempo narastania podejrzenia (na sekundę) i najlepszego świadka
const FACE = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export function scan(cfg, o) {
  const s = cfg.sight;
  let base = o.darkness > 0.6 ? s.night : o.darkness > 0.25 ? s.dusk : s.day;
  if (o.lit) base = Math.max(base, s.lit);
  base *= o.vis ?? 1;                          // mgła i śnieżyca
  if (o.crouch) base *= s.crouch;
  if (o.masked) base *= s.masked;
  let rate = 0, best = null;
  for (const p of o.people) {
    const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
    const range = p.owner ? s.inside : p.kind === 'guard' ? base * 1.25 : base;
    if (d > range) continue;
    const f = FACE[p.facing] || FACE.down;
    if (!p.owner && (f[0] * dx + f[1] * dy) / (d || 1) < -0.25) continue;   // stoi plecami
    const r = (p.owner ? 0.7 : 0.25 + 0.75 * (1 - d / range)) * (p.kind === 'guard' ? 1.4 : 1);
    rate += r;
    if (!best || r > best.r) best = { p, r, d };
  }
  return { rate, best: best && best.p };
}

// ---- skutki zauważenia
// masked = true: świadek pamięta tylko ubranie (heat niżej, mark zamiast known)
export function onSpotted(flags, cfg, items, day, masked) {
  const c = ensureCrime(flags);
  if (masked) {
    c.mark = { sig: outfitSig(flags, items), day };
    c.heat = clamp(c.heat + cfg.heat.seenMasked, 0, 100);
    c.rep = clamp(c.rep + cfg.rep.seenMasked, -100, 100);
  } else {
    c.known = true; c.mark = null;
    c.heat = clamp(c.heat + cfg.heat.seenKnown, 0, 100);
    c.rep = clamp(c.rep + cfg.rep.seenKnown, -100, 100);
  }
  return c;
}
export const wanted = (flags, cfg) => ensureCrime(flags).known && ensureCrime(flags).heat >= cfg.heat.arrestAt;

// Dobowy zanik poszukiwania; po dniach bez zdarzeń znika też „known”
export function dayTick(flags, cfg, day) {
  const c = ensureCrime(flags);
  if (!c.lastDecay) c.lastDecay = day;
  const n = day - c.lastDecay;
  if (n > 0) { c.heat = clamp(c.heat - cfg.heat.decayPerDay * n, 0, 100); c.lastDecay = day; if (c.heat <= 0) c.known = false; }
  return c;
}

// ---- łupy i kradzione przedmioty
export function addStolen(flags, id, n = 1) { const c = ensureCrime(flags); c.stolen[id] = (c.stolen[id] || 0) + n; }
export function stolenOf(flags, id) { const c = ensureCrime(flags); return Math.min(c.stolen[id] || 0, count(ensureInv(flags), id)); }
export function cleanStolen(flags) {                 // sprzedane/zużyte przedmioty znikają z listy
  const c = ensureCrime(flags), inv = ensureInv(flags);
  for (const id of Object.keys(c.stolen)) { c.stolen[id] = Math.min(c.stolen[id], count(inv, id)); if (!c.stolen[id]) delete c.stolen[id]; }
}
export function stolenValue(flags, items) {
  const c = ensureCrime(flags); let v = 0;
  for (const [id, n] of Object.entries(c.stolen)) v += (items[id] ? items[id].value : 1) * n;
  return v;
}
export function rollLoot(cfg, key, rnd = Math.random) {
  const out = {};
  for (const [id, a, b] of cfg.loot[key] || []) if (rnd() < (id === '_gold' ? 1 : 0.6)) out[id] = a + Math.floor(rnd() * (b - a + 1));
  if (!Object.keys(out).length) { const [id, a] = cfg.loot[key][0]; out[id] = a; }
  return out;
}

// ---- złapanie i cela
export function sentenceDays(flags, cfg, items) {
  const c = ensureCrime(flags), j = cfg.jail;
  return clamp(Math.round(j.minDays + (c.heat * j.daysPerHeat * 2) + stolenValue(flags, items) / 60 + c.record * 0.5), j.minDays, j.maxDays);
}
export function arrest(flags, cfg, items, day, hour) {
  const c = ensureCrime(flags), inv = ensureInv(flags);
  const taken = {};
  for (const [id, n] of Object.entries(c.stolen)) { const k = Math.min(n, count(inv, id)); if (k > 0) { removeItem(inv, id, k); taken[id] = k; c.evidence[id] = (c.evidence[id] || 0) + k; } }
  c.stolen = {};
  const days = sentenceDays(flags, cfg, items);
  const fine = Math.min(inv.gold, Math.round(10 + stolenValue(flags, items) * 0.5));
  inv.gold -= fine;
  c.jail = { since: day, hour, until: day + days, days, bail: days * cfg.jail.bailPerDay, bribed: 0, fine };
  c.record += 1;
  c.rep = clamp(c.rep + cfg.rep.arrest, -100, 100);
  return { taken, days, fine, jail: c.jail };
}
export function bail(flags) {
  const c = ensureCrime(flags), inv = ensureInv(flags), j = c.jail;
  if (!j || inv.gold < j.bail) return false;
  inv.gold -= j.bail; release(flags); return true;
}
export function bribe(flags, cfg, guardRel, rnd = Math.random) {
  const c = ensureCrime(flags), inv = ensureInv(flags), j = c.jail;
  const cost = cfg.jail.bribeBase + j.days * 12 + c.record * 5;
  if (!j || inv.gold < cost) return { ok: false, cost, why: 'poor' };
  const chance = clamp(0.35 + guardRel / 200 - c.heat / 250 - j.bribed * 0.25, 0.08, 0.8);
  inv.gold -= cost; j.bribed += 1;
  if (rnd() < chance) { release(flags); return { ok: true, cost, chance }; }
  j.until += 1; j.days += 1; j.bail += cfg.jail.bailPerDay;
  return { ok: false, cost, chance, why: 'refused' };
}
export function release(flags, escaped = false) {
  const c = ensureCrime(flags); c.jail = null;
  if (escaped) { c.known = true; c.heat = clamp(Math.max(c.heat, 60), 0, 100); c.rep = clamp(c.rep - 8, -100, 100); }
  else { c.heat = 0; c.known = false; c.mark = null; }
}
export function failEscape(flags, cfg) { const j = ensureCrime(flags).jail; if (j) { j.until += 2; j.days += 2; j.bail += cfg.jail.bailPerDay * 2; } }
// Odsiadka: zwraca ile dni minie. Czas ustawia main.
export function serve(flags, day) {
  const j = ensureCrime(flags).jail; if (!j) return 0;
  const left = Math.max(1, j.until - day); release(flags); return left;
}
