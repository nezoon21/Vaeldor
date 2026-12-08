# Decyzje projektowe (wnętrze sklepu Maeve, 8.12.2026)

- Sklep to osobna mapa `shop_interior` (18x13 kafelków), wejście drzwiami kramu „Pod Wagą” (E), godziny 8–19, zakaz wstępu po kradzieży.
- Kupowanie: koszyk z haka przy drzwiach (E), stoiska (E) z listą towaru, zapłata przy ladzie po rozmowie z Maeve. Okno handlu przy ladzie zostało tylko do SPRZEDAŻY.
- Kradzież: (1) Q w oknie stoiska = do kieszeni; Maeve widzi z szansą zależną od tego, co robi (przy ladzie 50%, zamiata 25%, układa tyłem 5%), odległości, relacji i ZRĘ; zauważona każe odłożyć (relacja −3, 3 ostrzeżenia = zakaz 3 dni). (2) Wyjście z niezapłaconym towarem (kosz + kieszenie): szansa zauważenia +25% (dzwonek). Zauważona: relacja −(6 + wartość/3), pamięć (owed, thefts), 3. raz = zakaz 7 dni i zgłoszenie strażniczce (flags.shop.reports, bez skutków w świecie, bo nie ma jeszcze straży). Niezauważona: następnego dnia 60% szans, że Maeve zauważy braki (−3).
- Przeprosiny: temat u Maeve, kara 1,5x wartości albo zwrot towaru; zdejmuje zakaz, +6 / +10 relacji.
- Oferta: sezon (item.season: fresh −15%, stored +15%, out = brak), dzień targowy (dostawa, +50% zapasów, żywność −8%), okazja dnia −25% (tablica na ścianie), ilości dzienne (zapas).
- Targowanie raz dziennie: szansa 22% + relacja/250 + (CHA−5)*3%; sukces −10% (−15% od Przyjaciela), porażka −1 relacji.
- Maeve: cykl zajęć (lada → zamiatanie / układanie), wraca za ladę, gdy gracz niesie koszyk albo stoi przy ladzie.

# Decyzje projektowe (kuźnia Brogana, 8.12.2026)

- Kuźnia to osobna mapa `forge_interior` (18x14 kafelków, podłoga z okopconych płyt: map.floor = "forge"), wejście drzwiami kuźni w Hollowmere (E), godziny 6–19 (data/forge.json). Brogan pracuje teraz W ŚRODKU (6–19), potem karczma 19–22; przed kuźnią nie stoi.
- Warsztat żyje razem z kowalem: kolejny punkt cyklu losuje stanowisko, a obiekty zmieniają klatki z jego animacji (src/ui/forgefloor.js): kowadło z rozżarzoną sztabą i iskrami przy uderzeniu młota (klatka 3 z 4), miech pompowany rękami Brogana i rozdmuchane palenisko (jaśniejsze światło), kadź z parą po zanurzeniu, kamień obracany przy ostrzeniu z iskrami w punkcie styku. Punkty efektów pochodzą z manifestu dłoni (npcs.smith.hands), jak koszyk u Maeve.
- Handel: okno handlu (kupno i sprzedaż, broń, zbroja, materiały) przez ladę; relacja poprawia ceny jak u Maeve.
- Zużycie sprzętu: każdy cios bronią +0,8% zużycia broni, każdy otrzymany cios +1,4% losowej części zbroi; zużycie 100% = −40% ataku/obrony (flags.char.wear). ZAŁOŻENIE: liczby robocze (data/forge.json).
- Naprawa: koszt = wartość × 0,35 × zużycie × mnożnik relacji (od +10% u Obcego do −10% u Powiernika). Ostrzenie 4 sr: +2 ataku na 20 ciosów i −8% zużycia, Brogan zaciera ostrze na kamieniu.
- Zamówienia: gracz płaci opłatę i oddaje materiały (sztaby żelaza kupuje u Brogana), zamówienie jest gotowe po N dniach gry o 8:00 (kalendarz), do 8 naraz. Metki wiszą na tablicy w kuźni (złota z czerwoną kropką = gotowe), odbiór przez temat „Co z moim zamówieniem?”.
- Własne pomysły: tablica z metkami zamówień, ostrzenie z buffem, zużycie i naprawa, Brogan ogląda sprzęt (animacja „inspect”) przy usługach, dźwięki warsztatu (młot, syk, miech, szlifowanie), przypomnienie o gotowym zamówieniu po wejściu, dwa nowe tematy rozmowy (miech, ocena stali).

# Decyzje projektowe (dom farmera Pella, 8.12.2026)

