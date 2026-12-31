STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230 (D2-14, Operator, runda 1/10)
GOAL: w trybie okna 3D klik w minimapę przesuwa kamerę 3D w to samo miejsce co w web, a ramka widoku na minimapie pokazuje rzeczywisty widok kamery 3D po przesunięciu, przybliżeniu i zmianie rozmiaru okna.

## Pomiar PRZED (baza `7fe290dc01`)

- Klik w minimapę działał już jak w web: `focusHex` bez `dist`, czyli skok bez zmiany oddalenia.
- Ramki widoku nie było wcale: `minimapData` nie dawało `viewport`, a okno `main` nie dostawało z okna 3D żadnej wartości kamery.
- `cargo test --features gpu3d --lib`: 393 passed, 0 failed, 13 ignored (test 304 s; polecenie real 11m13, user 15m49, z czekaniem na blokadę).
- node, 5 plików (`main.cameraFocus`, `controller/cameraFocus`, `main.cityList`, `main.nextArmy`, `main.cameraKeys`): 59/59.

## ZMIANY/COMMIT

Commity: `70fe67820b` (zmiana), `f879fe6e12` (etykiety w teście), potem commit z tym raportem. Tabela zachowań: `tabela-minimapa.md`.

- Nowy `src-tauri/src/gpu3d/minimap_view.rs`: `computeViewport` z `gra/src/map/minimap.ts:121` i zdarzenie `map3d://minimap-view` (`sessionGeneration`, `viewport`).
- `camera.rs`: `CameraRig::take_minimap_view` oddaje widok tylko przy zmianie prostokąta albo gry.
- `runtime.rs`: jedno wywołanie na końcu `tick_frame`; `state_event.rs`: wariant `MainEvent::Minimap`; `mod.rs`: deklaracje modułów.
- Front: `mapStateEvents.ts` (`listenMinimapView`), `cameraFocusPanels.ts` (ostatni widok dla numeru sesji, `updateViewport`, brak ramki gdy okno 3D nie działa), `main.ts` (podpięcie przed pierwszą grą).
- Testy: `minimap_view_tests.rs`, `testdata/minimap-view.json`, `main.minimapView.test.mjs` (5 testów), wpis `manual` w `testdata-gen.registry.json`.
- Zmiana w istniejącym kodzie testów: `test_to_main` (`runtime.rs`) i jedno domknięcie w `map_click.rs` pomijają nowe zdarzenie widoku kamery. Bez tego 20 istniejących testów z dokładną listą zdarzeń było czerwonych. Pozostałe zdarzenia są sprawdzane jak dotąd; widok kamery ma własny test.
- `lib.rs`, `capabilities`, `scene.rs`, renderer, silnik i `gra/` bez zmian.

## Kryteria końca

1. Tabela: `tabela-minimapa.md`. PRAWDA.
2. Klik: cel = `axialToWorld(q, r)` weba, `dist` bez zmian (asercja w teście Rust i JS; payload z prawdziwego `main.ts` jest tym samym, który dostaje pętla). PRAWDA.
3. Ramka zgodna z kamerą: każde zdarzenie porównane z prostokątem odtworzonym z macierzy projekcji i z `computeViewport` wyciętym z pinu weba; cztery oddalenia, oba rogi mapy, poza mapą, zmiana rozmiaru. PRAWDA.
4. Klawiatura, mysz i kółko aktualizują ramkę bez klikania w `main`. PRAWDA. Krawędź: w tej bazie okno 3D nie ma przesuwania krawędzią (patrz uwaga 1).
   - Kamera stoi 120 klatek: 0 zdarzeń.
   - Strzałka trzymana 60 klatek (kamera rusza się w 60): 33 zdarzenia.
   - Przeciąganie, 30 ruchów: 19 zdarzeń.
   - Sama zmiana DPI przy tych samych proporcjach i okno zminimalizowane: 0 zdarzeń.
5. Test przez prawdziwą pętlę (`parse_input`, `Gpu3dHandle::take`, `handle_cmd`, `tick_frame`, `send_to_main`) i prawdziwy `main.ts`; mutacje niżej. PRAWDA.

## TESTY (PO)

