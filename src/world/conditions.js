// Wpływ pogody i pory roku na świat: chowanie się ludzi, widoczność oraz warunki pojawiania się
// (dane {weather, notWeather, season}), z których mogą korzystać zwierzęta, surowce i przyszłe spotkania.
import { dateOf } from './calendar.js';

// 0 = normalnie, 1 = deszcz (kto może, pod dach), 2 = burza albo śnieżyca (prawie wszyscy w domach).
// prev daje histerezę: z deszczu wraca się dopiero, gdy prawie przestanie.
export function shelterLevel(w, prev = 0) {
  if (w.storm > 0.5 || w.snow > 1.05) return 2;
  return w.rain > (prev ? 0.15 : 0.3) ? 1 : 0;
}

// Mnożnik zasięgu wzroku (wrogowie, świadkowie) we mgle i śnieżycy
export const visibility = (w) => 1 - Math.min(0.45, w.fog * 0.35 + Math.max(0, w.snow - 1) * 0.3);

// Czy coś może się teraz pojawić. rule: { weather?: [typy], notWeather?: [typy], season?: [pory] }
export function isWeatherOk(rule, { type, season }) {
  if (!rule) return true;
  if (rule.weather && !rule.weather.includes(type)) return false;
  if (rule.notWeather && rule.notWeather.includes(type)) return false;
  return !rule.season || rule.season.includes(season);
}

// HAK: szansa rzadkiego spotkania; w Dzień Cienkiej Zasłony trzy razy większa. Nic jeszcze z tego nie korzysta.
export const rareChance = (base, day) => Math.min(1, base * (dateOf(day).veil ? 3 : 1));

// HAK: tempo wzrostu upraw wg pory roku (farma nie ma jeszcze sadzenia, więc nic nie niszczy)
export const CROP_GROWTH = { spring: 1.1, summer: 1.25, autumn: 0.9, winter: 0.4 };
