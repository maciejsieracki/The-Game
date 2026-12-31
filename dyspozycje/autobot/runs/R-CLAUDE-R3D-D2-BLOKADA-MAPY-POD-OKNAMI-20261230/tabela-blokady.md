# Tabela blokady mapy — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

Web: pin `07d2fbd72`. `M` = `gra/src/main.ts`, `C` = `gra/src/render/camera.ts`.
Port: `camera.rs`, `runtime.rs` = `src-tauri/src/gpu3d/`.

## Czym web blokuje

- `edgePanActive = isWorldMapUnitMode()` (M:2219, M:6733-6753). Sprawdzane w `_edgePanDelta` (C:251-255).
- `blockPointerAt` (M:2201-2205): nad panelem miasta albo przy stawianiu (`foundCityMode` / wybrane ulepszenie lub cud). Blokuje start przeciągania i edge-pan.
- `blockWheelAt` (M:2214): tylko nad panelem miasta.
- Najazd: `canvas` `mousemove` (M:32239-32340): przy `!isWorldMapUnitMode()` domyślny kursor, brak rozszerzonej pigułki miasta (M:32260-32270) i brak podglądu trasy (M:32288-32292). Ghost budowy (M:32273-32278) jest przed tym warunkiem.
- Klawisze WASD i strzałki: C:222, bez bramki. `camCtrl.update()` stoi tylko pod sceną bitwy (M:44285).
- Osobno: nakładka DOM na całym ekranie fizycznie zabiera `canvas` zdarzenia (klik, kółko, najazd). Edge-pan czyta `window` `mousemove`, więc sama nakładka go nie zatrzymuje.

## Stan PRZED w porcie (zmierzone na bazie `0023b7f57f`)

- **Edge-pan nie istniał w żadnym stanie.** `CameraRig::tick` wołał kontroler z `NoGate` (`edge_pan_active = false`). Czyli mapa nie przesuwała się krawędzią także wtedy, gdy web ją przesuwa. Opis z wyzwalacza („okno 3D może przesuwać mapę krawędzią pod oknami”) nie potwierdził się.
- **Kursor:** okno 3D nigdy nie zmienia kursora (`cursor: default` w `public/map3d/index.html`; tryby kursora to pozycja D2-11).
- **Najazd:** pod panelem miasta plakietka i podgląd trasy reagowały na kursor. Pod bitwą i „miasto czy jednostka” plakietka już była wygaszana.
- **Przeciąganie:** blokowane tylko przy pierwszym mieście. Tryb budowy z `mapUi` go nie blokował.

## Stany z listy

„po” dla edge-panu: działa na wolnej mapie jak w web (nowe), stoi w stanach z tabeli.

| Stan | Web (plik:linia) | Web blokuje: najazd / kursor / edge-pan / kółko / klik | Port przed | Port po | Wynik |
|---|---|---|---|---|---|
| Wolna mapa (brak okien) | M:2219 | nic; edge-pan działa (C:251-276, strefa 32 px) | najazd i kółko działają, edge-pan brak | edge-pan jak web (ta sama strefa i prędkość `0.3·dist/30` na klatkę) | ZROBIONE |
| Panel miasta | M:6734; M:2202, M:2214; M:32390, M:32423-32443 | najazd tak / kursor tak / edge-pan tak / kółko tylko nad panelem / klik idzie do panelu | najazd NIE, edge-pan brak, klik do `main` | najazd tak (plakietka i trasa), edge-pan tak, kółko, klawisze i przeciąganie działają, klik bez zmian | ZROBIONE. RÓŻNICA: panel jest w oknie `main`, więc w oknie 3D nie ma obszaru „nad panelem” (kółko i przeciąganie nie mają tu czego blokować) |
| Pre-bitwa (`isPreBattleOpen`) | M:6735 | tak / tak / tak / nie / nie (kółko i klik poza obszarem trzech paneli). Przyciemnienie i nakładka mają `pointer-events:none` (`ui/preBattle.ts:433-445`), zdarzenia łapią tylko `.pb-cmd`, `.pb-roster`, `.pb-deploy` (`ui/preBattle.ts:445`, `:471`, `:506`). `blockWheelAt` to tylko panel miasta (M:2214), `mouseup` mapy nie sprawdza `isPreBattleOpen` (M:32352-32385) | — | — | BRAK OKNA W PORCIE (`main.ts` go nie montuje; D2-51) |
| Bitwa (`isBattleSceneOpen`, także ekran końca `_showEndScreen`) | M:6742; M:44285 | tak / tak / tak / tak / tak; klawisze nie przesuwają mapy świata | najazd, kółko, klik zablokowane; `tick_camera` stał | bez zmian; edge-pan stoi razem z `tick_camera` | ZROBIONE |
| Podsumowanie po bitwie | M:6743; M:32382 | tak / tak / tak / nakładka / tak | — | — | BRAK OKNA W PORCIE |
| Łączenie armii | M:6744 | tak / tak / tak / nakładka / nakładka (`armyMergePanel.ts:52`) | — | — | BRAK OKNA W PORCIE |
| Wybór armii do łączenia | M:6745 | jak wyżej (`armyMergePickPanel.ts:33`) | — | — | BRAK OKNA W PORCIE |
| Podział armii | M:6746 | jak wyżej (`armySplitPanel.ts:47`) | — | — | BRAK OKNA W PORCIE |
| Panel oblężenia | M:6747; M:32404-32421 | tak / tak / tak / nie (boczny panel) / osobna gałąź | — | — | BRAK OKNA W PORCIE (D2-75) |
| „Miasto czy jednostka” | M:6748; `cityUnitPick.ts:44` | tak / tak / tak / tak (tło) / klik w tło anuluje | najazd (plakietka), kółko, klik zablokowane; edge-pan brak; klawisze działają | edge-pan tak; reszta bez zmian | ZROBIONE |

