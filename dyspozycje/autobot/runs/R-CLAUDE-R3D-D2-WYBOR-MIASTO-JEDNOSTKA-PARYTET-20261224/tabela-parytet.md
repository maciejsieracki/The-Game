# Okno „miasto czy jednostka” przy końcu tury i na klawiaturze: web i port

Web @07d2fbd72: `gra/src/main.ts` (bez nazwy pliku), `gra/src/ui/cityUnitPick.ts` (CUP), `gra/src/ui/hud.ts` (HUD), `gra/src/ui/bottomBarHud.ts` (BBH).
Port, `src-tauri/frontend-v2/`: `src/main.ts` (MAIN), `src/controller/cityPick.ts` (TS), `src/controller/mapWindowKeys.ts` (MWK), `src/ui/cityUnitPick.ts` (okno, bez zmian, wiersze o 1 większe niż w CUP), `public/map3d/input.js` (IN). Port, `src-tauri/src/gpu3d/`: `runtime.rs` (RT), `window_keys.rs` (WK).
„Chromium” = wiersz z `chromium-po.json` (skrypt `pomiar-chromium.mjs`).

## Koniec tury

| Web | Co robi web | Port | Stan |
|---|---|---|---|
| 44026-44035 → `advanceSeat` 43815 | Klawisz N: słuchacz odrzuca go tylko przy fokusie w polu tekstowym, a fokus jest na kaflu. Turę da się skończyć przy otwartym oknie | MAIN:317 → `endTurn.run()`; z okna 3D IN → WK → MWK:72 | ZROBIONE |
| 37966-38010 `canPlayerInitiateEndTurn` | wśród blokad nie ma `isCityUnitPickOpen` | MWK `createEndTurn`, bez warunku na okno | ZROBIONE |
| 43587-43806 `endActiveHumanTurn`, 38130-43576 `runWorldEndTurn` | Okno zostaje otwarte. Na tej drodze nie ma `hideCityUnitPick` ani żadnego z jego wywołujących: `hideCityPanelFull` 6668, `dismissMapOverlayModes` 7154, `openCityPanelForPlayer` 7195, `resetStuckInteractiveState` 9696. Nakładka zmiany tury ma `pointer-events:none` i nie rusza fokusu | MAIN:317 nie zamyka okna; zamykanie wyjęte z `presentSession` | ZROBIONE. Chromium „N”: okno i kafel z fokusem zostają |
| HUD:2029, BBH:284 | Przycisk końca tury, mysz: tło okna (z-index 680, cały ekran) przykrywa przycisk (z-index 310). Klik trafia w tło i anuluje wybór, tura się nie kończy (Chromium) | w main portu nie ma przycisku końca tury | BRAK ŹRÓDŁA: przycisk. Nowy przycisk ma wołać `endTurn.run()` bez zamykania okna; tło okna przykryje go tak samo |
| BBH:284, okno nie więzi fokusu | Przycisk końca tury, Tab i Enter: tura się kończy, okno zostaje (Chromium) | jak wyżej | BRAK ŹRÓDŁA: przycisk |
| 32623-32629 | Wartości na kaflach liczone raz, przy kliku. Po końcu tury stare | okno nie jest przerysowywane | ZROBIONE |
| 32631 → 7233-7236 | Wybór po końcu tury: `selectPlayerUnit(rep.id)`, jednostki szuka w bieżącym stanie; martwej nie zaznacza | TS:101 `selectUnit` → `selectUnitIf`: stan z silnika tuż przed komendą, bez warunku na numer tury | ZROBIONE |
| 7235 | Jednostka żywa, ale poza miastem: web ją zaznacza | TS:89 `holds`: nie zaznacza, okno się zamyka | RÓŻNICA: nakazuje ją kryterium 2 dispatchu |
| 43720 | Jednostka wybrana w trakcie zmiany tury: do wiersza 43720 zaznaczenie przepada, później zostaje | TS:102 czeka na koniec tury, potem zaznacza | RÓŻNICA: w porcie `advance_turn` to jedna komenda bez faz. Wybór gracza nigdy nie przepada |
| 32353-32379 | Klik w miasto w trakcie zmiany tury: okno od razu | TS:106 `open`: okno pojawia się po zmianie tury (dotąd klik przepadał) | RÓŻNICA czasu: silnik jest wtedy zajęty turą |
| 32622 | Klik, zaraz potem N: okno jest już na ekranie i zostaje | TS:106: jeśli N wyprzedzi pokazanie okna, okno pojawia się w nowej turze (dotąd przepadało) | ZROBIONE |

## Pozostałe drogi zamknięcia

| Web | Co | Port | Stan |
|---|---|---|---|
| 9705 `resetStuckInteractiveState` | wczytanie gry | MAIN:429 | ZROBIONE, jak dotąd |
| 26215 → 9705 | nowa gra | MAIN:596 | ZROBIONE, jak dotąd |
| 6669 `hideCityPanelFull`, 7196 `openCityPanelForPlayer` | zamknięcie i otwarcie panelu miasta | panelu miasta w main nie ma | BRAK ŹRÓDŁA: D2-35 |
| 7165 `dismissMapOverlayModes` | tryby mapy z paska | trybów w main nie ma | BRAK ŹRÓDŁA: D2-9 |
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
| `render/camera.ts` 222, 278-281 | strzałki i WASD przesuwają też mapę | `cameraKeys.ts` | pierwszy ładunek idzie do kamery jak dotąd; drugi nie wraca do kamery (test) | ZROBIONE |
| CUP 241, 246 | 1, 2 | bez zmian | jak dotąd | ZROBIONE. „Miasto” tylko zamyka okno: D2-35 |
| CUP 261-264 | Escape zamyka tylko to okno | bez zmian | jak dotąd | ZROBIONE |
| 44026 | N kończy turę, okno i fokus kafla zostają | MAIN:317 | MWK:72 podaje klawisz kaflowi i nie zabiera mu fokusu | ZROBIONE |
| przeglądarka | trzymana Spacja lub Enter: jeden wybór | przeglądarka | po wyborze okna już nie ma, powtórzenia nic nie robią | ZROBIONE |
| przeglądarka | klawisz trzymany, gdy fokus przechodzi do main | nie dotyczy | jeden wybór, bez końca tury | ZROBIONE (Chromium: 6 układów) |
| przeglądarka | Tab | przeglądarka | zostaje w stronie okna 3D | RÓŻNICA: okno 3D nie przekazuje Tab. Te same kafle osiągają strzałki; gdy okno wyboru jest na ekranie, fokus ma main |
| 32622: okno od razu po kliku | 1, 2, Spacja, Enter, strzałki przed pokazaniem okna | nic | nic | RÓŻNICA: między klikiem a oknem jest jedno pytanie do silnika (w trakcie zmiany tury do jej końca). Escape w tym czasie anuluje |
| 43950, 43956-43976, 43979 | G, F, M (skróty deweloperskie), B (założenie miasta) | brak w porcie | brak w porcie | BRAK ŹRÓDŁA |

## Skąd wartości „ZROBIONE” na klawiaturze

`pomiar-chromium.mjs` naciska te same klawisze w trzech miejscach: oknie z pinu web, main portu i oknie 3D portu, i porównuje skutek, naciśnięty kafel, otwarcie okna i kafel z fokusem.
Przed zmianą zgodnych 6 z 26 układów, po zmianie 26 z 26.
