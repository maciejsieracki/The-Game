# Fokus kamery: web → port (R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223)

Web: `gra/src/main.ts` @07d2fbd72, wszystkie 21 wywołań `camCtrl.focusAt`. „bieżący” = dystans kamery bez zmian.
Port: `src-tauri/frontend-v2/src/controller/cameraFocus.ts` → komenda `gpu3d_input` → `WindowInput` w `gpu3d/camera.rs`.
Każdy wyzwalacz ma test w `cameraFocus.test.mjs`. „Klik” = test klika przeniesiony panel w jsdom;
„funkcja” = test woła sam wyzwalacz, bo zdarzenia źródłowego nie ma jeszcze w porcie.

**Żaden z tych paneli nie jest dziś montowany w `frontend-v2/src/main.ts`** (jest kreator, widok sesji i mapa 2D).
W działającej grze fokus robi więc nadal tylko start gry; reszta zadziała po zamontowaniu paneli z `createCameraFocusTriggers`.

## Wyzwalacze w grze

| Sytuacja w web | `focusAt` | Wywołujący | Dystans | Port | Test |
|---|---|---|---|---|---|
| Start gry, gracz bez miasta | 16422 | 45234 | 22 | Rust `set_map_focus` (było wcześniej) | Rust `window_start_view_focuses_the_start_circle_like_the_web` |
| Hot seat: fotel bez miasta | 16422 | 43878 | 22 | `onSeatChanged` | funkcja |
| Hot seat: stolica nowego fotela | 35115 | 14021 | bieżący | `onSeatChanged` | funkcja |
| Lista armii: wybór jednostki | 26552 | 26543 | bieżący | `onSelectArmy` | klik |
| Strzałki paska armii | 7111 | 26950 | bieżący | `onCycleUnit` (wszystkie armie) | klik |
| Strzałki karty jednostki | 7111 | 27022 | bieżący | `onCycleUnit` (wszystkie armie) | klik |
| Spacja: następna jednostka | 7111 | 43938 | bieżący | `onKeyDown` (z ruchem lub w oblężeniu) | klawisz |
| Jednostka zużyła ruch | 7111 | 44203 | bieżący | `onUnitDone` (z ruchem) | funkcja |
| „Zwiedzaj” | 7111 | 26120 | bieżący | `onUnitDone` (z ruchem) | funkcja |
| Start tury z zaznaczoną jednostką | 7111 | 7133 ← 43792 | bieżący | `onTurnStart` | funkcja |
| Krok zaplanowanego marszu | 7111 | 31541 | bieżący | `onMarchStep` | funkcja |
| Nowa jednostka | 15000 | `afterPlayerUnitSpawned` | bieżący | `onUnitSpawned` | funkcja |
| Klik minimapy | 26981 | 26977 | bieżący | `onMinimapClick` | klik |
| Karta zdarzenia z akcją `centerCamera` | 27043 | 27037 | 22 | `onEventClick` (`hex`) | klik |
| Karta wioski / marszu przy granicy | 18993 | 27054 | 22 | `onEventClick` (`hex`) | klik |
| Karta buntu (potem panel miasta) | 27082 | 27037 | 22 | `onEventClick` (`revolt`) | klik |
| Otwarcie panelu miasta (też z listy miast i kliku miasta) | 6598 | 7228 | 14–42 z zasięgu | `onCityPanelOpen` | funkcja |
| Zmiana miasta w panelu | 6598 | 9144 | 14–42 z zasięgu | `onCityPanelOpen` | funkcja |
| Zamknięcie panelu miasta | 6602 | 6677, 7224 | zapamiętany | `onCityPanelClose` | funkcja |
| Cud „Pokaż na mapie” | 5524 | 4256, 5297 | bieżący | `onShowWonder` | klik |
| Celownik stolicy: lista państw, audiencja | 35115 | 26590, 25505 | bieżący | `onFocusCapital` | klik |

## Nie przenoszone (nie są grą)

| `focusAt` | Co to jest |
|---|---|
| 27371, 28110, 32198 | haki testowe i debug w konsoli |
| 45467, 45477, 45483, 45731, 45978, 45981 | presety playtestu |

W web kamery **nie** rusza m.in. założenie miasta (`tryFoundPlayerCityAt`, 16451) i klik jednostki na karcie stosu
(27018), więc port też tego nie robi.

## Różnice

- Zapamiętanie kamery przed panelem miasta jest po stronie Rust (`saveFocus` / `restoreFocus`), bo front nie zna
  pozycji kamery okna 3D. Nowa sesja kasuje zapamiętaną kamerę.
- Podczas otwartej bitwy fokus działa jak w web (44285 wstrzymuje tylko `camCtrl.update()`): `world_input_allowed`
  przepuszcza `focusHex`, `saveFocus`, `restoreFocus`, a mysz i klawisze kamery nadal odrzuca.
- Z okna `main` Rust przyjmuje tylko `focusHex`, `saveFocus`, `restoreFocus`; mysz i klawisze nadal tylko z `map3d`.
