# Okno „miasto czy jednostka” przy końcu tury i na klawiaturze: web i port

Web @07d2fbd72: `gra/src/main.ts` (bez nazwy pliku), `gra/src/ui/cityUnitPick.ts` (CUP), `gra/src/ui/hud.ts` (HUD), `gra/src/ui/bottomBarHud.ts` (BBH).
Port, `src-tauri/frontend-v2/`: `src/main.ts` (MAIN), `src/controller/cityPick.ts` (TS), `src/controller/mapWindowKeys.ts` (MWK), `src/ui/cityUnitPick.ts` (okno, bez zmian, wiersze o 1 większe niż w CUP), `public/map3d/input.js` (IN). Port, `src-tauri/src/gpu3d/`: `runtime.rs` (RT), `window_keys.rs` (WK).
„Chromium” = wiersz z `chromium-po.json` (skrypt `pomiar-chromium.mjs`).

## Koniec tury

| Web | Co robi web | Port | Stan |
|---|---|---|---|
| 44026-44035 → `advanceSeat` 43815 | Klawisz N: słuchacz odrzuca go tylko przy fokusie w polu tekstowym, a fokus jest na kaflu. Turę da się skończyć przy otwartym oknie | MAIN:317 → `endTurn.run()`; z okna 3D IN → WK → MWK:72 | ZROBIONE |
| 37966-38010 `canPlayerInitiateEndTurn` | wśród blokad nie ma `isCityUnitPickOpen` | MWK `createEndTurn`, bez warunku na okno | ZROBIONE |
| 43587-43806 `endActiveHumanTurn`, 38130-43576 `runWorldEndTurn` | Okno zostaje otwarte: sam koniec tury nie woła `hideCityUnitPick` ani żadnego z jego wywołujących (`hideCityPanelFull` 6668, `dismissMapOverlayModes` 7154, `openCityPanelForPlayer` 7195, `resetStuckInteractiveState` 9696). Może je zamknąć dopiero gracz w oknie zdobycia miasta (następny wiersz). Nakładka zmiany tury ma `pointer-events:none` i nie rusza fokusu | MAIN:317 nie zamyka okna; zamykanie wyjęte z `presentSession` | ZROBIONE. Chromium „N”: okno i kafel z fokusem zostają |
| 34704, 36382 → 7196; `ui/cityCaptureNotice.ts` | Miasto zdobyte przez gracza w trakcie końca tury: na początku nowej tury (12760) pojawia się tabliczka. „Wejdź do miasta” woła `openCityPanelForPlayer`, a to zamyka wybór. Naciska ją Enter, także z fokusem na kaflu (słuchacz tabliczki na `document`); mysz nie, bo tło wyboru (z-index 680) leży nad tabliczką (660). Odczytane z kodu | tabliczki ani panelu miasta w main nie ma | BRAK ŹRÓDŁA: tabliczka zdobycia; panel miasta D2-35 |
| HUD:2029, BBH:284 | Przycisk końca tury, mysz: tło okna (z-index 680, cały ekran) przykrywa przycisk (z-index 310). Klik trafia w tło i anuluje wybór, tura się nie kończy (Chromium) | w main portu nie ma przycisku końca tury | BRAK ŹRÓDŁA: przycisk. Nowy przycisk ma wołać `endTurn.run()` bez zamykania okna; tło okna przykryje go tak samo |
| BBH:284, okno nie więzi fokusu | Przycisk końca tury, Tab i Enter: tura się kończy, okno zostaje (Chromium) | jak wyżej | BRAK ŹRÓDŁA: przycisk |
| 32623-32629 | Wartości na kaflach liczone raz, przy kliku. Po końcu tury stare | okno nie jest przerysowywane | ZROBIONE |
| 32631 → 7233-7236 | Wybór po końcu tury: `selectPlayerUnit(rep.id)`, jednostki szuka w bieżącym stanie; martwej nie zaznacza | TS:101 `selectUnit` → `selectUnitIf`: stan z silnika tuż przed komendą, bez warunku na numer tury | ZROBIONE |
| 7235 | Jednostka żywa, ale poza miastem: web ją zaznacza | TS:94 `unitInCity`: nie zaznacza, okno się zamyka | RÓŻNICA: nakazuje ją kryterium 2 dispatchu |
| 43720 | Jednostka wybrana w trakcie zmiany tury: do wiersza 43720 zaznaczenie przepada, później zostaje | TS:102 czeka na koniec tury, potem zaznacza | RÓŻNICA: w porcie `advance_turn` to jedna komenda bez faz. Wybór gracza nigdy nie przepada |
| 32353-32379 | Klik w miasto w trakcie zmiany tury: okno od razu | TS:106 `open`: okno pojawia się po zmianie tury (dotąd klik przepadał) | RÓŻNICA czasu: silnik jest wtedy zajęty turą |
| 32622 | Klik, zaraz potem N: okno jest już na ekranie i zostaje | TS:106: jeśli N wyprzedzi pokazanie okna, okno pojawia się w nowej turze z wartościami z chwili kliku, także gdy w tej turze zginęła lub wyszła jednostka ze stosu albo miasto przepadło (TS:118 sprawdza tylko sesję). Wybór jednostki sprawdza silnik (TS:94) | ZROBIONE, test „a unit or the city lost in that turn”. RÓŻNICA czasu jak wyżej |

