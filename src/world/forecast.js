// Znawstwo pogody: zawód 'weather' rośnie od patrzenia w niebo (czas pod gołym niebem) i pozwala przewidywać pogodę.
// Prognoza jest prawdziwa: bierze typ dnia z tego samego ziarna co weather.js. Bez umiejętności zostają wskazówki od ludzi.
import { dayType } from './weather.js';
import { dateOf, sunSeason } from './calendar.js';
import { ensureChar } from './character.js';

const NEED = [2, 4, 7];                  // poziom zawodu dający stopień prognozy 1, 2, 3
export const HORIZON = [0, 1, 3, 7];     // ile dni w przód widać na danym stopniu
export const WARN = ['storm', 'blizzard', 'heat'];
export const XP_PER_HOUR = 4, XP_CHANGE = 6;

export const skillOf = (flags) => { const l = ensureChar(flags).prof.weather.lvl; return NEED.filter((n) => l >= n).length; };
export const horizonOf = (flags) => HORIZON[skillOf(flags)];

// Typy dni od jutra, tylko tyle, ile pozwala umiejętność
export const forecast = (flags, day) => Array.from({ length: horizonOf(flags) }, (_, i) => ({ day: day + i + 1, type: dayType(day + i + 1) }));

// Ostrzeżenie (tylko najwyższy stopień): najbliższa burza, śnieżyca albo upał
export const warning = (flags, day) => (skillOf(flags) >= 3 ? forecast(flags, day).find((f) => WARN.includes(f.type)) || null : null);

// Nauka: minuty gry spędzone pod niebem. Zwraca przyrost doświadczenia (całe punkty). Farmer uczy się szybciej.
let acc = 0, last = null;
export function observe(gameMin, type, farmingLvl = 1) {
  acc += gameMin / 60 * XP_PER_HOUR * (farmingLvl > 1 ? 1.5 : 1);
  if (last && type !== last) acc += XP_CHANGE;     // zauważona zmiana na niebie
  last = type;
  const n = Math.floor(acc); acc -= n;
  return n;
}

// Rozmowa o pogodzie (klucze i18n): co widać dziś, co mówi NPC o porze roku i mglista wskazówka o jutrze
const SIGN = { rain: 'wet', storm: 'wet', snow: 'snow', blizzard: 'snow', fog: 'fog', heat: 'heat', clear: 'dry', cloudy: 'dry' };
export function talkLines(npcId, order, day, type) {
  const v = 1 + ((day + (order | 0)) % 2), season = dateOf(day).season;
  return [`wx.talk.now.${type}.${v}`, `wx.talk.${npcId}.${season}`, `wx.talk.sign.${SIGN[dayType(day + 1)]}.${3 - v}`];
}
