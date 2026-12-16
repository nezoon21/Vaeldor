// Sieć Zasłony (drzewko umiejętności): wydawanie punktów, warunki, mgła. Dane: data/skilltree.json (tools/skilltree_gen.py).
// Stan: flags.char.tree = { cls, nodes: [id], quest: [idŹródła], trials: { rejon: true } } — zapisuje się razem z grą.
// Punkty: 1 za poziom + rzadkie z questów (tylko na węzły Most i Mistrzowski; wydawane w pierwszej kolejności).
import { effAttr } from './character.js';

let DATA = null, NODES = new Map(), ADJ = new Map();
export const treeData = () => DATA;
export const treeNode = (id) => NODES.get(id);
export function setTreeData(d) {
  DATA = d; NODES = new Map(d.nodes.map((n) => [n.id, n])); ADJ = new Map(d.nodes.map((n) => [n.id, []]));
  for (const [a, b] of d.edges) { ADJ.get(a).push(b); ADJ.get(b).push(a); }
}
export const neighbours = (id) => ADJ.get(id) || [];
export const startId = (c) => (c.cls && NODES.has(`${c.cls}.start`) ? `${c.cls}.start` : null);

export function ensureTree(c) {
  const s = c.tree = c.tree && typeof c.tree === 'object' ? c.tree : {};
  s.nodes = Array.isArray(s.nodes) ? s.nodes.filter((id) => !DATA || NODES.has(id)) : [];
  s.quest = Array.isArray(s.quest) ? s.quest : [];
  s.trials = s.trials || {};
  if (s.cls !== c.cls) { if (s.cls) { s.nodes = []; if (String(c.title).startsWith('tree_')) c.title = null; } s.cls = c.cls; }
  if (DATA) for (const q of DATA.questPoints) if (q.feat && !s.quest.includes(q.id) && (c.feats || []).some((f) => f.id === q.feat)) s.quest.push(q.id);
  return s;
}
export const owned = (c) => new Set([...(c.tree?.nodes || []), ...(startId(c) ? [startId(c)] : [])]);

const questable = (n) => n.t === 'bridge' || n.t === 'mastery';
export function points(c) {
  const s = ensureTree(c);
  let all = 0, q = 0;
  for (const id of s.nodes) { const n = NODES.get(id); if (!n) continue; all += n.cost; if (questable(n)) q += n.cost; }
  const quest = s.quest.length, usedQ = Math.min(q, quest);
  return { level: c.level - (all - usedQ), quest: quest - usedQ, questTotal: quest, spent: all };
}

export const isForeign = (c, n) => n.r !== 'core' && n.r !== c.cls;
// cudze podstawowe skille i cudze specjalizacje nie są dostępne wcale
export const barred = (c, n) => isForeign(c, n) && (n.basic || n.t === 'spec' || n.t === 'title' || (n.needs && NODES.get(n.needs).basic));

// Lista warunków węzła: [{ k, ok, v }] (do podpowiedzi i do decyzji)
export function requirements(c, n) {
  const out = [], s = ensureTree(c);
  if (isForeign(c, n)) {
    const R = DATA.regions.find((r) => r.id === n.r);
    out.push({ k: 'level', v: DATA.foreign.level, ok: c.level >= DATA.foreign.level });
    out.push({ k: 'attr', attr: R.attr, v: DATA.foreign.attr, ok: effAttr(c, R.attr) >= DATA.foreign.attr });
    out.push({ k: 'trial', region: n.r, ok: !!s.trials[n.r] });
  }
  if (n.level) out.push({ k: 'level', v: n.level, ok: c.level >= n.level });
  for (const id of n.needsAll || []) out.push({ k: 'skill', node: id, ok: s.nodes.includes(id) });
  if (n.t === 'spec') {
    const other = s.nodes.find((id) => id !== n.id && NODES.get(id)?.spec === n.spec);
    if (other) out.push({ k: 'specother', node: other, ok: false });
  }
  if (n.rank) out.push({ k: 'rank', w: n.rank[0], v: n.rank[1], ok: (c.weaponRank?.[n.rank[0]] || 0) >= n.rank[1] });
  return out;
}

