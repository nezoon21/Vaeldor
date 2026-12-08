// Zdrowie, mana i kondycja (stan bieżący w flags.vit, zapisywany z grą). Maksima z character.derived().
// ZAŁOŻENIA (dokument nie podaje liczb): regeneracja zdrowia 0.35/s, many 1.2/s, kondycji 14/s w bezruchu,
// 7/s w marszu; sprint zużywa 16/s; po wyczerpaniu kondycji sprint wraca dopiero przy 25.
import { ensureChar, derived } from './character.js';

export function maxima(flags) {
  const d = derived(ensureChar(flags));
  return { hp: d.hp, mana: d.mana, sta: d.stamina };
}

export function ensureVit(flags) {
  const m = maxima(flags);
  const v = flags.vit = flags.vit && typeof flags.vit === 'object' ? flags.vit : {};
  for (const k of ['hp', 'mana', 'sta']) v[k] = Number.isFinite(v[k]) ? Math.min(Math.max(0, v[k]), m[k]) : m[k];
  v.tired = !!v.tired;
  return v;
}

export function tickVitals(flags, dt, { running = false, moving = false, noRegen = false, staMul = 1 } = {}) {
  const v = ensureVit(flags), m = maxima(flags);
  if (v.hp > 0) v.hp = Math.min(m.hp, v.hp + 0.35 * dt);
  v.mana = Math.min(m.mana, v.mana + 1.2 * dt);
  if (running) {
    v.sta = Math.max(0, v.sta - 16 * dt);
    if (v.sta <= 0) v.tired = true;
  } else {
    if (!noRegen) v.sta = Math.min(m.sta, v.sta + (moving ? 7 : 14) * staMul * dt);
    if (v.tired && v.sta >= 25) v.tired = false;
  }
}

export function restoreAll(flags) {
  const v = ensureVit(flags), m = maxima(flags);
  v.hp = m.hp; v.mana = m.mana; v.sta = m.sta; v.tired = false;
}

// Użycie przedmiotu z polem "use": {hp, mana, sta}. Zwraca false, gdy nic by nie dało.
export function applyUse(flags, use) {
  const v = ensureVit(flags), m = maxima(flags);
  let used = false;
  for (const k of ['hp', 'mana', 'sta']) {
    if (!use[k]) continue;
    if (v[k] < m[k]) used = true;
    v[k] = Math.min(m[k], v[k] + use[k]);
  }
  return used;
}
