# Vaeldor: stan prac (zapis do wznowienia)

Ostatnia aktualizacja: 8.12.2026 (walka 2: rytm, wrogowie z charakterem, umiejętności)

## Zrobione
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
