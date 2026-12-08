// Relacje z NPC wg dokumentu świata: od −100 do +100, sześć poziomów.
// Stan każdego NPC trzymany w flags.npc[id] (zapisywany razem z grą przez core/save.js).

export const LEVELS = [
  { key: 'rel.enemy', min: -100 },
  { key: 'rel.dislike', min: -49 },
  { key: 'rel.stranger', min: -9 },
  { key: 'rel.acquaintance', min: 30 },
  { key: 'rel.friend', min: 65 },
  { key: 'rel.confidant', min: 90 },
];

export function levelOf(rel) {
  let lv = LEVELS[0];
  for (const l of LEVELS) if (rel >= l.min) lv = l;
  return lv;
}

export function levelByKey(key) {
  return LEVELS.find((l) => l.key === key) || LEVELS[2];
}

// Stan relacji z NPC (tworzony przy pierwszym użyciu)
export function npcState(flags, id, startRel = 0) {
  flags.npc = flags.npc || {};
  if (!flags.npc[id]) flags.npc[id] = { rel: startRel, met: false, heard: [], lastTalkDay: 0, daily: {} };
  const s = flags.npc[id];
  s.heard = s.heard || [];
  s.daily = s.daily || {};
  return s;
}

// Zmienia relację w granicach −100..100. Zwraca faktyczną zmianę i czy zmienił się poziom.
export function changeRelation(state, delta) {
  const before = state.rel;
  state.rel = Math.max(-100, Math.min(100, before + delta));
  return { delta: state.rel - before, levelUp: levelOf(state.rel) !== levelOf(before) ? levelOf(state.rel) : null };
}
