// Dzień targowy w Hollowmere (piątek, world/calendar.js): pasiaste kramy z kupcami, większy tłum, gwar, towary tylko na targ.
// W deszczu i śniegu targ jest mniejszy, w burzy i śnieżycy prawie pusty. MARKET_ON = false wyłącza całość
// (zostaje dawne: tańsze jedzenie i większa dostawa u handlarzy).
import { dateOf } from './calendar.js';

export const MARKET_ON = true;
export const MARKET_HOURS = [8, 18];
export const CROWD_MULT = 2.2;
// Kramy w kolorowe pasy (tools/art/export_market.py): [x, y stóp, sprite, pół szerokości]. A i B wymieszane na stałe.
export const STALLS = [
  [496, 690, 'market_b_warzywa', 40], [580, 582, 'market_a_piekarz', 30], [580, 746, 'market_a_sukno', 30],
  [682, 746, 'market_a_warzywa', 30], [806, 690, 'market_b_piekarz', 40], [944, 658, 'market_b_sukno', 40],
];
// kupiec staje przy swoim kramie, od strony środka rynku (w tej samej kolejności)
export const VENDORS = [[546, 694], [620, 584], [620, 748], [652, 752], [756, 694], [892, 672]];

// 0 = nie ma targu, 0..1 = jak bardzo jest rozstawiony (pogoda)
export function marketScale(day, hour, weather) {
  if (!MARKET_ON || !dateOf(day).market || hour < MARKET_HOURS[0] || hour >= MARKET_HOURS[1]) return 0;
  if (weather.storm > 0.5 || weather.snow > 1.05) return 0.25;
  return weather.rain > 0.3 || weather.snow > 0.3 ? 0.55 : 1;
}
