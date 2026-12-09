// Liczby w interfejsie: zaokrąglenie do 1 miejsca, bez zbędnego ",0", przecinek dziesiętny w polskim (kropka w angielskim).
import { language } from './i18n.js';
export function num(v, dec = 1) {
  if (v === null || v === undefined || v === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  const k = Math.pow(10, dec);
  const r = Math.round(n * k) / k;
  const s = String(Object.is(r, -0) ? 0 : r);
  return language() === 'pl' ? s.replace('.', ',') : s;
}
export const signed = (v, dec = 1) => (v > 0 ? '+' : '') + num(v, dec);
