// Kalendarz Vaeldoru (docs/pogoda_kalendarz.md): dzień gry -> data, dzień tygodnia, pora roku, święta, targi, Cienka Zasłona.
// 12 miesięcy po 30 dni (0 = Stycznik), tydzień 7 dni (0 = poniedziałek), rok liczony od Nocy Dwóch Koron (start: 301).
// Data wynika wyłącznie z numeru dnia gry (time.day w zapisie), więc kalendarz nie ma własnego stanu.
// Dzień 1 gry to 8 Wrześnika (jesień). Nazwy w data/i18n (cal.month.*, cal.monthg.* = dopełniacz, cal.wd.*).

export const WEEK = 7, MONTH = 30, YEAR = 360;
export const DAY_REAL_MINUTES = 24;   // do strojenia: ile trwa pełna doba gry
export const AWAY_MAX_DAYS = 7;       // limit nadrabiania po wczytaniu
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const START = 8 * MONTH + 7;
const START_YEAR = 301;
export const MARKET_WEEKDAY = 4;   // piątek

export const seasonOfMonth = (m) => SEASONS[Math.floor(((m + 10) % 12) / 3)];   // wiosna od Marcowca, zima od Grudzenia

// Dzień Cienkiej Zasłony: raz na porę roku, stały dla danej pory i roku (na razie sama flaga, bez efektów)
function veilOn(n) {
  const s = Math.floor((n + MONTH) / (3 * MONTH));   // numer pory roku od początku liczenia (zima zaczyna się w Grudzeniu)
  const h = Math.imul((s + 1) ^ 0x5bd1, 2654435761) >>> 16;
  return n === s * 3 * MONTH - MONTH + 10 + (h % 70);
}

// Położenie w roku dla długości dnia: 1 = środek lata, -1 = środek zimy, 0 = równonoc
export const sunSeason = (day) => Math.cos(((START + Math.max(1, day) - 1) % YEAR - 195) / YEAR * 2 * Math.PI);

// Ile całych dni gry minęło od zapisu (czas nieobecności), z limitem
export function awayDays(savedAt, now = Date.now()) {
  const ms = now - Date.parse(savedAt);
  if (!(ms > 0)) return 0;
  return Math.min(AWAY_MAX_DAYS, Math.floor(ms / (DAY_REAL_MINUTES * 60000)));
}

// Święta: [miesiąc 0-11, dzień 1-30, klucz]
export const HOLIDAYS = [
  [2, 1, 'thaw'],          // Święto Odwilży, pierwszy dzień wiosny
  [3, 14, 'blossom'],      // Dzień Pierwszych Kwiatów
  [4, 12, 'archery'],      // Turniej Łuczników (world/festival.js, contest.js)
  [5, 21, 'midsummer'],    // Środek Lata
  [6, 14, 'smiths'],       // Jarmark Kowali (world/festival.js)
  [7, 10, 'farmfair'],     // Targ Farmerów (world/festival.js, fairs.js)
  [8, 21, 'harvest'],      // Dożynki
  [9, 15, 'lanterns'],     // Noc Latarni (world/festival.js)
  [10, 8, 'hunt'],         // Dzień Łowców (world/festival.js, fairs.js)
  [11, 1, 'crowns'],
  [11, 16, 'solstice'],    // Przesilenie (world/festival.js)       // Noc Dwóch Koron (pamiątka rozpadu kontynentu), pierwsza noc zimy
];

export function dateOf(day) {
  const n = START + Math.max(1, day) - 1;
  const month = Math.floor((n % YEAR) / MONTH);
  const dom = (n % MONTH) + 1;
  const hol = HOLIDAYS.find((h) => h[0] === month && h[1] === dom);
  return {
    year: START_YEAR + Math.floor(n / YEAR),
    month, dom,
    weekday: n % WEEK,
    season: seasonOfMonth(month),
    veil: veilOn(n),
    holiday: hol ? hol[2] : null,
    market: n % WEEK === MARKET_WEEKDAY,
  };
}

// Pomocnicze dla okna kalendarza: numer miesiąca od początku liczenia (0 = pierwszy miesiąc roku 300) i powrót do dnia gry.
export const monthIdxOf = (day) => Math.floor((START + Math.max(1, day) - 1) / MONTH);
export const dayFrom = (monthIdx, dom) => monthIdx * MONTH + dom - START;   // dom 1-30; wynik < 1 = przed początkiem gry
// Najbliższy dzień (od `day` włącznie) spełniający warunek, do roku w przód; null jeśli brak
export function nextDay(day, pred) {
  for (let d = day; d < day + YEAR; d++) if (pred(dateOf(d))) return d;
  return null;
}
