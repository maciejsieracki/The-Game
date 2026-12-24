# Tabela panelu miasta: R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224

Web: pin 07d2fbd72, `gra/src/main.ts` (liczby bez nazwy pliku) i `gra/src/ui/cityPanel.ts` (cP). Port: `src-tauri/frontend-v2/src/` i `src-tauri/src/gpu3d/`.
Skróty portu: host = `controller/cityPanelHost.ts`, mount = `controller/cityPanelMount.ts`, sekcje = `controller/cityPanelSections.ts`.

## a) Drogi otwarcia i zamknięcia

### Otwarcie

| Web | Co | Port | Wynik |
|---|---|---|---|
| 32634-32636 | klik pustego własnego miasta | map_click.rs:442 (`city_pick`) → :231 (`run_click`) → runtime.rs:627 → zdarzenie `map3d://city-panel` → host:99 → mount `show` :268 | ZROBIONE |
| 32630 | „Miasto” w oknie „miasto czy jednostka?” | `controller/cityPick.ts` `onCity` → main.ts:351 → host `open` | ZROBIONE |
| 26532-26539 | lista miast | brak listy: medalion „miasta” jest ukryty (`cameraFocusPanels.ts` `drawToolbar`), silnik nie daje wpisów listy | BRAK ŹRÓDŁA |
| 27074, 27083, 17253 | karta „pusta produkcja” i „bunt” | kart zdarzeń nie ma w `main`; `get_turn_events` nie niesie tych kart | BRAK ŹRÓDŁA |
| 19011 | karta trasy handlowej (`city-panel`) | jak wyżej | BRAK ŹRÓDŁA |
| 34704, 36382 | „Wejdź do miasta” po zdobyciu | okna zdobycia miasta nie ma w porcie | BRAK ŹRÓDŁA |
| 45732, 30149, 30387 | playtest i haki testowe | nie dotyczy portu | poza zakresem |
| 7196-7211 | przy otwarciu: zamyka okno wyboru, listy, zaznaczenie jednostki | mount:291-293 | ZROBIONE |
| 7199-7208 | przy otwarciu: huby, dyplomacja, tryby mapy | tych okien nie ma w `main` | nie dotyczy |
| 9140-9147, cP:10532 | przejście do innego miasta: ‹ ›, strzałki, `,` `.` | mount `navigate` :159; strzałki z okna 3D host:104 | ZROBIONE; `,` i `.` z okna 3D: RÓŻNICA (input.js nie wysyła ich do `main`) |

### Zamknięcie

| Web | Co | Port | Wynik |
|---|---|---|---|
| 7222-7227 | „Wróć na mapę” | `cityUxFrame.ts` `frameOnClose` → mount:250 | ZROBIONE; okno 3D wraca na wierzch |
| 43910-43929 | Escape | stos nakładek (`escapeOverlayStack.ts`), z okna 3D przez `map3d://key` | ZROBIONE |
| 32437-32443 | klik mapy poza okolicą i w samo miasto | map_click.rs:177 (`Hex`) → host:99 → mount `mapClick` :338 | ZROBIONE |
| 32424-32435 | klik pola okolicy: przydział pracownika | panel zostaje, komunikat „Przydziału pól wokół miasta jeszcze nie ma w tej wersji gry.” | BRAK ŹRÓDŁA (rozkaz) |
| 32390 | klik poza mapą, przeciągnięcie | nic | ZROBIONE |
| 7245 | wybór jednostki | `cameraFocusPanels.ts` `closeCityPanel` w `selectUnit` i `selectUnitIf` | ZROBIONE; Spacja pod panelem nie działa (6733) |
| 9704 | wczytanie, reset | main.ts:491; nowa gra main.ts:665 | ZROBIONE |
| 16510 | założenie miasta | gracz zakłada tylko pierwsze miasto, panelu wtedy nie ma | nie dotyczy |
| 8501, 8572 | panel nauki, wiki i inne z paska | okien nie ma w `main` | BRAK ŹRÓDŁA |
| 13914 | zmiana fotela (hot seat) | jeden fotel | nie dotyczy |
| 43950, 28308 | galeria, haki testowe | nie dotyczy portu | poza zakresem |
| — | bitwa: początek i ekran końca | main.ts:357 (`start_siege_storm`), main.ts:374 (`closeChoices`) | ZROBIONE (w web klik ataku i panel wykluczają się) |
| — | okno wyboru lub ataku otwarte później | host:110 | ZROBIONE |
| — | miasto utracone | mount `refresh` :312: brak miasta gracza w ramce → zamknięcie z komunikatem | ZROBIONE (web zostawia panel na starym obiekcie) |

