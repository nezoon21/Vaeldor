# Vaeldor: biblia stylu pixel artu

Gra: single-player RPG fantasy, widok 3/4 z góry (podłoga z kwadratów, obiekty widoczne od frontu, jak Stardew Valley / Dimraeth). Klimat: **epicki, z historią, lekko mroczny**, nie przedszkolny. Referencje: Dimraeth, Sea of Stars. Bogata faktura (właściciel lubi detal i gęstą teksturę), ale czytelne sylwetki.

## Zasada nr 0: research
Przed narysowaniem każdego nowego modelu zrób research w wyszukiwarce („pixel art” + nazwa modelu), obejrzyj dobre przykłady (proporcje, światłocień, detale) i zainspiruj się nimi, rysując własną wersję. Wymaganie Anthony'ego (9.12.2026).

## Twarde zasady
1. **Siatka:** kafelek 16×16 px. Budynki i obiekty mogą być większe, ale wyrównane do siatki u podstawy.
2. **Paleta:** wyłącznie rampy ze słownika `E` w `tools/art/epic.py` (import: `from epic import E`). Nie modyfikuj `epic.py` ani `lib.py`. Jeśli brakuje materiału, zdefiniuj nową rampę w SWOIM module z przesunięciem barwy: cienie w stronę fioletu/granatu/turkusu, światła w stronę żółci; 4–7 kolorów.
3. **Światło:** zawsze z lewej-góry. Jasny brzeg z lewej/góry, cień rdzenia z prawej/dołu, 1 px odbitego światła przy dolnej krawędzi brył.
4. **Obrys:** selektywny, w najciemniejszym kolorze rampy danego materiału (nigdy czarny #000). Po stronie światła (lewo/góra) jaśniejszy o 1 stopień. Funkcja: `lib.selective_outline(img, mask, dark, light)`.
5. **Faktura:** dithering Bayera (`lib.dither_pick`) dozwolony do faktur (tynk, gonty, trawa, liście), ale nie na dużych gładkich płaszczyznach cieni. Unikaj samotnych pikseli „szumu” i 1-pikselowych „włosków” na sylwetce (`lib.clean_spikes`).
6. **Cienie rzucane NIE są wypalane w sprite'ach** (dodaje je scena). Wyjątek: cień wewnątrz obiektu (np. pod okapem na ścianie).
7. **Tło sprite'ów przezroczyste** (RGBA numpy, alfa 0/255). Funkcje zwracają `numpy.ndarray (h, w, 4) uint8`.
8. **Elementy świecące** (okna nocą, płomienie, żar): kolory z rampy `E['gold']` [2] i [3] – silnik traktuje je jako emisyjne.
9. **Animacja migotania (wariant C):** plama światła stoi, animuje się tylko płomień (2–4 klatki zmieniające kilka pikseli płomienia).

## Narzędzia
- `tools/art/lib.py`: canvas, put, dither_pick, quant_pick, tile_noise, char_sprite, selective_outline, clean_spikes, paste, shadow_ellipse, shadow_rect, save.
- `tools/art/epic.py`: paleta `E`, przykładowe generatory (grass_tile, path_tile, tree, bush, rock, tavern, hero) i `grade()` (światło dnia sceny).
- Uruchamiaj z katalogu `tools/art` (importy lokalne).

## Kontrola jakości przed oddaniem
- Wyrenderuj arkusz podglądu: wszystkie sprite'y na tle z trawy `epic.grass_tile`, skala ×4, z podpisami, PNG w `/home/claude/art/review/`.
- Obejrzyj go narzędziem Read i popraw co najmniej 2 razy, zanim oddasz.
- Sprawdź: światło z lewej-góry? obrys z rampy? brak szumu i włosków? sylwetka czytelna w skali ×1? spójność z obecnymi drzewami/tawerną?

## Interfejs (UI)
Jeden styl: **średniowieczny** (drewno, złoto, pergamin, pieczęć) dla wszystkiego, także okien **Systemu „Vaeldor Online”** (karta postaci, powiadomienia). Hologramowego/szklanego stylu nie używamy: nie pasował do gry. Okna Systemu mają tę samą ramkę i pergamin co reszta, a System zaznaczają tylko subtelnie: runa `ᛉ` i pasek run w chłodnej rudzi `#1f7f8c` z lekką poświatą na złotej listwie nagłówka, pasek „Rangi rasy” w tej samej rudzi.

**Grafika:** generuje `tools/art/ui.py` do `assets/ui/` (uruchamia się też z `export_game.py`). Ramki to 9-slice dla CSS `border-image`, skalowane zmienną `--px` (3 px, na małych ekranach 2 px), zawsze `image-rendering: pixelated`, krawędzie `repeat` (nigdy `stretch`/`round`, bo rozmywa piksele).

| Ramka | Plik, slice | Do czego |
|---|---|---|
| duża | `frame.png`, 10 | rozmowy, później ekwipunek i dziennik |
| średnia | `frame_md.png`, 8 | menu pauzy, okna wyboru, sklep |
| mała | `frame_sm.png`, 6 | lokacja i godzina, podpowiedzi, opisy obiektów |
| (stara) | `frame_sys.png`, 8 | nieużywana, do usunięcia; okna Systemu używają `frame_md` (karta) i `frame_sm` (powiadomienia) |

Ozdoby: `portrait.png` (złota rama portretu, slice 5), `seal.png` (pieczęć lakowa z „V”), `pointer.png` (sztylet przy wybranej opcji), `rule.png` (przerywnik pod nagłówkiem), `bar.png` (rama paska, slice 3), `parchment.png` (kafel tła 32×32).

**Paleta UI:** tusz `#2a1a10`, tusz miękki `#5c4026`, czerwień laku `#8a2030` / wybór `#6a1622`, złoto `#c88a2a`, zieleń zysku `#2f5a22`. Akcent Systemu: chłodna ruda `#1f7f8c` (tylko runy i druga ścieżka pasków), reszta jak wyżej.

**Czcionki** (`fonts/`, OFL, offline): *Jacquard 12* (pikselowa gotyka) tylko na nazwy miejsc i tytuły okien, w rozmiarach 24 lub 36 px (wielokrotności 12, wtedy ostra). Imiona, inicjały i cały tekst: *Alegreya* (imiona 800, tekst 400, opisy kursywą), 15–18 px. Gotyckich wersalików nie używaj w imionach i pierwszych literach: „O” czyta się jak „V”. Nagłówki Systemu: Alegreya 800, wersaliki z rozstrzeleniem 3 px.

**Odstępy:** ramka robi margines sama, w środku 4–8 px; między nagłówkiem a treścią przerywnik `rule`; lista wyborów `.choices` ma wysokość linii 1.5 i wcięcie na sztylet (15 × `--px`).

**Obsługa (wszędzie te same):** W/S lub strzałki = wybór, E/Enter/Spacja = dalej lub zatwierdź, Esc = wróć/zamknij (poza oknami: menu pauzy), cyfry 1–9 = szybki wybór, myszka: najechanie wybiera, klik zatwierdza, klik w tekst = dalej. Długi tekst przewija się w oknie. Dźwięki syntezowane w `src/ui/sfx.js` (tick, select, open, close, stamp, text, system, error).

**Animacje (krokowe `steps()`, żeby pasowały do pixel artu, 150–400 ms):** okna średniowieczne rozwijają się jak zwój i zwijają przy zamknięciu, pieczęć się odbija, tekst pisze się literą po literze, opcje wsuwają się po kolei, sztylet „dźga”. Powiadomienia Systemu wjeżdżają z prawej jak zwój ze złotym błyskiem; karta postaci rozwija się jak reszta okien, runy na listwie delikatnie pulsują. Przyciski +/− to piksel-art w CSS (drewno, złota krawędź, symbol z pikseli).

## Wnętrze sklepu (shop_interior.py, shop_maeve.py, shop_hands.py)
Te same zasady co tawerna. Stoiska (st_fruit/bread/goods/clothes/arms), lada, kredens, stos koszyków, ściana z półkami; owoce to kulki cieniowane (`ball`), plecionka koszy `wicker`. Maeve: animacje sweep/tidy/weigh/angry nakładką na townsfolk.py (body_front rhand/lhand), dłoń każdej klatki w manifeście (npcs.shopkeeper.hands); dłonie bohatera dla idle/walk/run w hero.hands (koszyk w ręce). Ceny na tabliczkach rysuje gra (mini cyfry 3x5), nie sprite.

### Typografia (8.12.2026)
Jedna para krojów w całej grze, lokalnie w `fonts/` (OFL): **Pirata One** (`--font-head`) tylko na nagłówki, imiona NPC, nazwę lokacji, tytuły okien i nazwy sekcji; **Alegreya** (`--font-body`) na cały tekst. Zasady (warstwa „typografia” na końcu style.css):
- liczby zawsze w jednym stylu: `font-variant-numeric: lining-nums` (bez cyfr nautycznych);
- bez kursywy (`font-style: normal !important` globalnie), bez rozstrzelonych wersalików i `text-transform: uppercase` w nagłówkach (Pirata One jest czytelna w zwykłej wielkości liter);
- nowe nagłówki = `font-family: var(--font-head)`, rozmiar 15–17 px (sekcje), 25–30 px (imiona), 34 px (tytuły okien);
- ikony pixel-art (`icon()`, kłódka, medalion): wiersze są flexami z `align-items: center`, a `icon()` centruje piksele w pionie (puste wiersze u góry/dołu nie przesuwają już ikony względem tekstu). Plakietki (wymagana relacja, „nowy”) w jednej kolumnie przy prawej krawędzi (`margin-left: auto`, stała szerokość).
- Odrzucone w porównaniu: Cinzel (rzymskie, zbyt „książkowe”), IM Fell (wąska, rozmyta w małych rozmiarach), Jacquard 12 (zbyt pikselowa gotyka, nieczytelna w polskich znakach i małych rozmiarach).

## Dom farmera (farm_interior.py, farm_pell.py)
Te same zasady co sklep i kuźnia. Blaty postaci-za-meblem: farmer stoi 12–18 px za obiektem, a blat obiektu zaczyna się w wierszu ~24–30 sprite'a postaci (ręce nad blatem, uderzenie młotka tuż nad krawędzią). Warzywa to kulki cieniowane (`ball`) i elipsy (`ell`) z rampami POTATO/CARROT/CABBAGE/ONION/PUMPKIN/TURNIP; skrzynie plonów mają 4 klatki = pory roku. Szynki, zioła i cebula na belce reużywają generatorów ze sklepu.

## Chata leśnika i strażnica (homes.py, guardhouse.py)
Te same zasady co dom farmera. Podłoga musi się różnić od ścian: chata ciemne deski z igliwiem (`cabin_floor_tile`), strażnica duże płyty ciosu 8x8 (`guard_floor_tile`), mury to cegły. Stół/lada pod animację NPC ma blat ~28 px nad stopą obiektu, a NPC stoi 14 px za obiektem (blat na wysokości dłoni jak u Pella). Meble pod ścianą nie mogą mieć pełnej wysokości przed postacią (kamienny komin jest w SPRITE'CIE ŚCIANY, kuchnia ma tylko blat). Małe ciemne rekwizyty na ciemnej podłodze (łuki) dostają deskę tła. Kolory „złote” w drewnie (czoła polan) czytają się jak monety: używaj kory.

### HUD v2 (8.12.2026)
Jedna czcionka: **Grenze** (wszędzie, `--font-head` = `--font-body`). Unikatowe ramki tylko dla panelu gracza, panelu miasta i sakiewki (`src/ui/hudart.js`); podpowiedzi i komunikaty bez ramek. Wcześniejsza sekcja o Pirata One i Alegreya jest nieaktualna.