- `cargo test --features gpu3d --lib`: 394 passed, 0 failed, 13 ignored (test 314 s; polecenie real 9m23, user 16m27).
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0. `cargo fmt --all -- --check`: kod 0.
- node, wszystkie `*.test.mjs` w `src/` i `tools/`: 836 testów, 830 pass, 0 fail, 6 skipped (generatory wymagające three/Chromium). Po późniejszym ponownym zapisaniu JSON i zmianie etykiet nowy plik puszczony ponownie: 5/5.
- `node tools/bramki-przed-push.mjs --base 7fe290dc01`: szybkie bramki zielone (w tym typecheck, `npm run check`, harnessy i18n i ich mutacje, testdata-gen, newgame-rust-path). Długie i tylko-CI skrypt oznacza jako nieuruchomione; z długich puszczone osobno: testy node, clippy, `tests/bridge_contract.cjs` (PASS).
- `check-new-code-en --base 7fe290dc01`: 0 trafień. `git diff --check`: kod 0. `cargo-locked-check`: 0 naruszeń. `rust-lint-coverage`: kod bez braków (missing 0).
- `actionlint`: NIE_ZMIERZONO (brak programu w kontenerze; temat nie zmienia workflow).
- Natywne okno i Windows: NIE_ZMIERZONO.

Mutacje (kopia pliku, potem przywrócenie), wszystkie czerwone:

| Mutacja | Czerwieni |
|---|---|
| `tick_frame` nie wysyła widoku | test Rust (start: 0 zdarzeń) |
| widok wysyłany co klatkę | test Rust („the same view twice") |
| stałe `aspect` 1.4 | test Rust |
| brak obcięcia `q` na krawędzi mapy | test Rust |
| numer sesji zawsze 1 | test Rust |
| brak `listenMinimapView` w `main.ts` | 5 testów JS |
| `getMinimapData` bez `viewport` | test JS 3 |
| brak przerysowania po zdarzeniu | testy JS 1 i 4 |
| widok zapominany przy przebudowie paneli | testy JS 3 i 4 |
| ramka mimo niedziałającego okna 3D | test JS 5 |
| widok innej gry rysowany | test JS 4 |
| brak przerysowania po awarii okna 3D | test JS 5 |

Mutacje Rust puszczone przed dwiema późniejszymi zmianami uprzęży testu (zdarzenia brane prosto z `send_to_main` zamiast z `test_to_main`, numery gier w JSON jako 1 i 2); asercje się nie zmieniły.

## Próbne scalenia (HEAD po `f879fe6e12`)

- `origin/rust-port-wip/civ3-claude-20261220` (`7fe290dc01`), `claude-d2-esc-nakladki-fc` (`2bc8bf483e`), `claude-d2-pixelratio-fc` (`d41fbb2289`), `claude-wip/d2-blokada-okien` (`af95042986`): bez konfliktów.
- `claude-wip/d2-podpowiedzi` (`585f79329b`): konflikt tylko w `battlePanels/page.ts`. Ten temat tego pliku nie zmienia; ten sam konflikt jest przy scaleniu samej bazy `7fe290dc01` z tamtą gałęzią.
- Scalenie z `d2-blokada-okien` zbudowane i przetestowane w tymczasowym worktree (potem usunięty): `cargo test --features gpu3d --lib` 402 passed, 0 failed, 13 ignored; dodatkowy, niezatwierdzony test przesuwania krawędzią: kamera się rusza i wychodzi 9 widoków.
- Scalenia z pozostałymi gałęziami sprawdzone tylko tekstowo.

## Uwagi

1. Przesuwanie krawędzią (`render/camera.ts:251`, `main.ts:2219`) robi D2-78; ten temat go nie dodaje. Ramka liczy się ze stanu kamery, więc po scaleniu działa bez zmian (sprawdzone wyżej).
2. Widok 2D portu nie ma odpowiednika w web: ramka pokazuje tam ostatni widok kamery 3D (tę kamerę przesuwa klik). Przy awarii okna 3D ramka znika.
3. Klik w minimapę podczas bitwy w oknie 3D przesuwa kamerę świata za bitwą (w web nakładka bitwy zasłania minimapę). Stan sprzed tematu, poza zakresem.
4. Udział wody w kadrze (`main.ts:17431`) to temat 88.
5. Wzór weba nie uwzględnia pochylenia kamery (w głąb widać więcej, niż pokazuje ramka); port robi to samo co web.
6. Plik dispatchu zawiera pod tym samym ID także blok D2-78 (blokada okien) i dopisek D5. Wykonany został blok D2-14, zgodny z worktree, gałęzią i bazą; z bloku D2-78 wzięte tylko ogólne zasady środowiska.
7. Konflikt z D2-78 nie wystąpił tekstowo, ale oba tematy zmieniają `camera.rs` i `runtime.rs`: po integracji warto puścić pełne testy gpu3d.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
