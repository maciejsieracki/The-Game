# Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224
GOAL: gracz otwiera panel własnego miasta jak w web i widzi dane silnika, a tam, gdzie ich nie ma, jawne „brak danych”.
ZMIANY/COMMIT: 8ca76a2e4e4c83bcd5228c6a65b8a7bbd129f21e (kod, testy, tabela, zrzuty); raport w następnym commicie. Tylko pliki z allowlisty.

## Wynik

Panel otwiera się w prawdziwym `main.ts` po kliknięciu pustego własnego miasta w oknie 3D i po wyborze „Miasto” w oknie „miasto czy jednostka?”.
Nie otwiera się z listy miast, z kart zdarzeń ani po zdobyciu miasta, bo tych okien nie ma jeszcze w porcie (BRAK ŹRÓDŁA w tabeli).

Prawdziwych wartości jest mało: nazwa, ludność, zasięg, garnizon z listą jednostek, budynki ze stanu i stolica. Wszystkie pozostałe sekcje pokazują „brak danych” i powód.

## Jak to działa

- **Okno 3D:** `city_panel.rs` ma jedno zdarzenie `map3d://city-panel`. Niesie kliknięte puste miasto, a pod otwartym panelem każdy kliknięty heks.
- **`cityPanelHost.ts`:** jedno miejsce otwarcia i zamknięcia w `main.ts`; ładuje panel przy pierwszym mieście.
- **`cityPanelMount.ts`:** czyta `get_city_panel`, pilnuje miasta i sesji, przesuwa i przywraca kamerę. Panel instaluje przez istniejące `installCityPanelWiring`.
- **`cityPanelSections.ts`:** maluje sekcje w ramce i stylach web. Renderery web z K05–K08 nie są wołane, bo brak wartości zamieniają na 0, 100% albo przykładowe budynki. `cityPanelWiring.ts` dostał na to pole `paintSections`.
- **Kamera i sygnał:** `saveFocus`, `focusHex`, `restoreFocus`. D2-35 i D2-40 mogą użyć `CameraRig::city_panel_open()`; osobnego zdarzenia nie trzeba.

## Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | spełnione | `tabela-panel.md`, części a i b |
| 2 | spełnione | `main.cityPanel.test.mjs` 1 i 2; test Rust `own_city_opens_its_panel_and_the_panel_gets_the_clicks` |
| 3 | spełnione | test 3 przechodzi po tekstach, podpowiedziach i etykietach w 9 zakładkach; każda liczba ma `data-source="engine:…"`. Wyjątki niżej |
| 4 | spełnione | test 4: przyciski wyłączone z powodem; kliknięcie wszystkiego w 9 zakładkach nie wysyła nic i nie rzuca wyjątku. Kandydaci w tabeli |
| 5 | spełnione | testy 5, 6, 8, 9. Otwarcie samego szturmu (`start_siege_storm`) zamyka panel w kodzie, ale nie ma na to osobnego testu |
| 6 | spełnione | test 7: ta sama zakładka, przewinięcie i fokus, jeden `get_city_panel` na zmianę |
| 7 | spełnione | test Rust: kamera wraca do punktu sprzed panelu |
| 8 | spełnione z uwagą | wspólny `testdata/city-panel.json` łączy oba testy: Rust gra go na prawdziwym silniku i `WindowInput`, Node na prawdziwym `main.ts`. Zrzuty niżej |
| 9 | spełnione z uwagą | bramki zielone; trzy wcześniejsze oczekiwania zmienione, patrz niżej |
| 10 | spełnione | `input.js:38` → `input.js:51`. D2-37 zmienia ten plik, więc po scaleniu numer trzeba sprawdzić |

Wyjątki w kryterium 3 to dwa stałe teksty web, nie wartości miasta: nazwa zakładki „suwak 0–6” i pomoc w karcie garnizonu („+20 pkt Prawa (szac.)”, „5+ jednostek”). Karta garnizonu ma osobne sprawdzenie w teście 2.

## Zmienione wcześniejsze oczekiwania

Dotyczą zachowania, które ten temat celowo zmienia:

- `cityPick.test.mjs`: „Miasto” otwiera teraz panel; wcześniej test wymagał, żeby nic się nie otwierało.
- `map-press.json`: dwa przypadki (puste miasto, klik pod panelem) mają dodatkowe zdarzenie.
- `main.mapState.test.mjs` gra te dwa zdarzenia i sprawdza panel.

## Błąd znaleziony po drodze

Katalog z Rust nie zawiera tabel, które moduły panelu czytają już przy ładowaniu (budynki, jednostki, technologie, etykiety). Bez nich panel w ogóle się nie ładował. `cityPanelHost.ts` podaje puste tabele; żadna sekcja ich nie pokazuje, a tabela z katalogu ma pierwszeństwo.

## Zrzuty (Chromium, obejrzane)

`budowa-1280-…`, `budowa-1920-…`, `porzadek-1280-port-obok-web.jpg`: port po lewej, web z pinu po prawej (`?playtest=miasto`, inne miasto).
Prawdziwy `main.ts` zbudowany przez vite; Tauri i kreator są atrapą, miasto pochodzi z odpowiedzi silnika.

- Ramka, szyny ikon, kolumny, pasek miasta i dolny panel są w tych samych miejscach.
- Przy obu szerokościach pasek zasobów częściowo wchodzi pod panele boczne, tak samo jak w web.
- Środek jest ciemny, bo mapa jest w osobnym oknie. Strona `main` pod panelem jest ukryta.
- Dopisek „brak danych” przy polach podnosi dolny panel o jeden wiersz.
- W porcie nie ma przycisku „Administrator” (nowszy niż pin przeniesionego paska).

TESTY:

| Bramka | PRZED | PO |
|---|---|---|
| cargo test --features gpu3d --lib | 241 ok, 6 pominiętych | 243 ok, 6 pominiętych |
| node --test (wszystkie) | 587 ok, 1 pominięty | 598 ok, 1 pominięty |
| tsc --noEmit, npm run check | ok | ok |
| clippy z gpu3d i bez, -D warnings | nie mierzone | ok |
| cargo fmt --check, git diff --check | nie mierzone | ok |

Mutacje: 15 we froncie i 3 w Rust, wszystkie czerwone. Mutacja „wczytanie nie zamyka panelu” najpierw przeszła; po dopisaniu sprawdzenia w teście 6 jest czerwona.

Próbne scalenie (git merge-tree):

- `claude-wip/d2-main-pozycja` (450c0d5765): jeden konflikt, `src-tauri/src/gpu3d/testdata/map-press.json`. Trzeba zachować zmiany obu stron i uruchomić testy.
- `claude-wip/d2-klawisze-code` (86cb622171): bez konfliktów.

## Uwagi

- NIE_ZMIERZONO: natywne okna Tauri, czyli wychodzenie okien na wierzch i fokus.
- Przejście między miastami jest sprawdzone na drugim mieście zrobionym w teście, bo silnik zakłada graczowi jedno.
- Klik pola w zasięgu miasta zostawia panel otwarty i pokazuje komunikat w oknie `main`; rozkazu przydziału pól nie ma.
- Klawisze `,` i `.` zmieniają miasto tylko z okna `main`; `input.js` ich nie przekazuje, a jest poza allowlistą.
- Budynki pokazują identyfikator silnika („stolarnia”), bo `main` nie ma ich nazw.
- Dług K09B-D3 (mapa w moście ramki) zostaje; panel mapy nie używa.
- Katalog `.target` usunąłem po całej serii bramek, nie po każdej.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