- Dom to osobna mapa `farm_interior` (16x12 kafelków, podłoga `farm`), wejście drzwiami zagrody w Hollowmere (E). Pell mieszka W ŚRODKU: 5–18 w domu (cykl: lada → piec → warsztat), 18–21 karczma, 21–5 śpi w łóżku (slot `hidden`: nie ma go w świecie, rysuje go łóżko z 2 klatkami oddechu i „Z z z”).
- Drzwi: otwarte 5–18; 18–21 zamknięte na klucz (Pell w karczmie); w nocy zaryglowane, chyba że relacja ≥ Przyjaciel (wtedy można wejść i obejrzeć śpiącego, bez handlu).
- Handel zależny od pory roku (data/farm.json, src/world/farm.js, kalendarz): świeże płody −30%, z zapasów +30%, poza sezonem brak, dzień targowy −8% i dostawa +50%, Dożynki −20%. Nasiona tylko w oknie siewu (np. dynia i sadzeniaki wiosną, rzepa latem i jesienią, zimą brak). Skup działa odwrotnie: nadmiar sezonu −20%, to, czego brakuje, +40%, limit 20 szt. każdego towaru dziennie.
- Zlecenia dnia: 2 z puli (wilcze skóry, zioła, owoce, ser, sztaba), deterministyczne z numeru dnia, nagroda od ręki + 2 relacji; Dożynki ×1,5. Skóry wilków wiążą walkę z farmą.
- Pod przyszłą farmę gracza (etap 5): nowe przedmioty (płody, nasiona z `season` jako okno siewu, pszenica), zasyp, skrzynie plonów, księga i tablica kredowa; Pell już sprzedaje nasiona.
- ZAŁOŻENIA: ceny i mnożniki robocze; pies Bruk i jego lęk po zmroku to mój wątek z plotki Pella o psie, który nie wychodzi za płot po zmroku (sieje niepokój przed Szeptającym Lasem).
- Własne pomysły: skrzynie na plony zmieniają zawartość z porą roku (4 klatki), tablica kredowa z kreskami, piec z garnkiem i parą (gęstszą przy mieszaniu), warsztat z wiórkami przy uderzeniu młotka, pies Bruk śpiący na dywanie (oddech), nocna wizyta przyjaciela, gotowanie/pora roku/co rośnie jako tematy rozmowy zależne od sezonu, sygnał dźwiękowy (stuk, bulgot).

# Decyzje projektowe (chata leśnika i strażnica, 8.12.2026)

- Na mapie nie było domu leśnika ani strażnicy, tylko jeden zwykły dom. Zwykły dom (104,208) = chata leśnika Garrowa (leży najbliżej leśnej ścieżki), a strażnica to nowy budynek przy trakcie wschodnim, bo tam stała Sera. Zwykłych domów mieszkańców nie dorabiam bez NPC.
- Mapy `forester_interior` i `guard_interior` (14x12, podłogi `cabin` i `guard`). Wspólny silnik: HomeFloor z data/homes.json (godziny drzwi, komunikaty, powiązanie obiektów z klatkami).
- Drzwi: chata otwarta tylko gdy Garrow jest w środku (6–9, 15–17); w lesie, w karczmie i nocą zamknięta; nocą wchodzi Przyjaciel i widzi śpiącego (bez rozmowy). Strażnica jest otwarta 6–21 (budynek publiczny, także pod nieobecność Sery, wtedy komunikat „pusto”); nocą tylko Przyjaciel.
- Rutyny: Garrow 6–9 chata, 9–15 las, 15–17 chata, 17–22 karczma, 22–6 sen. Sera 6–12 post, 12–14 w środku (biurko, piecyk), 14–21 post, 21–6 sen. Post Sery przeniesiony na (704,258), żeby nie stała w drzwiach strażnicy.
- Animacje w środku: bench Garrowa = liczy skóry / naprawia łuk (młotek, wióry), kuchnia = gotuje (para); biurko Sery = wpisuje do księgi wart, piecyk = gotuje owsiankę. Nocą sen w łóżku/pryczy (2 klatki oddechu, „Z z z”).
- ZAŁOŻENIA: imię kota „Szuwar”, plan wart i godziny snu, to, że kłusownik na liście gończym to zarazem tropiciel z równym krokiem na mapie Garrowa (wątek przed Szeptającym Lasem), ceny nie dotyczą (brak handlu).
- Własne pomysły: mapa lasu z czerwonymi pinezkami i czarną plamą (Szeptający Las) w obu domach, 2 powiązane tematy rozmów; wilcza skóra na ramie z dziurą po strzale (ten sam wilk z listu gończego); kot Szuwar śpi na dywanie; sidła i stos drewna z toporem; w strażnicy cela z kratą i wbitym w manekina drewnianym mieczem po nocnych ćwiczeniach; księga wart z jednym słowem „Cienie” na ostatniej stronie; dzwon alarmowy i list gończy bez twarzy na elewacji; kruk nad mieczem jako godło straży; piecyk i kuchnia z parą.