## Stawianie na mapie (`blockPointerAt`, poza `isWorldMapUnitMode`)

| Stan | Web | Web blokuje | Port przed | Port po | Wynik |
|---|---|---|---|---|---|
| Pierwsze miasto (`foundCityMode`) | M:2203 | przeciąganie, edge-pan; kółko działa | przeciąganie tak, edge-pan brak | przeciąganie i edge-pan tak; kółko i klawisze działają | ZROBIONE |
| Wybrane ulepszenie / cud / miasto z panelu budowy | M:2203 | jak wyżej | przeciąganie NIE | przeciąganie i edge-pan tak | ZROBIONE (w grze nieosiągalne: `main` nie ma jeszcze panelu budowy, D2-9) |
| Panel budowy otwarty, nic nie wybrane | M:2203 | nic | nic | nic | ZROBIONE |

## Okna spoza listy `isWorldMapUnitMode`

| Okno | Web | Port | Wynik |
|---|---|---|---|
| „Oblegać czy szturmować” | warstwa `pointer-events:none` (`cityAttackChoice.ts:37`): nie blokuje niczego | nie blokuje | ZROBIONE (bez zmian) |
| Nowa gra, błąd nowej gry | przed mapą | ekrany startowe `main`; po udanym starcie nowa sesja zeruje blokady | ZROBIONE (bez zmian) |
| Wybór obcego miasta / obcej jednostki | nakładki, nie na liście | — | BRAK OKNA W PORCIE (D2-72, D2-73) |
| Listy boczne (armie, miasta, dyplomacja) | nie blokują poza własnym obszarem | w oknie `main` | ZROBIONE (bez zmian) |

## Pozostałe użycia bramki (klawisze i panele `main`, bez zmian w tym temacie)

| Web | Co robi | Port |
|---|---|---|
| M:6789, M:6994, M:26910 | panel heksa, panel jednostki, stos armii | paneli nie ma w porcie (D2-12, D2-13) |
| M:7139 | Escape odznacza tylko na wolnej mapie | `main.ts` `attachGameKeys`: pod bitwą nic, pod wyborem zamyka wybór, panel miasta bierze Escape pierwszy |
| M:7313, M:43936, M:44202 | Spacja i auto-przejście do armii | `cameraFocusPanels.ts` `canCycleWithSpace` / `cycleUnit` z `isCityPickOpen` (= wybór, koniec bitwy, panel miasta) |
| M:32243-32258 | dymek gwiazdek weterana | brak w porcie (D2-71) |
| M:32725 | dwuklik otwiera panel heksa | brak w porcie (D2-16) |

## Zamykanie i nowa sesja

| Zdarzenie | Jak blokada znika |
|---|---|
| Zamknięcie panelu miasta | `restoreFocus` + `mapUi.showCity(null)` |
| Zamknięcie wyboru | `cityPickClosed` z `main` albo klik w mapę (tło) |
| Koniec bitwy | reload bez bitwy w klatce albo `SiegeLead::session_changed` |
| Kilka okien naraz | warunki są niezależne; blokada trwa do zamknięcia ostatniego (test w obu kolejnościach) |
| Wczytanie i nowa gra | nowa sesja zeruje zapamiętaną kamerę panelu (`set_map_focus`), `main` wysyła `cityPickClosed`, bitwa zamyka się przy reloadzie |

## Testy, które zmieniło włączenie edge-panu

Przed tym tematem kursor przy krawędzi nic nie robił, więc trzy testy i jeden wzorzec trzymały go w strefie 32 px.

| Miejsce | Zmiana | Sens testu |
|---|---|---|
| `map_click.rs` (dwa testy przeciągania) | ruchy kursora z `y=20` i `x=10` na `y=60`, `x=60` | bez zmian: ruch bez trzymanego lewego przycisku nie przesuwa mapy |
| `camera.rs` `change_reports_drive_redraws` | kursor z `(5,5)` na środek okna | bez zmian: bez klawiszy klatka nic nie rusza |
| `testdata/gen-map-drag.cjs` i `map-drag.json` | kamera webu we wzorcu dostała `edgePanActive` jak `main.ts:2219` i prostokąt canvasu | mocniej: wzorzec sprawdza też edge-pan prawdziwej kamery webu; zmienił się 1 krok na skalę (`two battles in one drag`, kursor `(0,0)`), wynik równy portowi |