### Marsz i klawisze pod panelem (runda 2)

| Droga | Port | Wynik |
|---|---|---|
| marsz jednostki pod otwartym panelem | zdarzenie po dojściu figury (`arrival.rs`, D2-48) → `mapStateEvents.ts` `settled` → main.ts:390 | ZROBIONE: jeden `get_city_panel`, także gdy panel zdjął zaznaczenie w drodze i zdarzenia są dwa; test wspólny `testdata/city-panel-march.json` |
| klik mapy w drodze jednostki (32373 `isAnimating`) | nic, runtime.rs:606; po dojściu znowu klik dla panelu | ZROBIONE |
| klawisze z `code` (`codeDown`, `codeUp`, D2-37) | camera.rs:407 (strzałki w lewo i w prawo), `input.js` `toMainCopy` → host:104 | ZROBIONE: jak `keyDown`, `keyUp`; test wspólny `testdata/city-panel-keys.json` |

### Kamera, odświeżenie, okno 3D

| Web | Port | Wynik |
|---|---|---|
| 6589-6597 zapamiętaj kamerę, skok, odległość z zasięgu | mount:299-300: `saveFocus`, `focusHex` (zasięg z `rangeRadius`) | ZROBIONE |
| 6600-6603 powrót kamery | mount:237: `restoreFocus`, raz na zamknięcie | ZROBIONE |
| `refreshCityPanelIfOpen` po rozkazach i turze (38803, 6696 …) | main.ts:390 (zdarzenia D2-30 i D2-48, po ostatnim odczycie), main.ts:609 (nowy widok sesji) | ZROBIONE: jeden odczyt `get_city_panel` na zmianę stanu |
| `setMapHudChromeSuppressed` (`ui/hud.ts`) | `cameraFocusPanels.ts` `setHidden`: minimapa i pasek | ZROBIONE |
| mapa widoczna między panelami | mapa jest w oknie 3D; strona `main` pod panelem jest ukryta i nieaktywna | RÓŻNICA (dwa okna) |
| 6606-6618 granice, zasięgi, pola robocze, plakietki | poza zakresem (D2-35) | patrz niżej |

Sygnał dla D2-35 i D2-40: `CameraRig::city_panel_open()` w `camera.rs:464`. Jest prawdziwy od `saveFocus` do `restoreFocus`; nowa sesja też go kasuje. Osobnego zdarzenia nie ma i nie trzeba.

## b) Sekcje i wartości

Każda wartość ma w DOM atrybut `data-source`: `engine:<pole>` albo `gap:<nazwa>`. Test „in every tab each number names its field” przechodzi po wszystkich.

### Wartości z silnika

| Miejsce | Źródło |
|---|---|
| nazwa miasta, ludność (pasek, Wyżywienie, Porządek) | `get_city_panel`: `name`, `population` (rust-port/engine/src/domain/city_panel.rs:107, :109). Ludność to wartość stanu; luka `populacjaWTurze` jest w podpowiedzi |
| zasięg roboczy (szczegóły okolicy) | `rangeRadius` (:110) |
| budynki w mieście | `builtBuildingIds` (:111): pokazane identyfikatory, bez liczby, z dopiskiem „lista niepełna” i „brak danych” (luka `budynkiBudowa`) |
| garnizon w zakładce Porządek | `garrisonCount` (:112) |
| garnizon w pasku i karta z listą jednostek | ramka `render_session`: `units` na heksie miasta, bez oblegających. Gdy choć jedna jednostka nie ma `hpMax`, nie ma całej listy ani liczby: pasek pokazuje „brak danych” (luka `jednostkiGarnizonu`), a karta „— (brak danych)”. Dziś się to nie zdarza, silnik zawsze wysyła `hpMax` (rust-port/engine, `render_frame.rs:624`) |
| Stolica | stan: `cities[].isCapital` |

