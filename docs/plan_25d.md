# Vaeldor: plan przenosin na 2.5D (HD-2D)

10.12.2026 · przyjęty przez Anthony'ego · podstawa: prototyp `prototypes/25d/`

## Najważniejsza myśl

Logika gry już dziś działa na płaskiej mapie (x, y w pikselach). Ta płaszczyzna staje się
podłogą świata 3D: x mapy to oś X, y mapy to oś Z. Dlatego **wymieniamy tylko warstwę
rysowania**, a ruch, kolizje, walka, NPC, zapis gry, ekonomia i czas działają dalej bez zmian.
Stary renderer 2D działa równolegle (przełącznik `?r=2d`) tylko w trakcie przenosin. Po etapie 8
zostaje wyłącznie 2.5D. Zapisy gry pozostają zgodne, bo współrzędne się nie zmieniają.

Skala: około 14–19 sesji pracy (wątków), w 8 etapach. Każdy etap kończy się grywalną wersją.

## Co zostaje bez zmian

- Wszystkie sprite'y postaci, NPC, zwierząt, wrogów i rekwizytów (jako billboardy, jak w prototypie).
- Grafiki budynków: z nich wycinamy fasady, dachy, boki i kominy (tekstury brył).
- Dane JSON: mapy, przedmioty, wrogowie, NPC, teksty PL/EN, manifest.
- Logika w `src/world/*` i `src/entities/*` (ruch, AI, walka w liczbach, ekonomia, kalendarz).
- Kolizje i mapa zajętości z walidatorem (dalej liczone w 2D na podłodze).
- HUD, okna (ekwipunek, sklep, dziennik, kreator) i dźwięk.

## Co trzeba przebudować

| Obszar | Co się zmienia |
|---|---|
| Renderer | Nowy moduł 3D (Three.js) zamiast `engine/renderer.js`, `depth.js` i `persp.js`. Ziemia z kafelków, bryły domów, billboardy, kamera 3/4 za bohaterem. |
| Budynki | Do manifestu dochodzi opis bryły dla każdego budynku: prostokąt fasady, próbka dachu, pas boku, głębokość, spadek dachu (jak `BUILD` w prototypie). |
| Wnętrza (13 map) | Kafelki „wall” wyciągnięte w niskie ściany. Tylna ściana z obecnej grafiki. Bez dachu, kamera bliżej. Meble jako billboardy lub płaskie płyty (dywany, lady). |
| Oświetlenie | Pora dnia i pogoda sterują słońcem/księżycem, mgłą i kolorem. Latarnie, kominki i świece to światła punktowe. Okna nocą świecą z grafik `*_night`. |
| Walka i efekty | Efekty trafień, pociski i zapowiedzi ataków wrogów jako sprite'y 3D i znaczniki na ziemi. Liczby obrażeń przeliczane na pozycję na ekranie. |
| UI nad światem | Dymki, imiona i paski życia NPC przypięte do pozycji 3D przeliczanej na ekran. |
| Pogoda i otoczenie | Deszcz, liście i dym jako cząsteczki 3D. |
| Mapa lokalna/świata | Bez zmian. Można dodać podgląd z góry z kamery 3D. |
| Edytor/import map | Na razie bez zmian (JSON). Później, opcjonalnie: wysokości terenu i import z Tiled. |

## Etapy w kolejności

1. **Fundament (1 sesja). ZROBIONE 10.12.2026.** Three.js jako jeden plik w repo (`vendor/three.module.js`), bez instalacji i bez zależności od internetu. Przełącznik renderera `?r=3d` / `?r=2d`.
2. **Świat zewnętrzny (2–3). ZROBIONE 10.12.2026.** Hollowmere w 3D z prawdziwą logiką gry: ziemia, wszystkie budynki, drzewa, płoty, postacie, kamera i przezroczyste dachy nad bohaterem.
3. **Światło i pora dnia (1–2). ZROBIONE 10.12.2026.** Podpięcie `time.js` i `weather.js`: świt, dzień, wieczór, noc, mgła i deszcz.
4. **Wnętrza (3–4). ZROBIONE 10.12.2026.** Najpierw tawerna, potem pozostałe 12 map. Przejścia drzwiami z ściemnieniem jak teraz.
5. **Walka i efekty (2–3). ZROBIONE 10.12.2026.** Ciosy, umiejętności Q/R/G, pociski, telegrafy wrogów i trafienia. Test czytelności walki z rozmyciem głębi.
6. **UI nad światem (1–2). ZROBIONE 10.12.2026.** Dymki, emotki, liczby obrażeń, imiona.
7. **Wydajność i ustawienia (1–2). ZROBIONE 10.12.2026 (Windows nietestowany).** Jakość niska/średnia/wysoka, test na Macu i Windowsie.
8. **Przełączenie (1). ZROBIONE 10.12.2026: 2.5D jedyne, kod 2D i prototyp usunięte.** Renderer 3D jako domyślny, a stary kod 2D usuwamy dopiero po Twojej akceptacji.

## Wydajność w przeglądarce

- Render w 1/3 rozdzielczości to ok. 9 razy mniej pikseli, więc jest tani nawet na słabszym laptopie.
- Światła punktowe są najdroższe: włączamy najwyżej 8 najbliższych kamery, resztę wygaszamy.
- Cienie liczy jedno słońce z mapą 2048 px, która podąża za bohaterem. Na niskiej jakości: 1024 px albo bez cieni.
- Statyczne bryły i rekwizyty scalamy w większe paczki (mniej wywołań rysowania).
- Cel: stałe 60 kl./s przy jakości średniej na zintegrowanej grafice.

## Ryzyka

- **Boki i tyły budynków** są dziś składane z pasów fasady. Z bliska mogą się powtarzać, więc niektóre budynki będą potrzebować dorysowanych boków.
- **Obrót kamery a sprite'y w 4 kierunkach.** Przy dużym obrocie postacie wyglądają płasko. Proponuję ograniczyć obrót do ±35°, z powrotem do kąta domyślnego.
- **Czytelność walki.** Rozmycie głębi i poświata nie mogą zasłaniać telegrafów wrogów, dlatego w walce efekty będą słabsze.
- **Pakiet głębi 2D** z równoległego wątku (`persp.js`, `depth.js`) przestanie być potrzebny po przełączeniu.
- **Większy kod.** Dochodzi nowa biblioteka, a dwa renderery przez kilka etapów to podwójne utrzymanie.

## Decyzje (10.12.2026)

1. Kolejność etapów jak wyżej, start od etapu 1.
2. Obrót kamery ograniczony do ±35° od kąta domyślnego.
3. Po przenosinach tylko 2.5D: renderer 2D usuwamy w etapie 8.