## Pozostałe drogi zamknięcia

| Web | Co | Port | Stan |
|---|---|---|---|
| 46006 → 9775 → 9705 `resetStuckInteractiveState` | wczytanie gry | MAIN:429 | ZROBIONE, jak dotąd |
| 26215 `openStartupMainMenu` → 9705 | wejście do menu głównego (start, anulowane lub nieudane wczytanie spoza pauzy) | w main portu nie ma powrotu z gry do menu | BRAK ŹRÓDŁA: menu główne z gry |
| 26306 `onMainMenu` → 9705 | „Menu główne” w menu pauzy. Tło wyboru (680) leży nad menu pauzy (480), więc dostępne tylko klawiaturą | menu pauzy w main nie ma | BRAK ŹRÓDŁA: menu pauzy |
| 26302 → `doStartGame` 44904 | nowa gra z menu pauzy: `doStartGame` nie zamyka okna. Nowa gra z menu głównego nie ma czego zamykać, zrobił to 26215 | MAIN:596 zamyka przy każdej nowej sesji, jak dotąd | RÓŻNICA: nakazuje ją kryterium 5 dispatchu; wybór dotyczyłby miasta z poprzedniej gry |
| 16510 → 6669 | założenie miasta; przy otwartym oknie tylko klawisz B (43979 → 44008), bo klik w mapę trafia w tło | klawisza B nie ma, a RT:582 nie przepuszcza klika, który zakłada miasto | BRAK ŹRÓDŁA: klawisz B |
| 17253, 19011, 26537, 27074, 27083 → 7196 `openCityPanelForPlayer` | panel miasta z panelu wydarzeń, listy miast i alertów. Leżą pod tłem okna, więc przy otwartym wyborze tylko klawiaturą | panelu miasta w main nie ma | BRAK ŹRÓDŁA: D2-35 |
| 32630 → 7196 | kafel „Miasto” (okno zamyka się samo, CUP) | TS: `onCity`, na razie tylko zamyka | BRAK ŹRÓDŁA panelu: D2-35 |
| 45732 → 7196 | start trybu testowego „miasto” | trybu nie ma | BRAK ŹRÓDŁA |
| 7245, 8501, 8572, 9704, 32439 → 6669 `hideCityPanelFull` | zamknięcie panelu miasta, tylko gdy jest otwarty; jego otwarcie zamknęło już wybór | panelu miasta w main nie ma | BRAK ŹRÓDŁA: D2-35 |
| 43928 → 6669 | Escape bez otwartej nakładki; przy otwartym wyborze Escape bierze samo okno (CUP 261) | jak w web | ZROBIONE |
| 43950 → 6669 | klawisz G, galeria deweloperska | brak w porcie | BRAK ŹRÓDŁA |
| 7208, 9708, 32391, 32478 → 7165 `dismissMapOverlayModes` | otwarcie panelu miasta, reset sesji i klik w mapę: na każdej z tych dróg okno zamknęło się już wcześniej (7196, 9705, 32379) | jak wiersze tych dróg | bez własnego skutku |
| 32379 | klik w mapę przy osieroconym oknie | RT:582: klik w oknie 3D zawsze tylko zamyka wybór | ZROBIONE, bez zmian |
| CUP 162-167, 216 | tło, „Anuluj” | okno bez zmian | ZROBIONE |
| brak odpowiednika | odświeżenie paneli `map3d://state-changed` (D2-30) | nie zamyka okna | ZROBIONE, test `main.mapState.test.mjs` |

