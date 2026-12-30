# Raport Operatora, runda 1 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230 (D2-78)
GOAL: otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią w tych stanach co web (pin `07d2fbd72`), a po zamknięciu wszystko wraca.

## Najważniejsze ustalenie (stan PRZED)

- **Edge-panu w oknie 3D nie było w żadnym stanie** (`CameraRig::tick` z `NoGate`). Założenie z wyzwalacza, że mapa przesuwa się krawędzią pod oknami, nie potwierdziło się. Web przesuwa mapę krawędzią zawsze na wolnej mapie (`main.ts:2219`, `camera.ts:251-276`; decyzja C-EDGEPAN-Q1=B), więc włączyłem edge-pan i od razu zabramkowałem go jak web. **To nowe, widoczne dla gracza zachowanie.** Kontroler w `rust-port/renderer` miał już tę logikę; zmiana jest tylko w `gpu3d`.
- Kursor: okno 3D go nie zmienia (tryby kursora to D2-11), więc nie ma czego blokować.
- Najazd: pod panelem miasta plakietka i podgląd trasy reagowały na kursor (naprawione). Pod bitwą i wyborem „miasto czy jednostka” plakietka już była wygaszana.
- Przeciąganie: tryb budowy z `mapUi` go nie blokował (naprawione).

Pełna tabela stanów: `tabela-blokady.md`.

## ZMIANY/COMMIT

Commit kodu: `75dcd207de62ea875351b06f7a645ef0931a1389` (baza `0023b7f57f`, na dispatchu `beefaf8580`).

| Plik (`src-tauri/src/gpu3d/`) | Zmiana |
|---|---|
| `camera.rs` | `MapGate`: `edge_pan_active` = tryb jednostek (brak panelu miasta i wyboru), `placing` = pierwsze miasto albo tryb budowy; `tick` używa bramki zamiast `NoGate`; `set_gate` |
| `runtime.rs` | `set_camera_gate` w `handle_cmd` i `tick_frame`; pod panelem miasta brak plakietki i podglądu trasy |
| `map_block_tests.rs` (nowy), `mod.rs` | 7 testów przez pętlę okna |
| `map_click.rs`, test w `camera.rs` | kursor w trzech testach wyprowadzony ze strefy 32 px (opis w tabeli) |
| `testdata/gen-map-drag.cjs`, `map-drag.json` | kamera webu we wzorcu dostała `edgePanActive`; 1 krok na skalę się zmienił i zgadza się z portem |

Frontend, `lib.rs`, `capabilities`, `scene.rs`, renderer i `gra/` bez zmian. `main` nie musiał nic nowego wysyłać: panel miasta okno zna z `saveFocus`/`restoreFocus`, wybór z bramki `CityPickGate`, bitwę ze stanu silnika, budowę z `mapUi`.

## Kryteria końca

| # | Kryterium | Wynik |
|---|---|---|
| 1 | Tabela blokady | PRAWDA |
| 2 | Okna z listy blokują to samo co web, nie więcej | PRAWDA dla trzech stanów istniejących w porcie (panel miasta, bitwa z ekranem końca, wybór) i dla stawiania na mapie. Kursor: nie dotyczy (D2-11). Obszar „nad panelem” jest w innym oknie |
| 3 | Po zamknięciu ostatniego okna blokada znika; wczytanie i nowa gra | PRAWDA (testy kolejności i nowej sesji) |
| 4 | Test przez prawdziwą pętlę i drogę stanu z frontu, czerwieni po cofnięciu | PRAWDA z dwoma zastrzeżeniami niżej |

Droga stanu w testach: `parse_input` → `Gpu3dHandle` → `handle_cmd` → `tick_frame` → reload. Ładunki panelu (`city-panel.json`) i odpowiedzi wyboru (`city-pick.json`) są tymi, które testy node sprawdzają na prawdziwym `main.ts` (także zamknięcie przy wczytaniu). Zastrzeżenia: bitwę w teście otwiera pomocnik `test_open_battle`, nie pełny szturm silnika; ładunku `mapUi` z trybem budowy `main` dziś nie wysyła (nie ma panelu budowy).

