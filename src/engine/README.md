# Silnik Vaeldor: zasady renderowania (etap 2)

Wg tabeli „Zasady renderowania i grywalności” z dokumentu świata.

| Plik | Co robi |
|---|---|
| `objects.js` | `WorldObject`: punkt stóp, podstawa (kolizja), część nad głową |
| `collision.js` | kolizje tylko z podstawami + nieprzechodnie kafelki (woda) |
| `occupancy.js` | mapa zajętości: ścieżki, strefy wejść, `validateMap()` |
| `renderer.js` | bufor 1:1, całkowita skala, warstwy, przezroczyste dachy, światło |
| `debug.js` | nakładka F3 |
| `../world/defs.js` | definicje sprite'ów (stopy, podstawy, dachy) dla obecnej grafiki |

Warstwy: teren → płaskie dekoracje → obiekty i postacie po stopach → dachy i korony → efekty → światło → HTML.

## Nowy obiekt
Dodaj definicję w `world/defs.js`: `img`, `foot {x,y}` (y = wiersz pod ostatnim pikselem),
`base {x,y,w,h}` względem stóp (albo `null`), opcjonalnie `overhead {img,x,y}`, `imgNight`, `allowOnPath`.

## Walidator
Uruchamia się przy budowaniu mapy. Błąd: obiekt w strefie wejścia, wejście nieosiągalne, zablokowany start.
Ostrzeżenie: obiekt na ścieżce. Wyniki: konsola, F3 (lista + migające prostokąty).
Test: `index.html?test=wejscie` stawia drogowskaz w drzwiach tawerny.

## Założenia (do potwierdzenia)
- Mapa nadal w kodzie; Tiled później.
- Strefa wejścia = 1 kafelek szerokości × 2 kafelki przed drzwiami.
- Podstawa budynku = szerokość × (wysokość budynku − 24 px).
- Korona małego drzewa 16×16 jest „nad głową” (robi się przezroczysta, gdy postać stoi obok).
- Skala dobierana automatycznie (~22 kafelki w poziomie), liczona w pikselach urządzenia.
