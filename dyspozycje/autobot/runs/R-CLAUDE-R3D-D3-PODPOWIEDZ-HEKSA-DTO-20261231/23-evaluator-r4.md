# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 — Evaluator, runda 4

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: most udostępnia zapytanie `GetHexTooltip { q, r }` z danymi podpowiedzi heksa wg weba (pin 07d2fbd72): teren, złoże, ulepszenia, rzeka, las, plony, miasto; mgła jak web; teksty jako klucze i18n; dane dla D2-12; bez UI.
ZMIANY/COMMIT: oceniany commit e4bf655b5417181ebf662bb5621f99b0ce8cceec (gałąź claude-wip/d3-podpowiedz), baza z dispatchu 89691554c8. Zakres diffu 89691554c8..e4bf655b54: 31 plików, w allowliście (bridge.rs, domain/hex_tooltip_view.rs + mod.rs, tests/bridge_contract.rs, tests/hex_tooltip_view.rs, tests/suites/*.rs i README generowane generate.py, controller/bridgeTypes*.ts, commands.ts, hexTooltip.ts + test, raporty run). Brak zmian w gra/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs. Evaluator nie commitował ani nie zmieniał kodu; worktree tymczasowy usunięty.

## Ustalenia (FAIL)

1. `rust-port/engine/src/domain/hex_tooltip_view.rs:180` — `tileYield` jest niepełny względem weba dla heksu z rzeką lub złożem. Potwierdzone: `tile_yield_view.rs:133` buduje `BuildHex::new` bez `river_present` i bez `zloze`, a web `fullTileYield` (`gra/src/ui/hexContextTooltip.ts`, `maRzeke` i `zloze`) i `yieldParts` (rząd rzeki, produkcja złoża) je uwzględniają. Operator (22-operator-r4) zamienił to w gap `tileYieldRiverAndDeposit`, ale cel tematu wymaga plonów, a stan silnika niesie rzekę i złoże (`features.river`, `features.deposit`). Sam moduł już je zna: `hex_tooltip_view.rs:194-195` ustawia `build_hex.zloze` i `build_hex.river_present`, lecz `tile_yield` (linia 180) liczy z osobnego, uboższego `BuildHex`. Oczekiwana poprawka (w allowliście, bez zmiany `tile_yield_view.rs`): policzyć `total` i `parts` plonów z `build_hex` tego modułu (te same funkcje `hex_tile_yield` / `tile_yield_full` i ten sam era co w `tile_yield_view`), usunąć `tileYieldRiverAndDeposit` z `GAPS` (linia 229, 9 → 8), z dokumentacji pola `tile_yield` i `gaps`, z testu `tests/hex_tooltip_view.rs` (asercja w `plain_hex_...`, ok. linia 102), z `KNOWN_HEX_TOOLTIP_GAPS` w `hexTooltip.ts` i z testu `hexTooltip.test.mjs` (9 → 8). Dodać test: heks z rzeką i heks ze złożem mają plony z wierszem rzeki i produkcją złoża wg web (wartości z linii `hexContextTooltip.ts:264-279`). Jeśli operator uważa, że wymaga to zmiany `tile_yield_view.rs`, to jest decyzja do poszerzenia allowlisty przez orkiestratora, nie cicha luka.
2. (nit) `rust-port/engine/src/domain/hex_tooltip_view.rs:1-30` — DTO leży w engine/domain, a wzorzec `GetCityPanel` / `GetDiploList` trzyma DTO w `rust-port/view-model/src/*.rs`. Dispatch dopuszcza domain dla logiki, więc to tylko uwaga spójności dla D2-12 (operator już ją zapisał w BLOKADACH pkt 5).

## Sprawdzone bez zastrzeżeń

- Mgła: web nie filtruje podpowiedzi. Ścieżka `dblclick` (`gra/src/main.ts:32727-32731`) → `pickHexAt` (`main.ts:2175`) → `showHexContextPanel` (`main.ts:13688`, bez filtra) → `buildHexContextPanelMessage` (`main.ts:6788-6803`, jedyny warunek `if (!hex) return null`) → `buildHexContextTooltipHtml` (`hexContextTooltip.ts`, brak logiki mgły). `picker.ts:203` pomija tylko meshe dekoracji ukryte LOD/mgłą i ma fallback na przecięcie z płaszczyzną (`picker.ts:226`), więc nieodkryty heks nadal dostaje odpowiedź. DTO nie czyta stanu mgły. Zgodne z operatorem.
- Mutacje ponownie zmierzone przez Evaluatora na świeżym worktree, po cofnięciu czysto:
  - plony: `tile_yield.total.food += 1.0` w `hex_tooltip_view.rs:181` → `suite_g01 hex_tooltip_view::` 1 failed (`plain_hex_...`, linia 81): CZERWONO.
  - mgła: `Err` gdy `!reveal_all_land` w `CivEngineAdapter::hex_tooltip` (`bridge.rs:2343`) → `bridge_contract hex_tooltip`: 3 failed (w tym `hex_tooltip_through_the_bridge_is_the_same_in_each_fog_state`): CZERWONO.
- Allowlista: `src-tauri/src/` i `tools/` nietknięte. Potwierdzone, że most ma jeden punkt wejścia i gate `bridge-contract-listy-komend` jest zielony bez nowego handlera.
- Suity: `python3 -I rust-port/engine/tests/suites/generate.py --check` → OK (zgodne).

## TESTY

Środowisko: świeży worktree `--detach e4bf655b54` w `/tmp/claude-0/s/895838939024/scratchpad/kontrola/eval-WIEDZ-HEKSA-DTO-20261231-r4` (usunięty), `CARGO_TARGET_DIR=/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-eval-r4` (usunięty po bramkach), `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `npm ci` w `src-tauri/frontend-v2`.

- `git diff --check 89691554c8 e4bf655b54`: czysto.
- `node tools/bramki-przed-push.mjs --base 89691554c8` (szybkie): ZIELONE: git-diff-check, i18n-kod-en, bridge-contract-engine (289.9 s), bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. CZERWONE: 0. NIE SPRAWDZONO: 0. Długie i tylko-CI (gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy, workflowy CI) NIE URUCHOMIONO, zgodnie z trybem skryptu. Kod wyjścia skryptu nie został zapisany w logu, więc nie podaję go jako 0.
- `cargo +1.100.1 fmt --all -- --check` (rust-port/engine): kod 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): kod 0.
- `cargo test --locked --test suite_g01 hex_tooltip_view::`: 6 passed, 0 failed.
- `cargo test --locked --lib` (rust-port/engine): 270 passed, 0 failed.
- `cargo test --locked --lib` (src-tauri): 85 passed, 0 failed.
- `node --test src/controller/hexTooltip.test.mjs`: 5 pass, 0 fail. `node --test src/controller/*.test.mjs`: 273 pass, 0 fail.
- Niewykonane: pełny `cargo test` wszystkich celów silnika (engine-testy), client, gpu3d, pełny harness frontu (Chromium). Wyniki ponad to są z bramek CI lub z pomiaru operatora.

## BLOKADY

Brak blokad technicznych. Ustalenie 1 wymaga poprawki w zakresie tematu (plony), nie decyzji właściciela, chyba że orkiestrator zdecyduje o poszerzeniu allowlisty do `tile_yield_view.rs`.

## RUNDY

4/10. Werdykt tej rundy: FAIL (ustalenie 1). Ostatni werdykt Final Control: runda 3, PASS-WITH-NOTES.

## NASTĘPNY KROK

Operator rundy 5: naprawić ustalenie 1 (plony z rzeką i złożem w `hex_tooltip_view.rs`, usunąć gap z 9 pozycji z listy w 4 miejscach, dodać test plonów wg web). Potem Evaluator i Final Control z tym samym ID. Gałąź NIE jest READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