## TESTY

| Bramka | PRZED (baza) | PO |
|---|---|---|
| `cargo test --locked --features gpu3d --lib` | 393 zielone, 13 pominiętych | 400 zielonych, 0 czerwonych, 13 pominiętych |
| `cargo clippy --locked --all-targets -- -D warnings` | nie mierzone | 0 |
| to samo z `--features gpu3d` | nie mierzone | 0 |
| `cargo fmt --check`, `git diff --check` | — | 0 |
| `node --test` (88 plików `src` i `tools`) | 831: 825 zielonych, 0 czerwonych, 6 pominiętych | tak samo |
| `npm run typecheck`, `npm run check` | 0 | 0 |
| `check-new-code-en --base 0023b7f57` | — | 0 trafień |
| `bramki-przed-push --base 0023b7f57` | — | 6 szybkich zielonych (w tym `harness:i18n`, mutacje i18n, `typecheck:harness`), 0 czerwonych |

Nie uruchomione: długie i tylko-CI bramki z `bramki-przed-push` (kontrakt mostu JS, MSRV, Windows, Chromium). Testy node i clippy z tej grupy uruchomiłem osobno. `bridge_contract` niewymagany (`lib.rs` bez zmian).

Toolchain 1.100.1, cargo pod `flock` z limitem wewnątrz blokady. Katalog `.target` usunięty po pomiarze PRZED i po bramkach końcowych (nie po każdym pośrednim przebiegu).

### Mutacje (kopia pliku, `cargo test … map_block`)

| Mutacja | Czerwone testy |
|---|---|
| m1: `tick` z `NoGate` (cofnięcie edge-panu) | 7 z 7 |
| m2: bez bramki w `tick_frame` | przy pierwszej wersji testów PRZESZŁA; po dodaniu dwóch asercji „bez nowego wejścia” 2 |
| m3: bez bramki w `handle_cmd` | 1 |
| m4: plakietka pod panelem | 1 |
| m5: podgląd trasy pod panelem | 1 |
| m6: edge-pan pod panelem | 2 |
| m7: edge-pan pod wyborem | 2 |
| m8: tryb budowy nie blokuje | 1 |

Po każdej mutacji plik przywrócony.

## Próbne scalenia (`git merge-tree`, bez zapisu)

| Z | Wynik |
|---|---|
| `origin/rust-port-wip/claude-d2-pixelratio-fc` (D2-92) | czyste |
| `origin/rust-port-wip/claude-d2-esc-nakladki-fc` (D2-91) | czyste |
| `claude-wip/d2-podpowiedzi` `585f79329b` (D2-70) | konflikt w `gpu3d/mod.rs`: obie strony dodają moduł w tym samym miejscu, zostawić oba (`mod map_block_tests;` z `#[cfg(test)]` i `pub mod hint;`). Konflikt w `battlePanels/page.ts` jest też przy scaleniu samej bazy, czyli nie z tego tematu |
| `origin/rust-port-wip/civ3-claude-20261220` `7fe290dc01`, `d2-minimapa-kamera`, `d2-gen-ekran` | czyste |

Testów na scalonym drzewie nie uruchamiałem. Przy scaleniu z D2-70 warto puścić cały `cargo test --features gpu3d --lib`: nowe testy tamtego tematu mogą trzymać kursor w strefie 32 px, która teraz przesuwa mapę.

## Uwagi

1. Natywne okno i Windows: NIE_ZMIERZONO (w tym zdarzenie wyjścia kursora z okna 3D, od którego zależy zatrzymanie edge-panu, i okno nieprzełączone na pełny ekran, gdzie pas 32 px leży tuż pod paskiem tytułu).
2. Panel miasta blokuje mapę od chwili, gdy `main` odczytał dane i wysłał `saveFocus`. W web panel otwiera się od razu; tu przez czas odczytu najazd i edge-pan jeszcze działają.
3. Gdy `main` przejmie fokus (wybór, panel), okno 3D zapomina kursor (jak `blur` w web). Po powrocie edge-pan rusza od pierwszego ruchu myszy; w web pod nakładką ruszyłby od razu.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
