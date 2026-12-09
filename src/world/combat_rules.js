// Zasady walki z data/combat.json: dwa tryby (A zwinna, B ciężka), umiejętności, postawy broni.
// Wybór trybu: ?walka=A|B, F8 w grze albo menu pauzy; zapamiętany w localStorage. Reszta kodu pyta tylko M().
// Architektura pod przyszłość: postawa (stance) i żywioł (elem) pochodzą z przedmiotu (items.json: stance, elem);
// bez pola postawa wynika z rodzaju broni (kindStance). Umiejętność = bazowe dane + modyfikatory broni (weaponMods).
const KEY = 'vaeldor.combatMode';
let CFG = null, mode = 'A';

export async function loadCombat() {
  CFG = await fetch('data/combat.json').then((r) => r.json());
  const q = new URLSearchParams(location.search).get('walka');
  const saved = localStorage.getItem(KEY);
  mode = [q, saved, CFG.default].map((v) => (v || '').toUpperCase()).find((v) => CFG.modes[v]) || 'A';
  if (q && CFG.modes[q.toUpperCase()]) localStorage.setItem(KEY, mode);
  return CFG;
}
export const M = () => CFG.modes[mode];
export const modeId = () => mode;
export function toggleMode() { mode = mode === 'A' ? 'B' : 'A'; localStorage.setItem(KEY, mode); return mode; }
export const skills = () => CFG.skills;

// Postawa broni: z przedmiotu albo z rodzaju zamachu
export function stanceOf(kind, item) {
  const id = (item && item.stance) || CFG.kindStance[kind] || 'default';
  return CFG.stances[id] || CFG.stances.default;
}
// Umiejętność z modyfikatorami broni (mnożniki dla dmg/cd/cost/poise, dodatki dla reach/radius)
export function skillFor(id, kind) {
  const b = CFG.skills[id], m = (CFG.weaponMods[kind] || {})[id] || {}, o = { ...b, id };
  for (const k of ['dmg', 'cd', 'cost', 'poise', 'stun']) if (b[k] !== undefined && m[k] !== undefined) o[k] = b[k] * m[k];
  for (const k of ['reach', 'radius']) if (b[k] !== undefined && m[k] !== undefined) o[k] = b[k] + m[k];
  o.cost = Math.round(o.cost * M().skillCost);
  o.cd = o.cd * M().skillCd;
  return o;
}

// Włócznia (data/combat.json: spear) i tryb rzutu: 'javelin' (oszczepy w plecaku) albo 'spear' (rzut własną włócznią). ?rzut=1|2, zapamiętane.
export const spearCfg = () => CFG.spear;
export function throwMode() {
  const q = new URLSearchParams(location.search).get('rzut');
  if (q === '1' || q === '2') localStorage.setItem('vaeldor.throwMode', q);
  return (localStorage.getItem('vaeldor.throwMode') || '2') === '2' ? 'spear' : 'javelin';
}
