# Vaeldor: stan prac (zapis do wznowienia)

Ostatnia aktualizacja: 10.12.2026 (kreator postaci 2: płeć, budowa, postawy z bronią, twarz, strój) (kreator postaci) (walka 2: rytm, wrogowie z charakterem, umiejętności)

## Zrobione

- Sieć Zasłony, drzewko umiejętności (16.12.2026, gałąź claude/project-thread-u4szuf, bez pusha). P albo przycisk na karcie (C).
  Dokument: docs/drzewka_umiejetnosci.md (szkic SVG nie dotarł). Dane: data/skilltree.json z tools/skilltree_gen.py (362 węzły, nie edytować ręcznie).
  Logika src/world/skilltree.js, okno src/ui/skilltree.js, stan flags.char.tree. Działają pasywy (małe węzły, w derived()).
  NIE działają: efekty skilli/modyfikatorów/kluczowych, questy Prób u mistrzów, rangi broni (flags.char.weaponRank), Mikstura Zapomnienia.
  Tymczasowe: specjalizacje Łowcy Tropiciel/Pogromca Bestii, 12 źródeł punktów z questów (3 podpięte pod czyny), próg INT/SIŁ… 25, Opiekun = CHA.
  MAX_LEVEL=100 (decyzja Anthony’ego 16.12); krzywa PD bez zmian (do 30 poz. ok. 206 tys. PD, źródła dają po 5-25) — do zbalansowania.
  Podgląd w konsoli: vaeldorTree.trial('mage'), .quest('q4'), .reset().
  Rozbudowa (16.12, prośba Anthony'ego, wzór PoE2 i Solo Leveling, nazwy własne): 404 węzły; 35 Znaczących (działają, np. +10% obrażeń),
  28 Wielkich umiejętności (poz. 15 i 30) i 14 Tytułów (poz. 45, koszt 3, tytuł na karcie postaci). Mag: Wskrzeszenie Poległych -> Legion
  Zgasłych -> Pan Umarłych. Efekty umiejętności w walce NIE działają jeszcze — następny krok do uzgodnienia.
  Wygląd v3 (16.12): ikony 24x24 ui/treeicons.js (silnik z quickicons), własna czcionka pikselowa ui/pixelfont.js, gwiezdne tło, ramy
  i animacja odblokowania ui/treefx.js (ograniczony ruch ją wyłącza). Czeka na ocenę. Zrobiony jeden wariant.
  Wygląd przyjęty przez Anthony'ego (16.12, „genialna robota”); dodane: segment klasy pod kursorem unosi się i dopiero wtedy ma nazwę.
  Układ napisów przyjęty (17.12): mapa na całą szerokość, nazwa segmentu tylko na tabliczce nad mapą (wersję z łukiem i kolumnę z opisem
  klasy usunięto), na mapie tylko nazwa wskazanego węzła; opis węzła wyskakuje po przeciwnej stronie.
  Animacja odblokowania (ui/unlockfx.js): zwykły węzeł krótki (przyjęty). Tytuł/wielka umiejętność — 3 warianty (Wybuch run, Cień, Gwiazdy)
  i 3 zestawy dźwięków (ui/unlocksounds.js: Głębia — przyjęta jako kierunek, Katedra, Burza). Uwaga właściciela 17.12: nie „arcade” —
  kinowo, miękkie warstwy, pogłos. Cień i Gwiazdy przerobione w tym duchu. W drzewku tymczasowy przełącznik i klawisz R (pokaz bez punktów).
  Po wyborze usunąć przełącznik (#tree-test, demo/pref/testBar) i niewybrane warianty.
  Debug pogody przeniesiony z P na F4. Test: tools/test/skilltree_test.py (WebKit, OK), zrzut docs/drzewka_okno.png.

- Woda i mosty (15.12.2026): src/r3d/bridges.js. Woda: pętla 16 klatek (assets/water_strip.png z zatwierdzonego GIF-a, 10 kl/s) na meshu nad kaflami w/b strumienia, brzegi z odsadzeniem 3 px. Mosty z brył jak koło wodne: C2 kamienny niski łuk z kutą balustradą i lampionami na istniejącej drodze wschodniej (rzędy 37-38), C1 drewniany wysoki łuk z lampionami na NOWYM szlaku północnym (rzędy 8-9, od drogi głównej x=41 do krawędzi mapy; tools/bridges_layout.py, usunięto 33 drzewa/dekoracje z pasa). Pokład jest przechodni; bohater i NPC wchodzą po łuku (deckLift w player.js drawPos i npc.js sortables), lampiony świecą nocą (emissive + słabe światło w worldLights). ?stary=1 wyłącza mosty (porównania). Test: tools/test/bridges_test.py (WebKit, ±35°, przejście przez oba mosty, bez błędów); zrzuty docs/mosty/, porównanie mosty_przed_po.png, mapa z góry odświeżona (w ścianach: 0). Uwaga: nocą po 21 brama wschodnia jest zamknięta, więc test przejścia nocą na wschodzie nie przechodzi (to zamierzone). Nie zrobione: rozpryski wody pod mostem i kamienie z koncepcji, odbicia lampionów w wodzie.
- Szybki plecak pod Tab (14.12.2026, logika i grafika B gotowe): koło 6–12 miejsc, świat na 20% czasu. Mysz lub WASD; 1–6 i Q/R/G przypisują z koła. Wpisy:
  zużywalne, skille, kamienie (cooldown 4 s, wspomagający z poziomem wyjmiesz tylko u kowala), postawy. Pasek ma 6 slotów.
  Układanie: ekwipunek -> przycisk „Tab Szybki plecak” (przeciągnij/klik, prawy klik czyści). Klawisz w opcjach (kb.quick).
  Kod: world/quickbag.js, ui/quickwheel.js, ui/quickedit.js, ui/quickentry.js; test tools/test/quickbag_test.py (WebKit, OK).
  Koncepcje grafiki: docs/szybki_plecak_A_B.png (A pas z sakwami, B astrolabium z łukami kategorii), tools/art/quickwheel_concepts.py.
  WYBRANE B „Astrolabium” (14.12) i wdrożone: src/ui/astrolabe.js (rysunek), ui/quickicons.js (nowe ikony 24x24), ui/quickwheel.js
  (animacje; prefers-reduced-motion je wyłącza). Koło zawsze ma 12 pól: otwarte ułożone kategoriami pod łukami, reszta to migawki.
  Te same ikony ma edytor w ekwipunku i dolny pasek (sloty 1-6, Q/R/G/B/H): ui/quickentry.js, ui/skillbar.js. Czeka na ocenę właściciela w grze (Safari).
  POPRAWKA UŻYCIA (14.12, po uwagach): PRZYTRZYMANIE Tab (230 ms, czas z samych zdarzeń klawiatury) = koło, krótkie kliknięcie =
  zwykły ekwipunek (drugie zamyka); trybu „koło zostaje otwarte” już nie ma. Puszczenie używa podświetlonego; środek tarczy
  lub Esc anuluje; po przypisaniu puszczenie nic nie zużywa. Pod tarczą pola 1–6 i Q R G (klawisz albo przeciągnięcie).
  Start koła: Q/R/G, chleb, to co pod ręką, postawa (flags.quick.v=2 dopełnia tylko puste miejsca w starych zapisach).
  PROPOZYCJA: +1 miejsce za każde 2 czyny i za każdy zawód od poziomu 3 (plecaka z rzemiosła brak). Nie zrobione: gamepad, opis
  docs/szybki_plecak.md nie jest zapisany w repo.
- Chowanie broni i przebindowanie klawiszy (14.12.2026, wątek „Dodaj chowanie broni i własne klawisze”): klawisz Y (domyślnie) chowa/wyjmuje broń,
  schowana wisi na plecach (duże miecze, włócznia, topór) albo przy pasie (reszta), animacja 0,4 s z łukiem ręki (entities/player.js, hold.at w gfx/combat_fx.js);
  cios lub umiejętność przy schowanej broni najpierw ją wyjmuje; stan w flags.sheathed. Przebindowanie: core/keybinds.js (localStorage 'vaeldor.keys'),
  Input tłumaczy klawisz fizyczny na kod domyślny akcji, więc reszta gry się nie zmieniła; ekran: Esc, Ustawienia, Przypisanie klawiszy (ui/pause.js),
  zamiana przy konflikcie, „Przywróć domyślne”. I zamyka też okno ekwipunku. TODO: domyślny układ czeka na wybór Anthony'ego (karta A klasyk / B akcja
  z szybkim plecakiem), H i B były zajęte (żywioł, rzut), więc schowanie = Y.
  Test w WebKit 14.12.2026 (bez błędów konsoli): poprawiona podwójna broń po schowaniu (małą broń nosi sam sprite z gfx/gear.js, więc nie
  dorysowujemy drugiej; cut.cv.bare = ciało bez broni na czas animacji), wielki miecz wyjmowany przez ramię zamiast w poprzek twarzy,
  lista klawiszy przewija się w ramce, WASD/strzałki/Enter/Shift/1-5/F3-F10 zarezerwowane. Zrzuty: docs/chowanie_przed_po.png, docs/chowanie_broni.png,
  docs/przypisanie_klawiszy.png.
  Wyjęta broń bez postawy z kreatora jest trzymana w dłoni w staniu, chodzie i biegu (decyzja Anthony'ego 14.12; player.js handPose/handAngle,
  docs/bron_w_dloni_przed_po.png); łuk, kostur i totem zostają na ciele (brak własnego rysunku w dłoni). Z postawą z kreatora bieg dalej bez broni w ręce.
  Otwarte: Życzenie Anthony'ego 14.12: główny ekwipunek + osobny mały, szybki (sloty 1-6, skille, dodatki do broni, w walce); niezrobione, przed budową 2 koncepcje.


- Kamera myszą domyślna (12.12.2026, wybór Anthony'ego: A). Obrót 360° na zewnątrz, ±35° w środku; przy
  przeszkodzie kamera unosi się wyżej. ?kam=b szkic zza pleców, ?kam=0 dawna. Kompas = kierunek patrzenia.
  Wchodzenie do domów: wszystkie sceny budowane na ekranie wczytywania i trzymane w pamięci
  (renderer.prebuild), pierwsza klatka mapy 0–9 ms zamiast do 640 ms; start dłuższy o ok. 1 s.

- Prototypy kamery (12.12.2026, do wyboru przez Anthony'ego): `?kam=a` widok 3/4 z obrotem myszą o 360°,
  `?kam=b` zza pleców. src/r3d/camtest.js; bez parametru nic się nie zmienia. Braki prototypu: we
  wnętrzach zwykła kamera, na zewnątrz brak liczb obrażeń i pasków wrogów, kompas się nie obraca.

- Strażnica przeniesiona (12.12.2026) do lasku w płd.-wsch. części wsi (guardhouse 740,548, ścieżka od
  traktu południowego). Zmiana warty: nowi wychodzą z jej drzwi, starzy wchodzą (gates.js changeWatch,
  roadPath). Wnętrze bez zmian.

- Układ wsi (12.12.2026): `python3 tools/mapa_z_gory.py` -> docs/mapa_z_gory.png, odświeżać po każdej
  zmianie mapy. Szkice bardziej realistycznego układu: docs/uklad_A_B.png (A rynek, B strumień),
  czekają na wybór Anthony'ego.

- Porządek na mapie (12.12.2026): latarnik chodzi drogami i zapala tylko pochodnie przy bramach (szedł
  na przełaj przez domy i mury), warta przy bramach E/W odsunięta od domu, poprawione trasy tłumu i Pella,
  leśnik, dąb, brzoza i dwie latarnie. Widok z góry: mapa_z_gory.png. Kamera „za róg” domyślnie
  wyłączona (F2 włącza): Anthony'emu się średnio podoba.

- Farma za południowym murem (12.12.2026, decyzja Anthony'ego): mapa Hollowmere 62×66, farma +240 px,
  pas lasu/traktu +288 px (tools/move_farm_south.py, uruchomiony raz). Testy gry w WebKit (Safari).

- Poprawki (12.12.2026): wskaźnik ulta widać tylko w walce lub z ładunkiem, po 8 s spokoju Furia opada
  o 5/s (gfx/ult.js: calm, decay, show). Kamera „za róg” (renderer3d.js updateDyn): obrót do 24° tylko przy bocznej
  ścianie budynku, zależny od miejsca (skręt w stronę marszu odrzucony: zawroty głowy), F2 wyłącza.
  Cisza między motywami muzyki krótsza (dzień 14–26 s, noc 24–40 s), a gdy zaczyna padać, najwyżej 4 s.
  Płoty (fence_h/v) to słupki i żerdzie 3D zamiast billboardów. Mapa Okolica: grządki, strach na wróble,
  kurnik/chlew/obora. Do sprawdzenia: południowy mur Hollowmere (y≈636) przecina zagrody farmy.

- Poprawka postaci (10.12.2026): w lewo bohater patrzył w prawo w postawie z bronią i w ataku, a klatki
  ataku/postawy były ucinane. Przyczyna: src/gfx/gear.js przerysowywał klatki po założeniu sprzętu
  rozmiarem chodu (24 px) i dokładał odbicie do odbicia zostawionego w kontekście z assets.js
  (lewo = prawo). Teraz rozmiar z płótna klatki i przekształcenie od zera. Sprawdzone liczbowo
  wszystkie kierunki (chód, postawa, atak) i ruch WASD przy kamerze 0 / +0,5 / -0,5.


- Przenosiny na 2.5D, etapy 6–8 (10.12.2026):
  - 6: dymki (src/ui/bubbles.js), podpowiedź „E” i znacznik stanu bohatera (main.js) liczą pozycję przez
    renderer.toScreen(x, y, wysokość) z kamery 3D; w 2D dalej stary wzór. Zrzut: docs/zrzuty_25d/etap6_dymki.jpg.
  - 7: jakość grafiki niska/średnia/wysoka (rozdzielczość 3D, cienie 1024/2048, 4/8/12 świateł, efekty HD-2D):
    ?jakosc=..., F8 przełącza i zapamiętuje, bez wyboru gra sama schodzi o poziom przy < 38 kl./s.
    Na Macu (podgląd) wysoka = 60 kl./s. Windows: nie testowane.
  - 8: 2.5D jest JEDYNYM rendererem. Po commicie stanu (14c5ad6) usunięte: src/engine/renderer.js,
    src/engine/depth.js (pakiet głębi 2D, ?glebia), src/core/persp.js (?persp, rozciąganie ścian
    w assets.js) i prototypes/25d/. ?r=2d już nie działa. DYN_SHADOW przeniesione do world/map.js.


- Przenosiny na 2.5D, etap 5 (10.12.2026): efekty świata z gry (scene.effects: liczby obrażeń, paski
  życia wrogów, iskry trafień, ikony stanów, świetliki, życie tawerny) rysowane na warstwie #game przez
  przekształcenie afiniczne podłogi 3D na ekran wokół bohatera; znaczniki ataków i ślady są na warstwie
  ziemi (etap 2). Dym 2D (wfx.drawSmoke) wyłączany w trybie 3D, bo dym jest w 3D. Kamera 3D patrzy
  na bohatera (vaeldor.player), nie na środek kamery 2D przyciętej do brzegu mapy; drżenie ekranu
  z fx.shakeOffset. Sprawdzone: walka z wilkiem i bandytą na trakcie. Zrzut: docs/zrzuty_25d/etap5_walka.jpg.
  Uwaga: przy teście przeglądarka trzymała stary herocard.js z wątku HUD (błąd importu do odświeżenia Cmd+Shift+R).


- Przenosiny na 2.5D, etap 4 (10.12.2026): wnętrza. Kafelki „wall” to bryły muru (3 kafelki wysokości,
  mur od strony kamery niski 0,45 jak przekrój makiety), tekstura z kafelka ściany, ciemne zwieńczenia.
  Tylna ściana (sprite kind 'wall') stoi pionowo przed murem. Dywany i wycieraczki (flat) leżą na
  podłodze. Meble przy tylnej ścianie i długie (lada, łóżka, szer. ≥ 64 px) stoją frontem do sali,
  reszta obraca się do kamery. Tło wnętrz czarne, światła kominków/świec z mapy (8 najbliższych).
  Sprawdzone: tawerna, wyjście na zewnątrz, wejście do kuźni. Zrzut: docs/zrzuty_25d/etap4_wnetrza.jpg.
  Znane: smugi światła z okien (afx.glow) to jeszcze warstwa 2D, więc leżą w przybliżeniu.


- Przenosiny na 2.5D, etap 3 (10.12.2026): pory dnia jako klatki kluczowe (SKY w src/r3d/renderer3d.js:
  noc, świt, ranek, południe, złota godzina, zachód, niebieska godzina), słońce wędruje wschód → południe
  → zachód, nocą księżyc. Pogoda z vaeldor.weather: chmury/deszcz przygaszają słońce i cienie i
  szarzeją kolory, mgła i deszcz zagęszczają mgłę, mokra ziemia ciemnieje, śnieg ją rozjaśnia,
  deszcz i śnieg z gry rysują się na warstwie ekranowej. Wiatr kołysze drzewami i krzakami.
  Zrzut: docs/zrzuty_25d/etap3_pory_dnia.jpg. Następny: etap 4 (wnętrza).


- Przenosiny na 2.5D, etap 2 (10.12.2026): ziemia 3D składana z kafelków (bez cieni namalowanych
  w 2D, cienie rzuca słońce), trawa/kwiaty/grzyby jako małe billboardy, dym z kominów 3D, efekty
  podłoża gry (scene.underlay: cienie stóp, kurz, kałuże, znaczniki) jako warstwa na ziemi wokół
  kamery, ruch WASD względem obróconej kamery (Player.camYaw w entities/player.js), przezroczyste
  dachy/płoty także tuż przed bohaterem, latarnie świecą własnym światłem. Zrzut: docs/zrzuty_25d/etap2_obrot_noc.jpg.
  Dalej (etap 3+): pora dnia i pogoda w pełni, wnętrza, walka i efekty, dymki/podpowiedzi nad postaciami.


- Przenosiny na 2.5D, etap 1 (10.12.2026), plan: docs/plan_25d.md (decyzje: obrót kamery ±35°,
  po przenosinach tylko 2.5D). Three.js 0.170 lokalnie w vendor/three.module.js (src/r3d/three.js).
  Renderer 3D: src/r3d/renderer3d.js, ten sam interfejs co engine/renderer.js; bryły budynków:
  data/buildings3d.json. Włączanie: index.html?r=3d (bez parametru gra rysuje się jak dotąd).
  Działa: świat zewnętrzny, bohater/NPC/obiekty jako billboardy, pora dnia, latarnie (8 najbliższych),
  przezroczyste bryły nad bohaterem, efekty ekranowe na warstwie #game. Obrót kamery: , i . (/ = powrót).
  Jeszcze nie: underlay/effects (efekty ziemi i walki), wnętrza z bryłami, dym, sterowanie względem
  obróconej kamery, pozycje dymków. Zrzut: docs/zrzuty_25d/etap1_gra_dzien_noc.jpg.


- Prototyp 2.5D / HD-2D (10.12.2026), OSOBNO od gry: prototypes/25d/ (index.html + main.js, Three.js
  0.170 z CDN, nic nie instalowane, kod gry nietknięty). Uruchom: serwer w folderze gry, potem
  /prototypes/25d/index.html. Prawdziwe 3D: ziemia z kafelków mapy hollowmere, budynki jako bryły
  (fasada wycięta ze sprite'a, boki i szczyty z pasa ściany, dach dwuspadowy z próbki dachówki,
  komin, okap, gąsior), okna świecą z wersji *_night. Postacie i rekwizyty = billboardy ze
  sprite'ów gry (lekko odchylone). Słońce z cieniami, latarnie jako światła punktowe z migotaniem,
  dym z kominów, mgła. Render w 1/3 rozdzielczości + powiększenie bez wygładzania, potem
  głębia ostrości, poświata, winieta. Dachy zasłaniające bohatera przezroczystnieją.
  Klawisze: WASD, Shift, Q/E obrót, kółko zoom, N noc, P efekty, 1/2/3 piksel. Zrzuty: prototypes/25d/zrzuty/.
  Do decyzji Anthony'ego: czy iść w tę stronę. Znane braki: brak wnętrz, NPC stoją, tawerna bez
  szczytu frontowego, dachy budynków z przodu bywają duże w kadrze.

- Etap „Hollowmere”: grafika z tools/art w grze, bohater 24x40 (tools/art/hero.py), mapa
  data/maps/hollowmere.json, teksty data/i18n/pl.json i en.json, noc wariant C, walidator.
- Wnętrze tawerny, krok 1: grafika w tools/art/interior.py (podłoga, mury, tylna ściana z oknami,
  półkami, tablicą ogłoszeń i kinkietami, kominek z ogniem w 3 klatkach, lada, stoły ze świecami,
  stołki, ława, dywan, wycieraczka, stojak z beczkami). Eksport: tools/art/export_game.py.
- Wnętrze tawerny, krok 2: mapa data/maps/tavern_interior.json, przełączanie map w src/main.js
  (E przy drzwiach tawerny = wejście, wycieraczka na dole sali = wyjście, ściemnienie przejścia).
  Gra startuje w tawernie (jak w dokumencie świata). ?mapa=hollowmere startuje na zewnątrz.
  Wnętrze ma stały półmrok (indoor.ambient 0.78), światło z kominka, świec i kinkietów.
  Walidator: 0 błędów na obu mapach; wyjścia z map są chronione jak wejścia.

- Wnętrze tawerny, kroki 3–4: długie deski podłogi zamiast „cegieł”, okopcony tynk, gładsza
  peleryna bohatera z boku; test w przeglądarce, porównanie wnetrze_przed_po.png.

- Poprawki (8.12.2026), porównania: bohater_bok_przed_po.png, brzozy_przed_po.png,
  sklep_przed_po.png, zrzut z gry gra_brzozy_sklep.png:
  - bohater z boku: dłoń nie wycina już ciemnej dziury w tunice (hero.py, kontur wewnętrzny);
  - brzozy: nowa korona z kilku zwisających mas zamiast kulek „jak winogrona” (nature.py,
    _birch_crown, BIRCH_CROWNS), 4 warianty birch0-3 w eksporcie, 8 drzew na mapie zamienionych
    na brzozy;
  - sklep: otwarty kram z ciemnym drewnianym wnętrzem, półka z butelkami, słojami i workiem,
    na ladzie bele sukna, chleby, ser i kosz jabłek, każdy towar z ciemnym obrysem; markiza
    wyżej o 2 px (buildings.py, shop);
  - zapis gry: src/core/save.js. F5 zapisz, F9 wczytaj, F6 eksport do pliku .json, F7 import.
    Autozapis co 60 s, przy przejściu między mapami i przy zamknięciu karty. Start bez
    parametrów kontynuuje zapis; ?nowa=1 (albo ?mapa / ?czas) zaczyna bez niego i nie
    autozapisuje. Zapis ma wersję i pole flags na stan fabuły; pozycja zajęta po zmianie
    mapy wraca na spawn. Kopie sprzed zmian: backup/main_przed_zapisem.js, input_przed_zapisem.js.

- NPC karczmarz (8.12.2026), zrzuty: karczmarz_rozmowa.jpg, karczmarz_sprite.png:
  - ZAŁOŻENIE: dokument świata nie podaje imienia ani wyglądu karczmarza. Przyjąłem: Odo Brannick,
    krępy, łysy z siwym wiankiem, broda, zielona kamizelka, fartuch, ścierka. Zmiana imienia: data/i18n.
  - grafika: tools/art/npc.py (te same bryły co bohater), arkusz assets/npc_innkeeper.png,
    animacje: stanie w 4 kierunkach i przecieranie lady (4 klatki);
  - dane: data/npcs.json (rutyna: 6–23 za ladą, potem śpi na górze; strefa rozmowy przez ladę;
    tematy; relacja startowa 5 = Obcy). Silnik: src/entities/npc.js (rutyna, obrót do gracza,
    kolizja podstawy przez collision.dynamic), src/world/relations.js (−100..100, 6 poziomów
    z dokumentu świata), src/ui/dialogue.js (okno rozmowy w HTML, portret, pasek relacji);
  - rozmowa: E przy ladzie, W/S lub 1–9 wybór tematu, E dalej, Esc koniec. 7 tematów:
    kim jesteś, jak tu trafiłem, medalion (odblokowuje się po historii), Hollowmere, kufel
    (raz dziennie), plotki i Noc Dwóch Koron (od poziomu Znajomy = 20). Pierwsza rozmowa
    danego dnia +1, nowy temat +1..+3. Stan relacji trafia do zapisu gry (flags.npc).
  - kopie sprzed NPC: backup/przed_npc/.

- Okno rozmowy i HUD w stylu średniowiecznym (8.12.2026), porównanie okno_rozmowy_przed_po.png:
  - grafika: tools/art/ui.py -> assets/ui/ (ramka 9-slice z ciemnego drewna ze złotą listwą
    i okutymi narożnikami, pergamin, złota rama portretu, lakowa pieczęć z literą V, sztylet
    wskazujący temat, ozdobny przerywnik, rama paska relacji). Skala w CSS: --px (3 px, 2 px
    na małych ekranach). Kopie sprzed zmian: backup/przed_ui/.
  - animacje (style.css): rozwijanie okna jak zwój, odbicie pieczęci, tekst pisany litera
    po literze (E pokazuje całość), inicjał w kolorze laku, tematy wsuwają się po kolei,
    sztylet „dźga” przy wybranym temacie, zwijanie przy zamknięciu, ponowne odbicie i błysk
    pieczęci przy awansie relacji.
  - czcionki (fonts/, OFL, offline): Jacquard 12 na nazwy miejsc i tytuły okien, Alegreya na
    imiona i tekst (gotyckie wersaliki w imionach były nieczytelne).
- Zestaw UI (8.12.2026), przegląd: interfejs_przed_po.png; zasady spisane w tools/art/STYLE.md
  (sekcja „Interfejs”): ramka w 3 rozmiarach + okno Systemu, paleta, czcionki, odstępy, klawisze.
  - powiadomienia Systemu „Vaeldor Online” (src/ui/notify.js): pergaminowe okienka (frame_sm) z runą na złotej listwie, prawy górny
    róg; zapis, wczytanie, eksport, awans relacji, błędy;
  - menu pauzy (Esc, src/ui/pause.js): wróć, zapisz, wczytaj, plik, język, dźwięk, sterowanie;
    świat stoi, gdy menu jest otwarte;
  - myszka w rozmowie i menu, przewijanie długich tekstów, dźwięki WebAudio (src/ui/sfx.js).

- Pozostali NPC MVP (8.12.2026), podgląd: mieszkancy_sprite.png (kopie sprzed: backup/przed_npc2/):
  - ZAŁOŻENIE: dokument świata nie podaje imion ani wyglądu; szósty NPC to moja propozycja (strażniczka,
    pasuje do nocnego napadu z prologu). Zmiana imion/tekstów: data/i18n (klucze npc.<id>.*).
  - grafika: tools/art/townsfolk.py (jeden parametryczny generator, SPECS: forester, smith, shopkeeper,
    farmer, guard), eksport w export_game.py -> assets/npc_*.png. Animacje: stanie 4 kierunki + „wipe” (praca).
  - dane (data/npcs.json, ten sam format co karczmarz): kowal Brogan Tolk (kuźnia 6–19, karczma 19–22),
    sklepikarka Maeve Ashdown (kram 8–19, karczma 19–21), farmer Pell Marrow (zagroda 5–18, karczma 18–21),
    leśnik Garrow Fenn (ścieżka leśna 6–17, karczma 17–22, startowa relacja 10), strażniczka Sera Valk
    (trakt wschodni 6–22). Po 6 tematów, głębsze od Znajomego/Przyjaciela; kowal i leśnik reagują na
    medalion (flaga heard_medallion od karczmarza), leśnik ustawia heard_stone.
  - NIE przetestowane w przeglądarce (sesja nie mogła uruchomić serwera): sprawdzone tylko statycznie
    (klucze PL/EN, kolizje pozycji z podstawami obiektów). Do zrobienia: obejrzeć pozycje w grze.

- Handel u Maeve Ashdown + ekwipunek (8.12.2026), kopie sprzed: backup/przed_sklepem/:
  - waluta: srebrniki (sr), w HUD pod godziną. Ekwipunek w flags.inv = {gold, items} (trafia do zapisu;
    stare zapisy dostają start: 25 sr, chleb x2, jabłko, nóż myśliwski, wilcza skóra, ruda miedzi x2, medalion).
  - dane: data/items.json (cat, value, noSell), teksty item.<id> i item.<id>.d w i18n, kram w data/npcs.json
    (shopkeeper.shop: stock + buys; pierwszy temat rozmowy „Chcę coś kupić lub sprzedać”).
  - ceny (src/world/economy.js): dzienny dryf ±10% na towar; ZAŁOŻENIE: dokument świata mówi tylko, że ceny
    zależą od sytuacji i polityki oraz że relacja je poprawia, bez liczb. Przyjąłem kupno x1.25 (Niechęć),
    x1.0, x0.95, x0.9, x0.85 (Powiernik); skup 40%/50%/55%/60%/65% wartości. Wróg odmawia handlu.
    Pierwsza transakcja dnia daje +1 relacji.
  - okno: src/ui/shop.js, ramka średnia; A/D karta Kupno/Sprzedaż, W/S, E 1 szt., Shift+E 5 szt., Esc. Klawisz I
    otwiera sam ekwipunek (lista z opisami). Dźwięk coin w sfx.js.
  - NIE przetestowane w przeglądarce: automat zablokował uruchomienie serwera; sprawdzone tylko składnią modułów
    i JSON-ami. Do obejrzenia: okno handlu, HUD z sakiewką, zapis po zakupach.
  - poprawka po teście (8.12.2026): okno handlu nie nachodzi już na podpowiedź i wiadomość (chowane, gdy
    sklep otwarty; z-index 20, przewijane na niskich ekranach); detale: ikony przedmiotów 10x10 (src/ui/icons.js),
    moneta przy sakiewce, pieczęć na ramce, podgląd z dużą ikoną i kategorią, wiersz „Twoja cena: -10%”.
    Nie oglądane w przeglądarce (brak serwera w tej sesji).
  - (8.12.2026) pieczęć w rogu ramki to przycisk zamknięcia (rozmowa, handel/ekwipunek, pauza): po najechaniu
    pokazuje X, klik = Esc. Kwoty jako monety (src/ui/icons.js, money()): srebrnik, złota korona = 100 sr,
    miedziak zdefiniowany na przyszłość; HUD, sakiewka i ceny używają ikon zamiast „sr”. Nie oglądane w przeglądarce.
  - (8.12.2026) nowa pieczęć 24x24 (tools/art/seal2.py, wariant B z 3 testowanych, porównanie pieczec_przed_po.png,
    warianty pieczec_warianty.png): falisty brzeg wosku, wypukły rant, złoty tłoczony monogram V z cieniem, kropla
    wosku, połysk. Hover = osobny sprite seal_hover.png (pęknięty wosk, złote X), bez nakładki. Stara: backup/seal_przed.png.
    Grafikę generuje ui.py (wymaga pip3 install --user numpy pillow).

- Karta postaci, okno Systemu (8.12.2026, klawisz C, też w menu pauzy → Sterowanie):
  - logika: src/world/character.js, stan w flags.char (trafia do zapisu, ensureChar uzupełnia stare zapisy):
    poziom (MVP maks. 10), PD, 7 atrybutów (SIŁ ZRĘ INT WYT PER CHA SZC), wolne punkty (5 za poziom, na start 5),
    rasa i Ranga rasy (pasek), klasa (null do wyboru po prologu), tytuł, 7 zawodów (poziom + pasek), Księga Czynów (feats).
  - okno: src/ui/sheet.js + style.css (#sheet), ramka frame_md (przerobione 8.12 na styl średniowieczny: pergamin, złota listwa, runy w chłodnej rudzi jako akcent Systemu).
    3 karty (Postać / Zawody / Księga Czynów): A/D karta, W/S atrybut, ←/→ lub +/− rozdaj punkt, E zatwierdź
    (punkty są podglądem, dopóki nie zatwierdzisz; zatwierdzenie zapisuje grę), Esc/C zamknij. Okno blokuje świat jak sklep.
  - źródła PD (na razie): awans relacji z NPC (+25 / +20 u handlarza), pierwsza transakcja dnia (+5), czyny „Pierwsze słowa”
    i „Pierwszy targ” (+10); zawód Handel +5 przy pierwszej transakcji dnia. API w konsoli: vaeldor.giveXp(n), giveProf(id,n), feat(id).
  - ZAŁOŻENIA: dokument nie podaje liczb, więc przyjąłem: start 5 w każdym atrybucie, poziom 1, PD do awansu = 80*L + 20*L²,
    zdrowie 50+WYT*10+L*5, mana 20+INT*6+L*2, kondycja, udźwig 20+SIŁ*3, krytyk 2+PER*0.8+SZC*0.3; Ranga rasy rośnie
    z PD (próg 200*ranga, maks. 10); domyślna rasa Człowiek (+10% PD jak Determinacja), bo kreatora postaci jeszcze nie ma;
    imię „Wędrowiec”. Nie ma jeszcze: wzrostu atrybutów z użycia, tytułów, ukrytych klas, wyboru klasy, drzewka.
  - NIE przetestowane w przeglądarce (automat zablokował serwer). Sprawdzone: składnia modułów, JSON PL/EN, logika
    character.js w node (awanse, migracja starego zapisu).

- Styl Systemu zmieniony na średniowieczny (8.12.2026): karta postaci i powiadomienia na ramce/pergaminie, pieczęć nie jest już ucięta
  (overflow visible, przewija się tylko #sheet-body), wartości pochodne przeniesione do lewej kolumny (koniec pustego miejsca),
  +/− jako pikselowe przyciski w CSS. Kopie sprzed: backup/style_przed_sheet_med.css, sheet_przed_med.js, index_przed_sheet_med.html.
  NIE oglądane w grze; do sprawdzenia przez Anthony'ego (klawisz C, zapis F5).

- Ogólny interfejs (HUD) (8.12.2026), kopie sprzed: backup/przed_hud/. NIE przetestowane w przeglądarce (serwer zablokowany przez automat); składnia i logika vitals sprawdzone w node:
  - src/world/vitals.js: flags.vit {hp, mana, sta, tired} (w zapisie), maksima z character.derived(); regeneracja, sprint zużywa kondycję
    (po wyczerpaniu blokada do 25), sen w łóżku odnawia wszystko; applyUse() dla przedmiotów z polem "use" w data/items.json
    (chleb, ser, jabłko, konfitury).
  - src/ui/status.js: lewy dół ramka z imieniem, poziomem, paskiem PD i paskami zdrowie/mana/kondycja (ikony serce/kropla/błyskawica, smuga po utracie),
    środek dołu 5 szybkich slotów (klawisze 1-5 lub klik, używają jedzenia z ekwipunku), prawy dół sakiewka; lewy góra kompas 18x18
    (rysowany w kodzie, złota strzałka = kierunek patrzenia, N czerwone) + lokacja + słońce/księżyc przy godzinie.
    Ukrywa się przy rozmowie, sklepie, karcie, pauzie i tytule.
  - src/ui/title.js: ekran tytułowy (logo Jacquard 12, iskry, Kontynuuj / Nowa gra z potwierdzeniem / Język); pomijany przy ?mapa, ?czas, ?nowa, ?test.
    Nowa gra kasuje zapis i przeładowuje stronę (sessionStorage pomija ekran raz).
  - CSS na końcu style.css; ikony sun/moon/heart/drop/bolt w icons.js; teksty ui.name, ui.lvl, title.* w PL/EN.
  - Do zrobienia: wygląd do oceny w grze (kompas, proporcje pasków), przypisywanie slotów ręcznie, sloty broni/umiejętności (po walce), kalendarz (dzień tygodnia).

- Walka, etap 2 (8.12.2026), porównanie walka_przed_po.png (scena testowa z prawdziwego kodu efektów, NIE zrzut z gry).
  Kopie sprzed: backup/*_przed_walka.*, backup/przed_walka_assets/. NIE uruchomione w pełnej grze (automat blokuje serwer);
  sprawdzone: składnia modułów w node, symulacja AI wroga i zamachu gracza w node, rysowanie efektów w przeglądarce (tools/fx_test.html,
  tools/scene_po.html). Do sprawdzenia przez Anthony'ego po starcie serwera: bieg walki, balans, odrodzenie.
  - sterowanie: J, Spacja lub klik = cios (kierunek = patrzenie), koszt kondycji zależny od broni, bufor 0,18 s na łączenie ciosów,
    ciosy zmieniają kierunek cięcia (kombo). Broń z ekwipunku: pięści / nóż / miecz / pałka (WEAPONS w src/gfx/combat_fx.js,
    pole "swing" w items.json nadpisuje typ). Gracz startuje bez założonej broni (nóż jest w plecaku, I -> załóż).
  - obrażenia: atak = 1 + broń + Siła×0,5 (derived().atk) ×0,85-1,15, krytyk (derived().crit) ×1,6, minus obrona wroga (min. 1);
    wróg: atak ×0,85-1,15 minus obrona z ekwipunku gracza (derived().def, min. 1). Po ranie 0,75 s niewrażliwości i odrzut.
  - efekty (src/gfx/combat_fx.js): smear (biały łuk, własny kształt każdej broni, zanika w krokach), broń w dłoni, hitstop 4-5 klatek
    (krytyk/zabójstwo 5), drgnięcie ekranu, biały błysk wroga, gwiazda uderzenia, iskry, krople krwi i plamy na ziemi (znikają po 14 s),
    cyfry obrażeń (czcionka 3x5), czerwony błysk i pulsujące brzegi przy niskim zdrowiu. Dźwięki w sfx.js (swing, hit, crit, hurt, growl, alert, die).
  - przeciwnicy (data/enemies.json, src/entities/enemy.js): Wilk leśny (26 HP, atak 9, skok) i Rozbójnik z traktu (44 HP, atak 12, def 2,
    tasak, czerwona chusta); 6 wilków i 2 bandytów na brzegu lasu (północ) i trakcie do kopalni (południe) Hollowmere. AI: czuwa przy leżu,
    wykrywa (większy zasięg nocą), goni, ZAPOWIADA cios (bursztynowe mruganie / uniesiony tasak, 0,5-0,6 s, da się uniknąć), uderza, odpoczywa,
    wraca do leża, odradza się po 150-210 s, gdy gracz jest daleko. Wrogowie nie blokują ciała gracza (żeby nie utknąć).
    ZAŁOŻENIA: wszystkie liczby (HP, atak, tempo) są robocze, do wyważenia po grze.
  - grafika: tools/art/enemies.py (wilk 46x28 z bryl, 4 kierunki, idle/walk/attack; rozbójnik = klatki bohatera z inną paleta i chusta),
    eksport w export_game.py do assets/npc_wolf.png i npc_bandit.png (manifest: pole shadow). Trzy rundy krytyki wilka (kolor, kepki siersci, pysk).
  - łup i PD: PD z data (18 / 34), srebrniki i przedmioty z tabeli loot (wilcza skóra, srebrniki, chleb, lina, nóż), auto-podniesienie
    z komunikatem Systemu, czyn „Pierwsza krew”.
  - śmierć: hp 0 -> powolne ściemnienie, odrodzenie w łóżku wynajętego pokoju (flags.respawn) albo na ławie w tawernie, +4 h czasu,
    -10% srebrników, 50% zdrowia, czyn „Upadek”. Nie ma jeszcze: uniku, bloku, walki w zasięgu (łuk/magia), mini-bossa, bestii-towarzysza.

- Walka „wow” (8.12.2026), kopie sprzed: backup/przed_wow/, obraz walka_wow_finisher.png (scena testowa). Anthony: bicie działa, ale „typowe”. Dodano:
  seria 3 ciosów (3. = finisher: szerszy złoty łuk z poświatą, x1,6 obrażeń, zasięg +5, odrzut x2,2 i ślizg, hitstop 7, mocniejsze drgnięcie, błysk ekranu,
  fala uderzeniowa, dźwięk „finish”); rozcięcie (biała kreska w poprzek wroga) przy każdym trafieniu; rozprysk krwi zostający na ziemi w kierunku ciosu
  i kałuża po zabójstwie; liczby „wyskakują” (4x -> 3x -> 2x); powidoki i dłuższy wypad bohatera przy cięciu; wróg drży po trafieniu;
  slow-mo (0,55 s, 35% tempa) przy zabójstwie; UNIK na K (przewrót 0,34 s, 16 kondycji, nietykalność, powidoki; bez kierunku = krok w tył);
  idealny unik (wróg uderza w trakcie przewrotu) = slow-mo, fala i niebieski „!”. NIE uruchomione w pełnej grze (serwer blokowany), sprawdzone
  składnia, symulacja w node i rysowanie efektów na stronie testowej. Nie zrobiono: zoomu kamery (renderer ma całkowitą skalę).

- Walka „Dimraeth” (8.12.2026), kopie sprzed: backup/przed_dimraeth/, obraz walka_dimraeth_przed_po.png (strona testowa tools/anim_*.html). Dodano:
  postawę ciała w zamachu (swingPose w combat_fx.js: antycypacja = wychylenie w tył i przysiad, cios = wypad i pochylenie tułowia, wybrzmienie; ścięcie wierszy sprite'a,
  też u rozbójnika), upadek martwego wroga (obrót wokół stóp, leży, blaknie), parowanie i gard na F (parowanie w pierwszych 0,22 s po wciśnięciu: brak obrażeń,
  wróg ogłuszony 1,1 s, slow-mo, pewny krytyk w ciągu 1,6 s; zwykły gard: -70% obrażeń za 10 kondycji, tylko wróg przed graczem), dynamiczne światło od trafień
  (renderer: fx.lights(), widoczne w półmroku i nocą) i ciepła poświata na iskrach. NIE uruchomione w pełnej grze (serwer blokowany). Do oceny w grze: czy pochylenie
  tułowia nie wygląda zbyt łamanie (w razie czego zmniejszyć lean w swingPose). Nie zrobiono nowych ręcznie rysowanych klatek ataku bohatera (to byłby osobny etap grafiki).

- Ręcznie rysowane klatki ataku bohatera (8.12.2026), kopie sprzed: backup/hero_przed_atak.py, backup/przed_dimraeth/, obraz walka_klatki_przed_po.png (strona testowa tools/anim_reka.html):
  tools/art/hero_attack.py (kilka parametrów w hero.py: body_side/body_front przyjmują lean, arm, stance, flare, arm_pos) generuje assets/hero_attack.png:
  8 faz zamachu x 2 kierunki cięcia (z góry / z dołu) x 3 widoki (bok, przód, tył; lewy bok = odbicie) + poza gardu. Antycypacja (przysiad, tułów w tył, peleryna opada),
  cios (wypad, noga do przodu, peleryna łopocze), wybrzmienie. Dłoń każdej klatki jest w manifeście (hero_attack.rows[..].hands) i stąd wychodzi broń oraz smuga
  (opts.hand w combat_fx.compose). Sprite ataku nie ma miecza na plecach (broń jest w dłoni). Unik: pełny obrót (tumble) zamiast stojącego sprite'a.
  Finisher używa tych samych klatek (szerszy łuk broni rysuje overlay). NIE uruchomione w pełnej grze. Do zrobienia ewentualnie: osobne klatki finishera, przewrót
  rysowany ręcznie, klatki ataku bandyty (dziś: ścięcie wierszy + tasak jako overlay).

## Do zrobienia
- Czeka na ocenę właściciela (porównania i zrzuty powyżej).
- Później w UI: ekwipunek i dziennik zadań (gdy powstaną te systemy).
- Następne: test i wyważenie walki w grze, unik/blok, wybór klasy po prologu, test pozycji NPC w przeglądarce, import map z Tiled; ekwipunek i zadania dopiszą pola do zapisu.

## Jak uruchomić i eksportować
- Gra: Live Server na index.html (albo `python3 -m http.server` w folderze projektu).
- Grafika: w tools/art `python3 export_game.py` (wymaga `pip3 install numpy pillow`).
- Kopie starego kodu: backup/src_etap1, backup/src_etap2.

- Poprawki sklep/Maeve/światło (8.12.2026), kopie sprzed: backup/przed_maeve_swiatlo/. NIE przetestowane w przeglądarce:
  - pieczęć-X okna sklepu była ucinana, bo #shop miał overflow-y: auto; teraz overflow: visible,
    przewija się tylko lista towarów (style.css, #shop, #shop-list);
  - handel Maeve tylko 8–19: w data/npcs.json pole shop.hours [8,19] i shop.closed, sprawdzane w
    src/ui/dialogue.js (temat „handel”); poza godzinami odpowiedź npc.shopkeeper.closed (PL/EN);
    ten sam mechanizm działa dla innych sprzedawców (wystarczy dopisać shop.hours);
  - światło w tawernie: data/maps/tavern_interior.json -> indoor.ambient 0.68 (było 0.78) i indoor.lights
    (plamy od okien, kominka, stołów, kątów); main.js dokleja je do świateł obiektów (worldLights).
- Pokoje w tawernie (8.12.2026), NIE przetestowane w przeglądarce (serwer testowy zablokowany):
  - grafika: bed, chest, stairs, room_wall (interior.py, export_game.py, wyeksportowane do assets/);
  - mapa data/maps/tavern_room.json (10x8), schody w sali tavern_interior (36,148) z polem gate:"inn"
    (wejście tylko z ważnym pokojem), wyjście z pokoju na dole wraca przy schodach;
  - temat „Macie wolny pokój?” u Odo (npcs.json: room.price 15 sr, action room), logika w main.js
    (dialogue.onRoom): płatność, flags.inn.until = 10:00 następnego ranka, flags.respawn = łóżko;
    Odo mówi, gdzie są schody (tekst, bez animowanego prowadzenia);
  - łóżko (E): tylko z ważnym pokojem i po zmroku (darkness >= 0.3); ściemnienie, czas -> 7:00, autozapis;
  - flags.respawn jest tylko zapisywany: w grze nie ma jeszcze śmierci, więc nic z niego nie korzysta.
  - Do sprawdzenia przez właściciela: pozycje schodów i łóżka, czy ?mapa=tavern_room działa, walidator (F3).
  - Test w przeglądarce wbudowanej (8.12.2026): wynajem, wejście schodami, sen do 7:00, walidator 0 błędów: OK. Światło w pokoju podbite (ambient 0.58).

- Test i szlif HUD (8.12.2026), porównanie: hud_przed_po.png (przed = zrzut właściciela, po = gra). Przetestowane w przeglądarce:
  - błąd startu w status.js (ikony pasków: closest('.vrow')) naprawiony;
  - ikony były puste, bo cloneNode kopiuje kanwę bez pikseli (icons.js, copyCanvas); naprawia też monety w sakiewce, sklep i sloty;
  - paski: koryto z mosiężną listwą i nitami, ikona w okutym medalionie, szklisty gradient i znaczniki co 10%, liczby bez grubego obrysu
    (Alegreya 12 z miękkim cieniem); kompas przerysowany (igła z grotem w stronę patrzenia, N czerwone);
  - sprawdzone: klawisze 1–5 (używanie jedzenia, ubywa z ekwipunku), sprint zużywa kondycję, zmęczenie (bursztynowy pasek), brak błędów w konsoli;
  - UWAGA przy testach: przeglądarka cache'uje moduły; po zmianach Ctrl+Shift+R (Live Server zwykle odświeża sam).
  - Typografia: tytuły (lokacja, logo) = Jacquard 12, reszta = Alegreya; logo zostaje „Vaeldor” (wersaliki Jacquarda były nieczytelne).

- Kalendarz i pogoda (8.12.2026), porównanie: pogoda_przed_po.png. Przetestowane w przeglądarce (deszcz, mgła, śnieg, wiatr, dym, data w HUD):
  - src/world/calendar.js: ZAŁOŻENIE (dokument nie podaje): rok 336 dni = 12 miesięcy po 28 dni, tydzień 7 dni (Księżycowy, Żelazny, Wietrzny, Grzmotny,
    Targowy, Spoczynku, Słoneczny), 4 pory roku po 3 miesiące, rok 301 (300 lat po Nocy Dwóch Koron); dzień 1 = 8 Żniwiarza (jesień).
    Targ co 7 dni (Targowy), 5 świąt: Odwilż, Pierwsze Kwiaty, Środek Lata, Dożynki (21 Żniwiarza = dzień 14), Noc Dwóch Koron (1 Szronnia).
    Na razie świętom i targom odpowiada tylko napis w HUD; hak na przyszłość: dateOf(day).market / .holiday (np. ceny, godziny kramów, NPC na rynku).
  - src/world/weather.js: pogoda deterministyczna z numeru dnia (blok 6 h, wagi wg pory roku: śnieg tylko zimą, deszcz i mgła głównie jesienią),
    płynne przejścia, wiatr z podmuchami, lekkie przyciemnienie dnia (dim). Nic nie trzeba zapisywać.
  - src/gfx/weather_fx.js: deszcz 2 warstwy + pluski, śnieg 2 warstwy, mgła (dither Bayera, 3 warstwy z paralaksą), liście (jesień), płatki (wiosna),
    dym z kominów (punkt komina liczony w export_game.py -> manifest.smoke), kołysanie koron drzew i krzewów (pasy 2 px, wiatr).
    Tylko na zewnątrz (wnętrza bez efektów).
  - HUD: panel lokacji pokazuje godzinę i datę (dzień tygodnia, dzień, miesiąc) oraz linię opisu: święto (złoto), dzień targowy albo pora roku i pogoda.
  - Podgląd: ?pogoda=deszcz|snieg|mgla|wiatr|chmury|slonce wymusza pogodę, klawisz P przełącza typy.
  - Nie zrobione: trawa kołysana wiatrem (teren jest wypalony w jednym obrazku), śnieg zalegający na ziemi i dachach, pogoda w oknach wnętrz.
  - Wskazówka testowa: panel przeglądarki działa ~1 fps; do testów nadpisać window.requestAnimationFrame przez setTimeout(16).

## Efekty otoczenia i NPC tła
- src/gfx/ambient_fx.js (AmbientFx): world() przed światłem: liście z brzóz (kolor wg pory roku, leżą potem na ziemi), ptaki (6 stad w wiosce, zrywają się przy podejściu <52 px, wracają po ~40-70 s, nie ma ich nocą i w deszczu); glow() po świetle: iskry z kuźni (6-21), ćmy przy lampach nocą, świetliki wiosną/latem, w tawernie smugi światła z okien + kurz (dniem <19) i żar z kominka. Podpięte w main.js (effects/post, także we wnętrzach); window.vaeldor.afx.
- NPC tła (data/npcs.json, flaga bg + bark): pijak przy stole (17-2), wąsaty pijak (19-3), żebrak pod tawerną (7-21), podróżny i wędrowna handlarka chodzą po drodze (slot.walk: pts, speed, pause). E = losowa zaczepka (main.js, say z {who}); bez dialogów i relacji. Teksty npc.<id>.* w pl/en.
- townsfolk.py: SPECS drunk1/drunk2/beggar/traveler/wanderess + animacja walk (4 klatki x 4 kierunki).
- Do zrobienia: żebrak mógłby siedzieć (osobny sprite), więcej stad ptaków w lesie.

## Ekwipunek na postaci (8.12.2026), kopie sprzed: backup/przed_ekwipunkiem/
- Klawisz I otwiera kartę postaci na zakładce „Ekwipunek” (C = zakładka Postać). 8 slotów: głowa, tors, nogi, buty, broń, tarcza, amulet, pierścień; portret bohatera, plecak z listą, opis przedmiotu i porównanie „zmiana po założeniu” (▲/▼ dla ataku, obrony, atrybutów, zdrowia, udźwigu). Sterowanie: ←/→ slot lub plecak, W/S, E załóż/zdejmij, myszka (klik slotu/wiersza, przycisk).
- Logika w src/world/character.js: flags.char.equip, gear(), derived() liczy atak/obronę i atrybuty z premią ze sprzętu (wpływa na HP/manę/kondycję/udźwig/krytyk i paski HUD), carried(), equipItem/unequipSlot. setItemDefs(items) wołane w main.js.
- Dane: data/items.json (slot, atk, def, w = waga kg, bonus {attr}); 11 nowych przedmiotów, ikony 10x10 w icons.js; Maeve sprzedaje/skupuje odzież, pancerze, ozdoby i broń. Start: lniana koszula, wełniane spodnie, skórzane buty założone.
- ZAŁOŻENIA: atak = 1 + broń + SIŁ*0.5, obrona = suma def; przeciążenie (waga > udźwig) spowalnia o 30% (player.speedMul).
- Żebrak siedzi (townsfolk.py sit_pose, anim 'sit').
- Nie ma jeszcze: wyglądu sprzętu na sprite'ie bohatera, wymagań siły, wytrzymałości przedmiotów, walki (atak/obrona jeszcze bez użycia).

## Medalion z sercem, kałuże i śnieg, siedzący NPC (8.12.2026), kopie sprzed: backup/przed_sercem/
- HUD lewy dół: src/ui/orb.js rysuje pikselami medalion: serce (zdrowie) napełnia się od dołu jak naczynie, strata zostawia jasną smugę, przy HP<30% bije szybciej; łuk po lewej to kondycja (zieleń, wyczerpana = pomarańcz, miga), po prawej mana (błękit, „woda”). Obok tabliczka z imieniem, poziomem i paskiem PD; liczby (zdrowie/kondycja/mana) po najechaniu na medalion albo gdy wartość <25% (miga). status.js/index.html/style.css przerobione; stare paski w backup.
- Ziemia pamięta pogodę (weather.js: wet, cover, liczone z czasu gry, po wczytaniu odtwarzane z ostatnich 24 h): deszcz zalewa ścieżki w ~25 min gry, wysychają ~2 h; śnieg narasta w ~1.5 h, topnieje wg pory roku (zima ~30 h, jesień ~7 h, lato ~2 h, deszcz topi szybciej).
- src/gfx/ground_fx.js (warstwa ziemi, underlay): kałuże na ścieżkach (stałe miejsca, poza podstawami obiektów, odbicie nieba, pierścienie w deszczu), ciemniejące mokre ścieżki, śnieg jako łaty z szumu całej mapy (na ścieżkach mniej). map.js eksponuje world.kindAt. Test: vaeldor.weather.wet=1 / .cover=0.6 (po ?czas= trzeba ustawić po chwili, bo skok czasu je zeruje).
- Siedzący NPC (anim 'sit') nie wstają ani nie odwracają się przy podejściu (npc.js).
- Nie ma jeszcze: śniegu na dachach i koronach, śladów stóp, wpływu mokrego/śniegu na prędkość.

- Kalendarz w grze, klawisz O (8.12.2026), kopia sprzed: backup/przed_kalendarzem/style.css. NIE oglądane w przeglądarce (automat zablokował serwer);
  sprawdzone: składnia modułów, JSON PL/EN, logika dat i pogody w node, mapki ikon 10x10.
  - src/ui/calendar.js (CalendarWin), HTML #cal w index.html, CSS na końcu style.css (te same ramka/pergamin/listwa/pieczęć co karta postaci).
  - widok miesiąca 7x4 (każdy miesiąc zaczyna się w dniu tygodnia Księżycowy, bo 28 = 4 tygodnie), dziś obwiedzione złotem, wybrany dzień czerwoną ramką;
    święta (gwiazdka, czerwone tło), dni targowe (srebrnik, złote tło), pogoda w każdej kratce; pod spodem szczegóły dnia: dzień tygodnia, data, rok „po Nocy Dwóch Koron”,
    pora roku, opis święta/targu, pogoda w 4 porach doby (noc/poranek/południe/wieczór), dla dziś najbliższe święto i targ.
  - pogoda jest deterministyczna (weatherFor), więc dla dni minionych i do +2 dni w przód pokazuję ją, dalsze dni mają „spowitą mgłą” (ikona ?). Zmiana: FORECAST w calendar.js.
  - sterowanie: O otwiera/zamyka, A/D (PgUp/PgDn) miesiąc, W/S/strzałki dzień, E dziś, Esc zamyka, myszka: kratki, strzałki ◀ ▶, pieczęć. Świat stoi, HUD ukryty jak przy karcie.
  - dodane: ikony wx_* i star w icons.js, helpery monthIdxOf/dayFrom/nextDay w world/calendar.js, wpis O w liście Sterowania (pause.js), klucze cal.* w PL/EN.
  - ZAŁOŻENIE: opisy świąt (cal.holiday.*.d) i „targ = lepsze ceny” to moje teksty; dokument świata nie podaje obchodów (targ nie zmienia jeszcze cen w economy.js).

## Wnętrze sklepu Maeve z koszykami (8.12.2026), porównanie: sklep_wnetrze_przed_po.png. Przetestowane w przeglądarce (wejście, koszyk, stoisko, kasa, targowanie, kradzież widziana, przeprosiny)
- Grafika: tools/art/shop_interior.py (ściana, lada z wagą, 5 stoisk, kredens, stos koszyków, koszyk do ręki, dzwonek), shop_maeve.py (sweep/tidy/weigh/angry + punkty dłoni), shop_hands.py (dłonie bohatera). Eksport w export_game.py.
- Mapa data/maps/shop_interior.json; drzwi kramu w hollowmere.json (enter, gate:"shop", godz. 8–19). Maeve ma w npcs.json cykl zajęć (npc.js updateCycle), handel przy ladzie tylko sprzedaż (shop.sellOnly).
- Logika: src/world/shopkeep.js (oferta, kasa, kradzież), src/ui/shopfloor.js (koszyk, okna, tabliczki), tryb showCtx w ui/shop.js; dialogue: showIf/onAction. Nowe przedmioty: gruszka, śliwka; pole item.season.
- Decyzje i mechaniki: decisions.md. Pomysły dodane: tabliczki cen, sezonowość, dzień targowy, okazja dnia, targowanie, widzenie zależne od zajęcia Maeve, pamięć i skutki następnego dnia, zakaz i zgłoszenie, przeprosiny (kara/zwrot), dzwonek, odkładanie z koszyka, zamknięcie o 19.
- Do zrobienia: gonienie złodzieja, straż (zgłoszenia są tylko flagą), zamiatanie z bokiem, kot sklepowy, hałas kroków.

## Nocna karczmarka Reva Dunmore (8.12.2026), kopie sprzed: backup/przed_nightkeeper/, podgląd: karczmarka_nocna_sprite.png (góra Odo, dół Reva)
- Problem: Odo spał w nocy, więc nie dało się wynająć pokoju ani zamówić kufla. Teraz zmiany: Odo 6–19, Reva 19–6 (te same miejsce i strefa rozmowy za ladą;
  w każdej godzinie dokładnie jeden barman, sprawdzone w node). Z Odo usunięty tekst „absent” (nikt nie pustoszy lady).
- ZAŁOŻENIA (dokument świata nie podaje): Reva to moja postać: chuda, blada, długie ciemne włosy z siwym pasmem, śliwkowa kamizelka, ciemny fartuch,
  przyszła 3 zimy temu z Żelaznej Głębi. Charakter: spokojna, uważna, „noc mówi prawdę”. Relacja startowa 0 (Obcy), osobna od Odo.
  Rutyna: 19–2 przeciera kufle (wipe), 2–6 stoi czujnie (idle). Imię i teksty: data/i18n (klucze npc.nightkeeper.*).
- Grafika: nowy wariant 'nightkeeper' w tools/art/townsfolk.py (nowy styl włosów 'long': pasma po bokach, kucyk na plecach, siwe pasmo `streak`), eksport -> assets/npc_nightkeeper.png.
  3 rundy krytyki (siwa „babcia” -> ciemne włosy i bordowa kamizelka zbyt fioletowa -> przygaszona śliwka).
- Tematy (8): kim jesteś, co z Odo, czemu nocą, kufel (zawsze płatny 5 sr, bez „na koszt firmy”), pokój (18 sr, nocna taryfa), kto bywa po zmroku i pieśń o Dwóch Koronach
  (od Znajomego), „coś widziałaś tamtej nocy” (od Przyjaciela, ustawia flagę heard_night_light: blada rysa na niebie nad Szeptającym Lasem; na przyszłość do wątku z medalionem).
- Silnik: main.js onRoom/onAle biorą teksty z `npc.<id>.*` i ceny z npcs.json (room.price, ale.{free,price}); Odo bez zmian (15 sr, pierwszy kufel gratis, potem 4 sr).
- NIE przetestowane w przeglądarce (serwer znów zablokowany przez automat): sprawdzone JSON-y PL/EN, klucze tekstów, rutyna w node, sprite na arkuszu. Do obejrzenia: Reva przy ladzie po 19:00,
  rozmowa, wynajem pokoju i kufel nocą, portret w oknie rozmowy.
- Rodzina (8.12.2026, decyzja Anthony'ego): Reva to owdowiała siostra Elsbeth, zmarłej żony Odo; mąż Revy nie wrócił z traktu do Żelaznej Głębi, Odo ją przygarnął, stąd nocne zmiany.
  ZAŁOŻENIE: imię Elsbeth i daty (Reva przyszła 3 zimy temu, Elsbeth zmarła rok później) wymyśliłam; dokument świata o żonie Odo milczy. Teksty Revy (who, odo, night, room_ok2) przepisane,
  Odo ma nowy temat „Kim jest nocna karczmarka?” (id reva, npcs.json). Bez zmian w grafice i silniku.

## Zablokowane tematy rozmów: kłódka (8.12.2026), kopie sprzed: backup/przed_klodki/
- dialogue.js (buildMenu) + style.css (.lock, .need, .newtag, .unlocking): zablokowany temat = pikselowa kłódka 9x11 (rysowana w kodzie), tytuł „???”, plakietka z wymaganym poziomem relacji
  („Znajomy”, „Przyjaciel”). Po awansie relacji świeżo odblokowany temat: kłódka pęka i spada, złoty błysk wiersza, dźwięk stamp, czerwona plakietka „nowy” do pierwszego wysłuchania.
  state.unlocked (w zapisie, npcState) pamięta już odblokowane tematy; w starych zapisach uzupełniane po cichu, więc efekt nie odtwarza się dla starych tematów. Teksty dlg.hidden, dlg.new (PL/EN).
  Dotyczy wszystkich NPC (wspólny kod), plików kuźni nie ruszałam.
- NIE przetestowane w przeglądarce (brak serwera i Playwrighta w tej sesji); składnia sprawdzona. Do oceny: położenie pękającej kłódki (left w .lock.breaking jest szacowane), wygląd plakietek.

## Typografia i wyrównanie ikon (8.12.2026), kopie sprzed: backup/przed_typografia/, porównanie: czcionki_przed_po.png
- Anthony: UI „się rozpada”, bo kroje i style mieszały się (blackletter, szeryf, kursywa, spacjowane wersaliki), a ikony i kłódki siedziały za wysoko. Teraz:
  Pirata One (nagłówki, imiona, lokacja, tytuły) + Alegreya (tekst), liczby „lining”, bez kursywy i rozstrzelonych wersalików; Jacquard 12 usunięty z fonts/.
  Warstwa „typografia” na końcu style.css (nadpisuje stare reguły); zasady w tools/art/STYLE.md.
- Wyrównanie: icons.js centruje piksele ikony w pionie, menu rozmowy to flex z align-items: center, plakietki „Znajomy”/„nowy” w jednej kolumnie po prawej,
  numery tematów w tym samym kolorze także przy zablokowanych.
- Testowane w prawdziwej grze: headless Chromium (Playwright, `pip3 install --user playwright` + `python3 -m playwright install chromium`) z serwowaniem plików przez
  page.route, bez serwera HTTP. Sprawdzone zrzutami: HUD, rozmowa z Revą (zablokowane tematy, odblokowanie przy rel 21, kłódka pęka), karta postaci, ekwipunek, ekran tytułowy.
  Nie sprawdzone wizualnie: sklep, kalendarz, powiadomienia Systemu, pauza (dziedziczą tę samą warstwę typografii; do przejrzenia przez Anthony'ego).

## Kuźnia Brogana, wnętrze (8.12.2026), kopie sprzed: backup/przed_kuznia_assets/, npcs_przed_kuznia.json, main_przed_kuznia.js; porównanie: kuznia_przed_po.png (scena złożona skryptem tools/art/forge_scene.py, NIE zrzut z gry)
- Grafika: tools/art/forge_interior.py (ściana z szyną narzędzi i tablicą zamówień, palenisko 6 klatek, kowadło zimne/rozżarzone, kadź, miech 3 klatki, kamień 2 klatki, 3 stojaki, lada, węgiel, sztaby, płyty podłogi), forge_brogan.py (anim. hammer, bellows, quench, grind, inspect z punktami efektów w manifeście), eksport w export_game.py, mapa data/maps/forge_interior.json, drzwi smithy w hollowmere.json (gate "forge"). Kilka rund krytyki: za jasna podłoga i woda w kadzi poprawione.
- Logika: src/world/forge.js, src/ui/forgefloor.js, data/forge.json; okna usług przez shop.showCtx. Brogan: rutyna 6–19 w kuźni (cykl 5 stanowisk), tematy: handel, naprawa, ostrzenie, zamówienie, odbiór, + miech i stal. Nowe przedmioty: sztaba żelaza, żelazny sztylet i miecz, topór bojowy, kolczuga, żelazna tarcza (ikony to na razie aliasy istniejących).
- Szczegóły i pomysły: decisions.md. Sprawdzone w node: zużycie, koszty, zamówienia, odbiór, klucze tekstów PL/EN, symulacja ForgeFloor z atrapami.
- NIE uruchomione w przeglądarce (serwer znów zablokowany przez automat). Do zrobienia przez Anthony'ego: wejść do kuźni (E przy drzwiach), sprawdzić pozycje Brogana i walidator (F3), ostrzenie, zamówienie (vaeldor.flags.forge, czas ?czas=), kolizje (miech/lada), brzmienie dźwięków.
- Do zrobienia: własne ikony nowych przedmiotów, kowalstwo gracza (etap 5: kucie przy kowadle, użycie paleniska i miecha), zużycie wpływające na ceny sprzedaży, wygląd sprzętu na bohaterze.

## Dom farmera Pella, wnętrze (8.12.2026), kopie sprzed: backup/przed_farma/, porównanie: farma_przed_po.png. TESTOWANE w prawdziwej grze (headless Chromium + Playwright, bez serwera HTTP)
- Grafika: tools/art/farm_interior.py (ściana z narzędziami, tablicą plonów, szynkami; piec 4 klatki; warsztat; lada z księgą, wagą, jajkami i tacką nasion; skrzynie plonów 4 pory roku; spiżarnia; łóżko 3 klatki; pies Bruk 2 klatki; zasyp, worki z nasionami, maselnica; podłoga farm), farm_pell.py (animacje farmera: cook, repair, count; punkty efektów w manifeście npcs.farmer.hands), eksport w export_game.py (floor `farm` w tiles.png; map.js bierze podłogę z `map.floor`). Podgląd statyczny: tools/art/farm_scene.py. 3 rundy krytyki (czytelność narzędzi, szynki, skrzynie, wysokość blatów względem postaci).
- Mapa data/maps/farm_interior.json, drzwi zagrody w hollowmere.json (gate farm), farmer w data/npcs.json: cykl lada/piec/warsztat 5–18, karczma 18–21, sen 21–5 (slot hidden, npc.js). Walidator: 0 błędów na obu mapach.
- Logika: src/world/farm.js (oferta sezonowa, skup, zlecenia dnia), src/ui/farmfloor.js (animacje, para, wiórki, Zzz, światło pieca, okna handlu przez shop.showCtx), data/farm.json; 14 nowych przedmiotów (płody, pszenica, 6 nasion, ikony 10x10 w icons.js), teksty PL/EN, 4 nowe tematy u Pella (kupno, nasiona, skup, zlecenia) + „co rośnie”, „co gotujesz” (zależne od pory roku), dom i pies. Dźwięki thock i simmer w sfx.js.
- Szczegóły, mnożniki i pomysły: decisions.md. Stan zapisu: flags.farm = { sold, bought, done }.
- Do zrobienia: praca na polu na zewnątrz (etap 5), farma gracza (sadzenie nasion, wzrost wg pory roku), gotowanie gracza przy piecu Pella, własne ikony dla zlecanych przedmiotów, pozycja psa nocą (strach przed lasem), zlecenia z fabułą.

## Animacje bohatera jako dodatki (8.12.2026), kopie sprzed: backup/przed_animacje_hero/ (assets, main.js, player.js, assets.js), backup/hero_przed_extra.py; porównanie: animacje_bohatera_przed_po.png
- Grafika: tools/art/hero_extra.py (te same bryły co hero.py; hero.py dostał parametry lifts, sheath, arm_pos_l) -> assets/hero_extra.png (+ hero_sleep.png, nakładka 36x40 na łóżko). Eksport w export_game.py (manifest hero_extra, hero_sleep), wczytanie w assets.js (hero.extra[dir][nazwa], hero.sleep).
- Klawisze: Z kucanie (przełącznik, połowa prędkości, bez sprintu, zasięg wykrycia wrogów x0,55), X skok (8 kondycji; przeskakuje niskie obiekty kind: fence, bench, crate, bin, tub, baskets, seeds, ląduje na wolnym miejscu), V koło emotek (przytrzymaj V, wybór myszką albo WASD, puść V albo kliknij; src/ui/emotewheel.js: machanie, ukłon, wzruszenie, taniec (tylko tawerna), łyk z bukłaka, przeciąganie, ziewanie, rozglądanie; H/B/G/Y zwolnione), pije z bukłaka stojąc po użyciu piwa z paska (łyk w połowie animacji). Ruch lub cios przerywa akcję.
- Sen: E przy łóżku kładzie bohatera (nakładka z oddechem, „z”), po 1,7 s ściemnienie jak dotąd.
- Ogień: stojąc twarzą do kominka/paleniska/pieca (tawerna, kuźnia, dom) gdy zimno (zima, śnieg, mokry, noc) grzeje dłonie.
- Losowa bezczynność (player.envUpdate, IDLE_POOL): po 5-14 s bez ruchu losuje: przeciąganie, ziewanie (częściej nocą), rozglądanie (obrót postaci), poprawianie peleryny, drapanie po głowie, kopnięcie kamyka (tylko na dworze, kamyk leci), sprawdzenie sakiewki, wzruszenie, łyk z bukłaka, oparcie o miecz (gdy ma broń), zacieranie rąk (zimno), otrząsanie (w deszczu / po deszczu). Bez powtórek dwóch ostatnich.
- Do zrobienia: warianty „up” dla większości idle (teraz obrót ku widzowi), siadanie przy ognisku, podnoszenie z ziemi, własne zakończenie snu (siadanie po przebudzeniu), reakcje NPC na taniec.

## Chata leśnika Garrowa i strażnica Sery, wnętrza (8.12.2026), kopie sprzed: backup/przed_domy/, porównanie: domy_przed_po.png. TESTOWANE w prawdziwej grze (headless Chromium + Playwright, bez serwera HTTP)
- Przegląd mapy: z budynków bez wejścia został tylko zwykły dom (104,208). Leśnika i strażnicy jako budynków na mapie nie było. Dom stał się chatą leśnika (nazwa obj.forester_house), a strażnica to NOWY budynek przy trakcie wschodnim (674,232), sprite `guardhouse` (tools/art/guardhouse.py: kamień, łupek, dzwon, sztandar z krukiem, stojak z włóczniami, krata, list gończy, latarnia). Znak „Trakt na wschód” przesunięty na południową stronę drogi, 3 kwiatki pod nowym budynkiem usunięte.
- Grafika wnętrz: tools/art/homes.py (podgląd: `python3 homes.py forester|guard plik.png`), eksport w export_game.py. Chata: ściana z kamienną płytą komina, porożem, mapą lasu z czerwonymi pinezkami; kamienna kuchnia 4 klatki ognia; stół myśliwego; stojak z łukami; łóżko ze skór 3 klatki; rama z wilczą skórą; stos drewna z toporem; sidła; kot Szuwar 2 klatki; podłoga `cabin`. Strażnica: ściana z kratami, sztandarem, tablicą listów gończych, mapą, tarczą i kluczami; biurko z księgą wart; piecyk 4 klatki; cela z kratą; piętrowa prycza 3 klatki; manekin; podłoga `guard` (płyty). Używam też istniejących: stół, stołki, dywan, stojak z bronią, stojak ze zbroją, skrzynie, beczki. 3 rundy krytyki (łóżko i kot, ogień, podłoga strażnicy zlewająca się ze ścianami, drewno wyglądające jak monety).
- Animacje NPC: leśnik i strażniczka dostali klatki cook/repair/count z farm_pell.py (townsfolk.py, manifest `hands` dla forester i guard).
- Mapy: data/maps/forester_interior.json, guard_interior.json (14x12 kafelków), drzwi `gate: forester` i `gate: guard` w hollowmere.json. Walidator: 0 błędów na wszystkich mapach.
- Rutyny (data/npcs.json): Garrow 6–9 w chacie (stół z liczeniem/naprawą, kuchnia), 9–15 las (jak dawniej), 15–17 chata, 17–22 karczma, 22–6 śpi. Sera 6–12 posterunek przy strażnicy, 12–14 w środku (biurko, piecyk), 14–21 posterunek, 21–6 śpi w pryczy.
- Drzwi i silnik: src/ui/homefloor.js + data/homes.json (jedna klasa na oba domy: animacje zsynchronizowane z rutyną, para, wióry, „Z z z”, światło ognia, drzwi zależne od godziny i relacji, komunikaty wejścia), podpięte w main.js. Chata zamknięta, gdy Garrowa nie ma (komunikat z powodem), nocą wchodzi tylko Przyjaciel. Strażnica otwarta 6–21 także pod nieobecność Sery, nocą tylko Przyjaciel.
- Teksty PL/EN (obj/text/home/npc), 2 nowe tematy u każdego: Garrow „Ładna masz chatę” i „Co zaznaczyłeś na mapie?” (flaga heard_whisper_marks), Sera „Kogo trzymasz w celi?” i „Kogo szukają listy gończe?” (wątek wspólny z mapą Garrowa).
- Poprawka przy okazji: assets.js nie przekazywał do gry kafli `farm` (tylko floor/wall/forge), więc dom Pella miał podłogę tawerny. Teraz `...m.tiles`, podłoga farm działa (wizualnie inna niż na zrzutach z poprzedniego etapu).
- Szczegóły i pomysły: decisions.md. Nie ruszałam mini gry kucia.
- Do zrobienia: zwykłe domy mieszkańców (brak NPC i budynków poza tymi); nocny napad z prologu mógłby użyć celi i dzwonu; wilcze skóry i listy gończe do powiązania z zadaniami strażniczki.

- Dźwięk i muzyka (8.12.2026), kopie sprzed: backup/przed_dzwiekiem/. Wszystko generowane w Web Audio, bez plików
  i licencji (CREDITS.md). NIE odsłuchane w przeglądarce (automat zablokował serwer w tej sesji); sprawdzone: składnia
  modułów i przebieg w node z atrapą AudioContext (5 zmian nastroju, ~1500 klatek, bez wyjątków). Do odsłuchania i ocenienia
  przez Anthony'ego (poziomy łatwo zmienić: stałe w ambience.js/music.js, suwaki w menu).
  - src/ui/sfx.js: szyny głośności master/music/sfx/amb + kompresor, vol zapisane w localStorage (vaeldor.vol);
    audioCtx(), bus(), getVol/setVol. Kontekst startuje po pierwszym klawiszu/kliknięciu (wymóg przeglądarek).
  - src/audio/ambience.js: wiatr (z pogody), deszcz (na zewnątrz i stłumiony w środku), ptaki dniem, świerszcze w ciepłą noc,
    sowa, odległy młot (Hollowmere), tawerna (gwar z sylabami, kominek, stukanie kufli, śmiech, skrzypienie), kuźnia (palenisko,
    miech), domy (cichy ogień, skrzypienie), pokój nad tawerną.
  - src/audio/music.js: motyw Hollowmere w D dorycki: dzień (lutnia + flet), noc (wolno, pogłos, pad), tawerna (skrzypce, swing).
    Motywy budowane z losowych fraz względem akordu, po 8 taktach oddech. Zmiana nastroju: wyciszenie 2,4 s i start nowego.
    W domach muzyka stłumiona i cichsza (filtr dolnoprzepustowy), w pauzie ściszona, w deszczu lekko cichsza.
  - src/main.js: audioTick(dt) na początku update (działa też w pauzie i na tytule); window.vaeldor.amb / .music do podglądu.
  - menu pauzy → „Dźwięk”: suwaki Głośność ogólna / Muzyka / Efekty / Otoczenie (A/D lub ←/→, klik +1) i włącz/wyłącz.

## Proporcje: wyższe budynki i drzewa (8.12.2026), wariant B wybrany przez Anthony'ego, porównanie: proporcje_przed_po.png, concept/proporcje_warianty.png
- Problem: bohater 40 px, drzwi domów 20–22 px (karczma 26). Bohater i NPC bez zmian.
- tools/art/buildings.py: słowniki EXTRA (o ile wyższy parter) i DOOR_H (drzwi 37–38 px, karczma 44x26, strażnica 38). Okna, nadproża, latarnie przesunięte w dół. guardhouse.py używa tych samych słowników.
- export_game.py: głębokość podstawy kolizji pomniejszona o EXTRA (obrys na mapie bez zmian, budynki rosną tylko w górę, hollowmere.json nietknięty), zakresy drzwi przesunięte, drzewa ×1,3 (TREE_K, skalowanie najbliższym sąsiadem).
- Kopie sprzed: backup/assets_przed_proporcjami/, backup/*_przed_proporcjami.py. Test: headless Chromium, walidator bez ostrzeżeń na hollowmere.
- Do oceny w grze: nocne wersje budynków i wnętrza przy drzwiach (światła liczone z obrazka), czy NPC w drzwiach nie nachodzą na ościeża.
  - Po odsłuchu Anthony'ego (8.12.2026): wiatr ciszej (ok. połowa), muzyka głośniej (domyślnie 0.9, poziomy motywów x1,6).
    Nowy suwak „Wiatr i pogoda” (vol.wind, 5 = domyślnie, 10 = x2, dotyczy wiatru i deszczu). Ustawienia dźwięku dostępne
    też z ekranu tytułowego (pozycja „Dźwięk”); wspólny kod w src/ui/audiorows.js. Zapis w localStorage (vaeldor.vol).
    Nadal nie odsłuchane po zmianach.

## Karta postaci: ikony atrybutów (8.12.2026), porównanie: karta_atrybuty_przed_po.png, kopie sprzed: backup/*_przed_atrybutami.*
- src/ui/icons.js: 7 ikon 10x10 (attr_str pięść, attr_dex strzała, attr_int księga, attr_con tarcza z sercem, attr_per oko, attr_cha korona, attr_luck koniczyna), nowe litery palety s/S (skóra). sheet.js: zamiast skrótu ikona (title = skrót), pełna nazwa zostaje, centrowanie w wierszu w style.css.
- Atak i Obrona zaokrąglone do 1 miejsca (fmt1 w sheet.js). Zakładki nie są ucięte w oknie 1280x720; zrzut Anthony'ego był przycięty u góry.

- Nowy układ Hollowmere, palisada, mapa świata (8.12.2026), porównanie: hollowmere_uklad_przed_po.png, szczegóły w decisions.md:
  - mapa 62x48, 6 budynków w dwóch rzędach, plac ze studnią, palisada z 4 bramami i wieżyczkami (palisade.py, export_palisade.py), las wokół; walidator 0/0, wejścia i wyjścia wszystkich wnętrz sprawdzone w przeglądarce.
  - skrypt tools/relayout_hollowmere.py odtwarza układ z backup/przed_ukladem/ (zmiany pozycji budynków robić w BUILD, potem uruchomić ponownie).
  - mapa świata: klawisz M (src/ui/worldmap.js, flags.map w zapisie, wpis w Sterowaniu). Nie ma jeszcze zdarzeń odkrywających kontynenty (API discover gotowe).
  - NIE zrobione: brama zachodnia/wschodnia bez belki (tylko słupy), zamykanie bram nocą, pozycje NPC wewnątrz wsi poza opisanymi w skrypcie sprawdzone tylko wyrywkowo.

## Ikony atrybutów v2 (8.12.2026), porównanie: karta_ikony_v2.png (v1: karta_atrybuty_przed_po.png)
- Medaliony 18x18 (złota obwódka ze światłem z lewej-góry, ciemny dysk) z symbolami 12x12: pięść, strzała, księga, tarcza z sercem, oko, korona, koniczyna. Wyświetlane w skali 2 (36 px). Dane w src/ui/icons.js (attr_*), icon() obsługuje teraz dowolny rozmiar (z liczby wierszy). Nowe litery palety m/M/q (medalion), a, h, j, e, z. Generator w scratchpadzie nie jest w repo; mapy znaków są w icons.js.
- Kopia v1: backup/icons_przed_atrybutami.js (to wersja sprzed v1, nie v1).

## Rozmowy: wolniejsza przyjaźń i kategorie tematów (8.12.2026)
- Relacje: przyrost = połowa wartości tematu (zaokrąglone w górę), maks. +3 dziennie od jednego NPC (state.gainToday); progi poziomów: Znajomy 30, Przyjaciel 65, Powiernik 90 (relations.js). Straty bez zmian.
- Menu rozmowy (dialogue.js): gdy tematów >5, ekran główny pokazuje kategorie (Rozmowa, Handel i usługi, Plotki i okolica, Osobiste) + pożegnanie; w podmenu pozycja „Wróć". Kategoria wg tp.cat albo heurystyki catOf (akcja = usługi, listy ID PERSONAL/GOSSIP).
- Podpowiedź klawiszy: wszystkie teksty pomocy w pl.json są po polsku (ui.help też); angielski tekst pojawia się tylko gdy w localStorage jest vaeldor.lang=en (klawisz L przełącza). Nie odtworzono w przeglądarce, brak testu graficznego (oszczędność tokenów).

## Latarnie przy bramach i wieżach (8.12.2026)
- Po uwagach właściciela zostały tylko 2 latarnie (po jednej przy bramie północnej i południowej, x=446). Więcej dopiero jako warianty grafik po resecie limitu.
- NIE zrobione: skrzydła bram (otwarte/zamknięte), strażnicy na murach — wymagają nowej grafiki.

## Linia wzroku wrogów i podpowiedź [E] (8.12.2026)
- enemy.js: lineClear() próbkuje odcinek wróg–gracz co 10 px po kolizji świata; palisada/budynki blokują wykrycie (canSee).
- style.css: #hud-hint przeniesiony na górę ekranu (top 14px), żeby nie zasłaniał wejść do budynków. Nie sprawdzone w przeglądarce.

## Przebudowa HUD: makiety (8.12.2026), pliki: concept/hud/*.png, źródło tools/hud_mockup/index.html (render: ?s=A|B|var|fonts&font=Nazwa)
- Etap 1 tylko makiety (bez zmian w grze): wersja A „Pergamin” (jasne wnętrza), wersja B „Ciemna stal”; obie z unikatowymi ramkami dla 3 elementów (panel gracza z kolorem klasy i emblematem, panel miasta wg wielkości osady i godła kontynentu, sakiewka brąz/srebro/złoto), nowym kompasem 23x23, nowym srebrnikiem i popupami bez ramek.
- Czekam na wybór wersji i czcionki (Metamorphous / Grenze / Almendra / Texturina; kandydaci w tools/hud_mockup/fonts, do gry trafi tylko zwycięzca z OFL).
- ZAŁOŻENIA: progi sakiewki (<1 korona brąz, <50 koron srebro, reszta złoto), neutralny emblemat = pierścień Zasłony, godło Ardenmarku = dąb.

## HUD v2 wdrożony (8.12.2026), wersja A + czcionka Grenze, porównanie: hud_przed_po.png, makiety: concept/hud/
- Jedna czcionka w całym UI: Grenze (fonts/, wagi 400/600/800, OFL); Pirata One i Alegreya usunięte (kopia: backup/fonts_przed_grenze/). Zmienne --font-head i --font-body wskazują Grenze; worldmap.js też.
- src/ui/hudart.js: ramki rysowane pikselami (drawFrame/attachFrame, kanwa .pbg za elementem), tabela RIM (klasa, wielkość osady, kwota), emblematy klas, medalion, godła kontynentów (CONT), kompas, klawisz E.
  - Panel gracza (status.js): kolor ramki i emblemat wg flags.char.cls (neutralny pierścień, mag laska, wojownik miecz, łucznik łuk; topór tylko w makiecie), kolor paska PD wg klasy, linia z nazwą klasy.
  - Panel miasta (hud.setTown(size, cont)): wioska = drewno, miasto/stolica = kamień z krenelażem; godło kontynentu w rogu. Na razie stałe village/ardenmark (main nie wywołuje setTown, brak danych o osadach).
  - Sakiewka: brąz <100 sr, srebro <5000 sr, złoto reszta (ZAŁOŻENIE robocze). Nowy srebrnik w icons.js (coin_silver).
  - Kompas 23x23: jasna tarcza, róża, N/E/S/W, igła czerwono-niebieska (czerwony grot = kierunek patrzenia).
  - Popupy bez ramek: podpowiedź [E] = klawisz + tekst nad głową gracza (hud.setHint(text, anchor)), komunikaty (hud-message) jako tekst z obrysem na miękkim cieniu.
- NIE zrobione: dialog, sklep, karta i inne okna zostały z ramkami pergaminowymi (tylko nowa czcionka); wywołanie setTown dla innych osad; test na małym ekranie (--px 2).

## Dolna krawędź HUD i sloty (8.12.2026), porównanie: concept/hud/sloty_v1_v2.png
- Naprawione nachodzenie panelu gracza na sloty: panel węższy, a status.js (layoutBottom) układa pasek slotów na środku, ale między panelem gracza a sakiewką (ResizeObserver + resize okna). Sprawdzone 1280x720, 900x560, 640x480, 1920x1080.
- Sloty (ciemne, 2 różne bryły do wyboru): ?sloty=1 kamienna wnęka w żelaznej oprawie ze złotymi narożnikami i plakietką numeru na górze, ?sloty=2 okrągłe medaliony na skórzanym pasie z nitami. Rysowane w hudart.js (slotNiche, slotMedal, slotBelt).
- #hotbar = #hb-items + #hb-skills (puste, miejsce na ikony umiejętności z wątku walki; dokładać tam .slot, układ sam się dopasuje).
- W drzewie roboczym były w tym czasie cudze, niezacommitowane zmiany walki (main.js, player.js, combat_rules.js, brak data/combat.json), przez które gra się nie uruchamiała; sloty testowałam na kopii HEAD + moje pliki.

## Walka 2: rytm, charakter wrogów, umiejętności (8.12.2026)
Kopie sprzed: backup/przed_walka2/. Podgląd nowych wrogów: walka2_wrogowie.png. NIE uruchomione w pełnej grze (automat blokuje serwer):
sprawdzone składnią, symulacją AI w node (`node tools/combat_sim.mjs`, 29 sprawdzeń w obu trybach, wszystkie OK) i podglądem sprite'ów.
Do sprawdzenia przez Anthony'ego w grze: odczucie rytmu, balans A/B, pozycje nowych spawnów (są nudgowane na wolny teren), położenie tarczy i łuku na sprite'ach.
- **Dwa tryby**: A „zwinna” (domyślny), B „ciężka/soulslike”. Przełączanie: **F8**, `?walka=A|B` albo localStorage `vaeldor.combatMode`; ikonka trybu przy pasku umiejętności. Wszystkie liczby w `data/combat.json` (src/world/combat_rules.js: `M()`).
- **Kondycja**: każdy cios kosztuje (B ×1,6), po wydatku regeneracja stoi 0,45 s (B 1,0 s, w B także podczas gardy).
- **Rytm**: pierścień pod stopami zbliża się w trakcie zamachu i zapala się w oknie „w punkt” (main.js `tryAttack`, fx.setCue). Cios w oknie: +28% obrażeń (B +40%), zwrot kondycji, kolejny cios od razu; w środku: zapamiętany; zbyt wcześnie: potknięcie (blokada, strata kondycji, pochylona poza, szary pierścień). A: finisher co 3. cios serii; B: finisher tylko po ciosie w punkt.
- **Wrogowie**: wilk ('pack') okrąża gracza w przeciwnych kierunkach i atakuje po kolei (A: 2 naraz, B: 1 i tylko gdy gracz jest otwarty); rozbójnik z tarczą ('shield', nowy sprite bandit_shield) blokuje frontalnie, poise (pasek złoty pod HP) pęka po 4–6 blokach, garda pęknięta = x1,5 i pewny krytyk, tarcza obraca się z ograniczoną prędkością (można go obejść), opuszcza ją na czas ciosu; łucznik ('archer', sprite archer) trzyma dystans, ucieka przed zwarciem, celuje z przerywaną linią, namiar blokuje na 0,3 s przed strzałem (unik na K trafia w idealny unik), strzała blokowana przez przeszkody, gard/parowanie działają.
- **Telegrafy**: pas ostrzegawczy na ziemi (żółty, pomarańczowy, czerwony), „!” nad wrogiem, migotanie, dźwięk.
- **Umiejętności** (pasek ikon obok slotów, src/ui/skillbar.js): **Q Doskok** (samonaprowadzanie, ciężkie cięcie na końcu), **R Wir** (4 cięcia obrotem, obrażenia dookoła), **G Rozbicie** (wolny cios łamiący gardę każdego tarczownika, ogłuszenie). Koszt kondycji i odnowienie z combat.json, mnożniki trybu.
- **Pod przyszłość**: `stances` (postawa broni: light/default/heavy, pole `stance` w items.json, domyślnie z rodzaju broni) i `weaponMods` (modyfikatory umiejętności per broń) w combat.json, pole `elem` w przedmiocie jeszcze nieużywane.
- Spawny: 11 wilków w stadach po 2–3, rozbójnik z tarczą (720,716), rozbójnik (860,702), łucznik (790,740). Grafika wariantów: tools/art/export_enemies.py (tylko te dwa arkusze, nie rusza reszty zasobów).
- Teksty PL/EN, dźwięki (cue, tell, block, shatter, twang) dopisane; sterowanie w menu pauzy.

## Serce, liczniki i skille (8.12.2026), zrzut: concept/hud/serce_sloty_skille.png
- orb.js przerysowany: kanwa 68x68, środek na granicy pikseli (symetria lustrzana), łuki stałej grubości 5 px, odstęp 3 px od medalionu, poziome złote zakończenia na CY±19, wypełnienie poziomymi liniami od dołu; serce wyśrodkowane w medalionie. Panel gracza nie nachodzi na orba (margines +3 px), #vitals wyrównany do środka w pionie.
- Szybkie sloty: ilość jako „×N” w rogu medalionu (tylko gdy >1), bez plakietek pod slotem. Skille (skillbar.js) w tym samym medalionie z czerwonym pierścieniem (slotMedal 'blood'), koszt kondycji tylko w podpowiedzi (title, klucz combat.cost), odnowienie = ciemniejący wycinek kołowy (conic-gradient, --cd) + liczba sekund. Wariant ?sloty=1 (wnęka) zostaje tylko dla szybkich slotów, można usunąć.

### Walka 2, test w prawdziwej grze (8.12.2026, headless Chromium + Playwright, page.route)
- Sprawdzone w grze: rytm (cios w oknie = perfect, klikanie = potknięcie, oba tryby), Q/R/G, tarczownik (blok, pęknięcie gardy, telegraf), stado wilków, łucznik (linia strzału, strzała w locie), 0 błędów w konsoli. Porównanie: walka2_przed_po.png.
- Poprawki po zrzutach: telegraf ciosu to teraz klin z szewronami (wilk/bandyta) i przerywana linia z celownikiem (łucznik), Wir ma pierścień cięcia, szerszy bok tarczy, pasek HP wrogów wyżej.

## Mury i miasto: 2 koncepcje do wyboru (8.12.2026), makiety: miasto_mur_A.png, miasto_mur_B.png (obecnie: miasto_mur_obecnie.png)
- Tylko makiety, NIC nie zmienione w grze/mapie. Kod sprite'ów: tools/art/wallkit.py (kamień, gonty, deski, mech, 5 wariantów oświetlenia: wall_torch, brazier, hang_lantern, post_lantern, pitch_pot), walls_a.py (A: starożytny kamienny mur z blankami, machikułami, kratą, wrotami), walls_b.py (B: kamień + drewno, zadaszona galeria ze strażnikiem w otworze, bramownica z dachem), walls_mock.py (render makiet: `python3 walls_mock.py A|B out.png`).
- Po wyborze zostaje: eksport sprite'ów do assets (export jak export_palisade.py), przebudowa obiektów muru w hollowmere.json (warianty losowo), strażnicy na murze (A: rysowani przed murem na wysokości chodnika; B: na wierzchu, przycięci do otworu galerii), wrota otwarte/zamknięte wg time (zamknięte = kolizja, furtka i strażnik przepuszczają nocą), pochodnie z lights, walidator.

## Pell naprawia na dworze (9.12.2026), kopie sprzed: backup/przed_naprawy/, porównanie: pell_naprawy_przed_po.png. TESTOWANE w grze (headless Chromium, trasa i efekty sprawdzone zrzutami)
- Rutyna farmera (data/npcs.json): 5–8 dom, 8–11 NA DWORZE, 11–13 dom, 13–16 NA DWORZE, 16–18 dom, potem karczma i sen jak dawniej. Slot dworu (mapa hollowmere, `faceNear`) to cykl: wychodzi z drzwi (stop 0), idzie przez bramę zagrody do losowej pracy i wraca po następną (jak po narzędzia).
- 5 prac (pole `job`): naprawa dolnej beli płotu (młotek, wióry), wbijanie słupka kijanką przy zachodnim płocie (kurz, drzazgi), naprawa wozu (młotek), strzecha z drabiny (drabina pojawia się przy ścianie, Pell wchodzi plecami do widza, wciska snop słomy, sypie się słoma), ostrzenie kosy o brusek przy beczce (iskry). Dźwięki: thock, thud, rustle, scrape (sfx.js), tylko gdy gracz < 240 px.
- Grafika: tools/art/farm_pell.py (anim maul, sharpen, thatch tylko dla farmera, flaga work), eksport samego farmera: tools/art/export_farmer.py (nie rusza reszty assetów). Drabina rysowana kodem w farmfloor.js (ladderImg).
- Silnik: npc.js (`lift` = wysokość nad ziemią, wchodzenie/schodzenie, `faceNear`: przy graczu przerywa pracę i patrzy), farmfloor.js (outdoor(), burst(), sortables() drabiny), main.js (jedna linia: farm.sortables()).
- Pomysły: nie pracować w deszczu/śniegu (potrzebna pogoda w npc.update), wariant „up” dla młotka, praca na polu (etap 5).

## Kompas i monety (9.12.2026), porównanie: concept/hud/kompas_monety_przed_po.png, koncepcje: concept/hud/kompas_monety_A_B.png
- Kompas 37x37 (wariant A „tarcza nawigatora”: złota listwa, ciemny pierścień ze złotymi literami 5x6, jasna tarcza z różą, igła czerwono-niebieska). Klatki 4 kierunków generuje tools/art/hud_compass.py (`python3 hud_compass.py js ../../src/ui/compassart.js`), rozmiar w CSS przez --cw/--ch/--cy ustawiane w status.js.
- Monety 16x16 (jedna bryła, 3 metale; rant ze światłem z lewej-góry, rowek, relief): miedź = rąbek, srebro = pierścień, złoto = wieniec laurowy z literą V (wybrane z 3 koncepcji: korona z rubinami / wieniec z V / gwiazda róży) (generator coin16 w hud_compass.py; wcześniejsza wersja 10x10 zastąpiona po prośbie o większą, bogatszą monetę). Dane w compassart.js (COINGFX), wpięte w icons.js. Miedziaka nie ma jeszcze w sakiewce (money() pokazuje korony i srebrniki).
- Test w grze headless: 0 błędów w konsoli, kompas i sakiewka OK. Usunięte stare SILVER_NEW/COINPAL z hudart.js.

- Świetliki (9.12.2026): wcześniej ich NIE BYŁO jesienią (spawn tylko wiosna/lato), a błysk był 1 px.
  Teraz (src/gfx/ambient_fx.js): wszystkie pory poza zimą (jesień 55, wiosna/lato 85), poświata
  żółto-zielona sprite 13x13 w 4 poziomach rysowana 'lighter', jasny rdzeń, nierówny rytm (dwie fale
  na świetlika, własne okresy i fazy), ciemny punkt ciała między błyskami. Porównanie: swietliki_przed_po.png.

## Warianty obiektów miasta: 2 koncepcje do wyboru (9.12.2026), arkusze: concept/props/A_ludowe_rzemioslo.png, B_kute_zelazo_kamien.png, noc: swiatla_noc.png
- Tylko koncepty, NIC nie zmienione w grze/mapach/tawernie. Zasada Anthony'ego: wiele wariantów każdego modelu, żeby miasto się nie powtarzało.
- Kod: tools/art/propkit.py (wspólne: vshade, box, ball, disc, rock, fire = płomień emisyjny rysowany PO obrysie), props_a.py, props_b.py, props_mock.py (`python3 props_mock.py A|B out.png [skala]`), props_night.py (nocna makieta świateł).
- A „Ludowe rzemiosło” (drewno, wiklina, glina, sznur, słoma, suchy kamień): pochodnia na palu, kaganek na wysięgniku, latarnia z rogu na kiju, palenisko w kręgu kamieni; płoty: sztachety, plecionka, krzyżak z kory, suchy murek; beczki: sznurowana, na deszczówkę, z jabłkami, baryłka na koźle; skrzynie: kosz wiklinowy, skrzynka z rzepą/kapustą, stos ze workiem; ławki: na pniakach, z oparciem, z połowy kłody; studnie: z daszkiem słomianym, żuraw, drewniana z klepek.
- B „Kute żelazo i kamień” (ciosany kamień, łupek, ciemne okute drewno, złoto i szkarłat): gotycka latarnia, kamienny kosz ogniowy z runą, trójnóg z czarą, kinkiet z rękawicą; płoty: kute pręty z grotami, mur z panelem herbowym, słupki z łańcuchem; beczki: okuta z plakietką, smołowa z pieczęcią, tun na kołysce; skrzynie: okuta, kufer z łukowym wiekiem, kupiecka z pieczęcią; ławki: kamienna, kuta z medalionem, gotycka; studnie: ostrołuk z łańcuchem, pod łupkowym dachem, studnia-fontanna.
- Płoty to kafelki 16 px (słupek z lewej, łączą się w rząd); światła mają klatki płomienia (parametr frame 0..3). Piksele płomienia = gold[2],[3] (emisyjne).
- Po wyborze zostaje: eksport do assets (jak export_palisade.py), podpięcie wariantów losowo wg miejsca (np. A na wsi/farmie, B w centrum i przy murach – można mieszać), kolizje i punkty świateł (lights) w mapach, ewentualnie dalsze warianty (płoty pionowe/rogi/furtki, ławki odwrócone, więcej beczek).

## Piętro tawerny (9.12.2026), kopie sprzed: backup/przed_pietro/, podgląd: pietro_hol.png (koncepcje: pietro_A_B.png). TESTOWANE w grze (headless Chromium: hol, drzwi, blokada cudzego pokoju, wyjście)
- Wg szkicu Anthony'ego: pokoje są UKRYTE (osobne mapy ładowane po wejściu), na piętrze jest otwarty hol `tavern_hall` (22x13): blok 3 drzwi z numerami po lewej, kominek + 2 fotele na dużym dywanie, kącik książkowy (2 regały, stolik, fotel), stoliki, świeczniki, rośliny, schody w dół w prawym dolnym rogu (exit do tavern_interior).
- Pokoje: `tavern_room` (nr 1, skromny, stary pokój z dodatkami), `tavern_room2` (nr 2, łoże z baldachimem, szafa, biurko), `tavern_room3` (nr 3, łóżko gościa, stojak na broń, stół). Schody na dole prowadzą teraz do holu (gate "inn": tylko z ważnym pokojem).
- Numer pokoju przydziela Odo/nocny karczmarz przy wynajmie (flags.inn.room losowo 1-3, w dialogu temat room_num1..3); wchodzi się tylko do swojego pokoju (E przy drzwiach, gate room1..3, komunikat inn.room_locked), łóżko i odrodzenie wg numeru (main.js bedSpot(), ROOM_MAPS). Łóżko w pokoju = obiekt o nazwie obj.bed (dowolny sprite).
- Silnik: map.js obsługuje `skin` + `skinLegend` (odmiany kafelków ścian: ceil = strop bloku, part_front = ściana z boazerią, void). Kafelki w wierszu 10 tiles.png.
- Grafika: tools/art/upper_kit.py (generatory), export_upper.py (eksport bez ruszania reszty), upper_mock.py (makiety: `python3 upper_mock.py A|B|H out.png`). Koncepcja B (poddasze) odrzucona, jej sprite'y (roof_face, bunk, cot, hanging_rack...) zostały w upper_kit.py na przyszłość (np. strych w innej osadzie).
- Do sprawdzenia przez Anthony'ego: wygląd snu w łóżku z baldachimem (pokój 2) i łóżku gościa (pokój 3), pozycje mebli, czy hol nie za duży przy małym oknie. Sprite'y A (doorway, balustrade, runner, wall_face 1-3) wyeksportowane, na razie nieużywane.
- Pomysły: NPC-goście w pokojach (nocą), księga gości z numerami, pokój kupiecki droższy, półka ze złamanym kuflem (tankard_shrine) w holu.
- ZMIANA (9.12.2026, na prośbę Anthony'ego): zamurowany blok pokoi USUNIĘTY. Hol `tavern_hall` to jedna wolna przestrzeń, 3 drzwi (door_side1-3) wiszą w tylnej ścianie (hall_wall 20 kafelków), E przy drzwiach = wejście do pokoju jak do domu; wyjście z pokoju wraca pod te drzwi. Odzyskane miejsce: kącik ze stolikami i dywanikiem po lewej, rośliny. Skin kafelków (ceil/part_front) w map.js zostaje, nieużywany.
- Testowe pieniądze: `?srebro=500` w adresie (np. index.html?srebro=500) dodaje srebrniki przy starcie, a w konsoli przeglądarki `vaeldor.giveMoney(500)` w dowolnej chwili (100 sr = 1 korona).
- Latarnia z rogu (9.12.2026): stara wersja odrzucona (gruba, niesymetryczna). Trzy nowe, wszystkie zaakceptowane przez Anthony'ego i wchodzą do zestawu A jako warianty: a_horn_tin (puszka), a_horn_wood (drewniana klatka), a_horn_hex (przenośna). Kod: tools/art/props_horn.py, podgląd concept/props/horn_lantern_3_projekty.png.

## Panel lokacji zwijany (9.12.2026), porównanie: lokacja_A_B.png, kopie sprzed: backup/przed_pietro/hud.js, style.css
- Numery pokoi wróciły na nadproża drzwi (tabliczki nisko na drzwiach odrzucone). Problem: panel lokacji zasłaniał górną część świata.
- hud.js initLocPanel(): pełny panel pokazuje się na starcie i przy każdej zmianie lokacji (5-6 s), potem się zwija, rozwija po najechaniu myszką (klasa .open, animacja top-unroll bez clip-path, bo clip psuł hover). Tryby: `?lok=A` (domyślny: tytuł lokacji na środku ekranu jak w Elden Ring + mały pasek z kompasem i godziną) lub `?lok=B` (zwija się do samego medalionu kompasu z godziną pod spodem). Wybór też z localStorage `vaeldor.locMode`. Do wyboru przez Anthony'ego, potem usunąć drugi tryb.
- Latarnie z rogu, skala (9.12.2026): duże wersje (30 px) za duże przy domu i beczce, dodane małe (10-12 px, 15-17 px wysokości) w tools/art/props_horn_s.py (horn_wood_s, horn_tin_s, horn_hex_s): ściana/wysięgnik, kij, beczka. Duże zostają na słupy i latarników. Makieta: concept/props/latarnie_w_uzyciu_male.png (skrypt props_scene.py).
- Latarnie z rogu v2 wg inspiracji Anthony'ego (9.12.2026): tools/art/props_horn_v2.py (horn_classic sześciokątna zwężana, horn_bell dzwonowa, horn_cage sztormowa; 14x22, szyba z gradientem żaru). Makiety: concept/props/latarnie_v2_zblizenie.png i latarnie_v2_w_uzyciu.png (skrypt props_scene.py). Czeka na decyzję, które wchodzą do zestawu A zamiast małych wersji z props_horn_s.py.
- Panel lokacji, uzupełnienie (9.12.2026): tryb A usunięty, zostaje B (medalion). Duży napis lokacji (hud.js setLocation(name, outdoor)) pojawia się tylko przy wejściu do INNEGO nazwanego obszaru na zewnątrz (Hollowmere, Skraj Szeptającego Lasu, Droga do kopalni, kolejne regiony z mapy), nigdy w budynkach i pokojach, a powrót z budynku do tego samego obszaru go nie wywołuje. Panel kompasu rozwija się przy każdej zmianie nazwy. Nowy region na mapie zewnętrznej (data/maps/hollowmere.json -> regions) dostaje napis automatycznie.
- Latarnie z rogu ZATWIERDZONE (9.12.2026, v3 po researchu): w zestawie A jako a_horn_classic, a_horn_bell, a_horn_cage (props_horn_v2.py, 14x22). Wcześniejsze wersje (props_horn.py duże, props_horn_s.py małe) odrzucone, zostają w repo tylko jako kod. Stała zasada: przed każdym nowym modelem research „pixel art” + nazwa (pamięć projektu).
- Research i poprawki zestawów (9.12.2026): beczki (A i B) mają teraz wygięte obręcze (perspektywa 3/4) i cień obręczy na klepce; ciepły kamień STONEW (propkit.recolor) dla suchego murka i studni A. Z researchu: tilesety płotów mają zwykle elementy modułowe (narożniki, T, furtki, wersje zniszczone) – to jeszcze do zrobienia dla wybranego zestawu. Do dopracowania: kosz wiklinowy, suchy murek (za brudny), ławka z kłody.
- Anthony zaakceptował poprawki beczek i studni (9.12.2026). Wciąż otwarte: wybór zestawu A/B/mieszanie, eksport do assets, moduły płotów, kosz/murek/ławka z kłody.

## Ekwipunek v2: 12 slotów, żywioły, gniazda (9.12.2026), kopie sprzed: backup/przed_ekwipunkiem2/
- Sloty (character.js SLOTS): głowa, tors, dłonie, nogi, buty, płaszcz, broń, tarcza, pas, amulet, 2 pierścienie (ring1/ring2; item.slot 'ring' trafia w pierwszy wolny; stary zapis z jednym `ring` migruje się sam).
- Model pod modułowość (items.json): wtype (sword/dagger/mace/spear/axe/bow/staff), hands 1|2 (dwuręczna zdejmuje tarczę i odwrotnie), sockets = liczba gniazd, kamień = cat 'gem' + gem {elem, power}; zarezerwowane `parts` (człony broni) i `look`. Wprawione kamienie w flags.char.mods[slot].gems, wracają do plecaka przy zdjęciu przedmiotu.
- Kamienie: w broni = obrażenia żywiołu (derived().elem, derived().hit = atak + żywioł, używa walka w main.js:471), w zbroi/ozdobie = odporność (res). Nowe przedmioty: rękawice, płaszcz podróżnika, pas, srebrna obrączka, włócznia myśliwska (dwuręczna, gniazdo), odłamki żaru/lodu/burzy (Maeve ma w zapasie). Miecz ma gniazdo.
- Włócznia: WEAPONS.spear w combat_fx.js (zasięg 31, wąski łuk, drzewiec + grot), stance 'reach' i weaponMods.spear w combat.json.
- Okno (sheet.js): układ „Zbrojownia” wybrany przez Anthony'ego 9.12.2026 (pancerz z nazwami, stojak na broń z gniazdami, rząd ozdób); układ „Lalka” usunięty. Plecak: kamień + E wprawia go (do zaznaczonego slotu, potem broni); K lub klik w kamień wyjmuje. Zrzuty: concept/ekwipunek/.
- Sprawdzone: logika w Node i w przeglądarce (serwer lokalny za zgodą Anthony'ego): oba układy renderują się, zakładanie, kamienie i płaszcz działają, brak błędów w konsoli. Niesprawdzone: włócznia w walce.
- Nie ma jeszcze: wyglądu sprzętu na sprite'ie bohatera (wymaga warstw/zamiany palet), efektów wizualnych żywiołu w walce, kuźnia nie zna slotów dłonie/płaszcz, składanie broni z członów.
- DECYZJA Anthony'ego (9.12.2026): zestaw A = WIOSKI, zestaw B = MIASTA. Dopracowane: kosz wiklinowy, suchy murek (ciepły kamień), ławka z kłody. Dodane moduły płotów (tools/art/props_modules.py): końcówki słupków (a_fence_picket_end, a_fence_buck_end, b_fence_iron_end, b_fence_stonecap_end, b_fence_chain_end), furtki zamknięte a_gate_picket i b_gate_iron (32 px). Podgląd: concept/props/moduly_plotow.png.
- EKSPORT (bez wpinania do gry): concept/props/export/wioska_A/ (44 PNG) i miasto_B/ (35 PNG), światła jako name_f0..f3. Nic nie dodane do assets/ ani manifestu. Następny krok po zakończeniu wątku tawerny: kopiowanie do assets/sprites, wpisy w manifest.json (kotwica = środek dolnej krawędzi, płoty kafelek 16 px), kolizja tylko podstawy, światła z lights, losowe warianty wg osady.

## Sklep Maeve: ceny i tabliczki (9.12.2026), kopie sprzed: backup/przed_sklep_ceny/, porównanie: sklep_ceny_przed_po.png. TESTOWANE w grze (headless Chromium)
- Przyczyna: assets.js gubił pole `tag` z manifestu, więc stoisko owoców miało pustą tabliczkę na kiju, a cena lądowała na losowo przyklejonej ciemnej płytce; płytki innych stoisk zasłaniały towar (słoiki, skrzynie).
- Naprawa: oprawna kredowa tabliczka 15x8 wypalona w sprite'ach 5 stoisk (shop_interior.py: slate(), TAGS; export_game.py przekazuje tag), assets.js przekazuje `tag`, shopfloor.chalk centruje monetę + cyfry (bez monety przy 3 cyfrach). Regał z pieczywem dostał szafkę pod półkami (tabliczka) i niższe pole nad bochenkami, stoi na y=90 (nie zasłania tablicy okazji dnia). Tablica okazji: ikona, stara cena przekreślona ukośnie, strzałka, nowa cena.
- Eksport zrobiony na kopii w scratchpadzie; do assets/ wgrane tylko st_*.png i ich wpisy w manifest.json (nie ruszano tawerny).

## Zestaw A wpięty do Hollowmere (9.12.2026), kopie sprzed: backup/przed_rekwizyty/ (mapa + manifest)
- Skrypt: tools/art/export_props_a.py (sprite'y assets/sprites/pa_*.png, wpisy w manifest.json tylko dopisane; mapa hollowmere.json: 3 beczki -> pa_barrel_rope/rain/apples, 3 skrzynie -> pa_crate_veg/stack/basket, 4 skrajne latarnie (90/894 x 364/432) -> pa_torch z płomieniem i światłem). Rozmiary i bazy kolizji jak u zastąpionych obiektów.
- NIE przetestowane w uruchomionej grze (automat zablokował serwer): sprawdzone tylko statycznie (sprite'y w manifeście, pliki istnieją). Do sprawdzenia przez Anthony'ego: wygląd w grze, latarnie nocą, kolizje.
- Nie ruszone: płoty (Pell naprawia belki), studnia, budynki, mapy wnętrz. Zestaw B (miasta) tylko w concept/props/export/miasto_B/.
- TEST w grze (headless Chromium, Python Playwright, serwer lokalny za zgodą Anthony'ego): Hollowmere z zestawem A, 0 błędów w konsoli, walidator mapy bez błędów, pochodnie świecą nocą, beczki na miejscu. Zrzuty: concept/props/w_grze_noc_*.png.

## Zwierzęta: koncepcje stylu (9.12.2026), TYLKO grafika, nic nie wpięte do gry
- Silnik: tools/art/animals_core.py (bryły + dwa renderery A/B, siatka dowolnego rozmiaru, lustro na lewo). Koncepcja A „Bryłowy” (animals_a.py): naturalne proporcje, dithering, selektywny obrys; kot 26x20 (ginger/black/grey/calico/tux; chód, idle, siedzenie, sen), kura 16x15 (brown/white/speckled/black) i kogut, koń pociągowy 52x50 (bay/chestnut/grey/black/pinto; chód, pasienie). Koncepcja B „Kreskówkowy rzemieślnik” (animals_b.py): krępe, duża głowa, twarde pasma, kolorowy obrys, duże oko; kot, kura, kogut, koń.
- Podglądy: concept/zwierzeta/A_v2.png, B_v1.png. Czeka na wybór A/B (lub mieszanie), potem reszta (pies, kaczki, gęsi, świnie, krowy, owce, kozy, osioł, ptaki, myszy, pszczoły). Do poprawy: pasienie konia (głowa ginie w szyi), wyraźniejszy chód kotów A, widok z przodu/tyłu (na razie tylko z boku). Research: tylko wyniki wyszukiwania (itch/OpenGameArt: paczki 32x32, 4 kierunki), bez oglądania obrazów.
- Moduł zachowań zwierząt (9.12.2026): src/entities/animals.js (niezależny od grafiki i mapy, NIE wpięty). Klasa Animal(gatunek, x, y, {home, seed}) + spawnGroup(gatunek, n, home, liczbaWariantów, seed) losuje wariant wyglądu. Stany: idle/busy (dziobanie, pasienie, siedzenie...)/walk/flee/sleep/attack/follow; ucieczka przed graczem, ptaki wzlatują, gęś atakuje, pies może iść za graczem (a.follow = true), sen w nocy, kolizja przez ctx.blocked(x,y), dom i zasięg, owce trzymają stado. Wynik do rysowania: x, y, dir, anim (nazwy animacji = lista busy w SPECIES), variant. Test: node tools/test/animals_test.mjs (17 gatunków OK). Do zrobienia przy wpinaniu: rysowanie wg anim/dir, sortowanie po stopach, kolizje z obiektami mapy.

## NPC tła 2 (9.12.2026): bywalcy tawerny i tłum na ulicach
Przetestowane w przeglądarce (Live Server 5500): tawerna 21–22 i Hollowmere 10:00, brak błędów w konsoli. Zrzuty: concept/bg/.
- Grafika: tools/art/bg_folk.py (generator modułowy: fryzura x zarost x ubiór x fartuch x sylwetka x paleta ze zgaszonymi rampami, 16 męskich + 12 żeńskich wariantów `cr_m00..`, tagi cold/warm), eksport tools/art/export_bg.py -> assets/bg_*.png + assets/bg_manifest.json (osobny od export_game.py; assets.js dokleja go do manifestu). Research „pixel art” (paczki NPC: wymienne części + wspólna paleta + rekwizyty) w nagłówku bg_folk.py.
- Tawerna (data/npcs.json, bg:true, bark): bard z lutnią 18–23 (klatki `play`, nuty), gracze w kości przy stole zachodnim 17–2 (dicer1 + drunk1, kości rysuje src/ui/tavernlife.js, okrzyki w dymkach), zmęczony gość na ławie 18–3 (benchman), pijak przy ladzie 16–1 (leaner, kołysanie slot.sway), śpiący włóczęga w kącie 21–7 (anim `sleep`, „Z z z”). slot.fixed = NPC nie odwraca się do gracza. E = zaczepka jak u innych bg NPC.
- Tłum: src/entities/crowd.js + data/crowd.json (trasy, gęstość wg godziny). Liczba zależy od godziny i deszczu/śniegu, wygląd od pory roku (zimą/deszczem kaptury i długie rękawy), wieczorem wchodzą do tawerny i z niej wychodzą (fade przy drzwiach), losowe postoje. Walkerzy są w collision.dynamic i omijają studnię (trasy sprawdzone walidacją). Walker zablokowany >9 s znika.
- Dymki: src/ui/bubbles.js (HTML nad kanwą, CSS na końcu style.css). Treści: data/i18n/bg_pl.json i bg_en.json GENEROWANE przez tools/gen_bg_texts.py (edytuj skrypt!); i18n.js dokleja pliki bg_*. Kategorie: dzień/ranek/wieczór/noc, deszcz, śnieg, pora roku, targ, do tawerny, powitanie.
- Pliki wspólne z wątkiem ekwipunku, w których zmieniłem tylko drobne fragmenty: src/main.js (import + 6 wstawek crowd/bubbles/tavernLife), src/gfx/assets.js (manifest tła + tag), style.css (dopisek na końcu), src/core/i18n.js.
- Pomysły dalej: dzieci i psy w tłumie, latarnik wieczorem, rozmowy dwóch przechodniów, tłum na dziedzińcach/innych mapach, więcej wariantów (czapki, kosze, narzędzia w dłoni).
- Zwierzęta, reszta w stylu A (9.12.2026, wybór Anthony'ego): tools/art/animals_a2.py (pies 4 maści, ogar 3, świnia 4, krowa 4, owca 4, koza 4, osioł 3, kaczka 4, gęś 3, gołąb 4, wróbel 2, mysz/szczur 4, pszczoła), export_animals.py -> 63 pasów w assets/animals/*.png + data/animals_sheets.json (anim -> indeksy klatek, kotwica stóp = środek dołu); podglądy concept/zwierzeta/A2_v1.png. Nie ma jeszcze: siodła konia straży (jest zwykły koń), widoku z przodu/tyłu, ula z pszczołami, pieśni kogutów (anim crow), kotów 'lick'.
- Wpięcie: src/entities/fauna.js napisany (ładuje pasy, prowadzi Animal, sortables/cienie jak Crowd, omija podstawy i korytarze przechodniów: ulica, droga N-S, studnia, wejście do tawerny; nie blokuje ruchu). NIE podłączony do main.js (zmiana zablokowana przez automat uprawnień): potrzebne 5 linijek w main.js: import Fauna; `const fauna = new Fauna(); fauna.load();` przy crowd; `fauna.update(dt,{worldId,world,hour:time.hour,player})` po tavernLife.update; `...fauna.sortables(worldId)` w sortables; `fauna.drawUnderlay(ctx, worldId)` w underlay. Miejsca życia w PLAN (fauna.js) to zgadnięte współrzędne farmy/pastwiska, do sprawdzenia w grze.

### NPC tła 3 (9.12.2026): zima i rotacja gości
- Śnieg (weather.snow > 0.3): przechodnie wchodzą w bitwy na śnieżki (para staje naprzeciw, rzuca łukiem co ~1–2,5 s, rozprysk, okrzyki crowd.fight.*) i lepią bałwany (3 etapy co 2 s, max 3 naraz, topnieją po ~4 h gry: mniejszy, potem znikają; kolizja jako collision.dynamic). Kod w src/entities/crowd.js (snow, act, snowmanSprite generowany w JS). Test symulacją: 0 błędów, zrzut concept/bg/balwan.jpg.
- Tawerna mniej tłoczna: bywalcy mają `attend` (0,6–0,85 szans na obecność danego dnia, deterministyczne z dnia gry), krótsze i przesunięte godziny (npc.js, data/npcs.json). Przechodnie wchodzący do tawerny znikają przy drzwiach i nie zajmują miejsc.

### Optymalizacja śniegu (9.12.2026)
Zgłoszenie: gra laguje przy śniegu. Pomiar w przeglądarce wbudowanej (pane bez GPU/ukryty, ~8,5 ms CPU na klatkę, bez różnicy clear/snow/rain), więc prawdziwego FPS na MacBooku nie zmierzyłem. Główny podejrzany (kod, nie profil): śnieg na ziemi w src/gfx/ground_fx.js: pole szumu 760 tys. pikseli + do 10 pełnych kanw 992x768 liczone naraz przy każdym nowym poziomie pokrycia (zacięcia podczas opadów) oraz ~500 wywołań drawImage kafelków z dużych kanw co klatkę (na Macu zrzut GPU->CPU do bufora z getImageData).
- Zmiana: jedna nakładka śniegu na mapę (kanwa willReadFrequently), budowana porcjami po 40 wierszy na klatkę (bez zacięć, ~20 klatek na zmianę poziomu), rysowana jednym drawImage widocznego okna. Wygląd bez zmian (ten sam szum, dithering, trzy odcienie bieli).
- src/gfx/weather_fx.js: płatki śniegu rysowane grupami (3 zmiany stylu zamiast ~500).
- Jeśli nadal laguje: kolejny podejrzany to applyLight w renderer.js (getImageData całego bufora co klatkę, ~5-7 ms, niezależny od pogody); Anthony niech powie, czy lag jest też bez śniegu (np. w nocy z wieloma światłami).
- Przegląd pozostałych pogód (9.12.2026): deszcz, kałuże, mgła, wiatr/liście. Mgła (60 drawImage małego kafla + 1 fillRect) i liście (kilkadziesiąt sztuk) są tanie, bez zmian. Poprawione: deszcz (weather_fx.js: kropla = 2 kreski zamiast 3-5 pikseli, grupowanie stylów, pluski jedną grupą), kałuże (ground_fx.js: sprite z cache wg rozmiaru zamiast ~40 fillRect na kałużę co klatkę), zmoczone ścieżki (przebiegi kafelków w jednym fillRect). Mikrotest przy deszczu 0,9: wfx.draw 0,38 ms, ground 0,06 ms na klatkę. Burzy w grze nie ma (brak kodu).
- Układ zwierząt (9.12.2026, uwagi Anthony'ego: za dużo, złe miejsca): liczba zmniejszona z ~58 do ~22. Zwierzęta gospodarskie mają twardy zakres ruchu `box` (animals.js home.box, fauna.js PLAN): kurnik z kogutem i kaczkami (598-666 x 600-650), chlewik (694-746 x 630-650), pastwisko krowy/owce/koza (776-938 x 600-714), wybieg przy stajni konie i osioł (606-746 x 678-746). Po wiosce chodzą tylko pies, ogar, 2 koty, gołębie, wróble.
- Zagrody: tools/art/farm_pens.py (stajnia 76x56, kurnik, chlewik, koryto, bela siana; research: LPC Farm, Cozy Farm, Petixel, Farm Buildings Pack), podgląd concept/zwierzeta/zagrody_v2.png. export_pens.py (gotowy, NIE uruchomiony): wgrywa sprite'y pen_*.png do assets/sprites, wpisy do manifest.json i dokłada ogrodzenia (fence_h/v) oraz budynki do data/maps/hollowmere.json z tagiem 'pen' (idempotentny). Kopie sprzed: backup/przed_zagrody/. Czeka na zgodę Anthony'ego na edycję mapy (automat zablokował).
- Imiona i właściciele zwierząt (9.12.2026): w PLAN (src/entities/fauna.js) każde zwierzę gospodarskie ma imię PL/EN i właściciela (klucz npc.*.name): gospodarstwo Pella (Mama Kwoka, Ruda, Pestka, Sir Grzebień, Pluskwa, Bulgot, Kartofel, Baron Boczek, Mleczna Dama, Burka, Chmurka, Wełna, Kędziorek, Smolik, Rogal, koń Żar, osioł Marudek), koń Burza = wierzchowiec Sery, pies Skra = Brogana (przy kuźni), ogar Cień = Sery (przy strażnicy), kot Kufel = Odo (przy tawernie), kot Szelma = Maeve (przy sklepie). Gołębie, wróble, myszy bez imion. Imię z właścicielem („Skra · Brogan Tolk”) pojawia się w dymku, gdy gracz podejdzie na ~36 px (co 20 s); fauna.update dostaje `bubbles` z main.js. Rozmowy właścicieli o zwierzętach: jeszcze nie dodane. Psy i koty trzymają się okolicy swojego domu (promień 40-50 px), ale nie jest to sprawdzone w grze.
- ZAGRODY NA MAPIE (9.12.2026, zgoda Anthony'ego): uruchomiono tools/art/export_pens.py: assets/sprites/pen_*.png (stajnia, kurnik, chlewik, koryto, bela), wpisy w manifest.json, 100 obiektów z tagiem 'pen' w data/maps/hollowmere.json (4 ogrodzone place na południe od domu Pella: kurnik 592-672 x 592-656, chlewik 688-752, pastwisko 768-944 x 592-720, wybieg ze stajnią 592-752 x 672-752). Kopie sprzed: backup/przed_zagrody/. Nie widziane w grze (serwer zablokowany), do sprawdzenia: czy ogrodzenia nie blokują ścieżki do pola Pella i wejścia do domu (zostawiono ~48 px przed domem), czy zwierzęta mieszczą się w boxach.
- PRZYJAŹŃ ZE ZWIERZĘTAMI: E przed zwierzęciem (main.js: fauna.at/hint/interact) = głaskanie (+1, do 3 razy dziennie) lub karmienie (+3 raz dziennie, zużywa jedzenie z plecaka: kot ser, pies chleb/ser, kury pszenica, świnia ziemniak/marchew/jabłko, krowa/owca/koza marchew/kapusta/pszenica, koń/osioł jabłko/marchew/pszenica). Stan w flags.animals[gatunek:imię] {f, pet, petN, fed, egg}. Poziomy: Obcy 0, Oswojony 10, Przyjaciel 25, Oddany 50. Oswojone nie uciekają, psy (Skra, Cień) od poziomu 2 chodzą za graczem, oswojona kura/kaczka daje raz dziennie jajko przy głaskaniu. Reakcja = dymek z dźwiękiem i sercem. Testy: node tools/test/fauna_friend_test.mjs (OK).
- TEMATY ROZMÓW O ZWIERZĘTACH: temat 'animals' (npcs.json + i18n pl/en) u Pella, Brogana, Sery, Odo i Maeve (tools/art/add_animal_topics.py, idempotentny). Nie zrobione: reakcje właścicieli na poziom przyjaźni, zadanie typu „znajdź zbiegłą owcę”.

- Karta „Okolica” w mapie świata (9.12.2026): przerysowana, generowana z danych mapy (src/ui/localmap.js,
  integracja w src/ui/worldmap.js). Dwa style do wyboru, przełącznik pod mapą albo klawisz V (zapis w flags.map.style,
  ?okolica=chart wymusza styl): „Ilustracja” (z lotu ptaka, ciemna: dachy z gontem, korony drzew z cieniami, palisada z bali
  i baszty, płoty, pola z bruzdami, zagrody ze słomą, studnia, latarnie ze światłem) i „Kronika” (pergamin z tuszem, domy w rzucie
  z przodu ze stromym czerwonym dachem, mur z blankami i wieże ze stożkowym dachem, jak drzeworyt z Kroniki Norymberskiej).
  Zamknięte zagrody/pola wykrywane automatycznie (flood fill po płotach i murze). Etykiety rozmieszczane bez nachodzenia, legenda
  z ikonami, wstęga z nazwą, róża wiatrów, miękka mgła odkrywania, znacznik gracza bez zmian. Zostaje po wyborze: usunąć niewybrany styl.
  Skrypt zrzutów: tools/shot_okolica.js (wymaga playwright).
  Plakietki (9.12.2026): zamiast pełnych nazw na mapie Okolicy małe plakietki z ikoną (kufel, kowadło, waga, kłos, tarcza,
  dom, kropla), pełna nazwa w dymku po najechaniu i w legendzie (chipy pod mapą). Skaluje się do dużych miast bez nachodzenia.
  Kod: plaques/drawPlaque/drawIcon w src/ui/localmap.js. Nowy rodzaj budynku = dodać ikonę w drawIcon.
  Decyzja (9.12.2026): zostaje styl „Kronika”, styl „Ilustracja” i przełącznik (klawisz V) usunięte.

- Płynne przejścia w oknach (9.12.2026): menu Esc i sklep przebudowywały listę `.choices li` z animacją item-in przy KAŻDYM draw() (suwaki, zmiana języka, zakładki sklepu = miganie). Teraz animacja wejścia tylko przy otwarciu i zmianie widoku (flaga fresh/_fresh, klasa .choices.still); karta postaci przy zmianie zakładki ma krótkie wygaszenie samej treści (#sheet-body.swap), ramka stoi. Mapa i ekwipunek (karta Sheet) bez animacji dzieci, bez zmian.

- ZAPASY (9.12.2026): wykupione i ukradzione towary w sklepie Maeve i u Pella wracają na półki po 1 szt./dzień gry (`soldNow`/`markSold` w world/shopkeep.js). Po włamaniu do sklepu Maeve na pewno zauważa braki następnego dnia. Kowal i inni kupcy w oknie handlu (shop.js) nadal mają stały asortyment.
- BALANS I SCENKI (9.12.2026): Napięcie ma pasek „ciepła” (lewy), złoty ogranicznik na pasku obrotu, podpowiedzi tekstowe (zimno/ciepło/gorąco/stoi) i instrukcję przy pierwszym użyciu; tolerancja kąta większa. Zapadki: strefa 0.2-0.02*lvl+0.01*wprawa (min 0.11), szybsza igła na niskich poziomach. Aresztowanie: strażnik biegnie (w budynku wpada przez wyjście), okrzyk, chwyt (drżenie, zatrzymanie gracza), potem wygaszenie i cela.
- PASER, POŚCIG, ZLECENIA (9.12.2026, przetestowane w grze): klapa pod skrzynią z kuflami w tawernie [30,172] (widoczna gdy rep ≤ -2, masz kradzione lub wytrych) → `fence_cellar`. Paser Szept (sprite 'traveler' tymczasowo) skupuje TYLKO kradzione za 80% ceny (`shop.fence`, `onFenceSale`), sprzedaje wytrych/maskę/kaptur. Zlecenia (`data/crime.json` fence.jobs, 3 stopnie wg rep): sprzedaj N kradzionych rzeczy → nagroda w sr. Pościg: po alarmie najbliższy strażnik na mapie biegnie do gracza (`npc.chase`, 104 px/s), dopadnięcie = areszt; ucieczka >280 px = koniec pościgu. Debug: `vaeldor.startAlarm(null,false,'shop')`. TODO: własny sprite pasera, zlecenia „włam się do X”, gildia złodziei.
- WŁAMANIA, STRAŻ I CELA (9.12.2026, rdzeń; przetestowane w przeglądarce przez Live Server (127.0.0.1:5500): hint „(wytrychem)”, minigra Zapadki, otwarcie sklepu nocą + oznaczenie kradzionych rzeczy, alarm→areszt (strażniczka, konfiskata, grzywna), okno celi, kaucja, odsiadka. Sprawdzone też: minigra Napięcie (?zamek=2), skrzynia leśnika (łup, kradzione, owner widzi = alarm), walidator farm/forge 0 błędów, łapówka (porażka +1 dzień), nieudana ucieczka z celi (+2 dni), nowy układ celi. NIE sprawdzone: udana ucieczka z celi (ta sama ścieżka co drzwi), maska w grze (tylko test node), skrzynie farm/forge w grze):
  - dane: data/crime.json (poziomy zamków wg bramy: leśnik 1, farma 2, kuźnia 3, sklep 4, skrzynie, cela 4; zasięgi wzroku, progi, kary, kaucja).
  - logika (czysta, test: node tools/test/crime_test.mjs, OK): src/world/crime.js. flags.crime = {rep, heat, known, mark, stolen, evidence, jail, lp (umiejętność zamków), opened, record}.
    Widoczność: dzień/zmierzch/noc, światło lamp, kucanie, maska zmniejszają zasięg; świadek musi patrzeć w stronę gracza; właściciel we własnym domu widzi zawsze.
    Maska/kaptur (przedmioty mask i thief_hood z flagą disguise, slot head): świadek zapamiętuje tylko UBRANIE (flags.crime.mark), heat niższy, known=false;
    zmiana ubrania zaciera ślad, ten sam strój w ciągu 7 dni = podejrzliwe dymki i −1 relacji (raz dziennie na NPC). Bez maski: known, heat +40, relacja z właścicielem −20, sklep: zakaz 3 dni.
  - minigra: src/ui/lockpick.js, 2 koncepcje: 1 „Zapadki” (przekrój zamka z bębenkami, SPACJA na zielonym pasie) i 2 „Napięcie” (A/D kąt wytrycha, SPACJA napięcie, ukryty kąt). Styl zależy od zamka (data/crime.json, pole style): 1 Zapadki = proste (leśnik, farma, skrzynia low), 2 Napięcie = trudniejsze (kuźnia, skrzynia mid), 3 oba po kolei (sklep, cela). ?zamek=N wymusza styl. Zapadki: strefa trafienia szersza (0.3-0.03*lvl+0.015*wprawa, min 0.12) i „łaska” 0.1 s po wyjściu igły ze strefy (opóźnienie ręki), pasmo i czapka bolca rysowane dokładnie tam, gdzie liczy logika (linia ścinania = pos 0.5). Pasek ryzyka = świadkowie + hałas; pełny = zauważony. Świat żyje w trakcie (NPC i przechodnie chodzą). Wytrychy pękają, umiejętność rośnie (PD zamków).
  - użycie: E przy ZAMKNIĘTYCH drzwiach (sklep, kuźnia, farma, chata leśnika) lub przy skrzyni (forester/farm/forge, lock w mapie) z wytrychem w plecaku. Skrzynie dają łup (tablica w crime.json), przedmioty oznaczone jako kradzione.
    Przedmioty wyniesione z budynku po włamaniu są kradzione (flags.crime.stolen); sklep Maeve nie pokazuje ich na liście sprzedaży.
  - alarm: spostrzeżenie → świadek krzyczy (dymek), 7 s na ucieczkę (>280 px lub zmiana mapy), inaczej areszt. Poszukiwany (known + heat ≥ 35) = areszt przy zbliżeniu do strażniczki Sery (bez maski).
  - areszt bez śmierci: konfiskata skradzionych rzeczy (flags.crime.evidence), grzywna, wyrok w dniach, mapa data/maps/guard_jail.json, okno src/ui/prison.js: odsiedzieć (czas płynie, brzask), kaucja, łapówka (szansa zależna od relacji ze strażniczką i heat), ucieczka wytrychem (zbieg: heat 60, known).
  - skąd wytrych: kupisz u Brogana (stock kuźni), mogą wypaść ze skrzyni. Test: ?wytrychy=5 (uzupełnia do 5 także po „Kontynuuj”/F9) albo ?wszystko=1 / vaeldor.giveAll() (zawiera wytrych, maskę i kaptur).
  - UWAGA: zmienione pliki współdzielone: main.js (blok „włamania”), world/map.js (pole lock), ui/shop.js (stolenOf), ui/icons.js (3 ikony), ui/sfx.js (dźwięki lock_*), items.json, i18n pl/en, npcs.json (wytrych u Brogana), mapy forester/farm/forge (skrzynie z lock).
  - DO ZROBIENIA: test w grze (kolizje skrzyń w farm/forge, hint przy kuźni, wygląd obu minigier, celi), paser w podziemiach (kupuje kradzione, sprzedaje maskę i wytrychy), straż biegnąca do gracza zamiast timera, ciemne zlecenia przy niskiej reputacji, wygląd maski na bohaterze (wątek sprzętu).


## Sprzęt widoczny na bohaterze (9.12.2026): warstwy modułowe, A „czarny rycerz” + B „wędrowiec” (Anthony: „a to są spoko”, oba)
- Silnik: hero.py renderuje teraz też NAGIEGO bohatera (hero.NAKED: koszula, spodnie, buty; bez peleryny, naramienników i miecza) oraz mapę materiałów (hero.LAST: materiał + indeks rampy na piksel). Hook hero.MODS: moduły (tools/art/gear.py) rysują bryły do tego samego Canvas w geometrii pozy (g: przód/tył/bok, bob, dłonie, nogi), więc pasują do wszystkich kierunków i animacji (chód, bieg, atak, kucanie, skok, emotki). Stary hero.png bez zmian (NAKED=False domyślnie).
- Eksport: tools/art/export_gear.py -> assets/gear/ (gear.json, gearbase_*/gearmap_* dla hero/attack/extra, nakładki <moduł>_<arkusz>.png jako różnica względem nagiego; kodowanie R = id materiału, G = indeks rampy). Argumenty = tylko wybrane moduły. Układ klatek = istniejące arkusze, JS tnie tymi samymi współrzędnymi.
- Gra: src/gfx/gear.js (Gear.set(look)): składa arkusze z map + nakładek z rampami materiałów i przerysowuje klatki bohatera W MIEJSCU (assets.hero._cuts), więc player.js, atak, powidoki (refreshGhost) nic nie wiedzą. main.js sprawdza założony sprzęt co 0,2 s (lookOf(equip, items)). Moduły broni nie rysują się w klatkach ataku (broń rysuje combat_fx). Zmiana koloru = inna rampa w `look.mats`, bez nowej grafiki.
- Wygląd przedmiotu: items.json `look: { mods:[...], mats:{materiał: rampa}, body:{shirt|sleeve|pants|boot|hand: rampa} }`. Dopisuje je tools/gear_items.py (idempotentny; także 7 nowych przedmiotów czarnego rycerza + nazwy PL/EN: black_helm, black_plate, black_greaves, black_boots, black_gauntlets, black_cloak, katana; poza sklepami).
- Moduły (każda część osobno, można mieszać): A_helm (wielki hełm), A_plate (napierśnik+naramienniki+tasset), A_cloak (długa peleryna), A_katana (przy biodrze); B_hood, B_vest, B_mantle, B_bracers, B_sword; C_cap, C_kettle, C_mask, C_mail, C_round (tarcza), C_dagger, C_club, C_axe, C_spear.
- Przetestowane w headless Chromium (serwer 5500): zakładanie przez flags.char.equip, 10 klatek (przód/tył/bok/chód/bieg/atak/kucanie/skok), mieszane zestawy, 0 błędów JS. Zrzuty w scratchpadzie; koncepcje: concept/sprzet_koncepcje.png.
- NIE ma jeszcze: ubierania siedzącego (hero_sit) i śpiącego, modułów nóg/butów jako kształtu (nogi i buty tylko zmieniają kolor), pas/amulet/pierścienie, tarczy w klatkach ataku sprawdzonej w walce, ukrywania miecza na plecach przy kucaniu itd., wariantów kolorów w UI okna ekwipunku. Podgląd: python3 tools/art/gear_preview.py wyjście.png A B.

### Sprzęt: partia 1 poprawek po teście Anthony'ego (9.12.2026): bronie, ikony, podgląd na żywo
- Podgląd na żywo: wygląd bohatera sprawdza się co 0,08 s także przy otwartym oknie postaci (Gear.set zwraca true przy zmianie, main.js woła sheet.refresh()), więc portret w ekwipunku zmienia się od razu.
- Broń w dłoni i w ataku (combat_fx.js WEAPONS): nowe rodzaje `katana` (smukła klinga z krzywizną, jasna krawędź hamon, tsuba, owinięta rękojeść w karmazynie) i `axe` (drzewce + szerokie ostrze z grzbietem). Przedmioty: pole `swing` (katana, war_axe -> axe, iron_dagger -> knife), kindStance w combat.json. Sztylet, miecz, maczuga, włócznia już miały własne rysunki. Podgląd klatek: concept via test w scratchpadzie (compose na klatkach ataku).
- Ikony 10x10 (icons.js): katana, black_helm, black_plate, black_greaves, black_boots, black_gauntlets, black_cloak (czerniona stal D/d/x/X). Wszystkie przedmioty sprzętu mają teraz ikonę.
- Research (wyniki wyszukiwania): katana = ciemna pochwa z karmazynową owijką, delikatna krzywizna z jasną krawędzią; topór = jedna jasna strona ostrza, prosty podział światła.
- Do zrobienia (partia 2, zbroje): przegląd klatek każdej zbroi w chodzie/biegu/ataku/kucaniu/skoku (tarcza z boku w ataku, peleryna A w biegu, kolczuga), kształt nóg i butów, wybicie „wyginania” ataku jeśli się powtórzy (sprawdzić na konkretnym zestawie).


## Plecak 2 (9.12.2026): siatka zamiast listy, 2 układy do wyboru (?plecak=1 / ?plecak=2, domyślnie 1)
- Nowy moduł src/ui/bag.js (klasa Bag, tworzona w Sheet): dane, filtr, sortowanie, rysowanie, klawisze, mysz. sheet.js tylko woła: bag.render(right), bag.key(input), bag.post(), bagRows() = bag.rows(). Portret i rysowanie sprzętu nietknięte.
- Układ 1 „Siatka z zakładkami”: chipy kategorii z licznikami (Wszystko, Broń, Zbroja, Jedzenie, Surowce, Kamienie, Kradzione tylko gdy są), siatka 8 kolumn (40 rzeczy bez przewijania).
- Układ 2 „Regały”: brak zakładek, wszystko naraz w sekcjach z waga i liczbą, nagłówek zwija sekcję, mniejsze ikony (cyfry 1-5 skaczą do sekcji).
- Wspólne: liczniki stosów, pasek koloru kategorii pod ikoną, zielona ▲ = lepsze od założonego (atak+obrona), czerwony romb = skradzione (stolenOf z crime.js), dymek po najechaniu (opis, statystyki, porównanie, wartość), przeciąganie na slot (zielona/czerwona ramka celu) i ze slotu do plecaka, dwuklik zakłada, sortowanie T lub przyciskiem (typ, nazwa, waga, wartość, ilość), kursor po układzie ekranu (W/S/strzałki), 1-7 kategoria.
- Okno na karcie ekwipunku szersze (800 px), kolumna plecaka 356 px. Klucze i18n bag.* (pl/en), CSS na końcu style.css. Zrzuty: concept/plecak_A_siatka.png, plecak_B_regaly.png.
- Do wyboru przez Anthony'ego: po decyzji usunąć nieużywany układ (this.lay w bag.js). Nie zrobione: przeciąganie wewnątrz plecaka (ręczne układanie), dzielenie stosów, kosz.

## Koło emotek v2 i reakcje NPC (9.12.2026)
- 12 emotek: wave, bow, salute, clap, cheer, laugh, toast, dance, point, threat, shrug, touched. Nowe animacje bohatera w tools/art/hero_extra.py
  (salute, clap, cheer, laugh, toast z kuflem, threat, touched, point), wpisane do ACTS w player.js. Po zmianach: python3 tools/art/export_game.py.
- Ikony 14x14 (rysowane mapami znaków, auto-obrys): src/ui/emoteart.js (12 gestów + znaczki reakcji: heart, anger, sweat, exclaim, question, note, star).
- Dwie koncepcje koła (src/ui/emotewheel.js, CSS w style.css): ?emo=1 „Medaliony” (okrągłe odznaki, żywy podgląd bohatera w środku, obrączki w kolorze tonu),
  ?emo=2 „Karty” (pergaminowe karty promieniste z miniaturą bohatera). Wybór: mysz, A/D, puść V. Do wyboru przez Anthony'ego, potem usunąć drugą.
- Reakcje: src/world/emotes.js (EmoteReactions). Charakter (TRAITS wg id NPC), relacja, noc („cicho!”), tawerna (toast/śmiech/taniec ciepło), straż
  (szacunek +2, groźba −5). NPC nazwani + przechodnie + zwierzęta (fauna.react: groźba/hałas płoszy, psy i koty cieszą się). Dymek z ikoną (bubbles.show(..., icon)),
  animacje nod/hop/recoil (reactOffset w npc.js i crowd.js). Limit: max +2 i −2 relacji na NPC dziennie, max 10 plusów dziennie łącznie, cooldown 7 s na obserwatora.
  Teksty: data/i18n react.<cls>.<mood>.N, z nadpisaniami react.<trait>.… i react.<id>.…
- V działa też w trakcie losowej animacji bezczynności (przerywa ją).
- Decyzja Anthony'ego: układ B „Regały”. Układ A usunięty z bag.js (zakładki, ?plecak). W sekcjach przedmioty od najlepszej klasy do najgorszej (domyślne sortowanie „klasa”; klasa z ceny sztuki: Legendarna ≥400, Wybitna ≥150, Dobra ≥80, Zwykła ≥30, Licha; progi w TIERS w bag.js, brak pola w items.json). Kolor ramki ikony = klasa, legenda nad siatką, klasa w dymku.
- Pierścienie i amulet (4 kółka) przeniesione z kolumny obok plecaka do rzędu pod portretem (sheet.js: mid.append(pc, jw, rack), CSS .eq-doll.v2), więc nic na nic nie nachodzi. Dymek i duch przeciągania w document.body (transform okna psuł position:fixed). Zrzut: concept/plecak_B_klasy.png.
- Wybrano koło „Medaliony” (karty usunięte). Dodano 13. emotkę „finger” (środkowy palec, cls insult: jak groźba, straż −5, hulaki się śmieją; teksty react.insult.*).


## Kreator postaci w Zasłonie Próżni (9.12.2026), makiety: concepts/kreator_koncepcje.html. TESTOWANE w przeglądarce (pełny przebieg)
- Wybrana koncepcja A (zakładki) + scenki zamiast ankiety + broń jako wybór klasy. Start: „Nowa gra” -> kreator -> tawerna. ?kreator=1 otwiera kreator do testów (z ?nowa=1 nic nie zapisuje).
- Kod: src/ui/creator.js (klasa Creator), dane data/creator.json (6 ras startowych, 7 klas, 6 archetypów bestii, palety skóry/włosów, 5 scenek, 8 broni), teksty creator.*, race.*, cls.*, beast.* w i18n.
- Zakładki: Rasa (premie atrybutów, skill rasowy), Wygląd (skóra wg rasy, włosy, kolor koszuli i spodni; wszystko przez istniejące rampy Gear: Gear.addRamps, lookOf(equip, items, look)), Dusza (5 scenek -> punkty archetypów -> bestia + osie + rzadkość 60/30/9/1), Klasa (broń na podglądzie na żywo; katana działa), Imię.
- Wynik w flags.char: name, race, cls, attrs (5 + premie rasy i klasy), look, beast {arch, rarity}, axes, created, equip (startowa broń). Nazwa pokazuje się w HUD i karcie postaci.
- ZAŁOŻENIA: premie atrybutów ras/klas to moja propozycja; brak broni w items.json dla maga, łucznika i opiekuna (wybór działa, bez broni); „Dusza” kończy się werdyktem tylko jako archetyp, konkretny gatunek bestii (rzadkość) czeka na system bestii.
- DO ZROBIENIA (wymaga pixel artu, najpierw research): wizualne różnice ras (uszy Elarów, postura Mirri/Gnurków/Gharnów, zielona cera), moduły wyglądu (fryzury, brody, blizny), styl postawy, emblematy HUD dla klas defender/rogue/hunter/guardian (teraz aliasy), sceny w Zasłonie (mgła, lustra), pytanie o scenę „Zasłona” przed budzeniem w lesie, bestia-towarzysz w grze, wybór bestii z zakładki Dusza.

### Różnice wizualne ras (9.12.2026, tools/art/race.py, TESTOWANE w kreatorze i w grze)
- Research (wyniki wyszukiwania): uszy jako osobna warstwa, kły orka z dolnej szczęki, goblin z dużymi uszami i nosem, krasnolud z pełną brodą.
- Moduły w systemie sprzętu (prefiks R_, eksport: `python3 export_gear.py R_elf_ears ...`): R_elf_ears (długie szpiczaste uszy), R_gnurk_ears (duże uszy i nos), R_gharn_tusks (kły i ciężka szczęka), R_durg_beard (pełna broda z dwoma warkoczami), R_mirri_curls (loki). Skóra/włosy modułów biorą kolor z wyglądu gracza (look.mods w flags.char.look). Skóra ras: zieleń dla Gharnów/Gnurków, rdzawa dla Durgów itd.; domyślny kolor włosów na rasę w creator.json (races.*.hair).
- Nie zrobiono (ocena: skalowanie nieceglowe psuje pixel art): niższy wzrost Mirri/Gnurków i szerszy Gharnów; wymagałoby osobnych klatek lub renderu w innej skali.
- Cache przeglądarki trzyma moduły ES: przy testach odświeżaj fetch(url,{cache:'reload'}) albo Cmd+Shift+R.
- Dalej: fryzury, brody, blizny jako moduły R_/H_ (ten sam potok), styl postawy.

### Własne ciała ras, preferowana broń, wypełnione zakładki (9.12.2026, TESTOWANE w przeglądarce)
- Ciała ras: tools/art/bodies.py deformuje przestrzeń modelu bohatera (wzrost, szerokość, głowa) przed rysowaniem, więc korpus, zbroje, bronie i moduły zachowują proporcje. Eksport osobno na rasę: `RACE=elar python3 export_gear.py` -> assets/gear/<rasa>/ (człowiek zostaje w assets/gear/). Gear.useRace(rasa) w src/gfx/gear.js przełącza obrazy; kreator i gra (flags.char.race) wołają je same. Ograniczenia: arkusze sit/sleep nadal mają ciało człowieka; przesunięcia dłoni (np. kosz) nie są dopasowane do ras.
- Preferowana broń (nie klasa OP): start ma zwykłą broń startową (katana = worn_katana atk 5). c.pref = { wtype, weapon, mods }; premie klasy działają tylko gdy dzierżysz broń tego rodzaju (prefActive w character.js) i tylko wtedy bohater przyjmuje unikalną postawę (creator.json poses: miecz/maczuga/włócznia = garda, sztylet = kucnięcie; player.stance). Okno postaci pokazuje, czy premia jest aktywna. Mag/łucznik/opiekun nie mają jeszcze przedmiotu broni.
- Zakładki kreatora: lewy panel rasy ma historię, wszystkie zakładki mają po prawej „Statystyki na starcie” (baza + rasa, premia z bronią w Klasie i Imieniu), werdykt bestii ma opis.
- Do zrobienia: fryzury/brody/blizny jako moduły, emblematy klas, bronie dla maga/łucznika/opiekuna, ciała ras w arkuszach sit/sleep.

### Fryzury, brody, blizny (9.12.2026, tools/art/hairs.py, TESTOWANE w kreatorze na wszystkich rasach)
- Moduły gear (eksport `python3 export_gear.py <moduł>`, dla każdej rasy `RACE=<r> ...`): 6 fryzur R_hs_* (łysy, grzebień, długie, kucyk, kok, warkocz; „krótkie” to fryzura w ciele), 6 bród R_bd_* (zarost, wąsy, kozia bródka, krótka, długa) + R_durg_beard jako broda z warkoczami, 5 blizn R_sc_* (przez oko, policzek, brew, pazury, warga; jasna kreska w kolorze skóry).
- Eksport potrafi zdejmować piksele ciała: moduł, który usuwa włosy (łysy, grzebień), koduje je jako materiał 250, a Gear.render ustawia wtedy alfa 0.
- Kreator, zakładka Wygląd: wiersze Fryzura, Broda, Blizna (strzałki/klik), dane w creator.json (styles), nazwy w i18n style.*; losowanie ich uwzględnia; Durg domyślnie ma brodę z warkoczami. Wybór ląduje w flags.char.look.mods.
- Do zrobienia: osobny kolor brody, więcej fryzur (kobiece, irokez z rzędem kolców), blizny na ciele, fryzury w arkuszach sit/sleep.

### Włócznia jako grupa broni (9.12.2026, NIEPRZETESTOWANE w grze: serwer lokalny odrzucony przez system uprawnień; sprawdzono tylko składnię modułów i JSON)
- Dane: data/combat.json: blok `spear` (progi stożków, bonus końca drzewca tipMul, kara przy ciele closeMul + odpychanie, recover 0.5), postawa `reach`, skill `throw` (klawisz B, tylko z włócznią w dłoniach, ikona na pasku), weaponMods.spear (dłuższy doskok, słabszy wir). Przedmioty: hunting_spear (jest), boar_spear (oszczep na dziki, atk 9, poprzeczka; ikona, bez nowego modułu na sprite), javelin (rzutka, ikona). Kowal sprzedaje włócznię i oszczepy; łowca (pref spear) dostaje raz 4 oszczepy (flags.javGift).
- Walka (main.js resolveSwing): pchnięcie (kroki 1-2) = wąski stożek (cos 0.82), zasięg 39; koniec drzewca (>62% zasięgu) x1.2 i odrzut, przy ciele (<14 px) x0.8 i odepchnięcie = utrzymanie dystansu; finisher = szeroki zamach (cos -0.15, prawie półokrąg, zasięg 33, odrzut). Wizualnie (combat_fx.js): pchnięcie z wypadem dłoni (thrustOff) i prostą smugą, szeroki zamach łukiem ±80°.
- Rzut: tryby do wyboru przez Anthony'ego, ?rzut=1 (oszczepy z plecaka, połowa łamie się przy trafieniu, reszta leży do podniesienia) albo ?rzut=2 (rzut własną włócznią, leży na ziemi, podniesienie przez podejście; przy zmianie mapy/zapisie wraca do plecaka, flags.char.thrown). Klasa Javelin w src/entities/projectile.js.
- Kreator: poses.spear = 'reach' (unikalna postawa niskiej gotowości, tylko gdy trzymasz włócznię), premia łowcy już działa przez prefActive.
- Research pixel art (wyszukiwarka): czytelna smukła sylwetka, grot liściasty, oszczep z piórami lotek odróżniony od włóczni. Do zrobienia: test w grze (ewentualny balans liczb w combat.json), moduł wyglądu dla boar_spear, rzut animowany osobną klatką.
- Korekta kierunku (Anthony, 9.12): włócznia to broń dalekiego zasięgu, dźgasz i możesz nią rzucić. Zasięg dźgnięcia 38+8 (grot 32), rzut: koszt 7, odnowienie 1,2 s, zasięg 230, dmg x1,55; koniec drzewca x1,3 od 55% zasięgu; domyślny tryb rzutu = 2 (własna włócznia), ?rzut=1 = oszczepy (6 na start łowcy, 65% przeżywa). Nadal nietestowane w grze.

### Siedzenie, kolor brody, więcej fryzur, emblematy, bronie startowe (9.12.2026)
- Poza siedząca (hero_sit) jest w systemie sprzętu: arkusz 'sit' w gearbase/gearmap (export_gear.py, SIT.render przechwycony), a nakładki R_* (rasa, fryzura, broda, blizna) mają _sit.png; zbroje i bronie w pozie siedzącej nadal nie są rysowane. Gear.need() toleruje brak pliku. Sen (hero_sleep) nadal ma domyślną głowę z poduszką.
- Broda ma własny kolor (materiał 'fur' w modułach R_bd_* i R_durg_beard, ramp z look.beard), w kreatorze wiersz „Kolor brody” (domyślnie jak włosy, dopóki gracz go nie ruszy). Fryzur jest 11: dodano pazie, wygolone boki, kolce i dwa kucyki.
- Emblematy HUD 13x13 dla obrońcy (tarcza), łotra (skrzyżowane sztylety), łowcy (włócznia) i opiekuna (łapa), bez aliasów w hudart.js.
- Bronie startowe: worn_staff (mag, C_staff), worn_bow (łucznik, C_bow), worn_totem (opiekun, wtype totem, C_totem), tools/art/arms.py, ikony w icons.js. Zamach: laska i totem jak maczuga, łuk jak nóż. Łuk NIE strzela jeszcze (to wymaga mechaniki strzału gracza) i laska nie ma czarów.

- Ekran tytułowy, szkice koncepcji (10.12.2026): wzorzec jakości = grafika startowa Duskhelm (tylko jako poziom, nie kopia). Research: warstwowe panoramy parallax (niebo, księżyc, góry, zamek, sosny, mgła).
  - generator: tools/art/title_scene.py (480x270, zrzut x3; python3 title_scene.py <katalog>), warstwy rysowane osobno, gotowe do rozbicia na paralaksę.
  - tytul_A_zmierzch.png (zmierzch nad Hollowmere: księżyc, zamek, wioska, sosny, świetliki) i tytul_B_zaslona.png (Zasłona Próżni: zorze, dwie korony, bohater na klifie, łuk).
  - Logo VAELDOR: gradient biało-pomarańczowo-miedziany, kontur, cień, sierpowe ozdoby po bokach, linia z rombem. Czeka na wybór A/B; potem: warstwy do PNG, animowany canvas (chmury, mgła, gwiazdy, okna, mysz), pasek wczytywania z podpowiedzią PL, podmiana w src/ui/title.js.

- Ekran tytułowy, wersja A dopracowana (10.12.2026): tools/art/title_a2.py (python3 title_a2.py <katalog>) -> concept/tytul/tytul_{noc,zachod}_logo{1,2}.png. Dodana śnieżna góra w oddali (snow_peak, do użycia później w grze), kaplica w wiosce, lampiony, rzeka, 3-tonowe sosny.
  Logo 1 = font + sierpy; logo 2 = D jako łuk z cięciwą i skórzanym chwytem, O jako medalion z uchem i gwiazdą. Czeka na wybór wariantu; potem animacja (paralaksa, mgła, mysz) i ekran wczytywania.

- Ekran tytułowy w grze (10.12.2026): wybrane NOC + logo1 (sierpy). Zrzut: tytul_w_grze.jpg.
  - assets/title/*.png (warstwy RGBA) + title.json (gwiazdy, okna, kolory) generuje `cd tools/art && python3 title_a2.py export ../../assets/title`.
  - src/ui/titlebg.js: canvas 480x270, paralaksa (mysz + dryf), chmury płyną w pętli, 3 pasma mgły (kafel okresowy), migotanie gwiazd i okien, świetliki, błysk na logo co 7 s, winieta. Animacja zależy tylko od czasu, więc boot i tytuł zgrywają się.
  - src/ui/boot.js + tips.js + #boot w index.html: ekran wczytywania (to samo tło, pasek, losowa wskazówka PL/EN); main.js woła bootProgress/bootDone (też w catch).
  - title.js używa TitleBg (#title-canvas), menu pod logo (--tb-menu-y); usunięte iskry i logo tekstowe; #title-sub ukryty.
  - Śnieżna góra: funkcja snow_peak w title_a2.py (do ponownego użycia w grze). Wersje zachód/logo2 (łuk+medalion) w concept/tytul/ jako alternatywa.
- Logo z medalionem w miejsce O (10.12.2026, test): logo_v2(bow=False) w title_a2.py -> assets/title/logo_med.png; titlebg.js używa go domyślnie, `?logo=1` wraca do napisu z sierpami (assets/title/logo.png). Wersja z łukiem jako D: logo_v2() (bow=True), tylko w concept/tytul.
- Logo nr 2 zapisane w grze (10.12.2026): D jako łuk + O jako medalion = assets/title/logo_bow.png, przełącznik `?logo=2` (`?logo=1` napis z sierpami, domyślnie medalion). Anthony niezdecydowany między medalionem a łukiem+medalionem, decyzja otwarta.
- Zmiana (10.12.2026): domyślne logo = łuk + medalion (logo_bow). ?logo=1 napis z sierpami, ?logo=3 sam medalion (poprzednio błędnie ustawiony jako domyślny).

### Wilk v2 (10.12.2026): 3 odmiany, pazury, szczęka, wycie. NIEPRZETESTOWANE w przeglądarce (serwer lokalny odrzucony przez uprawnienia); przetestowane logiką w node (tools/test/wolf_test.mjs: OK) i podglądem sprite'ów
- Decyzje Anthony'ego: odmiany różnią się rzadkością. Szary = podstawa, chodzi w stadach (przywódca wyje i woła stado w 260 px). Czarny i biały = samotne, rzadkie, z opcją oswojenia przedmiotem (przedmiot jeszcze nie wybrany: pole tameItem w enemies.json). Lekka magia: runy/pioruny na sierści w kolorze oczu (szary słabe niebieskie, czarny żółte, biały czerwone).
- Grafika: tools/art/wolf2.py (bryły z enemies.py + tryby: kuczenie/skok, pazur zamach/cios, zaciśnięcie, wycie, trafienie; 4 kierunki, lewo = lustro), eksport `python3 export_wolves.py` -> assets/npc_wolf{,_black,_white}.png + manifest. Podgląd: `python3 wolf2.py plik.png`. Anim: idle2 walk4 bite2 claw2 clamp2 howl1 hit1. Śmierć nadal przewrót (topple). Wymiar 46x28 (wysokość w kłębie ok. połowa człowieka).
- Logika (enemy.js): def.moves.bite = szansa na chwyt zamiast pazurów; po trafieniu zębami stan `clamp` (wilk wisi na graczu 1,1 s), main.js: player.jaw = żelazna szczęka (src/gfx/ironjaw.js rysowana na tułowiu) i spowolnienie x0,5 (player.js), po puszczeniu ogon 1,4 s; trafienie wilka przerywa chwyt. Stan `howl` (dźwięk howl w sfx.js). Dane: wolf (hp 26), wolf_black (hp 44, atk 12), wolf_white (hp 70, atk 15), spawny czarnego (470,740) i białego (860,720) na hollowmere (współrzędne niesprawdzone w grze). window.__dbg ma teraz player, enemies, flags.
- Do zrobienia: test w grze (kolizje spawnów, wygląd szczęki, balans), świecenie run nocą, oswajanie, osobna klatka śmierci, białe wilki tylko zimą.

### Kreator: czytelna twarz (10.12.2026). Zbliżenie twarzy (Twarz, 16x16 z klatki od przodu, x8) na zakładkach Wygląd/Strój. Oczy 2 px (looks.R_eyes), blizny z ciemną bruzdą (hairs._scar); warstwy modułów: blizny 6, oczy 7, ozdoby 8 (nad grzywką). Wyeksportowane wszystkie 36 ciał.

### Kreator: karty boczne (10.12.2026). Domyślnie koncepcja 1 „Tablica Zasłony” (łupek, kuta rama, kamienie Zasłony, paski statystyk z ikonami). Druga „Księga wędrowca” pod ?karty=2, stara pod ?karty=0 (zapamiętywane w localStorage vaeldor.crcards). Grafika: tools/art/ui_creator.py → assets/ui/cr_*.png, CSS na końcu style.css (#creator.cr-skin1/2). Wybrana przez Anthony'ego, górny pasek, zakładki i przycisk też w tym stylu.

### Kreator postaci 2 (10.12.2026): płeć, budowa, postawy z bronią, twarz i strój. TESTOWANE headless (tools/test/creator_test.py, stance_game_test.py)
- Wybory Anthony'ego: osobne ciało kobiece (A), wolny wybór postawy w kreatorze + część postaw odblokowywana czynami, oba pakiety opcji (twarz i sylwetka/strój).
- Zakładki: Rasa, Wygląd (Ciało: płeć, budowa, skóra, oczy; Włosy; Twarz: blizna, malunek, barwa malunku, ozdoba), Strój (koszula, spodnie, okrycie, barwa okrycia, przedramiona, pas), Dusza, Klasa, Postawa, Imię.
- Ciało kobiece: hero.py SEX[0]='f' (klepsydra tułowia, biust, węższe ramiona i ręce, szersze biodra, delikatniejsza twarz, rzęsy, usta; profil z biustem). Budowa: bodies.py BUILDS slim/heavy (mnożnik szerokości wierszy). Katalogi ciał: assets/gear/<rasa>[_f][_slim|_heavy]/ (bodies.body_key, eksport jednego: `RACE=elar SEX=f BUILD=heavy python3 export_gear.py`, wszystkich: `zsh tools/art/export_bodies.sh`, ok. 15 min równolegle). Gear: bodyKey(), useBody(); płeć/budowa przychodzą w look (look.sex/look.build), więc main.js woła dalej tylko useRace(rasa).
- Moduły wyglądu tools/art/looks.py: R_eyes (tęczówka = materiał void, rampa z look.eyes, 9 kolorów w tym świecące fiolet Zasłony i krwawe), malunki R_pt_band/stripes/tears/rune (cloth2 = barwa malunku), ozdoby R_ac_earring/patch/band/circlet, R_arm_wraps, R_belt_sash, R_belt_pouches, fryzury R_hs_crown (korona z warkocza), R_hs_fringe (długie z grzywką). Strój startowy (A_cloak, B_mantle, B_hood, B_bracers) w look.outfit z barwą (cloth) i slotem: znika, gdy w slocie jest prawdziwy przedmiot (lookOf).
- Postawy z bronią: tools/art/hero_stance.py (low = ostrze ukośnie przy boku, shoulder = na ramieniu, high = garda wysoka, reverse = chwyt odwrócony), klatki idle 2 + walk 4 na kierunek, arkusz assets/hero_stance.png + manifest.hero_stance (export_stance.py, też na końcu export_game.py), nakładki gear w arkuszu 'stance'. Broń rysuje combat_fx.compose(opts.hold {kind, ang, behind}). Wybór: flags.char.look.stance (kreator) lub flags.char.stance (karta postaci, ◀ ▶ pod klasą); character.js STANCE.id (odświeżane w ensureChar) czyta player.js; działa z preferowaną bronią (jak dotąd postawy). Listy na typ broni: creator.json stances. Odblokowanie: STANCE_UNLOCK (high = czyn first_blood, reverse = first_fall).
- 2.5D (?r=3d): postawa widoczna jako billboard (sprawdzone na stojąco). Uwaga, nie z tego wątku: w ?r=3d bohater znika z kadru przy chodzeniu w tawernie także bez postawy (zrzut porównawczy z base).
- Do zrobienia: postawy w pozie siedzącej/kucaniu nie dotyczą; spódnice/suknie jako strój; łuk/laska bez postaw (tylko domyślna); arkusze sit nadal z ciałem bez budowy.

### Commit kreatora i 404 (10.12.2026)
- Zacommitowane: nakładki kreatora (assets/gear, export_gear.py, creator.json). Emblematy HUD i reszta (wilk v2, ekran tytułowy, main.js, items) zostały niezacommitowane, bo pliki są wspólne z innymi wątkami.
- 404 w konsoli: Gear.need() prosił o arkusz `_sit` dla zbroi i broni, których nie ma z założenia. Teraz `sit` ładuje się tylko dla modułów R_* (rasa/fryzura/broda/blizna); brakuje nic innego (sprawdzone skryptem po gear.json we wszystkich 6 katalogach). NIEPRZETESTOWANE w przeglądarce: system uprawnień odrzucił start lokalnego serwera.

### HUD v3: dwie koncepcje makiet (10.12.2026), tylko makiety, bez zmian w grze
- Cel Anthony'ego: ogólny system designu UI do wielokrotnego użycia, zachować wszystkie elementy (kompas, miejsce, HP, mana, kondycja, godzina, sakiewka, sloty), lepiej ułożyć, unikalnie, bogato.
- Makiety: concept/hud/hud3_A.png i hud3_B.png; źródło tools/hud_mockup/v3.html (?s=A|B; render bez serwera: Chrome headless --screenshot na file://, --virtual-time-budget=6000).
- A „Żelazna Straż”: kuta płyta w lewym górnym rogu (portret w ośmiokącie + 3 zwężające się paski HP/kondycja/mana + PD), linijka zadania pod nią, kompas liniowy z tabliczką miejsca/godziny/pory roku na środku góry, jeden dolny pasek 5 przedmiotów + 3 umiejętności ze złotymi narożnikami i blaskiem aktywnego slotu, sakiewka prawy dół.
- B „Astrolabium”: orb życia w lewym dolnym rogu z łukami kondycji i many, kameo portretu i wstążka imienia; prawy górny róg tarcza kompasu + nieba z godziną (słońce, gwiazdy) i wisząca tabliczka miejsca; zadanie na zwoju; sloty jako diamenty na łańcuchu, aktywny uniesiony i świecący, umiejętności jako medaliony; sakiewka jako woreczek.
- Czeka na wybór A/B (lub mieszankę), potem wdrożenie do gry (index.html, style.css, hud.js, status.js, hudart.js). Dane do podpięcia: linijka zadania (nie istnieje w grze), kierunek kompasu, pora dnia na tarczy.

### Widok pod skosem: 2 koncepcje (10.12.2026), tylko makiety, silnik i gra bez zmian
- Wybór Anthony'ego: pokazać oba stopnie nachylenia, cienie zmienne z porą dnia, mgła wg oceny, reszta gry bez zmian. Mocniejsze 3/4 jak Duskhelm, nie izometria.
- tools/persp/persp.js (składa scenę z prawdziwych sprite'ów w stronie gry) + run.py (Playwright, page.route; python3 run.py -> concept/perspektywa/). Pliki: perspektywa_przed_A_B.png, perspektywa_pora_dnia.png.
- Metoda: ziemia ściskana pionowo przez gubienie rzędów (A 0,88, B 0,76), postacie/obiekty 1:1; ściana frontowa budynków powielaniem rzędów pod pasem dachu (A x1,14, B x1,32); cienie = sylweta sprite'a ścinana wg słońca z godziny (kierunek i długość); mgła = dithering Bayera od góry ekranu w kolorze pory dnia (A lżejsza, B gęstsza). Mgła przy ziemi odłożona.
- Wdrożenie (po wyborze): w renderer.js ściskanie ziemi + przesunięcie sprite'ów po footY, kamera/kursor w osi Y mnożone przez c, cienie dynamiczne zamiast wypalonych w map.js, ściany budynków docelowo przerysowane (powielanie rzędów to tylko podgląd). Dotknie też efektów rysowanych w świecie (underlay, pociski), więc to osobny, większy etap.
- HUD v4 (10.12.2026, po krytyce Anthony'ego „tragiczne”): nowy silnik kształtów w tools/hud_mockup/v4.html (shape(): dowolna sylwetka + transformata odległości = czarny obrys, złota listwa, faktura, wpuszczony drucik, rowek; plus filigran curl(), skrzydła, klejnoty gem(), portret maga face()). Makiety: concept/hud/hud4_A.png (Żelazna Straż: ostrze z grotem + sześciokątny portret, kompas-taśma z wiszącą tabliczką, pasek ze skrzydłami) i hud4_B.png (Astrolabium: orb ze skrzydłami, tarcza czasu, pergamin miejsca, diamentowe sloty). v3 zastąpione, zostają w repo jako historia. Render: Chrome headless na file:// (bez serwera).
- HUD v5 (10.12.2026, Anthony: „to samo, wczuj się w gracza AAA/GOTY”): v4 odrzucone (ciężkie płyty na świecie, ten sam szkielet). Research: HUD-y AAA są kontekstowe i lekkie (Elden Ring, Hades), albo mają jedną dużą, dopracowaną konsolę (Diablo, PoE). Dwa NOWE szkielety w tools/hud_mockup/v5.html (?s=C|D), gęstszy piksel HUD-u 2 px (gra ma 3 px, do decyzji):
  - C „Ink & Ember” (concept/hud/hud5_C.png): zero płyt, tylko światło i cienie pod tekstem; kompas-hairline z zanikiem i napis lokacji kapitalikami z ozdobnymi liniami, zadanie (lewy górny), czas i sakiewka (prawy górny), medalion + 3 szklane paski (lewy dół), szklane sloty z płonącym aktywnym.
  - D „Tron” (concept/hud/hud5_D.png): kamienno-złota konsola na dole z kulą HP i kulą many po bokach, pasek kondycji w koronie z klejnotem, 8 slotów we wnęce, PD pod nimi; portret z buffami i zadaniem (lewy górny); tarcza-minimapa z kompasem i tabliczką miejsca/godziny (prawy górny).
  - Render: Chrome headless na file://, bez serwera. Zostawiam v3/v4 w repo jako historię.

### Widok pod skosem WDROŻONY w grze (10.12.2026, koncepcja B), kopie sprzed: backup/przed_perspektywa/, zrzut: perspektywa_w_grze.png. Testowane headless (0 błędów w konsoli, zrzuty Hollowmere i wnętrze)
- Anthony nie widział różnicy A/B, więc wybrałem B (mocne). Przełącznik: `?persp=0` stary widok, `?persp=A` lekkie, domyślnie B. Moduł src/core/persp.js (c, wall, sun(), fogColor(), DYN_SHADOW). Wnętrza bez ściskania (c=1).
- renderer.js: ziemia i underlay/efekty rysowane z transformacją y*c, sprite'y pionowo (tylko stopy mapowane: ty=(footY-camY)*c-footY), światła z korektą elipsy, cienie dynamiczne (drawShadows: sylweta ścięta wg godziny scene.hour, cache na kwant 15 min, jedno złożenie alfa 0,42) dla kind building/tree/lamp/well/sign (map.js nie wypala ich już w ziemi), mgła dithering od góry w kolorze pory dnia (fogF, w applyLight).
- assets.js: budynki mają ścianę wyższą (stretchWall, k=1,32, rzędy powielane pod pasem dachu; foot/h/lights przesunięte). Docelowo przerysować budynki zamiast powielać rzędy.
- main.js: kamera widzi viewH/c, bubbles/hint/ambient/smoke z korektą c. Znane ograniczenia: efekty rysowane w świecie (paski HP, pływające liczby, cząstki) są ściśnięte w pionie razem z ziemią; hint nad graczem przybliżony; walka, kolizje i AI bez zmian (współrzędne świata te same), ale NIE sprawdzone w walce w grze. Mgła przy ziemi odłożona.

### HUD v6: sam panel gracza, jedna wersja (10.12.2026), tylko makieta
- Anthony: dopracować jeden element do końca. Panel lewy górny: medalion z portretem (żelazna obręcz z nitami i rytami, złota faza, wnęka z tłem Zasłony Próżni), nad nim złamana korona (Noc Dwóch Koron, pęknięcie przez środek), romb poziomu pod spodem; trzy paski wychodzą ze złotych kołnierzy jak ostrza z pochwy: HP (najdłuższy, złota górna faza, ćwiartki z ćwiekami, grot z rubinem, bursztynowy pas świeżej rany, liczby na tabliczce), kondycja (10 segmentów, zieleń), mana (gładki błękit). Imię i klasa tekstem HTML (Grenze).
- 1 piksel HUD = 1 piksel sceny (makieta w 2x na 1280x720). Czysty pixel art z generatora tools/hud_mockup/panel6.py (python3 panel6.py -> out/), scena: tools/hud_mockup/v6.html (?img=panel6_low.png, ?bg=t), Chrome headless.
- Pliki: concept/hud/panel6_scena.png, concept/hud/panel6_przed_po.png (przed v5 D, po: miasto, mało HP, tawerna). Odrzucone przez Anthony’ego (10.12): obecny HUD w grze jest lepszy. Nie wdrażać.

### Pakiet głębi 2D (10.12.2026), za przełącznikiem `?glebia=1`, domyślnie WYŁĄCZONY. Kopie sprzed: backup/przed_glebia/
- Moduł src/engine/depth.js + haki w renderer.js (tylko na zewnątrz). Litery wybierają części: s bryły budynków (boczna ściana i grubość dachu; kierunek zależy od położenia na ekranie, więc przy ruchu kamery budynki „obracają się” jak w perspektywie; bok cienisty chłodny, słoneczny ciepły, kolor brany 4 px w głąb sprite'a), a AO (plamy kontaktowe pod stopami, pas okluzji przed ścianą, ściemnienie dołu ścian), n mapy normalnych z pikseli (odległość od krawędzi + jasność; słońce wg godziny, latarnie oświetlają bok zwrócony do nich), m mgła warstwowa (tylna przy ziemi + przednia z paralaksą x1,45), t tilt-shift (rozmycie dali u góry i pierwszego planu), b bloom okien i płomieni nocą. Np. `?glebia=sa`.
- Koszt: render ok. 6,3 ms/klatkę zamiast 3,5 (headless). Zrzuty: concept/glebia/glebia_przed_po_{14,19,22}.png, glebia_ruch_kamery.png; skrypt tools/persp/glebia.py.
- Ograniczenia: bryły to wyciągnięcie sprite'a (komin i dach dublują się na krawędzi), drzewa bez brył, wysokości terenu/schodki NIE zrobione (wymagają zmian mapy i kolizji). Czeka na wybór Anthony'ego vs prototyp 2.5D z drugiego wątku.

### HUD krok 1: układ (10.12.2026), przełącznik `?uklad=2` (zapamiętywany w localStorage `vaeldor.layout`; `?uklad=1` wraca do starego), porównanie: concept/hud/uklad2_przed_po.png, zbliżenie łuków: concept/hud/uklad2_luki_zoom.png, kopie sprzed: backup/przed_uklad2/
- Anthony: obecny HUD zostaje jako baza, poprawki po kolei (1 układ, 2 detal, 3 animacje), każdy krok do akceptacji. Krok 1 czeka na ocenę; domyślnie gra ma nadal stary układ.
- Układ 2: panel gracza w lewym górnym rogu, panel świata (kompas, miejsce, czas) lustrzanie w prawym górnym (zwija się do kompasu przy krawędzi), sloty na środku na dole, sakiewka w prawym dolnym; wszędzie margines 16 px (`--edge`). Serce z łukami ukryte.
- Łuki życia pod bohaterem: src/ui/vitarcs.js (kanwa 50x22 w skali sceny, 3 równoległe łuki HP/kondycja/mana, złote końce, jasny pas świeżej rany na HP, miganie poniżej 25%). Widoczne tylko w akcji: zmiana HP lub many (3 s), wydatek kondycji (2 s) i regeneracja do pełna, oraz zawsze przy niskiej wartości lub zmęczeniu; gasną krokowo. Pozycja ze stóp bohatera: status.anchor() wywoływane w main.js obok hintAt.
- Pliki: style.css (sekcja „Układ HUD 2” na końcu), status.js (LAYOUT, VitArcs, anchor), main.js (1 linijka). main.js i style.css mają też niezacommitowane zmiany innych wątków, więc commituję tylko vitarcs.js, status.js i obrazki.
- Test headless (tools/persp/serve.py + Playwright): 0 błędów w konsoli, marginesy zmierzone (wszystkie 16 px).
- Karta gracza w układzie 2 (10.12.2026, wybory Anthony'ego: twarz wycięta na żywo, pergamin „B”, kondycja pod kartą), porównanie: concept/hud/karta_gracza_przed_po.png, zrzut: concept/hud/karta_gracza_w_grze.png. src/ui/herocard.js: HeroFace (klatka idle w dół z player.hero.anims, przycięta do koła 25x25 w pierścieniu koloru klasy, czerwony błysk przy ranie; czyta window.vaeldor.player), calmFrame (gładki pergamin, ta sama listwa). „Nie wybrano” ukryte do wyboru klasy, pusty pasek PD ma jasne tło. Kondycja: pasek #st-sta pod kartą (segmenty, pomarańczowy przy zmęczeniu, miga < 25%); łuk kondycji usunięty spod bohatera (zostały HP i mana).
- Paski pod kartą (10.12.2026, Anthony: bez przerw w zielonym, HP/kondycja/mana pod kartą), porównanie: concept/hud/karta_paski_spokoj_akcja.png. Łuki pod bohaterem wyłączone (vitarcs.js zostaje nieużywany). Pod kartą: szuflada #st-drawer z HP i maną (wysuwa się krokowo na 3 s po zmianie HP/many i zostaje przy < 25%) oraz stały pasek kondycji. Paski .sbar: gładkie cieniowanie walca, jasna górna krawędź i czoło, ślad rany na HP liczony w status.js (lagHp), pomarańczowa kondycja przy zmęczeniu.
- Paski v2 (10.12.2026, Anthony: lepsze cieniowanie i animacje), porównanie: concept/hud/paski_v2_przed_po.png, animacja: concept/hud/karta_paski_animacja.gif. herocard.js PixBar: kanwa w skali --px, obrys, złote okucia z nitem, rampa 4 tonów, połysk w górnym wierszu, jasne czoło z cieniem za nim. Animacje: rana = biały błysk utraconej części + drgnięcie paska + jasny ślad cofający się po 0,45 s; przyrost (leczenie) = ukośny blask przebiega po pasku; mana mieni się co ~3 s; poniżej 25% podwójne „bicie serca”; kondycja pomarańczowa przy zmęczeniu. Szuflada HP/many otwiera się tylko na ranę/czar/leczenie (nie na powolną regenerację), liczby w karcie tylko po najechaniu.
- 10.12.2026: Anthony zaakceptował kartę gracza z paskami v2 („klasa, podoba mi się”). Układ 2 nadal za ?uklad=2; następne: domyślny układ 2, kolejne elementy HUD tym samym trybem (cieniowanie + animacje).
- Kompas v2 (10.12.2026), porównanie: concept/hud/kompas_przed_po.png, animacja: concept/hud/kompas_animacja.gif. src/ui/compasslive.js: tarcza z klatek compassart.js bez igły (większość z 4 klatek), igła rysowana co klatkę pod dowolnym kątem na sprężynie (obrót z dobiciem, drżenie w marszu, lekkie kołysanie w spoczynku), słońce i księżyc naprzeciw siebie na obręczy według godziny (12:00 u góry, wschód po prawej, zachód po lewej; słońce migocze promieniami w dzień). Kanwa 41x41 (2 px marginesu), --cw/--ch/--cy ustawia LiveCompass. Panel miejsca w układzie 2 na spokojnym pergaminie (calmFrame, hud.js). Tylko ?uklad=2.
- Sloty v2 (10.12.2026, tylko ?uklad=2), porównanie concept/hud/sloty_przed_po.png, animacja concept/hud/sloty_animacja.gif. herocard.js: slotMedal2 (pierścień 5 tonów wg kąta światła, faza zewnętrzna jasna, wnęka z cieniem od lewej-góry, pusty slot ciemniejszy pergamin), slotBelt2 (skóra z gradientem i fakturą, przeszycie z cieniem, stalowe nity), keyBadgeURL (plakietki klawiszy 9x9, złote/czerwone). Animacje w style.css: najechanie (uniesienie), użycie (podskok + błysk + blik obiegający pierścień), gotowość umiejętności po odnowieniu (błysk + blik), odmowa (drżenie). skillbar.js dodaje klasę .ready.
- 10.12.2026: kompas v2 i sloty v2 zaakceptowane przez Anthony'ego („fajne, bierzemy”).
- 10.12.2026: układ 2 jest domyślny (status.js LAYOUT), stary pod ?uklad=1 (zapamiętuje się w localStorage, powrót: ?uklad=2).
- XP, sakiewka, komunikaty (10.12.2026, układ 2): porównanie concept/hud/xp_sakiewka_przed_po.png, animacja concept/hud/xp_sakiewka_animacja.gif. XP = PixBar 'xp' (złota rampa, podziałka co 25%, blask przy zdobyciu, przy awansie biały błysk paska + rozbłysk karty .lvlup). Sakiewka: calmFrame z obwódką wg zasobności, licznik dobiega do kwoty (0.6 s), moneta podskakuje, +N/−N unosi się nad sakiewką, przy wydatku drżenie (hud.js setGold/tickGold). Komunikat: ciemna wstęga ze złotymi liniami, wejście msg-in, wyjście msg-out (klasa .leaving).
- 10.12.2026: XP, sakiewka i komunikaty zaakceptowane; przebudowa HUD na razie zakończona (Anthony: „na razie tyle”). Uwaga: część zmian w style.css i main.js (linia status.anchor) jest niezacommitowana razem ze zmianami innych wątków.

### Wnętrza 3D: dwie koncepcje na tawernie (10.12.2026), za przełącznikiem `?wnetrze=A|B`, domyślnie stare wnętrze
- Wybory Anthony'ego: 1B ściany znikają w kole wokół bohatera, światło ciepłe i zmienne z porą dnia (dzień: smugi z okien i kurz, noc: ogień), 3A prawdziwe bryły mebli.
- Moduł src/r3d/interior3d.js (klasa Interior3D), haki w renderer3d.js (build: podłoga/mury/meble z modułu, pominięcie billboardów mebli; render: inter.update). ambient_fx.tavern() nie rysuje 2D smug, gdy wnętrze 3D aktywne.
- Wspólne: mury na pełną wysokość z dziurą wokół bohatera (shader cutaway: fragment bliżej kamery niż bohater i w kole), bryły: lada z kuflami/butelkami/świecami, okrągłe stoły ze świecą i kuflem, stołki, ława, beczki (toczone), stos beczek, stojak z beczułkami, skrzynia, worek, kominek (ogień = klatki sprite'a gry + światło z cieniem + iskry), schody z poręczą i podestem; smugi z okien (graniastosłup addytywny + reflektor z cieniem, kierunek wg godziny), kurz tylko w smugach, ciepła mgła i zaduch pod stropem. Tekstury proceduralne w pikselach 16/kafelek.
- A „Dębowa sala”: deski podłogi, tylna ściana z grafiki gry (szyby świecą niebem wg pory), słupy i zastrzały, żyrandol na łańcuchu, zewnętrzna strona muru jako mur pruski; dziura w ścianie ditheringiem.
- B „Kamienne żebra”: płyty podłogi, ciosany kamień, dwa łuki-żebra nad salą z latarniami i pękami ziół, okna w kamiennych wnękach, kinkiety, półki z butelkami 3D, kaptur kominka; ściana ścinana do cokołu (przekrój).
- Porównanie: wnetrze_tawerny_A_B.png (przed/A/B: dzień, noc, przy ścianie). Test headless: 0 błędów konsoli.
- Do zrobienia po wyborze: domyślnie wybrana wersja, pozostałe wnętrza (dom farmera, kuźnia, sklep, piętro tawerny), schody i dziury w podłodze z kolizją, poprawka belek przy kamerze.
- 10.12.2026: Anthony wybrał A. A jest domyślna we WSZYSTKICH wnętrzach (`?wnetrze=0` dawne, `?wnetrze=B` druga koncepcja tylko dla tawerny). Moduł uogólniony: wymiary sali z mapy, tylna ściana z grafiki *_wall danej mapy (okna = światła ściany o promieniu ≥ 40, świece = mniejsze), boki z wycinka prawego końca grafiki, bez grafiki ściany: tynk nad boazerią (sala piętra) albo kamień; podłoga kamienna w kuźni, strażnicy i piwnicy (wyrażenie stoneFloor), reszta deski. Mur od kamery w płytkich salach niższy (Hf = głębokość×0,38, 1,4–3), bo zasłaniał meble. Światła pieców, kandelabrów i pochodni (obiekty bez modelu 3D) jako 8 najsilniejszych świateł punktowych. Żyrandol i słupy z belkami tylko w tawernie.
- Meble bez modelu 3D (łóżka, piece, regały, lady sklepu i kuźni, kowadło itd., ok. 40 rodzajów) zostają billboardami jak dotąd. Następny krok: bryły 3D dla nich, po kilka na raz.
- Porównanie: wnetrza_A_przed_po.png (6 wnętrz, przed/po). Test headless 12 map: 0 błędów.
- Okienka w murach (10.12.2026, Anthony: ściany nie mogą zasłaniać ważnych modeli): shader cutaway ma oprócz koła bohatera do 16 mniejszych kół (uPts: x, y, promień, głębia) wokół każdej postaci ze scene.sortables (NPC, wrogowie; wyższych niż 14 px) i każdego obiektu do użycia (o.name, def.enter, o.interact). Mur znika tylko tam, gdzie jest bliżej kamery niż dany model, więc nic nie dziurawi się bez potrzeby. Najpierw modele najbliżej kamery. Porównanie: wnetrza_okienka_przed_po.png.
- Meble 3D we wszystkich wnętrzach (10.12.2026, Anthony: „przerabiaj”): Interior3D.spriteProp() buduje bryły z grafik gry. Tabela SPEC (rzędy pikseli sprite'a): front = przód bryły, top = blat leżący poziomo, extra = rzeczy na blacie jako karta; lady (farma, kuźnia, sklep), ława, skrzynie na ziarno/węgiel, kadź, kufer, skrzynki plonów, piec farmera, łóżko farmera, sztabki. Pozostałe sprite'y (regały, stojaki, kowadło, miech, palenisko kuźni, prycze, krata celi itd.) jako „karta”: 2–4 warstwy sprite'a rozłożone w głąb podstawy, ciemniejsze z tyłu, świeci tylko przednia (piksele ognia). Zwierzęta i drzwi zostają billboardami. Klatki animacji podmieniane (sprAnim). Światła pieców zostają (selfLit tylko dla stołów, kominka, lady i ściany).
- Porównanie: meble_3d_przed_po.png (farma, kuźnia, chata leśnika, strażnica, kram). Test headless: 0 błędów. Uwaga: wnętrza A są ciemniejsze niż stare 2D; palenisko kuźni mocno prześwietlone.
- Poprawki (10.12.2026): jaśniej (hemi dzień 1,05 / noc 0,62, mgła 0,012), palenisko kuźni świeci słabiej (SPEC.glow 0,35).

### Zwierzęta w 2.5D: życie (11.12.2026, tylko kod, bez nowej grafiki)
- Anthony nie odpowiedział na karty pytań (nastrój/priorytety/grafika), wybrałem domyślnie: sprite'y zostają, życie w kodzie, wioska umiarkowanie tętniąca.
- fauna.js lifeFx(): sortables dostają tilt (nachylenie do kierunku, trucht, ucieczka), lift (podskok kroku, lot ptaków z łukiem, unoszenie pszczół) i sy (oddech dużych zwierząt, śpiące wolniej). renderer3d.js stosuje je: rotation.z, position.y, scale.y grupy billboardu.
- animals.js: promień strachu x1,6 gdy gracz biegnie (sprint), x0,85 gdy idzie. fauna.update przekazuje player.running.
- Test headless Hollowmere: 0 błędów. Nie ruszano crowd.js ani loadera. Do zrobienia po decyzji Anthony'ego: nastrój nocy, bójka w tawernie, pary rozmawiające w tłumie.

### Szybszy start gry (11.12.2026)
- Pomiar (headless Chromium, tools/persp, 1280x720): start 460 żądań HTTP, 4,2 MB. Kod JS to tylko ~0,7 s; reszta to GPU (kompilacja 18 programów shaderów przy pierwszej klatce: 5,3 s na programowym GL, ok. 1,9 s całości na GPU Metal).
- Zrobione: (1) atlasy `assets/atlas/main|animals.png+json` (tools/pack_atlas.py; loader w gfx/assets.js `loadAtlas`/`atlasImage`, fauna.js, renderer3d.js; brak atlasu = wczytanie pojedynczych plików jak dawniej), (2) `<link rel="modulepreload">` dla 83 modułów w index.html (tools/preload_list.py), (3) małe pliki danych (crowd, items, homes, farm, forge, crime, creator) wczytywane równolegle w main.js, (4) dźwięk (AudioContext, ambience) startuje dopiero po pierwszym geście, (5) `Renderer3D.warm()`: shadery kompilowane w trakcie ekranu wczytywania przez compileAsync (równolegle, gdy przeglądarka ma KHR_parallel_shader_compile), pierwsza klatka gry bez zacięcia.
- Wynik: 460 → 155 żądań. Z symulowanym opóźnieniem serwera 8 ms/żądanie (jak Live Server): 6,8 s → 3,3 s. Na szybkim GPU bez opóźnienia: ~1,9 s przed i po (tam wąskim gardłem jest min. 1,1 s ekranu wczytywania). Na GL programowym (bez akceleracji sprzętowej) nadal ~7 s, bo kompilacji shaderów nie da się tam zrównoleglić.
- PO KAŻDYM tools/art/export_game.py (i po dodaniu sprite'ów/zwierząt): `python3 tools/pack_atlas.py`; po dodaniu pliku .js w src/: `python3 tools/preload_list.py`.
- Niezrobione: vendor/three.module.js (1,3 MB, bez wersji .min w projekcie), tytułowe warstwy assets/title (11 żądań), pakowanie gear (ładowane na żądanie).

### Prolog: Więź zamiast pytań Duszy (11.12.2026)
- Anthony: pytania/scenki Duszy słabe, klasę wybiera sam (broń), forma pytań ma zniknąć. Wybrał koncepcję B „Spotkanie w Zasłonie”.
- Zakładka 4 „Więź” (id `soul` w TABS): scena 208x124 px w mgle, 6 sylwet bestii w łuku, oczy świecą (najechana mocniej). A/D lub mysz wybiera, przytrzymanie E/Spacji/myszy (1 s) = bohater podchodzi i wyciąga dłoń, bestia odsłania się ditheringiem 4x4 z podskokiem i błyskiem; reszta gaśnie. Esc cofa wybór; klik w listę po lewej zaczyna wyciąganie dłoni sam. Przed odsłonięciem widać tylko temperament (np. Zwiadowca) i omen, gatunek (Mgłosowa itd.) dopiero po więzi. Rzadkość nadal losowana w finish().
- Nowe: src/ui/beasts.js (6 bestii rysowanych z brył 32x26 z rampami i obrysem, tryb sylwety i koloru; research: silna sylweta, futro sugerowane, ostre pasma cienia), scena w creator.js (paintBond, chooseBeast), style.css (.cr-stage), klucze PL/EN `beast.*.omen`, `creator.bond*`. Usunięte: scenki s1-s5 z creator.json i i18n.
- Narzędzia: tools/bond/sheet.py (arkusz bestii), shot.py (zrzuty), flow.py (test: ready bez wyboru=false, wybór E, finish zapisuje beast). Zrzuty: concept/wiez/ (wiez_przed_po.png).
- Test headless: 0 błędów. Bestie to pierwsza wersja: nie są jeszcze animowane klatkami (tylko bujanie, odsłonięcie) i nie pojawiają się w grze jako towarzysze (dane `beast` zapisane w flags.char).
- Dopracowanie Więzi (11.12.2026): przerysowane sylwetki niedźwiadka, lisa, wiewiórki i wilka (głowa oddzielona od ciała, łapy z palcami, ogon wilka uniesiony z żarem, lis z bujnym ogonem o jasnej końcówce, wiewiórka siedząca z kryształem), animacja 4 klatek (ogon buja, głowa oddycha), mruganie oczu w mgle. Bestie dalej bez klatek chodu.
- Mityczne formy bestii (11.12.2026, Anthony: mają być mega legendarne i mistyczne, nie zwykłe): siatka 54x42, każda bestia z własną cechą legendy: Iskrowilk płonąca grzywa i rogi z ognia, Niedźwiadek korona ze skał, pływające kamienie z runami i mech, Mgłosowa rozpostarte skrzydła z gwiazdami i aureola, Mglisty Lis cztery dodatkowe ogony i błędne ogniki, Wydra wodne poroże, wstęga wody i pierścień, Wiewiórka kryształowy ogon, korona i orbitujące kryształy. W scenie (320x168): aura w kolorze oczu, krąg run pod wybraną. Sylwety mają przyciemniony ślad świecących części. Arkusz: concept/wiez/bestie.png.
- Bestie v3 (11.12.2026, Anthony: maksymalny design, po kolei): grid 90x72, rysunek bazowy skalowany x1,6, przebiegi szczegółu (kropki futra, światło krawędziowe, ciemniejszy spód), pomocniki flame/crack/gem/kitsuneTails. Iskrowilk: wilk z falistą płonącą grzywą, rogami z ognia i szczelinami magmy. Niedźwiadek: masyw z płytami skały, mchem, głazem z kręgiem run, koroną cierni, pływającymi runami. Mgłosowa: lotki, gwiazdozbiory w skrzydłach, dwupierścieniowa aureola, złote oczy. Lis: pięć ogonów z błękitnym ogniem lisim, znaki na pyszczku. Wydra: stoi z kulą wody, wodne poroże, pierścień wody. Wiewiórka: ogon-drzewo z fasetowanych kryształów, korona i żołądź z kryształu. Scena: 320x216, dwa rzędy po trzy (W/S przeskakuje rząd). Podgląd jednej bestii: python3 tools/bond/one.py <arch> 6.
- Runda 2 bestii (11.12.2026): Niedźwiadek z dużym łbem, pyskiem, brwiami z kamienia i szczęką; Wiewiórka z wyraźną twarzą (oczy, siekacze, uszy z kryształami); Iskrowilk z większymi uszami i brwiami, ogon nie ucięty; Wydra z większą głową.
- Warianty barw bestii (11.12.2026, Anthony: inne kolory i dostosowanie): 3 warianty na bestię (beasts.js VARIANTS, nadpisują rampy i kolor oczu): Iskrowilk Żar/Lodowy płomień/Cień Próżni, Niedźwiadek Mech/Szron/Magma, Mgłosowa Księżycowa/Zmierzch/Pustka, Lis Mglista lilia/Szkarłat/Szmaragd, Wydra Źródlana/Złota rosa/Róża, Wiewiórka Ametyst/Szafir/Szmaragd. Wybór: próbniki w lewym panelu (klik) lub klawisz C, działa też po zawarciu więzi; zapis w `beast.color`. Arkusz: concept/wiez/warianty.png (tools/bond/vars.py). Barwa nie wpływa jeszcze na rozgrywkę.
- Wydra zastąpiona (11.12.2026, Anthony wybrał B z dwóch koncepcji): archetyp `healer` to teraz Smok-Koi Deszczu (S-kształtny smok-karp z perłowych segmentów z łatami złota, różu i turkusu, płetwy z wody, koralowe poroże, perła w pazurach, spirala wody, lotosy i pierścienie na tafli). Warianty barw: Tęcza, Złoty Karp, Księżycowy (dwa zamiast trzech dla tej bestii). Generator koiParts() w beasts.js. Teksty PL/EN zmienione (species, lore, omen, v0..v2).

### Bestie w ruchu i towarzysz (11.12.2026)
- src/ui/beasts.js: `beastArt(id, f, v, mode)` z trybami idle (4 klatki), walk i run (po 6). Chód: leg-rig z klasyfikacji nóg (legOf), kroki po przekątnej, bujanie ciała, ogon i płomienie falują; Mgłosowa: lot ze ścinaniem skrzydeł (koniec rusza się mocniej); Wiewiórka: skoki; Smok-Koi: fala pływania wzdłuż ciała. Efekty: migotanie płomieni (hash) i przebiegający błysk po świecących częściach (także w idle w kreatorze). Arkusze: `S=3 python3 tools/bond/anim.py [id]` -> concept/wiez/anim_<id>.png.
- src/entities/companion.js: bestia z flags.char.beast chodzi za bohaterem (idle/chód/bieg zależnie od dystansu i sprintu, odbicie w lewo, cień, unoszenie Mgłosowej i Koi, omija kolizje, teleport gdy utknie). Skala 0.66. Test: `python3 tools/bond/companion.py <arch>`.
- Zrobiono bez odpowiedzi Anthony'ego na pytania (wariant a): chód 6+6, efekty rysowane w sprite'ach. Brak jeszcze: siadania/spania, reakcji na emotki, pomocy w walce, cząsteczek/śladów w silniku.
- Style walki bestii (11.12.2026, Anthony: warianty to style walki z żywiołami): każdy wariant ma dwa żywioły (beasts.js VARIANTS `elems`, beastStyle()), widoczne w lewym panelu Więzi i zapisane w `beast.style` (lista kluczy elem.*). Iskrowilk: ogień/stal, lód/burza, cień/ogień. Niedźwiadek: ziemia/natura, stal/lód, ziemia/ogień. Mgłosowa: światło/burza, cień/światło, cień/lód. Lis: woda/cień, ogień/cień (zostały 2 warianty). Smok: jeden wariant czarno-niebieski, woda/cień. Wiewiórka: kryształ/światło, kryształ/lód (zostały 2). Nowe klucze i18n elem.nature/steel/water/light/shadow/crystal. Walka jeszcze NIE czyta stylu (tylko zapis).
- Smok-Koi: 4 warianty czarno-niebieskie (11.12.2026): Głębia (woda/cień), Burzowy (burza/woda), Lodowa Toń (mróz/woda), Otchłań (cień/światło, turkus). Podgląd: concept/wiez/smok_warianty.png (tools/bond/dragon.py).
- Lis i Wiewiórka znów mają 3 warianty (11.12.2026): dodany Szmaragd (Lis: natura/burza, Wiewiórka: kryształ/natura).
- Smok: akcenty wg żywiołu (11.12.2026): Burzowy granat z żółtymi piorunami, Lodowa Toń biała, Otchłań fioletowa.
- Szkic kierunku „bestie naznaczone Zasłoną” (11.12.2026, tylko koncept, kod gry bez zmian): Iskrowilk i Mgłosowa w skali bohatera (~34x22 px wilk). A: młode, dzikie, pęknięcia z fioletową Próżnią; B: legendarne (większe, rogi z kości, szczeliny z gwiazdami, zniszczone skrzydła) jako nagroda za więź. Pliki: concept/wiez/zaslona_porownanie.png, zaslona_zblizenie.png (tools/bond/zaslona.py, obecne.py).
- Stan 11.12.2026: Anthony odłożył bestie (wygląd mu nie pasuje, kierunek do ustalenia później); klatki ruchu i towarzysz zostają w kodzie bez dalszych prac.
- STAN BESTII (11.12.2026, odłożone): Anthony zostawił bestie na później, bo „coś w nich nie pasuje”. Obecnie: 6 bestii proceduralnych (src/ui/beasts.js), Więź w kreatorze, warianty barw ze stylami walki (docs/bestie_zywioly.md, zatwierdzone), towarzysz chodzi za bohaterem w grze. Walka NIE czyta `beast.style`. Szkic alternatywnego kierunku „naznaczone Zasłoną” (mroczne, w skali bohatera, młode vs legendarne) leży w concept/wiez/zaslona_*.png; nie wdrożony. Wracając: najpierw ustalić z Anthonym, co nie pasuje (pokemonowość, jaskrawość, skala, brak związku z Zasłoną).

## Ulty broni (prototyp v2, 11.12.2026)
- v1 (kreski/napisy/pęknięcia na ekranie) odrzucone jako „street fight”. v2 w stylu Crimson Desert: ciężko, cieleśnie, kamera 3D (orbita, niski kąt, zbliżenie), efekty w świecie.
- Moduł src/gfx/ult.js (miecz, klawisz U, pominięcie U/Spacja/J); renderer3d.js: camFx (zoom, przechył, FOV, orbita yaw, pitch) + uniformy filtra; main.js: podpięcie + światło ulta.
- ?ult=A „Uderzenie Kraju” (żar wokół ostrza, niska orbita, skok, trzask, pył, odłamki, pęknięcia gruntu, ~3,4 s); ?ult=B „Wyrok Zasłony” (czas staje, cięcia kamery między ujęciami, 3 cięcia znaczą wrogów, wyrok naraz, ~3,3 s). F10 przełącza.
- Ładowanie ?lad=A Furia / B ładunki za serię bez trafień / C odnowienie 40 s + 40 many; Shift+F10; ?ultfull=1.
- Test: tools/test/ult_test.py port katalog [AB]; nagrania i klatki w docs/ult/. Czeka na wybór Anthony'ego, potem kolejne bronie.

### Włócznia: test i balans w grze (11.12.2026, playwright, 2.5D)
- Testy: tools/test/spear_game_test.py (zasięg/stożek/seria 3 ciosów/rzut obu trybów, args: port dir tryb broń dx dystanse) i tools/test/spear_bot.py (bot klawiszowy vs wilki, porównanie z mieczem). Arena bez przeszkód w hollowmere: (700,230).
- BŁĄD stożka: thrustCos 0.82 (±35°) nie trafiał wilka na skosie, a facing jest 4-kierunkowy, więc część kątów była niemożliwa do trafienia. Teraz 0.68 (≥±45°, pełne pokrycie).
- BŁĄD rzutu 1: cel i trafienie liczone mieszanką wysokości i ziemi (pudło o 11-14 px). Teraz po płaszczyźnie ziemi (stopy wroga), start oszczepu na stopach gracza.
- BŁĄD rzutu 2: obrażenia liczyły się z pustej ręki (włócznia zdjęta przed trafieniem), ~5 zamiast ~18. Siła z włócznią w dłoni jest zapamiętana przy rzucie (hitEnemy o.base).
- Balans: koniec drzewca x1.3 -> x1.2 (włócznia dawała serię ~48 vs miecz ~40, bot: 3 wilki 6.7 s/5 HP straty vs miecz 11 s/14 HP), kara przy ciele od 14 -> 20 px (wilki gryzą z ok. 16 px, wcześniej kara nigdy nie działała, a odepchnięcie utrzymuje dystans). Rzut bez zmian: koszt 7, odnowienie 1.2 s, trafia do 230 px za ~17-19 (wilk 26 HP). Oba tryby (?rzut=1/2) działają, podnoszenie działa, brak błędów w konsoli.
- Nie sprawdzono na oko: wygląd animacji rzutu (nadal brak osobnej klatki), bot nie unika ani nie blokuje, więc liczby względne, nie bezwzględne.
- Laska (11.12.2026): „Gniew Burzy” (style S, wybierany automatycznie przy lasce w ręku; wtype staff): błyskawice wokół kostura, niska orbita, pauza, pioruny (rzutowane na ekran przez renderer.toScreen) biją w każdego wroga w 170 px, ślady i pył. Test: ult_test.py port katalog S. Nagranie/klatki w docs/ult/ult_S.*. Ult wymaga miecza albo laski.
- Wnioski (11.12.2026): ulty WSTRZYMANE na prośbę Anthony'ego. Zasady na powrót: ciężki filmowy styl (Crimson Desert), kamera 3D i efekty w świecie, bez nakładek ekranowych, bez krwi i migania, ok. 3-3,5 s z pominięciem; pioruny/elektryczność zarezerwowane pod żywioł (laska do przeróbki na inny motyw); efekty pionowe przez renderer.toScreen w drawPost. Wybrane: miecz = A „Uderzenie Kraju”, ładowanie A (Furia). Włócznia i łuk bez ulta.

### Żywioły broni (11.12.2026, Anthony: 2 gniazda, kamienie z wrogów, efekt+wygląd, umiejętność)
- Anthony wybrał: 2 gniazda (żywioł główny + wsparcie), kamienie z upadków wrogów/sklepu, statusy na trafieniu + umiejętność aktywna (klawisz H) + wygląd na broni. Żywioły na start: ogień, mróz, burza (ta sama lista co bestie, docs/bestie_zywioly.md; reszta dojdzie wpisem w ELEMS).
- Kod: src/world/elements.js (ELEMS kolory, loadout(), onHit(), tick(), timeMul(), nova()). Kamienie to istniejący system gem/sockets (character.js); miecze (short_sword, katana) mają teraz 2 gniazda (już założone z 1 gniazdem trzeba zdjąć i założyć ponownie).
- Statusy: ogień = podpalenie (DoT 3 s), mróz = stosy spowolnienia (-15%/stos), 3. stos = zamrożenie 1,1 s, burza = łuk błyskawicy do sąsiedniego wroga (2 skoki przy mocy 4) i krótkie ogłuszenie. Reakcja „Para”: trafienie ogniem w mróz (albo odwrotnie) z poprzedniego trafienia = bonus obrażeń i zdjęcie obu statusów. Wzmocnienie: dwa kamienie tego samego żywiołu = moc 4.
- Umiejętność H („Żywioł”): koszt 10 many + 8 kondycji, odnowienie 7 s, 0,28 s ładowania. Ogień/mróz = fala 66 px (obrażenia, odrzut, podpalenie/zamrożenie), burza = łańcuch do 4 wrogów. Ikona na pasku w kolorze kamienia, ukryta bez kamienia.
- Wygląd: smuga i poświata klingi w kolorze żywiołu (miecz, katana), piksele żaru/szronu/iskier wzdłuż klingi w zamachu, cząsteczki przy dłoni w ruchu, odcień wroga (pomarańcz podpalony, błękit zmrożony, biel porażony), fala i łuki w combat_fx.js (eSpark, eNova, eArc).
- Kamienie: wilk biały mróz 35%, wilk czarny burza 20%, rozbójnik żar 10-14%, łucznik burza 8%, wilk 4% mróz; w sklepie żar i lód (stock), burza tylko z walki.
- Test: tools/test/elem_game_test.py [port] [katalog] [gemy] (playwright, arena hollowmere 700,230); przegląd docs/zywioly/zywioly_przeglad.png. Statusy działają, 0 błędów konsoli.
- Zmiana po uwagach (11.12.2026, Anthony: koła słabe, ma być aura/poświata na mieczu): usunięte koła na ziemi. Teraz aura wokół klingi: oś klingi z combat_fx (lastBlade -> canvas.blade, także w zamachu i postawie) trafia do fx.setBlade (main: playerSortables), fx.drawBlade rysuje pulsującą poświatę addytywną, żyłki w kolorach głównego i wspierającego żywiołu, czubek-rozbłysk, ogień unosi płomienie, mróz szron, burza krótkie łuki skaczące z ostrza. H: ładowanie wzmacnia aurę (fx.boost), fala iskier wychodzi z czubka klingi. Aura widoczna tylko w postawie z bronią w dłoni lub w zamachu (gear.js bladeOf dla sprite'a bez postawy, tylko gdy klinga ≥14 px).
- Niezrobione: wygląd kamienia w głowni/jelcu w sprite'ie w spoczynku (są tylko cząsteczki), włócznia/łuk/laska bez poświaty klingi (statusy działają dla każdej broni z kamieniem), balans liczb, ult miecza nie czyta żywiołu, ult laski „Gniew Burzy” do przeróbki pod żywioł burzy, kolejne żywioły (cień, natura, światło...).
- Podrasowanie (11.12.2026): ślad iskier za czubkiem w zamachu, rozbłysk żywiołu i wzmocnienie aury na trafieniu, światło od klingi (fx.lights), umiejętność H = wachlarz iskier z czubka w kierunku patrzenia (fx.faceDir) zamiast kół.
- Mocniejsza wersja (11.12.2026, Anthony: „takie se”): H teraz do przodu w stożku: ogień = fala płomieni (fx.eSweep, 165 px/s, podpalenie), mróz = lodowe kolce wyrastające z ziemi (zamrożenie), burza = pioruny z nieba w do 5 wrogów (fx.eBolt, ogłuszenie 0,7 s); wrogowie dostają obrażenia w momencie dojścia fali. Trafienie zwykłe: eBlast (ogień kula płomieni, mróz odłamki lodu, burza rozbiegające się błyskawice). Aura klingi z większymi cząsteczkami, światło od klingi, gruba smuga w zamachu. Przegląd: docs/zywioly/zywioly_przeglad.png (rzędy ogień, mróz, burza; trzy klatki fali). Do przeglądu: balans (obrażenia fali 9-13 + status), setTimeout w elements.nova nie respektuje pauzy.
- Testy balansu (11.12.2026, tools/test/elem_balance.py, 8 ciosów w nieruchomego wilka + 3 s statusów, % bazy bez kamienia): żar 129, lód 109, burza 115, żar+lód 194 (reakcja Para za mocna), burza+żar 131, żar x2 133. H: żar 19-21 obr + podpalenie, lód 12 + zamrożenie, burza 17 + ogłuszenie, odnowienie działa, bez kamienia nic się nie dzieje, 0 błędów, FPS bez zmian (headless ~39).
- Do zmiany po testach: (1) Para żar+lód -> osłabić (bonus 4+2p i zdejmowanie obu statusów co 2. cios), (2) setTimeout w elements.nova (fala/pioruny) nie szanuje pauzy ani zmiany mapy, (3) już założone miecze mają 1 gniazdo (migracja zapisu), (4) aura tylko w postawie z bronią i w zamachu, (5) włócznia/topór bez poświaty klingi, (6) ult miecza i laski nie czytają żywiołu, (7) burza H bije we wszystkich w 125 px, nie w kierunku patrzenia, a lód tylko 12 obr (słabszy od żaru).

### Miecz z żywiołami wg szkicu Anthony'ego (12.12.2026), etap koncepcji
- Wizja: żywioł główny = aura ostrza w jego kolorze + świecące przecięcie/rdzeń w środku ostrza; żywioł wspomagający = efekty wokół broni (motyle, sakura, pióra kruka na start). Broń duża (ostrze ok. 30+ px, „przetestujmy”), efekty widoczne zawsze z bronią w ręku i ciągną się w zamachu. Wspomagające kamienie (drugie gniazdo) zdobywane z questów/schematów, nie z samych upadków.
- Koncepcje: tools/art/sword_concepts.py -> concept/miecz/koncepcje_AB.png/.gif (A rozcięta klinga, gładka aura; B wygięty kieł, zębata aura). Czeka na wybór.
- WDROŻONE (12.12.2026, Anthony: oba super, broni ma być dużo; pióra mają spadać i rodzić się u góry, sakura tylko małe płatki): przedmioty split_blade (Rozcięta Klinga, swing klinga, kształt A) i fang_blade (Kieł, swing kiel, B), 2 gniazda, w sklepie (stock 1). Rysowanie: src/gfx/big_swords.js (kształt w układzie u/v, dowolny kąt, aura + rdzeń), zawsze w ręku (player.js, gałąź BIG), zamach z cienką smugą. Wspomagające kamienie butterfly_stone/sakura_stone/raven_stone (gem.support, bez obrażeń): motyle krążą, płatki i pióra spadają z góry i rodzą się na nowo; lecą z opóźnieniem za klingą. Zdobywanie z questów/schematów JESZCZE NIE zrobione: na razie ?wszystko=1 albo vaeldor.giveAll().
- Test: tools/test/bigsword_test.py katalog (bez serwera, przechwytywanie playwright), zrzut concept/miecz/w_grze.png. Kolejne miecze = nowy kształt w big_swords.js + wpis w WEAPONS i items.json.

### Bestie ukryte (12.12.2026, decyzja Anthony'ego)
- `BEASTS_ON = false` w src/ui/beasts.js: kreator nie ma zakładki Więź (6 zakładek), nowa postać ma `beast: null`, towarzysz nie pojawia się w grze (także przy starym zapisie). Kod i grafika zostają do przeróbki; `true` przywraca całość. Testy tools/bond/flow.py i companion.py działają tylko przy `true`.

### Animacje walki dużych mieczy (12.12.2026), etap koncepcji
- Anthony: oburącz i ciężko; Rozcięta Klinga = czyste cięcia, Kieł = rąbie i szarpie; kombo 3 ciosy z finisherem; żywioł ma własny kształt na każdym ciosie; motyle/płatki/pióra reagują na ciosy.
- Koncepcje: concept/miecz/ruch_A.gif („Rozpęd”: cięcie, pełny obrót, skok z góry, żywioł w powietrzu) i ruch_B.gif („Ciężar”: z ramienia, wleczenie po ziemi, długie ładowanie i młot, żywioł po ziemi). Generator: tools/art/combat_concepts.py + concept/miecz/ruch.js (hero.body_side ma nowy parametr arm2 = druga dłoń; drawBigSword ma sq = skrót klingi). Tylko widok z boku. Czeka na wybór; w grze bez zmian.
- Po koncepcjach ruchu („zajebiste. Klasa. Dopracowalbym tylko te piora kruka”): porównanie piór concept/miecz/piora_AB.gif (A „Lotki” = długie wygięte pióra kołysane jak liście; B „Kruk cienia” = krążący kruk gubiący pióra w dym). Kod: concept/miecz/piora.js, tools/art/feather_concepts.py. Czeka na wybór piór oraz ruchu (A/B).

## Kamienie broni i czytelniejszy plecak (12.12.2026)
- Anthony: gniazda słabo widoczne, chce osobnego panelu tylko na kamienie broni; w plecaku słabo widać, na czym się jest (chce podglądu przedmiotu); układ okna zostaje; animacje: pulsujące zaznaczenie + wlot z efektem.
- Panel „Kamienie broni” (src/ui/gems.js): klawisz K, przycisk pod stojakiem albo E na kamieniu w plecaku. DO WYBORU: A „Ostrze” (warsztat, łańcuchy od gniazd do broni, taca) i B „Krąg” (broń w kręgu run, żyły światła, kamienie na łuku); przełącznik T lub ?gniazda=A|B (po wyborze usunąć drugi).
- Plecak: złote pulsujące zaznaczenie ze strzałką, zielone pulsowanie miejsc, gdzie przedmiot pasuje, ciemna karta „SPRZĘT/PLECAK › miejsce” z dużą ikoną nad siatką, lot przedmiotu na slot z iskrami.
- Poprawki: ikony split_blade, fang_blade i kamieni wspomagających (były „chlebem”), pasek ulta podniesiony nad sloty, „Wpraw kamień”.

### Walka dużych mieczy WDROŻONA (12.12.2026)
- Anthony: „obie są naprawdę fajne” (ruch A i B). Przyjęte: Rozcięta Klinga = „Rozpęd” (A, żywioł w powietrzu), Kieł = „Ciężar” (B, żywioł po ziemi, w spoczynku na ramieniu). Pióra kruka: wstawione A „Lotki” (mój wybór, nie potwierdził; B w concept/miecz/piora.js).
- Kod: tools/art/hero_great.py (choreografia z widoku z boku, przód/tył z rzutu) -> assets/hero_great.png/.json; ubrania i ciała: `cd tools/art && ONLY=great python3 export_gear.py && ONLY=great zsh export_bodies.sh 8` (arkusz 'great' w gear.js); src/gfx/great.js (stan, klatka, efekty w świecie), player.js (startAttack z opts.step, greatUpdate).
- Test: tools/test/great_game_test.py katalog (kombo 3 ciosów, 4 kierunki, bez błędów); podgląd concept/miecz/w_grze_walka.gif. Trafienia sprawdzone na wilku w 4 kierunkach.
- Zostało: umiejętności Q/R/G dużym mieczem mają stary zamach jedną ręką; liczby (czas ciosów, obrażenia) niewyważone po wydłużeniu animacji; dłonie/klinga w przodzie i tyle do oceny Anthony'ego.
- Poprawka (Anthony: lotki zostają, trochę mniejsze, latający kruk przeszkadzałby): długość 16/19 -> 10/12 px, mniejszy rozrzut i mniejsze pióra przy trafieniu. Porównanie concept/miecz/lotki_przed_po.png.

## Karta broni i grafiki kamieni (12.12.2026, wg szkicu Anthony'ego; zastępuje panel A/B wyżej)
- Przepływ: klik w kamień w plecaku → wybór broni (w dłoni i z plecaka) → karta broni: duża broń z podglądem na żywo (aura, motyle, płatki, pióra), sloty pod nią, kamienie na tacce. K otwiera kartę broni w dłoni.
- Po wprawieniu: aura rozpala się od jelca, motyle przylatują z boków, płatki i pióra spadają z góry.
- Wprawienie kamienia w broń z plecaka zakłada ją (gniazda są na slocie, nie na przedmiocie; karta o tym uprzedza).
- Każdy kamień ma własną grafikę 20x20 (src/ui/stoneart.js), używaną też w plecaku i dymkach. Wygląd A/B usunięty.
- Po wyborze B (12.12.2026, „B wygląda zajebiście”): scena karty to „Krąg” (krąg run, broń pionowo, gniazda po bokach z żyłami światła; przy podglądzie kamień i żyły półprzezroczyste).
- Tempo (Anthony: „troche wolne te animacje”): kombo ok. 35% krótsze, mnożniki SPEED_SWING .8 / SPEED_HOLD .6 w tools/art/hero_great.py (klinga 0,31/0,35/0,55 s, kiel 0,40/0,36/0,72 s).

### Unik (turlanie) od nowa (12.12.2026)
- Było: stojąca klatka obracana o dowolny kąt (deska, rozmyte piksele), duży miecz znikał.
- Jest: src/gfx/roll.js. A „przewrót” (domyślny): wybicie, kulka rysowana z kolorów stroju (8 faz obrotu), przyklęk. B „ślizg”: ?unik=B (powrót ?unik=A), smugi i kurz. Duży miecz zostaje w ręku.
- Klatki: tools/art/hero_roll.py; po zmianie: `cd tools/art && python3 hero_roll.py && ONLY=roll python3 export_gear.py && ONLY=roll zsh export_bodies.sh 8`. Czeka na wybór A/B. Porównanie concept/unik_AB.gif.
- Wybór (Anthony): A = unik (K). Ślizg został osobnym ruchem: Z w biegu (player.startSlide; koszt jak unik, dłuższy, BEZ niewrażliwości). ?unik usunięte.

## Soundtrack 2 (12.12.2026): dwie koncepcje do wyboru
- Wybory Anthony'ego: ciepło w mieście za dnia, mrok nocą i w dziczy; motyw od czasu do czasu, pomiędzy odgłosy świata; brzmienie średniowieczne; kolejność Hollowmere → tawerna → walka → SFX.
- Próbki: concepts/muzyka/A_piesn_hollowmere.m4a (motyw na flecie i harfie, nocą na wiolonczeli), B_godziny_miasta.m4a (frazy wg pory i miejsca). Nie odsłuchane przeze mnie. Czeka na wybór, Anthony wybrał A; motyw dnia i nocy jest w grze (src/audio/theme.js, assets/audio/ 1,6 MB, przerobienie: tools/audio_samples.py; dzień w 3 układach, po motywie 45–90 s ciszy, nocą 60–110 s). Test: w przeglądarce nagrania się wczytują i grają, bez błędów. Dalej: tawerna → muzyka walki → SFX walki.
- Nagrania CC0: VCSL (harfa, psałterium, flet, bęben, dzwony) i VSCO 2 CE (wiolonczele), github.com/sgossner; surowe w tools/audio_src/ (poza gitem). Skrypty próbek: concepts/muzyka/render.py, lib.py (ścieżki do plików wav przerobionych afconvert).
- Wiatr (12.12.2026, uwaga Anthony'ego „jak suszarka”): teraz miękka poranna bryza (brązowy szum 90–380 Hz, pętla 48 s z przenikaniem, falowanie co 20–40 s, cichy szelest liści; krótka pętla 4 s brzmiała jak szybki oddech), src/audio/ambience.js. Czeka na odsłuch.
- Prawdziwa przyczyna „oddychania/suszarki”: fala LFO gwaru tawerny była dodana do gain.gain, więc pulsujący szum grał wszędzie (też na dworze, z poziomem 0). Naprawione (osobny mnożnik za warstwą); pomiar na dworze: równy, bez pulsowania. Czeka na odsłuch.
- 12.12.2026, pulsowanie nadal w „Otoczeniu” (Anthony, muzyka na 0): usunięty ciągły ton świerszczy (teraz ciche ćwierknięcie co ~6 s), tawerna 3x ciszej i spokojniej (ogień, gwar, sylaby). Pomiar „Otoczenia”: noc 0.0048→0.0014, tawerna 0.016→0.0052. Czeka na odsłuch.
- 12.12.2026: syntetyczny wiatr wyłączony (ciągle pulsował wg Anthony'ego). Kandydat na nagranie: Wikimedia „Gentle breeze and birds singing.ogg” (public domain, 32 s, 423 KB), czeka na zgodę na pobranie.
- 12.12.2026: w dzień na zewnątrz gra nagranie bryzy z ptakami (Wikimedia, domena publiczna; assets/audio/breeze.m4a, tools/audio_breeze.py: filtr 280 Hz i wycięte 11,3–19,2 s ze stuknięciami o mikrofon). Losowe kawałki z przenikaniem. Czeka na odsłuch.
- 12.12.2026: bryza też wyłączona (szeleściła i zagłuszała). Na dworze tylko pojedyncze odgłosy (ptaki, świerszcze, sowa, młot) i deszcz. Bez ciągłego szumu, chyba że Anthony o niego poprosi (stała BREEZE w ambience.js).
- 12.12.2026: deszcz 4x ciszej i łagodniejszy; menu „Dźwięk” pokazuje wersję i grające warstwy (AMB_VER w ambience.js). Czeka na zrzut od Anthony'ego, jeśli szum zostaje.

## Dźwięk: tawerna, walka, odgłosy (12.12.2026), czeka na odsłuch Anthony'ego
- Tawerna: 3 melodie 6/8 (psałterium/flet na zmianę, harfa, bęben ręczny), przerwy 7–16 s. Walka: pętla 8 taktów (bęben, ostinato wiolonczeli, co druga z melodią fletu), włącza się, gdy wróg w pobliżu jest czujny, gaśnie 4 s po walce. Kod: src/audio/theme.js.
- SFX (koniec src/ui/sfx.js): osobny świst dla każdego typu broni, cios/krytyk/finisher z bębnem z nagrań, przewrót i ślizg, ładowanie/fala/dotknięcie dla ognia, mrozu i burzy.
- Sprawdzone w przeglądarce: tryby muzyki się przełączają, brak błędów w konsoli, na dworze bez ciągłego szumu. Brzmienie nieodsłuchane.
- Brak: chóru i osobnej muzyki na bossów (bossów jeszcze nie ma).

## Czas startu (12.12.2026, po dołożeniu dźwięku)
- Pomiar headless (M4, GPU, Live Server, czysta przeglądarka): 2,1–2,6 s przed, 1,35–1,4 s po. Brak regresji od dzisiejszych mieczy/audio (starsze wersje ~2,1 s); audio ładuje się dopiero po pierwszym geście.
- Zmiany: krótszy przymusowy ekran wczytywania (boot.js, style.css), preload_list.py (93 moduły). Menu Esc pokazuje „wczytano w X s”; jeśli Anthony widzi dużo więcej niż ~1 s, mierzyć na jego zapisie/przeglądarce.
- 12.12.2026, Safari Anthony'ego wisiał na 0%: w WebKit (WKWebView, skrypt przez swiftc) świeży start i start z zapisem działają (~1 s), przyczyny nie odtworzono. Dodany strażnik startu w index.html (jedno ponowne pobranie plików, potem błąd na ekranie).
- 12.12.2026, kamera „oddalona i pikselowa”: kółko/gładzik oddalało do maks. (teraz płynnie, zakres 14–19, domyślnie 17), auto-jakość nie schodzi poniżej średniej i nie liczy karty w tle.
- 12.12: Anthony „ruchy walki jako typ A” -> Kieł też ma ruch „Rozpęd” (MOVESET w src/gfx/great.js; kiel: 'kiel' przywraca „Ciężar”). Kieł zachowuje klingę i ogień po ziemi przy finiszerze.

## Mury i brama Hollowmere w 2.5D (12.12.2026)
- Odpowiedzi Anthony'ego: makieta B (gród z dużym dachem), oba nastroje do pokazania, wszystkie ożywienia (patrole, zmiana warty, latarnik, dzwon i skrzypienie, rozmowy), przepytanie przy wejściu i wyjściu, swoich wpuszczają bramą, obcych za niewielką opłatą furtką.
- Kod: src/r3d/walls3d.js (geometria i tekstury), src/world/gates.js (krata, pochodnie, strażnicy, rozmowa). Zastępuje billboardy pal_* (kolizje zostają z mapy). Nastrój: wybór Anthony’ego = A, przytulny gród (domyślny); ?mury=b pogranicze.
- Godziny: brama otwarta 6–21, pochodnie 19–6, zmiana warty 6 i 18. Opłata 5 srebrników. „Swój” = wynajęty pokój u Odo albo relacja ≥30 ze strażnikiem lub karczmarzem. Poszukiwanego nie wpuszczają.
- Test headless: zamknięta krata blokuje, zapłata i furtka działają, swojemu krata się podnosi i opada, brak błędów. NIE sprawdzone: dźwięki (nieodsłuchane), patrole i latarnik w dłuższej grze, bramy W/E z bliska. Porównanie: mury_przed_po.png.

## Testy w Safari (12.12.2026, prośba Anthony’ego)
- Grę testować w WebKit, nie w Chrome. Bez playwright webkit: program WKWebView przez swiftc (nietrwały profil). Mury i brama sprawdzone w WebKit: bez błędów, opłata i furtka działają. Krata nie znika już przed bohaterem.

## Hollowmere, układ B „gród nad strumieniem” (12.12.2026, wybór Anthony'ego)
- Nieregularny obrys murów (POLY w src/world/gates.js, odcinki i wieże liczone z obrysu), 4 bramy, strumień z mostem (kafle w/b, pola h/g/P; rysuje renderLand w src/world/map.js), kuźnia za mostem z kołem wodnym i rynną (src/r3d/waterwheel.js), placyk ze studnią, sad, wąskie łany, farma Pella na południu.
- Strażnica wartowników z celą stoi w murach na południowy wschód od placu (zmiana warty wychodzi z niej i wraca po drogach: NODES/LINKS w gates.js).
- Skrypt przebudowy: tools/layout_b.py (jednorazowy, nie uruchamiać ponownie). Po zmianach układu: python3 tools/mapa_z_gory.py ma dać „w ścianach: 0”.
- Test w WebKit: bez błędów, przejście przez most, warta i latarnik nie wchodzą w domy ani mury. NIE sprawdzone: cały cykl doby na żywo, mapa Okolica z bliska, zwierzęta w zagrodach.

## Koszary wartowników (12.12.2026)
- 30 ludzi: 6 patroli i 8 wartowników przy bramach na dwie zmiany (28), Sera i latarnik. Poza służbą ok. 14, więc 7 piętrowych prycz i 2 cele.
- Budynek 10 kafli z piętrem (tools/art/guardhouse.py), wnętrze 22×14. Po zmianie sprite'ów: python3 tools/pack_atlas.py.

## Poprawki z listy Anthony'ego (12.12.2026, noc)
- Układ C: mapa 88×84, szersze mury, domy w rzędach wzdłuż ulic (tools/layout_c.py, jednorazowy).
- Warta: wartownik sam podchodzi przy zamkniętej bramie, rozmowa w oknie dialogowym NPC (Dialogue.ask), zmiana warty ze spotkaniem i salutem.
- Tawerna: 6 pokoi na piętrze (tavern_room4..6). Koszary: stół, ławy, dywany, kufry, świeczniki.
- NAPRAWIONE: assets/manifest.json nie miał sprite'ów piętra, zagród, pochodni i beczek. UWAGA: tools/art/export_game.py nadpisuje manifest od zera; po nim uruchom export_upper.py i export_props_a.py. export_pens.py i export_props_a.py zmieniają też mapę hollowmere (stare współrzędne zagród!), więc po nich sprawdź różnice w mapie.

- 12.12, poprawki po teście: drzwi pokoi płasko na ścianie (kind door_side w renderer3d), [E] woła strażnika przy bramie o każdej porze (pies nie przechwytuje), koszary: sypialnia po lewej, jadalnia i cele po prawej, drzwi na środku.

## Drzwi jako bryły (13.12.2026)
- src/r3d/doors3d.js: wallDoor (framuga, próg, klamka, daszek) na ulicy i przy pokojach w tawernie; exitDoor (uchylone dwuskrzydłowe) przy każdym wyjściu z wnętrza.
- Drzwi budynków: data/buildings3d.json, pola door (piksele sprite'a), frame "wood"/kamień, hood. Nowy budynek z drzwiami wymaga pola door.
- Układ mapy bez zmian. Test w WebKit: bez błędów. Porównanie: concepts/drzwi_przed_po.png. Czeka na ocenę.

## Menu pauzy i tytułu, Kronika (13.12.2026)
- Wybór: Anthony „zrób jak uważasz” → A (karta bohatera) z księgą-Kroniką z B; makiety: concepts/menu/.
- Pliki: src/ui/pause.js, title.js, chronicle.js (księga), scene.js (winiety, ikony); style na końcu style.css.
- Zapisy: autozapis = vaeldor.save.v1, ręczne vaeldor.save.slot1..3 (core/save.js SLOT_KEYS). F5/F9 = Zapis I
  (stary pojedynczy zapis jest teraz autozapisem). F6/F7 usunięte, eksport/import w Kronice.
- Pauza: Wróć, Kronika, Ustawienia (język, dźwięk, sterowanie), Do ekranu tytułowego (autozapis + przeładowanie).
- Stan: tytuł, pauza i Kronika obejrzane w headless WebKit 960x640 (13.12.2026), portret pokazuje wygląd postaci. Czeka na ocenę w grze.

## Soundtrack: więcej utworów (13.12.2026)
- src/audio/theme.js: dzień 5 utworów (forma AABA, 63–91 s), noc 3, tawerna 3 (dłuższe); losowy „worek” bez powtórek zapamiętany w localStorage (vaeldor.mus.*). Sprawdzone tylko w node (bez odsłuchu).
- Ekran tytułowy gra zawsze losowy utwór dzienny (wcześniej muzykę miejsca z zapisu, więc w tawernie ciągle podobną melodię).
- Soundtrack 2 (13.12): dzień 11, noc 6, tawerna 6 utworów (część 4/4 i z bębenkiem). Bez odsłuchu.

## Skille Q/R/G dużych mieczy, koncepcje (13.12.2026)
- Wybory Anthony'ego: Q podoba się i szarża z wleczoną klingą, i wyskok z rąbnięciem; R jeden ciężki obrót 360; G długi zamach znad głowy i pęknięta ziemia; każdy skill ma własny kształt żywiołu. Bez anime, krwi i migania.
- Koncepcje: concept/miecz/skille_1.gif („Orka”: szarża i cięcie od dołu, obrót z poślizgiem, szczelina) i skille_2.gif („Młot”: wyskok, niski obrót po ziemi, wbicie i wyrwanie płyt). Kod: tools/art/skill_concepts.py + concept/miecz/skille.js (WebKit, tylko widok z boku).
- Czeka na wybór (można mieszać per skill), potem wdrożenie w 4 kierunkach (hero_great.py, great.js, trySkill/whirlUpdate w main.js). W grze bez zmian.
- Karta portretu: próg tawerny (wybór B, 13.12.2026), src/ui/scene.js doorCanvas; cudze wnętrza mają kominek.

## Skille Q/R/G dużych mieczy WDROŻONE (13.12.2026)
- Anthony wybrał „Młot” dla wszystkich trzech (Q wyskok i rąbnięcie, R niski obrót, G wbicie i wyrwanie), z uwagą „poprawić spiki z ziemi”.
- Klatki: tools/art/hero_great.py SKILLS (q/r/g, 4 kierunki), po zmianach: hero_great.py, potem ONLY=great export_gear.py. Stan: great.js greatSkill, player.js startAttack, main.js trySkill/resolveSwing (R bije dookoła, G sięga 22 px dalej, w wyskoku Q nie da się trafić).
- Efekty: src/gfx/skill_fx.js; skały src/gfx/spikes.js: A „Skalne ostrza” (domyślne, mój wybór), B „Płyty” (?kolce=B). Czeka na wybór.
- Test: tools/test/skill_game_test.py katalog [A|B] [nazwa] (WebKit, ok. 2,5 min na przypadek). Bez błędów.
- Zostało: obrażenia i czasy niewyważone (animacje 1,3–1,9 s), trafienia skilli na wrogach niesprawdzone w walce.

## Ult włóczni: dwie koncepcje (13.12.2026), czeka na wybór
- Wybory Anthony'ego: skok i rzut włócznią z góry, obrywają wszyscy wokół uderzenia, bohater wyrywa włócznię z ziemi.
- src/gfx/ult_spear.js (podpięty w ult.js). Klawisz U z włócznią w ręku; F10 albo ?wl=1|2 przełącza. ?wl=1 „Grot z Nieba” (pionowy skok, zawis, lej i odłamki), ?wl=2 „Rozłam” (skok o tyczce, trzy pierścienie płyt, lądowanie na drzewcu). ~3,5 s, bez błysku i żywiołów.
- Test (WebKit): tools/test/ult_spear_test.py port katalog; klatki i nagrania docs/ult/wlocznia_1|2.*
- 13.12, płynniejszy bohater w ulcie włóczni („stiff” wg Anthony'ego): 16 nowych póz z tools/art/hero_spear.py (prawo/dół/góra, lewo = odbicie) -> assets/hero_spear.*; sprzęt: ONLY=spear python3 export_gear.py i ONLY=spear zsh export_bodies.sh 4. W ult_spear.js pozy z obrotem ciała, rozciąganiem, saltem (Rozłam) i powidokami. Klatki: docs/ult/wlocznia_2_ruch.png (tools/test/ult_spear_strip.py). Claude poleca koncepcję 2 „Rozłam”.

## Kamienie wspomagające: wdrożone (13.12.2026, wg docs/kamienie_efektow.md)
- 9 nowych kamieni (klon, świetlik, cierń, iskra kuźni, popiół, młot przodków, szron, ćma Zasłony, echo korony), razem 12. Efekty: src/gfx/stone_fx.js (gęstość wg poziomu 1-3, rozsyp po ciosie od poz. 2, motyw finiszera na poz. 3). Ikony: stoneart.js.
- Logika: src/world/stones.js + data/stones.json. Mistrzostwo przypisane do rodzaju kamienia (flags.stones), progi 150 i 600 trafień. Bonus tylko na poz. 3 we włożonej broni. Jeden kamień wspomagający na broń (dwa kamienie żywiołów nadal można).
- Wyjęcie/podmiana kamienia wspomagającego tylko w kuźni, 10 sr × poziom. Zdjęcie całej broni nadal oddaje kamienie za darmo.
- Źródła: nie było systemu questów, więc minimalny: tematy rozmów (action stone_quest, flags.quests), przynieś rzeczy, czasem nocą. Schematy klonu/iskry z questów, sakury/szronu w sklepie Maeve; przepisy w data/forge.json (pole scheme).
- Balans ćmy i korony: ćma = nocą wrogowie zauważają z 85% dystansu; korona = +0,3 many/s. Odporność „na naturę” dopięta do żywiołu ziemia (natury w grze nie ma); odporności zadziałają, gdy wrogowie dostaną żywioły.
- Sprawdzone w WebKit (headless): 9 efektów, panel kamieni, rozmowa z Broganem, tablica zamówień, logika questów/poziomów/opłaty, bez błędów. Nieoglądane: efekty w ruchu i z bliska w Safari przez Anthony'ego, pełne przejście questów rozmowami. Liczby do wyważenia w grze.
- Testy: ?wszystko=1 albo vaeldor.giveAll(). Porównanie: kamienie_przed_po.png.

## Młot usunięty, cierń przerobiony (13.12.2026)
- Młot przodków usunięty na życzenie Anthony'ego (przedmiot, quest, teksty, efekt; stare zapisy czyści migrate()). Kamieni jest 11; quest korony wymaga teraz kruka, ćmy i popiołu.
- Cierń: rysowany w klatce bohatera (src/gfx/thorn_fx.js), więc trzyma się ostrza także w zamachu. DO WYBORU: A „Oplot” (domyślny) i B „Szpony” (?ciern=B); porównanie: ciern_A_B.png. Po wyborze usunąć drugi.

## Ikony kamieni „Oprawy krain” (13.12.2026)
- Anthony wybrał A. 11 kamieni wspomagających: oprawa 22x22 (kształt = kraina, metal = rzadkość), ten sam kaboszon, motyw 10x10 i trzy kropki mistrzostwa (z zapisu gry). Odłamki żywiołów bez oprawy. Podgląd: ikony_oprawy.png.

## 20 efektów na próbę (13.12.2026, czeka na ocenę)
- Kamienie z listy w docs/ikony_kamieni.md wdrożone jako gem `trial: true`: efekty w src/gfx/trial_fx.js (rysowane w klatce bohatera wzdłuż klingi), ikony w oprawach (stoneart.js). Bez bonusów, questów i schematów; dostępne przez ?wszystko=1 lub ?probne=1.
- Ocena: ?probne=1 w adresie, klawisze ] i [ przełączają kamienie (poziom 3, duży miecz). Arkusz: efekty_20_probne.png.
- Po ocenie: odrzucone usunąć (items, i18n, trial_fx, stoneart, style.css), przyjętym dodać źródła i bonusy.

- Po 1. ocenie (13.12): 10 Grzybnia usunięta (migracja zapisu), przerobione 5 Deszcz, 8 Łańcuch, 9 Runy, 11 Pajęczyna. Numery z pierwszego arkusza zostają (TRIAL_ALL). Porównanie: efekty_przed_po.png.
- 15 Kroniki i 16 Kości wróżebne też usunięte (13.12).
- Runy i łańcuch przerobione drugi raz, po dwie koncepcje (klawisz \ przełącza): runy A „Żar pod stalą” / B „Krąg Durgów”, łańcuch A „Spętana klinga” / B „Widmowy hak”. Czeka na wybór. Porównanie: runy_lancuch_AB.png.
- 13.12: Anthony przyjął wszystkie cztery koncepcje i poprosił o nowe nazwy. Osobne kamienie: Serce kuźni (runy), Krąg hartowników (krag), Pęta umarłych (lancuch), Hak przewoźnika (hak). Klawisz \ usunięty. Nadal bez źródeł i bonusów.

## Płynniejsze animacje bohatera: ruch i bronie (13.12.2026)
- Ruch: chód i bieg po 8 klatek, stanie 4 (hero.py PLAYER_ANIMS; wrogowie zostają przy ANIMS), dłuższy krok, wychylenie w biegu; skok, unik, blok: rozciąganie w player.js (squash, SQ_*).
- Ciosy: 10 faz, osobny styl per broń w tools/art/hero_attack.py (slash, iai, thrust, heavy, stab, punch), mapowanie ATK_STYLE w player.js. Duże miecze mają własne klatki (bez zmian).
- Po zmianie klatek: hero.png/attack/stance + wpisy w manifest.json, potem export_gear.py i zsh export_bodies.sh 4 (ok. 45 min). Wychylenie tułowia w ciosach max 3 px, inaczej hełmy wychodzą poza 24 px.
- Test: tools/test/anim_test.py port plik.png; porównanie docs/anim/przed_po.png.

## Pogoda i kalendarz, krok 1: rdzeń kalendarza (14.12.2026)
- docs/pogoda_kalendarz.md: zatwierdzone decyzje. Zastępuje założenia z 8.12 (12×28 dni, fantasy nazwy).
- world/calendar.js: 12×30, rok 301, dzień 1 = śr. 8 Wrześnika; miesiące od Stycznika (cal.month + cal.monthg), dni tygodnia zwykłe (decyzja Anthony'ego 14.12: Poniedziałek... / Monday...) Targ w piątek. `dateOf(day).veil` = Dzień Cienkiej Zasłony (raz na porę roku, bez efektów).
- Doba = DAY_REAL_MINUTES = 24 (1 s = 1 min gry, było 12 min).
- Data wynika z time.day z zapisu. Po starcie z autozapisu nadrabianie: całe dni (1 na 24 min nieobecności, max 7), godzina bez zmian; wczytanie slotu/pliku w grze nie przesuwa daty.
- HUD: data · pora roku pod godziną przy kompasie; w rozwiniętym panelu pora roku zawsze w linii opisu. Okno O: siatka od właściwego dnia tygodnia.
- Test (WebKit): tools/test/calendar_test.py katalog. Przy 960×640 szczegóły dnia w oknie O trzeba przewinąć.

## Pogoda i kalendarz, krok 2: pogoda (14.12.2026)
- world/weather.js: 8 stanów (pogodnie, pochmurno, deszcz, burza, mgła, śnieg, śnieżyca, upał) + wiatr jako warstwa. Typ dnia z tabeli pory roku (ziarno = data, 35% szans na przedłużenie frontu), 4 bloki po 6 h, 1. godzina bloku to płynne przejście. Śnieg/śnieżyca tylko zimą, upał tylko latem.
- Zapis: snapshot.weather = {type, wet, cover}.
- Efekty: istniejąca warstwa weather_fx (deszcz, śnieg, liście, mgła) + burza (błyski, grzmot w ambience.js), śnieżyca, upał; światło i mgła w renderer3d. Jakość „niska” = połowa cząsteczek.
- HUD: ikona pogody obok godziny i w rozwiniętym panelu. Debug: P (stany, sam wiatr, powrót do kalendarza), ?pogoda=deszcz|burza|mgla|snieg|sniezyca|upal|wiatr|chmury|slonce.
- Test: tools/test/weather_test.py plik.png (zestawienie: docs/pogoda_stany.png). Dźwięk grzmotu bez odsłuchu.
- Zauważone, nie ruszane: F8 robi naraz jakość grafiki i tryb walki.
- Dalej: krok 3 (wygląd pór roku), krok 4 (wpływ pogody na NPC, poślizg).

## Pogoda i kalendarz, krok 3: wygląd pór roku (14.12.2026)
- src/gfx/season_look.js: podmiana palety sprite'ów roślin (cache), ziemi i dachów; bez osobnych map. Wiosna jasna zieleń + kwiecie, lato głęboka zieleń, jesień czerwień/złoto + liście pod drzewami, zima gołe liściaste drzewa, oszronione sosny, śnieg na ziemi i dachach.
- Przejście: ostatnie 10 dni pory, płatami, w 4 krokach.
- Długość dnia: time.lightHour (płynnie przez rok; lato ok. 4:50–20:35, zima ok. 7:10–17:25). Godziny NPC, bram i sklepów bez zmian.
- Debug: Shift+P (pory roku, powrót do kalendarza), ?pora=wiosna|lato|jesien|zima. Sam wygląd i długość dnia, data i pogoda bez zmian.
- Test: tools/test/season_test.py plik.png [x y]; zestawienie docs/pory_roku.png.
- Bez zmian zimą: mury, płoty (bryły 3D), stragany. Dalej: krok 4 (wpływ pogody na NPC, poślizg).

## Pogoda i kalendarz, krok 4: wpływ pogody (14.12.2026)
- world/conditions.js: shelterLevel, visibility, isWeatherOk({weather, notWeather, season}), rareChance (haczyk, Cienka Zasłona ×3), CROP_GROWTH (haczyk).
- NPC (npcs.json pole `shelter`): deszcz: Pell i leśnik do domów, żebrak/podróżny/handlarka znikają; burza/śnieżyca: także Sera na strażnicę. Mniej przechodniów.
- Zwierzęta (fauna.js OUT_RULE): ptaki, koty, kury chowają się przed złą pogodą.
- Poślizg: sprint po drodze/moście przy wet>0.45 lub cover>0.3 (player.js SLIP=false wyłącza).
- Mgła/śnieżyca: krótszy wzrok wrogów i świadków (do 45%). Dźwięk bez zmian.
- Test: tools/test/weather_effects_test.py.
- Haki na później: rareChance, CROP_GROWTH, isWeatherOk dla surowców i ziół (zbierania jeszcze nie ma).

## Lagi ekranu tytułowego (14.12.2026)
- Przyczyny (z kodu): (1) main.js render() rysował cały świat 3D pod nieprzezroczystym ekranem tytułowym; teraz `if (title.open) return` (render pomijany). (2) Title.draw() przy KAŻDYM ruchu kursora budował od nowa winietę progu tawerny (doorCanvas, tysiące fillRect + asynchroniczne ładowanie obrazów = miganie/„przepisywanie” awatara); teraz karta jest cache'owana (klucz: pora dnia zapisu), przebudowa tylko po refresh() (zmiana języka, wyglądu bohatera).
- NIE przetestowane w przeglądarce (z tej sesji nie dało się uruchomić serwera na Macu); sprawdzona składnia modułów. Do sprawdzenia: płynność menu i brak migania awatara.
- Migotanie przy W/S w menu tytułowym: draw() przebudowywał listę i odtwarzał item-in na każdym li (biały błysk). Teraz ruch kursora tylko przełącza klasę (step/mark), a `#title-list li { animation: none }`. Nie testowane w przeglądarce.

## Playtest pogody i kalendarza (14.12.2026)
- tools/test/weather_play_test.py: kombinacje pór i pogody, sprint na lodzie (losowe kierunki, 0 wejść w ściany/wodę), drzwi tawerny, wnętrze bez opadów, zapis/wczytanie. Bez błędów w konsoli.
- Naprawione: po stopniowym przejaśnieniu zostawało do 20 kropel / 15 płatków; limit cząsteczek (600 kropel, 750 płatków). Rysowanie opadów ~0,5 ms na klatkę.
- Do sprawdzenia na Macu: płynność w śnieżycy (test bez ekranu pokazał mniej klatek, ale nie jest miarodajny).

## Pogoda krok 5: znawstwo pogody (14.12.2026)
- src/world/forecast.js, zawód `weather`, prognoza w kalendarzu (O), ostrzeżenie o burzy/upale, temat „Co z pogodą?”, kartka na tablicy w tawernie. Progi poziomów: NEED = [2, 4, 7].
- Zmiana: kalendarz nie pokazuje już 2 dni w przód za darmo; przyszłość zależy od znawstwa.
- Testy: tools/test/forecast_test.mjs (zgodność prognozy i zasięg), rozmowa i kalendarz sprawdzone w WebKit.

## Krok 6a: dzień targowy (14.12.2026)
- src/world/market.js (MARKET_ON wyłącza): piątek 8–18, 4 kupców przy wozach, tłum ×2,2, gwar, ogłoszenie dzień wcześniej i w dniu, napis po wejściu do Hollowmere, pogoda zmniejsza targ.
- Towary tylko na targ u Maeve: `shop.market` w data/npcs.json (jajka, dynia, zioła, wytrych, srebrna obrączka).
- Kramy w pasy: koncepcje A (pawilon) i B (wóz), tools/art/market_concepts.py, porównanie docs/targ_A_B.png. CZEKA NA WYBÓR, nie wpięte; na razie stoją istniejące wozy.
- 14.12: Anthony wybrał „Mieszane A i B”. 6 kramów stoi na rynku w godzinach targu (src/world/market.js STALLS, grafika tools/art/export_market.py, potem tools/pack_atlas.py); w burzy zostają 2, poza targiem znikają. Test: tools/test/market_test.py (kolizje, ścieżki, wejścia). Porównanie: docs/targ_przed_po.png.

## Gemini przez Antigravity CLI (14.12.2026)
- Program: `~/.local/bin/agy` (1.5.30, nie ma go w PATH, wołaj pełną ścieżką). Zalogowany kontem Google właściciela; sprawdzenie: `agy login --status`, limit: `agy usage`.
- Tekst (działa): `~/.local/bin/agy -p "pytanie" --model gemini-4-hydrogen-low --print-timeout 2m </dev/null`
- Modele: `gemini-4-hydrogen-{low,medium,high,xhigh}` (`agy models`).
- Obrazy: `generate_image` jest, ale 14.12 zwracał HTTP 500 (3 próby w 2 wywołaniach i ponowieniu). Spróbować później: z folderu `concept/gemini/`, `--mode accept-edits --print-timeout 5m`, w poleceniu nazwa pliku i „nie rysuj kodem”.
- Nie używaj `--dangerously-skip-permissions`. Do agy wysyłaj tylko to, co potrzebne (idzie do Google).

## Święto: Noc Latarni (14.12.2026)
- 15 Paździerzeca. src/world/festival.js (FEST_ON): sznury lampionów między latarniami, lampiony przy drzwiach; od 18:00 do 2:00 lecące lampiony, przechodnie z ręcznymi, mieszkańcy na rynku (`festival` w data/npcs.json), muzyka z tawerny. Stolik na rynku: E puszcza własny lampion (czyn `lantern_night`, raz w roku). U Maeve miodowe ciastko latarni. Ogłoszenia 3 i 1 dzień wcześniej.
- Debug: Shift+N albo ?swieto=latarnie. Grafika: tools/art/export_festival.py (potem tools/pack_atlas.py). Świecące billboardy: pole `glow` w sortables (renderer3d).
- Bez strojów świątecznych NPC (wymagałyby nowych sprite'ów). Wschodni wóz targowy przesunięty od kuźni.

## Święto: Przesilenie i poprawka sznurów (14.12.2026)
- 16 Grudzenia, wspólny mechanizm w src/world/festival.js (FEST_IDS): ognisko na rynku (E: gałązka z życzeniem, czyn `solstice_wish`), świerkowe girlandy, wieńce na drzwiach, mieszkańcy przy ogniu, grzany cydr i chleb przesilenia u Maeve, stragany ośnieżone zimą. Debug: Shift+N (kolejne święto) albo ?swieto=przesilenie. Bez wymiany podarunków. Mury i płoty 3D nieośnieżone.
- Sznury i girlandy to linie 3D w świecie (renderer3d.updateStrings), lampiony wiszą na nich, wieńce i lampiony przy drzwiach leżą na ścianie.
- STAŁA ZASADA: każdy nowy model sprawdzać przy kątach 0, ±20, ±35 (tools/test/festival_angles.py; zestawienia docs/katy_*.png).

## Święto: Dożynki (14.12.2026)
- 21 Września (data z kalendarza i farmy), dzienne: zbiórka 9–20. Snopy, stogi, stół, wóz, ołtarzyk, chorągiewki i wstęgi 3D, kłosowe wieńce na drzwiach; u Maeve chleb dożynkowy, placek, piwo. E przy ołtarzyku: dar z plonów (relacja z Pellem, czyn `harvest_gift`). Debug: Shift+N lub ?swieto=dozynki. Konkursu nie ma. Deszcz działa tylko przez zwykłe chowanie mieszkańców.

## Kamera ±35° i przegląd modeli (14.12.2026)
- Obrót na dworze ograniczony do ±35° z wyhamowaniem (src/r3d/camtest.js: YAW_MAX; 360° wraca po out = Infinity). Wnętrza ±34°.
- Zestawienia: tools/test/model_angles.py → docs/katy/*.png (domy, latarnie, płoty, mury, drzewa, rekwizyty, postacie, wnętrza). Nic się nie rozpada.
- Naprawione: gładka zielona płachta poza mapą ma teraz fakturę trawy.
- Zostaje: poza mapą (kuźnia, obora) brak drzew, widać koniec lasu; dym z kominów na pierwszym planie potrafi zasłonić postać; wozy, studnia i beczki to płaskie rysunki obracające się z kamerą (nie razi przy ±35°).

## Święto: Odwilż (14.12.2026)
- 1 Marcowca (istniejące `thaw` w kalendarzu), zbiórka 18–24: chorągiewki i wianki na drzwiach, kamień pamięci z trzema świecami (trzecia zgaszona), błędne światełka, mgiełka, donice; u Maeve polewka z pierwszych ziół i miodowy kołacz. E na brzegu strumienia przy kuźni: wianek na wodę (czyn `thaw_wreath`). Brama wschodnia zamyka się o 21. Debug: Shift+N lub ?swieto=odwilz.
- Do decyzji: Dzień Cienkiej Zasłony wiosną wypada losowo (dni 11–80 pory); propozycja: ustawić go na 2 Marcowca, obok święta (world/calendar.js veilOn). Niezmienione.
- Test: tools/test/thaw_test.py, docs/katy_odwilz.png, docs/odwilz_przed_po.png.

## Jarmark Kowali (14.12.2026)
- 14 dnia 7. miesiąca (`smiths` w calendar.js), 10–20: palenisko polowe na rynku, trzej kowale goście przy kowadłach (iskry, dymki), Brogan przy swoim, chorągwie z kowadłem, stojaki z bronią. U Brogana tego dnia dodatkowo miecz, topór, tarcza i jarmarczny sierp.
- E przy stole wystawowym z rudą lub sztabką: jarmarczna podkowa (tylko tak), relacja z Broganem, czyn `fair_exhibit`; bez metalu nic nie przepada. Ranking serwera ogłasza mistrza kowali. Deszcz: jeden gość mniej; burza: goście znikają, ogień mały.
- Debug: Shift+N lub ?swieto=kowale. Test: tools/test/fair_test.py, docs/katy_kowale.png, docs/jarmark_przed_po.png.

## Zmiana warty bez zaglądania do bramy (14.12.2026)
- gates.js roadPath: pomija węzeł drogi w bramie, gdy start lub cel leży już po wewnętrznej stronie tego odcinka. Zmiennik idzie prosto do wartownika (salut, wymiana), zmieniony wraca bez cofania do bramy. Sprawdzone w WebKit (playwright) na 8 posterunkach: nikt nie podchodzi bliżej bramy niż posterunek, nie wchodzi w obiekty, bez błędów. Niezacommitowane.

## Turniej Łuczników (14.12.2026)
- 12 Majnika (`archery`), 10–20. Trzy tarcze na rynku, dwoje łuczników-gości; gracz na linii przed środkową tarczą: E, celownik krąży, 5 strzał (wiatr znosi, deszcz rozedrga, burza odwołuje). Raz w roku: ≥35 pkt mistrzowska lotka, ≥20 pkt 15 srebrników; czyn `archery_contest`, ranking serwera. Własna prosta celowanka (src/world/contest.js), nie używa oszczepów z walki.
- Debug: Shift+N lub ?swieto=turniej. Test: tools/test/archery_test.py, docs/katy_turniej.png, docs/turniej_przed_po.png.

## Targ Farmerów, Dzień Łowców, lina, czapki (14.12.2026)
- Targ Farmerów 10 Sierpnia (`farmfair`), 9–20: kramy, dynia-olbrzym; E przy dyni oddaje plon (dynia = wstęga + 20 srebrników, inne = 6).
- Dzień Łowców 8 Listopada (`hunt`), 8–20: stojak z trofeami; trzy tropy za murami (przy strumieniu, zachód, południe), widoczne przy dobrej pogodzie; nagroda: kieł na rzemyku.
- Dożynki: przeciąganie liny przy (640,724): klepanie E przez 7 s; wygrana = wstęga + 10 srebrników.
- Czapki świąteczne mieszkańców (wianki, kłosy, czapy zimowe, piórka) jako nakładki (world/fairs.js `hats`).
- Logika: src/world/fairs.js; grafika: tools/art/export_fairs.py; test: tools/test/fairs_test.py, docs/katy_targi.png. Podgląd: ?swieto=targ / lowy / dozynki.

## Poprawki modeli (14.12.2026)
- Dym z kominów blednie, gdy wchodzi między kamerę a bohatera (renderer3d.js).
- Las i pas krzaków za krawędzią mapy (src/r3d/edgewood.js, InstancedMesh, bez cieni); od południa drzewa dalej od brzegu.
- Wóz ma grubość (warstwy z tyłu), pod wozem, studnią, beczkami, workami i skrzynkami miękki cień.
- Porównanie: docs/modele_przed_po.png, zrzuty: tools/test/models_ba.py przed|po.
- Zostało: droga urywa się na krawędzi mapy; szaliki świąteczne; płynność z nowym lasem niesprawdzona na prawdziwym komputerze (headless nie mierzy).

## Wyrzucanie do tytułu (14.12.2026)
- Przyczyna: gra chodzi przez Live Server (port 5500), który przeładowuje stronę po każdym zapisie dowolnego pliku w folderze (także przez inne wątki, testy, POSTEP.md). Po przeładowaniu startuje ekran tytułowy.
- Poprawka w index.html: gniazdo Live Servera zastąpione atrapą. Po zmianach w plikach odśwież grę ręcznie (Cmd+R); `?live=1` przywraca auto-odświeżanie.
- Dziennik: błędy, utrata kontekstu WebGL i nagłe przeładowania trafiają do localStorage `vaeldor.log` (w konsoli `vaeldorLog()`). Błąd w klatce nie zatrzymuje już pętli gry (src/main.js frame).
- Ramka menu bez obrazków (zrzut od właściciela, 22:32): pliki całe, nie udało się odtworzyć; dodane preload w index.html i kolor zapasowy w style.css.

## Efekty otoczenia w Hollowmere (14.12.2026)
- src/r3d/outdoor3d.js (nowe, 3D): trawa i kwiaty stoją i kołyszą się falami z wiatrem, rozchylają się przed bohaterem (InstancedMesh, ok. 700 osobnych meshy mniej); liście z dębów i brzóz (jesień gęsto, wiosną płatki, latem rzadko, zimą nic; na wietrze więcej); kurz na drogach / zrywany śnieg przy wietrze i suchej pogodzie; iskry z pochodni.
- Ptaki (ambient_fx.js): miejsca liczone z mapy (stare, wpisane ręcznie, były sprzed przebudowy układu). Stare płaskie liście 2D usunięte. Iskry z kuźni, ćmy i świetliki bez zmian.
- Test WebKit 0/±20/±35, zima, tawerna: bez błędów; klatka nie droższa niż przed (calls 1331 → 1252, efekty ok. 0,5 ms). Płynności na prawdziwym ekranie nie sprawdzono.
- Porównanie: docs/otoczenie_przed_po.gif. Kopie sprzed: backup/przed_otoczeniem/.

## Wyjmowanie broni ręką (14.12.2026)
- Pod Y ręka najpierw sięga tam, gdzie broń widać na sprite'ie (plecy: miecz, włócznia, kostur, łuk, duże miecze; pas: katana, pałka, nóż, totem), potem wyciąga ją do dłoni; chowanie odwrotnie. 0,5 s. Kod: src/gfx/draw_arm.js (uchwyty w tabeli G, ręka rysowana w locie, działa z każdym strojem), player.js sortables.
- Łuk, kostur i totem mają teraz rysunek w dłoni (combat_fx drawWeapon: pole/held/fetish); ciosy bez zmian.
- ?wszystko=1 daje też 5000 złotych i 99 srebrników (giveAll w main.js).
- Test w WebKit: klawisz Y przy 7 broniach i kącie 0/±20/±35 bez błędów. Porównanie: docs/bron_reka_przed_po.png.

## Podwójna muzyka (14.12.2026)
- Ślad nut przy wejściach i wyjściach (kuźnia, tawerna, noc): jedna strona gry ma jeden odtwarzacz i utwory się nie nakładają poza wybrzmieniem przy zmianie. Najbardziej prawdopodobna przyczyna dwóch muzyk: gra otwarta w dwóch kartach/oknach (nie potwierdzone).
- Teraz gra tylko karta, w której ostatnio grano; schowana milknie (ui/sfx.js). Stary utwór gaśnie do końca przy zmianie nastroju, a szybkie wejście i wyjście nie zaczyna nowego (audio/music.js).

## Do zrobienia: gniazda żywiołów (prośba z 14.12.2026)
- Nie da się włożyć żywiołów, które się ze sobą nie łączą (np. burza w pierwszym i ogień w drugim gnieździe); gniazda mają być ładnie poukładane, żeby żywioły się nie mieszały.

## Płynność / FPS (14.12.2026)
- Nieruchome bryły (budynki, mury, płoty, pochodnie, koło wodne) scalone po materiałach (r3d/merge.js): w Hollowmere 1640 -> 735 wywołań rysowania, obraz bez zmian.
- Promienie sprawdzające, co zasłania bohatera, co 4. klatkę zamiast co klatkę.
- Pomiar (WebKit headless, bez limitu klatek, dwie tury na zmianę): klatka renderera 12-17 ms -> 7-10 ms, wieś ok. 31-50 -> 49-73 FPS. Tawerna bez zmian.
- Dalej, gdyby trzeba: ok. 370 osobnych billboardów (drzewa, krzaki) i ok. 17 wgrań tekstur postaci na klatkę.

## Dźwięki klikania (14.12.2026)
- Monety: plik wybrany przez Anthony'ego (assets/audio/ui/coin_drop.mp3, Pixabay), bez przeróbek.
- Zamiast „pip”: nagrania z Kenneya (CC0) w assets/audio/ui/, ui/uisounds.js (kursor, wybór, tekst, błąd, monety, okna). Syntezowane zestawy zostały odrzucone. Czeka na ocenę Anthony'ego.
- Dzwonek Systemu, pieczęć i odgłosy walki bez zmian.

## Aury mistrzostwa (15.12.2026, w toku)
- Silnik: src/gfx/aura_fx.js (AuraFx w CombatFx: tył w drawGround, przód w drawWorld). Motywy sakura/klon/kruk, poziomy I-III, limit 40 cząstek, połowa na niskiej jakości, w mieście przygasa. Koncepcja A „Wir płatków”.
- Test ręczny: ?aura=sakura|klon|kruk&alvl=1..3. Podpięcie do mistrzostwa broni i nowe bronie (katana, topór, sztylet) jeszcze nie zrobione.
- Test w WebKit (WKWebView, tawerna): płatki krążą wokół postaci przód i tył, subtelnie; bez broni w ręce nie ma połysku ostrza. Do zrobienia: test z bronią i ±35°, katana, topór, sztylet.
- docs/bronie_aury.md sekcja 7: tabelka inspiracji do dopisywania.

## Wydajność na PC (16.12.2026, zgłoszenie: ok. 5 FPS na PC z RTX 3060)
- Znaleziony wyciek pamięci karty: z bronią w ręce postać jest składana co klatkę w nowe płótno i powstawało ok. 65 tekstur/s, żadna nie zwalniana (po 15 s: +800). Naprawione: billboardy z płótna mają tekstury per miejsce w puli (renderer3d.js slotTex), wgrywane tylko przy zmianie obrazu. Płótno przerysowane w miejscu musi dostać `cv.ver++` (gear.js, player.js ultCv).
- Wgrania tekstur na klatkę: ok. 30 -> 3; usunięte zbędne material.needsUpdate. Draw calls bez zmian (ok. 860 z cieniami). Start to 5,5 MB w 222 plikach, pliki nie są problemem.
- Esc -> Ustawienia pokazuje teraz FPS i nazwę karty (SwiftShader/Basic Render/Intel = przeglądarka nie używa RTX).
- Na PC jeszcze niepotwierdzone.
