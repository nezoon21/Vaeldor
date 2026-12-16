# Pogoda i kalendarz (etap „Budowa”)

Kopia zatwierdzonych decyzji, spisana 14.12.2026 ze skrótu w zleceniu (pełny dokument jest w plikach projektu).

## Krok 1: rdzeń kalendarza (zrobiony 14.12.2026)
- 12 miesięcy po 30 dni, tydzień 7 dni, rok 301 od Nocy Dwóch Koron, 4 pory roku po 3 miesiące.
- Nazwy miesięcy lekko ustarzone, od razu rozpoznawalne; dni tygodnia zwykłe (PL i EN w data/i18n).
- Dzień gry ok. 24 min realnie (stała `DAY_REAL_MINUTES`), istniejący zegar dnia i nocy zostaje, podpięty pod kalendarz.
- Dzień Cienkiej Zasłony raz na porę roku (na razie tylko flaga `dateOf(day).veil`, bez efektów).
- Data i pora roku w HUD przy zegarze, w dotychczasowym stylu.
- Kalendarz w zapisie; po wczytaniu nadrabianie czasu nieobecności z limitem.

## Krok 5 (wdrożony 14.12.2026)
- Zawód `weather` („Znawstwo pogody”, nazwa robocza): rośnie od czasu pod gołym niebem (4 pkt na godzinę gry, farmer szybciej) i zmian pogody. Poziom 2 → prognoza na jutro, 4 → 3 dni, 7 → 7 dni i ostrzeżenia o burzy, śnieżycy, upale (src/world/forecast.js).
- Bez znawstwa: temat „Co z pogodą?” (Odo, Pell, leśnik, Sera) i kartka na tablicy w tawernie.
- Pomysł na później, niezbudowany: Wróż pogody, płatne pewne prognozy. Hak: `dayType(dzień)` z weather.js daje dowolny dzień bez względu na umiejętność.