# Decyzje projektowe (układ Hollowmere, palisada, mapa świata, 8.12.2026)

- Układ zatwierdzony przez Anthony'ego po szkicu: mapa Hollowmere 62x48 kafelków (była 46x34). Dwa rzędy domów: północny drzwiami do traktu (chata leśnika, tawerna, kuźnia, strażnica), południowy drzwiami na zaułek (sklep, dom Pella). Plac ze studnią na skrzyżowaniu traktu i drogi N–S. Kuźnia przy placu, strażnica przy bramie wschodniej (odstęp od kuźni 40 px), farma na skraju z zagrodą. Wolna parcela w SW to miejsce pod przyszłą działkę gracza (etap 5).
- Palisada (tools/art/palisade.py, export_palisade.py): kłody z żelaznymi opaskami, 4 bramy (N/S: dwa słupy + belka nad przejściem, W/E: dwa słupy), 4 wieżyczki. Przejścia mają 68–80 px, trakt 48 px, więc nic nie blokuje ścieżek (walidator: 0 błędów, 0 ostrzeżeń). Wilki i bandyci spawnują poza murem. Górna część muru blaknie, gdy postać stoi za nim (fade jak dachy).
- Przenoszenie układu robi skrypt tools/relayout_hollowmere.py (kopie sprzed: backup/przed_ukladem/), podgląd przed/po: tools/art/layout_plan.py -> hollowmere_uklad_przed_po.png. Skrypt przenosi też wyjścia z wnętrz, NPC na zewnątrz (strażniczka przy bramie wschodniej, leśnik za bramą północną, żebrak, wędrowcy), wrogów i ptaki.
- Mapa świata (klawisz M, src/ui/worldmap.js): karta „Świat” (5 kontynentów z dokumentu: Ardenmark odkryty, reszta pod mgłą do czasu odkrycia, API vaeldor.wmap.discover(flags,'sahrun')) i „Okolica” (prawdziwa mapa lokacji z mgłą wojny 4x4 kafelki, promień odkrywania 9 kafelków). Stan w flags.map. ZAŁOŻENIA: kształty i rozmieszczenie kontynentów (północny trójkąt Vinterhald–Ardenmark–Kazrath, południe Sahrun–Ilumbra) to moja propozycja, dokument nie podaje mapy; Thal'Mor pokazuje się dopiero po odkryciu.

# Decyzje projektowe (walka 2: rytm i charakter wrogów, 8.12.2026)

- Powód: walka była „sztywna” (klikanie bez wyboru). Zasada: każdy cios ma cenę (kondycja), tempo ma znaczenie (rytm), każdy wróg wymaga innej odpowiedzi, a umiejętności dają wybór.
- Dwa tryby do testu, wybór Anthony'ego po graniu: A zwinna (szybkie wrogowie, szerokie okno rytmu, 2 wilki naraz, finisher co 3 ciosy), B ciężka (wolniejsze, mocniejsze ataki wrogów x1,3, wąskie okno, kara za potknięcie, 1 wilk naraz po otwarciu, finisher tylko po idealnym rytmie, tarcza prawie nie do przebicia bez łamania gardy). Po decyzji drugi tryb można usunąć (tylko data/combat.json + F8).
- Rytm liczony z postępu zamachu (ułamek jego trwania), więc działa dla każdej broni i postawy (lekka = szybszy rytm, ciężka = wolniejszy).
- Telegraf zamiast „losowych” obrażeń: każdy cios wroga ma zapowiedź na ziemi, a uniki i parowanie mają wartość (idealny unik, parowanie z riposta).
- Architektura modułowa pod broń z części i kamieniami żywiołów: postawa (stance) i modyfikatory umiejętności (weaponMods) są danymi; umiejętność = definicja bazowa + modyfikator broni. Żywioł (elem) i ścieżki mistrzostwa dojdą jako kolejne pola, bez zmiany silnika walki.
- ZAŁOŻENIA: wszystkie liczby robocze (koszty, okna rytmu, poise, odnowienia, prędkości strzał), do wyważenia po testach. Pasek umiejętności ma własny element i własny blok CSS, żeby nie kolidować z równoległą przebudową HUD (czcionka Grenze, pergamin); po scaleniu wystarczy dopasować pozycję `#skillbar` i kolory ramek.
