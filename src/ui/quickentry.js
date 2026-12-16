// Jak pokazać wpis szybkiego plecaka: ikona, nazwa, opis. Wspólne dla koła, paska i edytora.
import { t } from '../core/i18n.js';
import { icon } from './icons.js';
import { richIcon } from './quickicons.js';

let elemNow = () => null;                                  // żywioł broni (ikona umiejętności żywiołu), ustawia main.js
export const setElemSource = (fn) => { elemNow = fn; };

// Obrazek wpisu (z pamięci podręcznej, tylko do drawImage). Kamienie wspomagające mają własną grafikę z icons.js.
export function entryArt(items, e) {
  const name = e.k === 'stance' ? 'stance' : e.k === 'skill' && e.id === 'elem' ? `elem_${elemNow() || 'fire'}` : e.id;
  return richIcon(name) || icon(e.id, 3);
}
export function entryIcon(items, e) {                      // kopia do wstawienia na stronę
  const src = entryArt(items, e), c = document.createElement('canvas');
  c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0);
  c.classList.add('qk-ico');
  return c;
}
export function entryName(e, wtype, poses) {
  if (e.k === 'skill') return t(`skill.${e.id}`).split(' (')[0];
  if (e.k === 'stance') return e.id === 'base' ? t(`stance.base.${(poses && poses[wtype]) || 'guard'}`) : t(`stance.${e.id}`);
  return t(`item.${e.id}`);
}
export function entryDesc(items, e) {
  if (e.k === 'skill') { const s = t(`skill.${e.id}`), i = s.indexOf(': '); return i > 0 ? s.slice(i + 2) : ''; }
  if (e.k === 'stance') return t('quick.d.stance');
  if (e.k === 'gem') return t(items[e.id].gem.support ? 'quick.d.aura' : 'quick.d.gem');
  const u = items[e.id].use;
  return u ? Object.entries(u).map(([k, v]) => `+${v} ${t(`quick.stat.${k}`)}`).join(' · ') : t('quick.d.throw');
}
