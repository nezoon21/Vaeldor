// Kalendarz Vaeldoru: dzień gry -> data, dzień tygodnia, pora roku, święta i targi.
// ZAŁOŻENIE: dokument świata nie podaje kalendarza. Przyjąłem rok 336 dni (12 miesięcy po 28 dni = 4 tygodnie po 7 dni),
// 4 pory roku po 3 miesiące, rok liczony od Nocy Dwóch Koron (300 lat temu, więc gra startuje w roku 301).
// Dzień 1 gry to 8 Żniwiarza (początek jesieni), środa-czwartek tygodnia. Nazwy w data/i18n (klucze cal.*).

export const WEEK = 7, MONTH = 28, YEAR = 336;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const START = 6 * MONTH + 7;       // dzień 1 = 8. dzień 7. miesiąca (Żniwiarz, jesień)
const START_YEAR = 301;
export const MARKET_WEEKDAY = 4;   // „Targowy”

// Święta: [miesiąc 0-11, dzień 1-28, klucz]
export const HOLIDAYS = [
  [0, 1, 'thaw'],          // Święto Odwilży
  [2, 14, 'blossom'],      // Dzień Pierwszych Kwiatów
  [4, 14, 'midsummer'],    // Środek Lata
  [6, 21, 'harvest'],      // Dożynki
  [9, 1, 'crowns'],        // Noc Dwóch Koron (pamiątka rozpadu kontynentu), pierwsza noc zimy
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
    season: SEASONS[Math.floor(month / 3)],
    holiday: hol ? hol[2] : null,
    market: n % WEEK === MARKET_WEEKDAY,
  };
}

// Pomocnicze dla okna kalendarza: numer miesiąca od początku liczenia (0 = pierwszy miesiąc roku 300) i powrót do dnia gry.
export const monthIdxOf = (day) => Math.floor((START + Math.max(1, day) - 1) / MONTH);
export const dayFrom = (monthIdx, dom) => monthIdx * MONTH + dom - START;   // dom 1-28; wynik < 1 = przed początkiem gry
// Najbliższy dzień (od `day` włącznie) spełniający warunek, do roku w przód; null jeśli brak
export function nextDay(day, pred) {
  for (let d = day; d < day + YEAR; d++) if (pred(dateOf(d))) return d;
  return null;
}