Karta garnizonu ma też stały tekst pomocy z web („+20 pkt Prawa (szac.)”, „5+ jednostek”, „≥6 mieszk.”). To opis reguły, nie wartość miasta; test porównuje go z plikami `.ftl`.

### Brak danych

| Sekcja (web) | Nazwa braku | Dostarczy |
|---|---|---|
| pasek: Praca, Skarbiec, Nauka (cP:10755) | `plonyBilans` | D3-44, pola D6-47/48 |
| pasek: Żywność; zakładka Wyżywienie i wzrost | `zywnoscIWzrost` | D3-43 |
| pasek i zakładka Kultura (cP:4085) | `kultura` | nowy kandydat |
| pasek i zakładka Religia | `religia` | D3-44 |
| Produkcja, Dostępne do budowy (cP:8688) | `kolejkaProdukcji` | D6-29 (nazwa z `city_panel.rs`) |
| pasek: Garnizon, tylko gdy lista jednostek jest niepełna | `jednostkiGarnizonu` (nie ma w `gaps`) | dziś nie występuje |
| Rekrutacja | `rekruci` (nie ma w `gaps`) | nowy kandydat |
| Budynki: pełna lista, utrzymanie, poziomy | `budynkiBudowa` | D3-2, D6-29 |
| Podział podatku, korupcja | `plonyBilans` | D3-44, D6-47/48 |
| Zamożność | `zamoznosc` (nie ma w `gaps`) | D3-44 |
| Podział pracy | `plonyBilans` | D6-47/48 |
| Porządek, szczęście, prawo (cP:3388) | `porzadek` (nie ma w `gaps`) | D3-45 |
| Zdrowie (cP:3644) | `zdrowie` (nie ma w `gaps`) | D3-45 |
| Zarządzanie polami: tryb, profil, pola obrabiane (cP:10341) | `okolica` (nie ma w `gaps`) | D6-47/48 |

### Przyciski bez rozkazu w silniku (nieaktywne, z wyjaśnieniem): kandydaci

kolejka budowy (dodaj, usuń, wstrzymaj, wykup), kupno budynku, rekrutacja, zmiana racji i auto-wyżywienie, podział podatku, podział pracy, profil i ręczny przydział pól, przeniesienie stolicy.

### Inne braki i różnice

- Nazwy budynków: widać identyfikator silnika (`stolarnia`), bo `main` nie dostaje tabeli budynków. Nazwa („Stolarnia”) jest w polu `nazwa` pliku `buildings.json`, który silnik już czyta (rust-port/engine/src/data/buildings_tech.rs:23). Kandydat: silnik podaje ją w `CityPanelDto` obok `builtBuildingIds` albo w katalogu startowym; wtedy zmienia się tylko funkcja `buildings` w sekcjach.
- Przycisk „Administrator” (nowszy niż pin portu panelu, 9b019a7d8): nie ma go w portowanym `k08e-topbar.ts`. Kandydat.
- Odnośniki „i szczegóły” w zakładkach: nie ma ich, bo karty szczegółów składają się wyłącznie z brakujących wartości.
- Renderery sekcji z web (K05–K08) nie są wołane, bo brak wartości zamieniają na 0, 100% albo przykładowe budynki. Sekcję włącza się przez podanie danych i wywołanie jej renderera w `cityPanelSections.ts`.
- Pasek „Wykup / Wstrzymaj / Usuń” i „Kup / Buduj”: w web przy pozycjach, tu raz na sekcję.