// { ok, why } ; why: 'owned' | 'noclass' | 'locked' | 'barred' | 'path' | 'req' | 'points'
export function canAllocate(c, id) {
  const n = NODES.get(id), have = owned(c);
  if (!n) return { ok: false, why: 'path' };
  if (have.has(id)) return { ok: false, why: 'owned' };
  if (!startId(c)) return { ok: false, why: 'noclass' };
  if (c.level < DATA.openLevel) return { ok: false, why: 'locked' };
  if (barred(c, n)) return { ok: false, why: 'barred' };
  if (!neighbours(id).some((x) => have.has(x))) return { ok: false, why: 'path' };
  if (requirements(c, n).some((r) => !r.ok)) return { ok: false, why: 'req' };
  const p = points(c);
  if (p.level + (questable(n) ? p.quest : 0) < n.cost) return { ok: false, why: 'points' };
  return { ok: true };
}
export function allocate(c, id) {
  if (!canAllocate(c, id).ok) return false;
  c.tree.nodes.push(id);
  if (NODES.get(id).t === 'title') wearTitle(c, id);
  return true;
}
// Reset (Mikstura Zapomnienia lub quest): punkty wracają, Próby i punkty z questów zostają
export function resetTree(c) { ensureTree(c).nodes = []; if (String(c.title).startsWith('tree_')) c.title = null; }
// Tytuł na karcie postaci (klucz i18n title.tree_<węzeł>)
export const titleKey = (id) => `tree_${id.replace('.', '_')}`;
export function wearTitle(c, id) { if (owned(c).has(id) && NODES.get(id)?.t === 'title') c.title = titleKey(id); }
export function passTrial(c, region) { ensureTree(c).trials[region] = true; }
export function grantQuestPoint(c, id) {
  const s = ensureTree(c);
  if (s.quest.includes(id) || !DATA.questPoints.some((q) => q.id === id)) return false;
  s.quest.push(id);
  return true;
}

// Najkrótsza droga od posiadanych węzłów do celu (bez startowych), [] gdy brak
export function pathTo(c, id) {
  const have = owned(c);
  if (have.has(id) || !have.size) return [];
  const prev = new Map([...have].map((x) => [x, null])), q = [...have];
  for (let i = 0; i < q.length; i++) {
    for (const y of neighbours(q[i])) {
      if (prev.has(y) || barred(c, NODES.get(y))) continue;
      prev.set(y, q[i]); q.push(y);
      if (y === id) { const path = []; for (let x = y; x && !have.has(x); x = prev.get(x)) path.unshift(x); return path; }
    }
  }
  return [];
}

// Węzły widoczne spoza mgły: własny rejon, rejony po Próbie i otoczenie posiadanych (rośnie z wydanymi punktami)
export function visible(c) {
  const s = ensureTree(c), have = owned(c), reach = 2 + Math.floor(points(c).spent / 4);
  const seen = new Set();
  for (const n of DATA.nodes) if (n.r === c.cls || s.trials[n.r]) seen.add(n.id);
  let front = [...have];
  const done = new Set(front);
  for (let d = 0; d <= reach && front.length; d++) {
    const next = [];
    for (const x of front) { seen.add(x); for (const y of neighbours(x)) if (!done.has(y)) { done.add(y); next.push(y); } }
    front = next;
  }
  return seen;
}

// Suma premii pasywnych z zajętych węzłów (czyta ją derived() w character.js)
export function treeBonus(c) {
  const out = {};
  if (!DATA || !c.tree || c.tree.cls !== c.cls) return out;
  for (const id of c.tree.nodes || []) for (const [k, v] of Object.entries(NODES.get(id)?.stats || {})) out[k] = (out[k] || 0) + v;
  return out;
}
