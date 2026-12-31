# FINAL CONTROL, runda 2 — R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BLOKADA-MAPY-POD-OKNAMI-20261230
GOAL: Otwarte okna zatrzymują w oknie 3D najazd, kursor i przesuwanie krawędzią dokładnie w tych stanach co w web, a po zamknięciu wszystko wraca.

## ZMIANY/COMMIT

- Stan końcowy: `400dd2a77b7a18fb2e238a1a3ac9cf9d6afabd18` (claude-wip/d2-blokada-okien). Baza z IZOLACJI: `0023b7f57fc450e8d93bbe953a53885e4e417437`; `git merge-base` daje tę samą bazę.
- Commity od bazy: `beefaf8580` (dispatch), `75dcd207de`, `af95042986`, `5f2288c7f4`, `400dd2a77b`.
- Zakres (11 plików, w całości w allowliście): `src-tauri/src/gpu3d/{camera.rs, runtime.rs, map_click.rs, mod.rs, map_block_tests.rs, testdata/gen-map-drag.cjs, testdata/map-drag.json}` oraz `runs/<ID>/`. Bez `scene.rs`, renderera, silnika, `lib.rs`, `.github/`, `gra/`.
- Dispatch nie zmienił się między `beefaf85` a stanem końcowym; nie ma w nim dopisków z dodatkowymi kryteriami.
- Final Control nie zmieniał kodu i nie commitował. Mutacje w osobnym worktree przez kopie plików; worktree i katalog `.target` usunięte.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. `tabela-blokady.md`: stan → web (plik:linia, co blokuje) → port przed i po → ZROBIONE / RÓŻNICA / BRAK OKNA W PORCIE | Plik przeczytany. Ma wszystkie stany z `isWorldMapUnitMode` (main.ts 6734-6748, sprawdzone `git show 07d2fbd72`), stawianie na mapie, okna spoza listy, zamykanie. Sprawdzone odnośniki: 2202, 2214, 2219, 44285, `cityUnitPick.ts`, `armyMergePanel.ts:52`, `armyMergePickPanel.ts:33`, `armySplitPanel.ts:47`, `cityAttackChoice.ts:37`, `preBattle.ts` (scrim i overlay `pointer-events:none`): zgodne. Okna „BRAK” rzeczywiście niezamontowane w `main.ts` frontend-v2 (importują je tylko moduły `port*`, których aplikacja nie ładuje). | spełnione |
| K2. Każde istniejące okno z listy blokuje to samo co web; nie więcej (kółko i klawisze jak web) | Kod: `edge_pan_active` = brak panelu miasta i wyboru „miasto czy jednostka”; `block_pointer_at` = stawianie (blokuje też edge-pan, jak `camera.ts:255`); pod panelem znika plakietka i podgląd trasy; kółko nie jest dodatkowo blokowane. Bitwa: `tick_camera` stoi; `siege_lead.rs` trzyma nakładkę bitwy do `Applied/Aborted`, więc także pod ekranem końca w `main`. Testy `map_block_tests` (7/7 zielone) mierzą kółko, klawisze, przeciąganie i edge-pan w każdym stanie. Kursor: okno 3D nigdy go nie zmienia (`map3d/index.html: cursor: default`). | spełnione |
| K3. Po zamknięciu ostatniego okna (kilka naraz, dowolna kolejność) blokada znika; nie zostaje po bitwie, wczytaniu ani nowej grze | `blockade_ends_with_the_last_window_in_any_order`, `a_battle_stops_edge_pan_and_ends_the_choice`, `a_loaded_or_new_game_is_not_blocked`: ok. Kod: `set_map_focus` dla nowej generacji zeruje `saved_focus`; `set_camera_gate` czyta stan na żywo w `handle_cmd` i `tick_frame`; `MouseMove` i `CursorLeft` przechodzą pod bitwą i wyborem (`world_input_allowed`), więc po zamknięciu nie zostaje stara pozycja kursora. | spełnione |
| K4a. Test przez prawdziwą pętlę okna 3D i drogę stanu z frontu | `map_block_tests.rs`: `parse_input` → `Gpu3dHandle` → `handle_cmd` / `tick_frame` / reload; odpowiedzi wyboru przez `FromMain::from_payload`; ładunki `city-panel.json` i `city-pick.json` sprawdzane testami node na prawdziwym `main` (zielone). | spełnione |
| K4b. Czerwienieje po cofnięciu | `cargo test --features gpu3d --lib map_block_tests` po mutacji: cała zmiana w `camera.rs` i `runtime.rs` cofnięta do bazy → 0/7; bez edge-panu → 0/7; bez panelu w unit mode → 5/2; bez wyboru → 5/2; bez trybu budowy → 6/1; bez bramki w `handle_cmd` → 6/1; bez bramki w `tick_frame` → 5/2; trasa pod panelem → 6/1; plakietka pod panelem → 6/1 (zielone/czerwone). | spełnione |
| K4c. Istniejące testy nie usunięte ani nie osłabione | `git diff 0023b7f57..400dd2a77`: w `map_click.rs` i `camera.rs` kursor odsunięty od strefy 32 px, asercje bez zmian; `gen-map-drag.cjs` dostał `edgePanActive` jak w web (wzorzec mocniejszy), a `map-drag.json` zgadza się bajt w bajt z generatorem (`testdata-gen.test.mjs`). Żaden test nie usunięty. | spełnione |
| K4d. Bramki zielone | Wyniki niżej, wszystkie uruchomione kończą się kodem 0. | spełnione |