## `isCityUnitPickOpen`

| Web | Co blokuje | Port | Stan |
|---|---|---|---|
| 6748 → 43936 | Spacja nie przełącza armii | `cameraFocusPanels.ts` `canCycleWithSpace` | ZROBIONE, bez zmian |
| 6748 → 2219, 32243-32293 | przesuwanie przy krawędzi, podgląd pod kursorem | RT:722-738 | ZROBIONE, bez zmian; przesuwania przy krawędzi port nie ma |
| 31226, 32050 | marsz | klik nie dochodzi (RT:582) | ZROBIONE, bez zmian |
| 32379 | zamknięcie przed obsługą klika | RT:582 | ZROBIONE |

## Klawisze przy otwartym oknie

Kolumna „3D” opisuje klawisz naciśnięty w oknie 3D. Klawisze w main naciska sama przeglądarka, tak jak w web.

| Web | Klawisz | Port, main | Port, 3D | Stan |
|---|---|---|---|---|
| przeglądarka na kaflu z fokusem (CUP 238: na początku „Miasto”) | Spacja | przeglądarka | IN:28 → WK → MWK:75 naciska kafel z fokusem | ZROBIONE (Chromium: 9 układów w obu oknach). Różnica czasu: z okna 3D działa przy naciśnięciu, w web przy puszczeniu, bo puszczenie może już trafić do drugiego okna |
| jak wyżej | Enter | przeglądarka | jak Spacja; bez otwartego wyboru main go pomija (MWK:69) | ZROBIONE |
| CUP 251-258 | strzałki: następny lub poprzedni kafel, w kółko; gdy żaden nie ma fokusu, pierwszy | bez zmian | IN:43 wysyła drugi ładunek dla main, MWK:64 podaje go oknu | ZROBIONE |
| `render/camera.ts` 222, 278-281 | strzałki i WASD przesuwają też mapę | `cameraKeys.ts` | pierwszy ładunek idzie do kamery jak dotąd; drugi do niej nie wraca: ani wprost (test Rust), ani przez main (test „arrows go from tile to tile and pan the map once”) | ZROBIONE |
| CUP 241, 246 | 1, 2 | bez zmian | jak dotąd | ZROBIONE. „Miasto” tylko zamyka okno: D2-35 |
| CUP 261-264 | Escape zamyka tylko to okno | bez zmian | jak dotąd | ZROBIONE |
| 44026 | N kończy turę, okno i fokus kafla zostają | MAIN:317 | MWK:72 podaje klawisz kaflowi i nie zabiera mu fokusu | ZROBIONE |
| przeglądarka | trzymana Spacja lub Enter: jeden wybór | przeglądarka | po wyborze okna już nie ma, powtórzenia nic nie robią | ZROBIONE |
| przeglądarka | klawisz trzymany, gdy fokus przechodzi do main | nie dotyczy | jeden wybór, bez końca tury | ZROBIONE (Chromium: 6 układów) |
| przeglądarka | Tab | przeglądarka | zostaje w stronie okna 3D | RÓŻNICA: okno 3D nie przekazuje Tab. Te same kafle osiągają strzałki; gdy okno wyboru jest na ekranie, fokus ma main |
| 32622: okno od razu po kliku | 1, 2, Spacja, Enter, strzałki przed pokazaniem okna | nic | nic | RÓŻNICA: między klikiem a oknem jest jedno pytanie do silnika (w trakcie zmiany tury do jej końca). Escape w tym czasie anuluje |
| 43950, 43956-43976, 43979 | G, F, M (skróty deweloperskie), B (założenie miasta) | brak w porcie | brak w porcie | BRAK ŹRÓDŁA |
| 44013, 44020 | Ctrl+S, Ctrl+L: zapis i okno wczytania | brak w porcie | brak w porcie | BRAK ŹRÓDŁA |

## Skąd wartości „ZROBIONE” na klawiaturze

`pomiar-chromium.mjs` naciska te same klawisze w trzech miejscach: oknie z pinu web, main portu i oknie 3D portu, i porównuje skutek, naciśnięty kafel, otwarcie okna i kafel z fokusem.
Przed zmianą zgodnych 6 z 26 układów, po zmianie 26 z 26.
