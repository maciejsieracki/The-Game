# Minimapa i kamera 3D: zachowanie web a port (R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230)

Web: pin `07d2fbd72`, ścieżki od `gra/src/`. Port: `src-tauri/`, baza `7fe290dc01`.

## Kto zna położenie, oddalenie i obrót kamery 3D

- Jedynym właścicielem jest wątek renderu okna `map3d`: `CameraRig` (`src/gpu3d/camera.rs`) z `CameraController` z `rust-port/renderer`. Cel (`x`, `z`) i odległość `dist` zmieniają się od myszy, kółka, klawiszy, `focusHex` i panelu miasta.
- Obrót: brak. Azymut 0 i elewacja 52 stopnie są stałe, tak jak w web (`render/camera.ts`, `_syncCamera`).
- Okno `main` (minimapa) przed zmianą nie dostawało z okna 3D żadnej wartości kamery. Po zmianie dostaje tylko gotowy prostokąt widoku (`map3d://minimap-view`) z numerem sesji.

## Zachowania

| Zachowanie | Web (plik:linia) | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Klik w minimapę: przeliczenie piksela na heks (skośny układ, `round`) | `ui/minimapHud.ts:454` | przeniesione (ten sam kod) | bez zmian | ZROBIONE |
| Klik: kamera skacze do heksu (`axialToWorld`), odległość bez zmian, bez lerp | `main.ts:26977-26981` | działało: `focusHex` bez `dist` (`controller/cameraFocus.ts:173` -> `camera.rs` `focus_hex`) | bez zmian; dodany test przez prawdziwą pętlę okna | ZROBIONE (było, teraz z testem) |
| Ramka widoku: prostokąt `computeViewport` (`dist * tan(fov/2)`, `aspect`, obcięcie do mapy, brak ramki gdy poza mapą) | `map/minimap.ts:121` | brak ramki (`minimapData` nie dawało `viewport`) | `src/gpu3d/minimap_view.rs` `compute_viewport`, liczone z tej samej kamery, która rysuje klatkę | ZROBIONE |
| Ramka idzie za kamerą w każdej klatce: WASD i strzałki, przeciąganie, kółko | `main.ts:44324` | brak | `tick_frame` -> `CameraRig::take_minimap_view` -> zdarzenie tylko przy zmianie prostokąta | ZROBIONE |
| Ramka po skoku (klik, armia, Spacja, panel miasta, nowa gra, wczytanie) | `main.ts:44324`, `:6589-6605`, `:16422` | brak | ta sama droga; nowa sesja zawsze wysyła widok | ZROBIONE |
| Ramka po zmianie rozmiaru okna 3D (`camera.aspect`) | `render/scene.ts:3109` | brak | `LoopCmd::Resize` -> rig -> nowy prostokąt; okno zminimalizowane zostawia ostatni | ZROBIONE |
| Rysowanie ramki (biały obrys 1,5 px, pod znacznikami; przerysowanie bez pętli po mapie) | `ui/minimapHud.ts:304-330`, `:506`, `ui/hud.ts:1959` | kod przeniesiony, nieużywany | `minimap.updateViewport` przy zdarzeniu; pełne `update()` bierze `viewport` z `getMinimapData` | ZROBIONE |
| Ramka zostaje po przebudowie paneli tej samej gry (koniec tury, założenie miasta, zmiana języka) | jedna strona, `getMinimapData` (`main.ts:26983`) zawsze z kamerą | n/d | ostatni widok trzymany w `cameraFocusPanels.ts`, filtrowany numerem sesji | ZROBIONE |
| Przesuwanie krawędzią ekranu przesuwa też ramkę | `render/camera.ts:251`, `main.ts:2219` | okno 3D nie ma przesuwania krawędzią | nadal brak w tej bazie; ramka jest liczona ze stanu kamery, więc każde przesunięcie (także krawędzią) ją zaktualizuje | RÓŻNICA: przesuwanie krawędzią robi równoległy temat D2-78 (`claude-wip/d2-blokada-okien`), nie ten. Próbne scalenie z `af95042986`: kursor przy prawej krawędzi przez 60 klatek przesunął kamerę i dał 9 widoków |
| Przeciąganie po minimapie | brak w web (tylko `click`, `ui/minimapHud.ts:454`) | brak | brak | ZROBIONE (nic do przeniesienia) |
| Heksy, mgła, znaczniki miast i jednostek, przyciski granic i tras | `map/minimap.ts:176`, `ui/minimapHud.ts` | przeniesione (D2-21, D2-56) | bez zmian | ZROBIONE |
| Minimapa w panelu miasta | pasek i minimapa chowane pod panelem | `setHidden` chowa panele | bez zmian | ZROBIONE |
| Klik w minimapę podczas bitwy | nakładka bitwy zasłania stronę, kliknąć się nie da (`camCtrl.focusAt` sam działa) | minimapa w osobnym oknie `main` jest klikalna i przesuwa kamerę świata za bitwą | bez zmian | RÓŻNICA: dwa okna; istniała przed tematem, blokowanie pod oknami to osobny zakres |
| Widok 2D portu (okno 3D schowane) | brak (web ma tylko 3D) | minimapa bez ramki | ramka pokazuje ostatni widok kamery 3D (tę kamerę przesuwa klik); przy awarii okna 3D ramka znika | BRAK ŹRÓDŁA |
| Udział wody w kadrze (dźwięk) z `computeViewport` | `main.ts:17431-17468` | brak | brak | RÓŻNICA: temat 88 (DZWIEK-WODY-KAMERA) |

## Porównanie liczbowe z projekcją kamery

- Test `minimap_view_tests.rs` przy każdym wysłanym zdarzeniu odtwarza prostokąt z macierzy projekcji kamery: cel z promienia przez środek ekranu, połowa szerokości z promienia przez środek prawej krawędzi (ziemia `y = 0`). Wynik musi być równy wysłanemu.
- `main.minimapView.test.mjs` porównuje to samo z `computeViewport` i `worldToAxial` wyciętymi z pinu weba (`git show`), dla stanu kamery z każdego kroku.
- Wzór weba nie uwzględnia pochylenia kamery: w pionie ramka to `dist * tan(25)` w obie strony, a widać około `0,93 * dist` w głąb i `0,43 * dist` ku sobie. Port robi to samo co web.

| Krok (okno CSS) | dist | prostokąt `x, y, w, h` (mapa 168 x 120) |
|---|---|---|
| start 1280x800 | 22,0 | 120, 56, 13, 15 |
| oddalenie 1 | 34,6 | 117, 52, 19, 23 |
| oddalenie 2 | 54,5 | 111, 46, 31, 35 |
| oddalenie 3 | 85,7 | 103, 36, 47, 55 |
| róg mapy (0,0) | 14,3 | 0, 0, 5, 5 |
| przeciwny róg | 14,3 | 163, 115, 5, 5 |
| daleko poza mapą | 14,3 | brak ramki |
| klik w heks (30,20) | 14,3 | 26, 16, 9, 9 |
| okno 720x1000 | 14,3 | 29, 16, 3, 9 |
