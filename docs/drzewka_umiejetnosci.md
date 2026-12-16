# Drzewka umiejętności Vaeldor (Pomysł, 16.12) — dokument dla wątku Budowa
(Kopia treści przekazanej w wątku projektu; szkic siec_szkic.svg nie dotarł na Maca.)

Decyzje Anthony'ego (16.12): jedna sieć z rejonami klas; cudze zaawansowane węzły = ścieżka + próg + quest; punkty z poziomów i z questów;
mistrzostwa z rang broni + wybór specjalizacji. Wzór: Path of Exile 2. Spójne z dokumentem świata (1 pkt/poziom, 6 aktywnych na pasku,
biegłość skilla 1-10, specjalizacje od poz. 30, reset przez Miksturę Zapomnienia) i z docs/bronie_aury.md.
Pozycje (PROPOZYCJA) nie były jeszcze zatwierdzone.

## 1. Struktura
Jedna sieć; 7 rejonów w pierścieniu wokół Rdzenia (Zasłona Próżni): Obrońca – Wojownik – Łotrzyk – Łowca – Łucznik – Mag – Opiekun – Obrońca.
Obrońca/Wojownik: ciężka stal, tarcze, młoty. Wojownik/Łotrzyk: szybkie ostrza. Łotrzyk/Łowca: pułapki, trucizny. Łowca/Łucznik: dystans.
Łucznik/Mag: strzały z magią. Mag/Opiekun: magia wsparcia. Opiekun/Obrońca: osłona i leczenie.
Start na zewnętrznym brzegu swojego rejonu (~1/7 sieci); sąsiedni rejon 8-12 węzłów dalej, przeciwległy 25+. Ścieżki to plątanina z wyborami;
wejście do sąsiada nie wymaga pełnego jego rejonu.

## 2. Typy węzłów
Mały (pasyw, 1 pkt) · Aktywny (skill na pasek, 1 pkt, biegłość z użyciem) · Modyfikator (zmienia skill, 1 pkt) · Kluczowy (zmienia zasady,
z minusem, 2 pkt) · Most (pierwszy węzeł cudzego rejonu, próg, 1 pkt) · Mistrzowski (ranga broni, 2 pkt).

## 3. Punkty
Drzewko otwiera się po prologu (~5 poz.). Na start widać tylko własny rejon, reszta wyłania się z mgły. 1 punkt za poziom.
Questy i bossowie (PROPOZYCJA): ~10-15 punktów na 50 h, tylko na Most i Mistrzowski. 6 aktywnych na pasku. Biegłość 1-10.
Reset: Mikstura Zapomnienia lub quest; zostają skille indywidualne i zawody.

## 4. Cudze klasy
Podstawowe skille (Kula Ognia, Szarża, Celny Strzał…) zostają w swoich rejonach. Cudzy zaawansowany węzeł wymaga: ścieżki, progu
(poziom np. 30+ i atrybut, np. INT 25 dla magii, ZRĘ dla łuku) i Próby u mistrza (quest; czyny mogą skrócić lub zastąpić próg).
Skille żywiołowe to tylko „klucze” do kamieni żywiołów. Ulty broni zostają fizyczne.

## 5. Mistrzostwa i specjalizacje
Rangi broni I-III otwierają węzły Mistrzowskie (np. Katana II: „Cięcie Opadających Płatków”). Od poz. 30 specjalizacja 1 z 2:
Obrońca: Bastion / Paladyn; Wojownik: Berserker / Mistrz Miecza; Mag: Piromanta / Runista; Łucznik: Snajper / Wiatrostrzelec;
Łotrzyk: Asasyn / Złodziej Cieni; Opiekun: Kapłan / Druid; Łowca: Tropiciel / Pogromca Bestii (PROPOZYCJA).

## 6. Przykładowe węzły
Obrońca: Prowokacja, Mur Tarcz, Kontra, Żelazna Skóra (mały). Wojownik: Szarża, Wir Ostrzy, Okrzyk Bojowy; mod. „Wir zostawia krwawy ślad”.
Mag: Kula Ognia, Lodowa Pułapka, Teleport; kluczowy „Moc bez Pocisku”. Łucznik: Celny Strzał, Deszcz Strzał, Odskok.
Łotrzyk: Skradanie, Cios w Plecy, Trucizna. Opiekun: leczenie, Kamienna Skóra, Dar Lasu. Łowca: Pułapka, Zew Bestii.
Rdzeń: Wielka Kula Zasłony (Mag/Opiekun), Tańczące Ostrza (Wojownik/Łotrzyk), Deszcz Gwiazd (Łucznik/Mag), Mur Życia (Obrońca/Opiekun),
Cień na Polu Bitwy (Łotrzyk/Łowca).

## 8. UI i dane
Okno „Sieć Zasłony”: przesuwanie i zoom, mgła, podświetlenie najkrótszej ścieżki, koszt i próg przy najechaniu; po wyborze mostu pasek
postępu questu. Dane JSON: węzły (id, rejon, typ, pozycja, krawędzie, wymagania, efekt), osobno mosty i Próby.

## 9. Do zatwierdzenia
Liczba punktów z questów, specjalizacje Łowcy, maksymalny poziom (do 100?), mgła dla gracza z ukrytą klasą.
