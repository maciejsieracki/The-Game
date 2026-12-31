# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 — Operator, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: most udostępnia zapytanie `GetHexTooltip { q, r }` z danymi podpowiedzi heksa wg weba (pin 07d2fbd72): teren, złoże, ulepszenia, rzeka, las, plony, miasto. Mgła jak web (web nie filtruje podpowiedzi po widoczności), teksty jako klucze i18n. Dane dla D2-12; bez UI.

## ZMIANY/COMMIT

Commit rundy 4 na gałęzi `claude-wip/d3-podpowiedz`, baza `47c6d7830b` (SHA w polu `commit` odpowiedzi).

Allowlista (4 pliki kodu + raport):
- `rust-port/engine/src/domain/hex_tooltip_view.rs`: `GAPS` 8 → 9 (dodano `tileYieldRiverAndDeposit`), dokumentacja pola `tile_yield` (niepełne względem weba dla rzeki i złoża) i pola `gaps`.
- `rust-port/engine/tests/hex_tooltip_view.rs`: asercja, że `tileYieldRiverAndDeposit` jest w `gaps` (test `plain_hex_...`).
- `src-tauri/frontend-v2/src/controller/hexTooltip.ts`: `KNOWN_HEX_TOOLTIP_GAPS` +1 (zgodność z `GAPS`, w tej samej kolejności).
- `src-tauri/frontend-v2/src/controller/hexTooltip.test.mjs`: oczekiwana długość listy 8 → 9.
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/22-operator-r4.md` (ten raport).

Poza allowlistą: brak. `tile_yield_view.rs` NIETKNIĘTE (zgodnie z zarzutem 4). Brak zmian w `gra/`, `WERSJE.md`, `playbook.json`, `render_payload.rs`, `render_frame.rs`, `src-tauri/src/`, `tools/`. Nieśledzone cudze raporty `15-evaluator-r2.md`, `17-final-control-r2.md`, `19-evaluator-r3.md`, `21-final-control-r3.md` NIE są dodane do commita.

## Realizacja ustaleń Final Control (runda 3)

Zarzut 1 (etykieta mutacji, K3): mutacja `features.is_none()` → `Err` w `hex_tooltip_view` jest MUTACJĄ DANYCH, nie mgły. Funkcja `hex_tooltip_view` nie przyjmuje stanu mgły (wejście: stan silnika i heks), więc ta mutacja nie dotyczy mgły. Mgła jest pokryta przez most: `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state` i `get_hex_tooltip_answers_the_real_hex_through_the_bridge` (`bridge_contract.rs`), a mutacja mgły to `Err` gdy `!reveal_all_land` w `CivEngineAdapter::hex_tooltip` (pomiar FC r3: czerwone). Kod tych mutacji nie zmienił się w r4, więc pomiaru nie powtarzano.

Zarzut 2 (K3, ścieżka weba, tabela z liniami @ pin 07d2fbd72; zweryfikowano `git show`):

| krok | miejsce w webie | co robi / uwaga |
|---|---|---|
| dblclick na canvasie | `gra/src/main.ts:32721` (listener), `:32727` `pickHexAt`, `:32728-32731` `showHexContextPanel` | brak filtra widoczności |
| `pickHexAt` | `gra/src/main.ts:2175` → `pixelToHex` | |
| filtr `visible === false` | `gra/src/input/picker.ts:203` | filtruje trafienia meshy terenu/dekoru (THREE), NIE dane podpowiedzi |
| fallback `visibleHit` | `gra/src/input/picker.ts:226` | j.w. (wybór trafienia, nie mgła danych) |
| `pixelToHex` | `gra/src/input/picker.ts:175` | zwraca `{q, r}` |
| `showHexContextPanel` | `gra/src/main.ts:13688` | ustawia `hexDetailHex`, `refreshD1bHud`; bez filtra |
| `buildHexContextPanelMessage` | `gra/src/main.ts:6788`; `const hex = map.hexes[...]` w `:6790`; `if (!hex) return null` w `:6791` | jedyny warunek: istnienie heksu w mapie (nie widoczność) |
| `buildHexContextTooltipHtml` | definicja `gra/src/ui/hexContextTooltip.ts:536`; wywołanie z `main.ts:6803` | `:492` to początek interfejsu `HexContextTooltipInput`, NIE funkcja (poprawka odniesienia z dispatchu) |
| `hexContextTooltip.ts`: fog/widoczność | brak (`grep` po `fog`, `nieodkry`, `revealAll`, `explored`, `widoczn` nie daje filtra mgły; jedyne `hidden` to `hexHiddenDepositHint`) | |
| `gra/src/main.ts:15073` | etykieta „Nieodkryty heks” w `openSplitPanelForSelected` (`main.ts:15023`), czyli panel podziału armii (`showArmySplitPanel`, `main.ts:15083`) | NIE podpowiedź heksa; poza tym tematem |

Wniosek K3 (bez zmian): web nie filtruje podpowiedzi heksa po widoczności; DTO nie czyta stanu mgły. Cztery przypadki (widoczny, odkryty niewidoczny, nieodkryty, poza mapą) dają tę samą odpowiedź dla tego samego heksu, a poza mapą `engine_rejected`.

Zarzut 3 (K1, plony): `tile_yield` NIEPEŁNE względem weba dla rzeki i produkcji złoża. Web: wiersz rzeki i produkcja złoża w `gra/src/ui/hexContextTooltip.ts:264-279` (`fullTileYield`, `yieldParts`, `maRzeke`, `zloze`). Engine: `domain/tile_yield_view.rs:133-160` buduje `BuildHex` bez `river_present` i bez `zloze`, więc wiersz rzeki i produkcja złoża nie wchodzą do `tileYield`. Pola `river` i `deposit` w DTO są poprawne (z `map.features`). Naprawa:
- w `hex_tooltip_view.rs` dopisano nazwę gapu `tileYieldRiverAndDeposit` do `GAPS` (9 pozycji) i do dokumentacji pól `tile_yield` i `gaps`; wartości nie są zerowane, brakujące części po prostu nie wchodzą do obiektu;
- front: `KNOWN_HEX_TOOLTIP_GAPS` i jego test (9);
- test w `tests/hex_tooltip_view.rs` pilnuje, że gap jest zgłoszony;
- `tile_yield_view.rs` NIE zmieniono (poza allowlistą). Właściwa naprawa to osobny temat (ustawienie `river_present` i `zloze` w `tile_yield_view`); proponowany do założenia przez orkiestratora, patrz BLOKADY.

Zarzut 4 (nit, raport): brak zmian w `src-tauri/src/` i `tools/` jest zgodny z potrzebą. Most ma jeden punkt wejścia (`engine_command`), a bramka `bridge-contract-listy-komend` była zielona w pomiarze FC r3 (na `47c6d7830b`); runda 4 nie zmienia listy komend, więc bramki nie uruchamiano ponownie.

Zarzut 5 (nit): zarzuty 2 (testy kontraktu już w HEAD, `bridge_contract.rs:2367-2420`) i 6 (273/273 powtórzone przez FC na `47c6d7830b`) nie wymagały zmiany kodu; nie zmieniano ich.

## K1 — tabela pól (aktualizacja)

Pole, reguła weba, źródło w silniku, stan jak w r3, z jedną zmianą: `tileYield` = NIEPEŁNE (rzeka i produkcja złoża; gap `tileYieldRiverAndDeposit`). Pozostałe pola bez zmian: terrainLabelKey, hex, deposit (widoczne i ukryte przez epokę), forest, river, builtImprovementKeys (gałąź martwa, patrz BLOKADY), city (id, właściciel-id, nazwa, populacja). `gaps` (9): improvementUnlocks, possibleImprovements, workedMagazyn, lamaDeposit, irrigation, cityOwnerLabel, cityStateFlag, hiddenDepositEra, tileYieldRiverAndDeposit. Pola „brak” pominięte w DTO i wypisane w `gaps`, nie zerowane.

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/895838939024/scratchpad/wt-podp/.target` (zgodnie z dispatchem rundy 4), `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`. Katalog `.target` usunięty po bramkach.