Kryteria, których nie da się zmierzyć w tym kontenerze (nie należą do K1-K4): zachowanie natywnego okna i Windows — NIE_ZMIERZONO.

## TESTY (stan 400dd2a77, świeży worktree, Rust 1.100.1)

- `cargo test --features gpu3d --lib`: 400 passed, 0 failed, 13 ignored.
- `cargo clippy --features gpu3d --all-targets -- -D warnings`: rc=0. To samo bez cechy: rc=0.
- `cargo fmt --check`: rc=0. `git diff --check 0023b7f57..400dd2a77`: czysto.
- frontend-v2: `npm run typecheck`, `check`, `harness:i18n`, `typecheck:harness`: rc=0.
- `node --test` (jawna lista 88 plików): 831 testów, 825 pass, 0 fail, 6 skipped (pomiary na żądanie i generatory wymagające Chromium albo wejścia z cargo).
- `node tools/bramki-przed-push.mjs --base 0023b7f57…`: rc=0; zielone `git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie` (z `harness:i18n:mutate`), `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`; czerwonych i niesprawdzonych brak.
- `check-new-code-en.mjs --base 0023b7f57… --head HEAD`: 0 trafień.
- NIE URUCHOMIONO: `bridge-contract-cjs`, kroki tylko dla CI (Chromium/Playwright, Tauri, Windows, MSRV). `bridge_contract` nie jest wymagany, bo `lib.rs` bez zmian.

## Próbne scalenia (`git merge-tree`, tylko tekstowe)

| Gałąź | SHA | Wynik |
|---|---|---|
| `origin/rust-port-wip/claude-d2-pixelratio-fc` | d41fbb2289 | czyste |
| `origin/rust-port-wip/claude-d2-esc-nakladki-fc` | 2bc8bf483e | czyste |
| `claude-wip/d2-podpowiedzi` | 986e65b12b | konflikt w `gpu3d/mod.rs` (dwie nowe deklaracje modułów w tym samym miejscu; zostają obie: `mod map_block_tests` z `#[cfg(test)]` i `pub mod hint`) |
| `origin/rust-port-wip/civ3-claude-20261220` | 7a13ba2c2b | czyste |

Kompilacji i testów scalonych drzew nie sprawdzano; to należy do integracji.

## Uwagi (bez poprawki przed integracją)

1. Konflikt w `mod.rs` z podpowiedziami: do rozwiązania przy integracji tej z dwóch gałęzi, która wejdzie druga.
2. Edge-pan na wolnej mapie jest nowym widocznym zachowaniem w oknie 3D (w porcie nie istniał w żadnym stanie). Jest zgodny z web (`main.ts:2219`, strefa 32 px). W natywnym układzie dwóch okien zatrzymanie po wyjściu kursora opiera się na `pointerleave` i `blur` z WebView: NIE_ZMIERZONO, do sprawdzenia przy próbie natywnej.
3. Stawianie ulepszenia, cudu i miasta z panelu budowy sprawdza tylko ładunek złożony w teście, bo `main` nie woła jeszcze `setBuildMode` (D2-9). Osiągalny w grze stan stawiania (pierwsze miasto) jest sprawdzony na prawdziwym silniku.

## BLOKADY

Brak.

## RUNDY

2/10.

## NASTĘPNY KROK

Push na `rust-port-wip/claude-d2-blokada-okien-fc` i integracja przez orkiestratora. Final Control nie pushuje.

## DEPLOY/PUSH: NIE WYKONANO