- `cargo test --locked --test suite_g01 hex_tooltip_view::` (rust-port/engine): 6 passed, 0 failed, EXIT 0.
- `cargo test --locked --test bridge_contract` (rust-port/engine): 70 passed, 0 failed, EXIT 0. (W r3 raport podał 66; różnica wynika z innego stanu worktree, nie badano jej dalej.)
- `cargo test --locked hex_tooltip_view::` (wszystkie cele): EXIT 0.
- `cargo +1.100.1 fmt --check` (rust-port/engine): rc 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): EXIT 0.
- `node --test src/controller/hexTooltip.test.mjs` (src-tauri/frontend-v2): 5 pass, 0 fail.
- `node --test src/controller/*.test.mjs` (src-tauri/frontend-v2): 273 pass, 0 fail.
- `git diff --check`: czysto.

NIE uruchomiono w tej rundzie: pełnego `cargo test` silnika i src-tauri (pomiar FC r3: 5933 passed na `47c6d7830b`), `node tools/bramki-przed-push.mjs` (pełny), bramek tylko-CI (patrz BLOKADY). Zmiana r4 jest ograniczona do jednej stałej, jej dokumentacji i testów z tabelą gapów.

## BLOKADY

1. Bramki długie i tylko-CI nadal NIE URUCHOMIONO lokalnie: gpu3d-lokalnie, frontend-v2-testy-node (pełny), bridge-contract-cjs, engine-testy (pełny), client-testy, client-clippy, src-tauri-clippy, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Zestaw nie jest pełny zielony; do potwierdzenia w CI.
2. BACKLOG: wpis NIE zapisany. `dyspozycje/BACKLOG-PRZYSZLOSC.md` jest poza allowlistą tego tematu. Proponowany osobny temat: naprawa `tile_yield_view` (ustawienie `river_present` i `zloze` w `BuildHex`, `domain/tile_yield_view.rs:133-160`), po którym gap `tileYieldRiverAndDeposit` można usunąć z `GAPS`. Decyzja orkiestratora.
3. Uwaga z r3, pkt 2 (K2: „brak testu treści przez most”) jest NIEAKTUALNA: `bridge_contract.rs` ma testy treści odpowiedzi przez most (`get_hex_tooltip_answers_the_real_hex_through_the_bridge`, `get_hex_tooltip_reports_forest_river_and_deposit_through_the_bridge`, `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state`), zielone.
4. Martwa gałąź hodowli (r3, pkt 5): w pinie `builtImprovementKeys` (`hexContextTooltip.ts:248-250`) zwraca całe `improvementKeysForHex(hex)`, więc `implicitKeys` (`:543-544`) jest pusta. DTO nie ma osobnego pola i nie podaje zera.
5. Lokalizacja DTO: `engine/src/domain/hex_tooltip_view.rs` (nie `view-model`, bo nie jest na allowliście).
6. Zmiana względem dispatchu r3 (`CARGO_TARGET_DIR` poza worktree) nie dotyczy tej rundy: dispatch rundy 4 podaje `.target` w worktree, użyto go i usunięto po bramkach.

## RUNDY

4/10 (po tej rundzie zużyte: 4). Ostatni werdykt Final Control: runda 3, PASS-WITH-NOTES. Bez decyzji wymaganej od właściciela; decyzja o osobnym temacie `tile_yield_view` (BLOKADY pkt 2) należy do orkiestratora.

## NASTĘPNY KROK

Evaluator i Final Control rundy 4: przegląd zmienionych punktów (GAPS 9, dokumentacja `tile_yield` i `gaps`, test gapu, tabela K1/K3 w tym raporcie). Potem integracja przez orkiestratora. Gałąź NIE jest READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
