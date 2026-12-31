# R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 — Operator, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Most udostępnia zapytanie `GetHexTooltip { q, r }` z danymi podpowiedzi heksa wg weba (pin 07d2fbd72): teren, złoże, ulepszenia, rzeka, las, plony, miasto. Reguła mgły jak web (brak reguły w podpowiedzi), teksty jako klucze i18n. Dane dla D2-12; bez UI.
ZMIANY/COMMIT: commit tej rundy: SHA w polu `commit` odpowiedzi (gałąź `claude-wip/d3-podpowiedz`, baza commit 3b208e19a2). Zmiany rundy 3 są w allowliście: `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231/14-operator-r2.md` (dopisek warunku bramki, pkt 2 Final Control) i `18-operator-r3.md` (ten raport). Kod nie został zmieniony w tej rundzie: poprawki zarzutów 1 i 3 są już w `3b208e19a2` (weryfikacja poniżej). Nie dodawano `15-evaluator-r2.md` ani `17-final-control-r2.md`: to cudze raporty, pozostają nieśledzone. `gra/` nietknięte. `WERSJE.md` nietknięte.
TESTY:
Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/895838939024/scratchpad/kontrola/target-podp` (poza worktree, zamiast ścieżki z dispatchu `wt-podp/.target`: bramka liczy pliki w worktree jako zmiany, co potwierdziła runda 2, pkt 8). `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`. Katalog target usunięty po bramkach. `src-tauri/frontend-v2/node_modules` zainstalowane (`npm ci`, ignorowane przez git).

Zarzut 1 (polskie komunikaty w hexTooltip.ts): `grep` po polskich literałach w `hexTooltip.ts` daje tylko strzałkę „→” w komentarzu. Bramka `i18n-kod-en`: ZIELONA (0.4 s).

Zarzut 2 (warunek wyniku bramki): `node tools/bramki-przed-push.mjs --base 89691554c8` na `3b208e19a2`, z `node_modules`: **kod 0**. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Log: `/tmp/claude-0/s/895838939024/scratchpad/bramki-r3.txt`. Warunek: kod 0 obowiązuje tylko z zainstalowanym `node_modules`. Bez niego skrypt daje kod 2 (NIEPELNY), nie 1 — pomiar Final Control z rundy 2, nie powtarzany tutaj. Bramki długie i tylko-CI NIE URUCHOMIONO (lista niżej).

Pomiary rundy 3 (wszystkie na `3b208e19a2`):
- `cargo test --locked -p civ-engine --test suite_g01 hex_tooltip`: 6 passed, 0 failed.
- `cargo test --locked -p civ-engine --test bridge_contract`: 66 passed, 0 failed.
- `cargo test --locked -p civ-engine --lib`: 270 passed, 0 failed.
- `cargo test --locked --lib` w `src-tauri`: 85 passed, 0 failed.
- `cargo +1.100.1 fmt --check` w `rust-port/engine` i `src-tauri`: exit 0 (oba).
- `cargo +1.100.1 clippy --locked -p civ-engine --all-targets -- -D warnings`: Finished, exit 0.
- Mutacja mgły (w kopii pliku `hex_tooltip_view.rs`, wstawiono `if features.is_none() { return Err(UnknownHex) }`), `suite_g01 hex_tooltip`: 4 testy CZERWONE: `forest_river_and_improvement_come_from_the_hex_data`, `hex_without_features_gets_full_data`, `dto_serializes_with_camel_case_keys_and_no_polish_text`, `plain_hex_is_answered_with_its_terrain_key_and_the_tile_yield`. Zielone pozostały `deposit_line_carries_the_resource_key` i `off_map_hex_is_rejected`. Plik cofnięty z kopii, `cmp` zgodny, brak znacznika mutacji (`grep -c` = 0).
- Mutacja plonów (`+1 food`): 1 test czerwony wg pomiaru Final Control z rundy 2 (`plain_hex_is_answered_with_its_terrain_key_and_the_tile_yield`). Nie powtarzano w rundzie 3.
- Nazwy testów z raportu 14 (`hex_without_any_feature_is_not_hidden`, `deposit_line_is_never_withheld_by_the_tooltip`) nie istnieją; poprawne nazwy to powyższe (zarzut 3). Lista w 14 pozostaje historyczna, z dopiskiem.
- Frontend (rundy 2 i 3): `tsc --noEmit` exit 0; `node --test src/controller/*.test.mjs`: 273 pass (Final Control, runda 2); bramka `frontend-v2-szybkie` zielona w rundzie 3.

NIE URUCHOMIONO lokalnie (bramka: długie lub tylko CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy (osobno, patrz wyżej), engine-testy (pełny), client-testy, client-clippy, src-tauri-clippy, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Zestaw nie jest pełny zielony. Zarzut 7 (Final Control) pozostaje otwarty do CI.

Zarzut 3 (nazwy i komentarze testów mgły): `rust-port/engine/tests/hex_tooltip_view.rs` ma nagłówek modułu, który wprost mówi, że cztery przypadki mgły nie są rozdzielone testami, a pokrycie jest pośrednie (patrz K3). Nazwy: `hex_without_features_gets_full_data`, `deposit_line_carries_the_resource_key` (commit `3b208e19a2`). Komentarze po angielsku.

BLOKADY:
1. Zarzut 4 (Final Control: przeniesienie `p4_1i5a_move_shot` z g01 do g02, `p6_5b_manpower`, `p6_wire_war_stores` do g12): ODDALONY. To skutek generatora `tests/suites/generate.py` przy nowym pliku (13 plików `suites/`, tylko przypisanie modułów, treść testów bez zmian). Powtarzalności generatora nie mierzono (`generate.py` ani `test_generate.py` nie były uruchamiane w tej rundzie). Pełny `suite_g02` nie był uruchamiany lokalnie. Decyzja Final Control: zaakceptować albo cofnąć przypisanie.
2. K2 (uwaga Final Control, nie kryterium naprawy): test kontraktu sprawdza kształt i round-trip `GetHexTooltip`, ale NIE ma testu treści odpowiedzi przez most. Nie dodano w tej rundzie (zakres: zarzuty rundy 3 i kroki dispatchu). Propozycja na osobną rundę: test wywołania przez most z porównaniem pól `hexTooltip`.
3. K3 (uwaga Final Control): patrz sekcja K3 niżej. Cztery przypadki nie są rozdzielone testami.
4. Uwaga z rundy 2, pkt 4 (poza allowlistą, NIE zmieniano): `domain/tile_yield_view.rs`, funkcja `tile_yield_view`, nie ustawia `river_present` ani `zloze` w `BuildHex`. `GetTileYield` nie daje wiersza „Rzeka” ani produkcji złoża, które web daje (`hexContextTooltip.ts:264-279`). Podpowiedź bierze rzekę i złoże wprost z `map.features` (poprawnie), ale pole `tileYield` ma ten sam błąd. Błąd istniał przed tematem. Propozycja: osobny temat.
5. Martwa gałąź hodowli (rundy 2, pkt 3): w pinie `builtImprovementKeys` (`hexContextTooltip.ts:248-250`) zwraca CAŁE `improvementKeysForHex(hex)`, więc `implicitKeys` (`:543-544`) jest pusta. Potwierdzono odczytem pinu. DTO tej gałęzi nie ma i nie udaje zera.
6. Lokalizacja DTO: `engine/src/domain/hex_tooltip_view.rs` (nie `view-model`, bo `view-model/` nie jest na allowliście).
7. Zmiana względem dispatchu: `CARGO_TARGET_DIR` poza worktree (uzasadnienie w TESTY).

K1 — tabela pól (pole → reguła weba → źródło w silniku → jest/brak). Linie weba sprawdzone w pinie `07d2fbd72` (`git show`): `main.ts:6788-6792` (`buildHexContextPanelMessage`, `map.hexes[keyOf(q,r)]`, `if (!hex) return null`), `main.ts:32727-32731` (dblclick: `pickHexAt` → `showHexContextPanel`), `hexContextTooltip.ts:248-250, 331-333, 363-364, 541-544`.

| Pole podpowiedzi | Reguła weba (linia @ 07d2fbd72) | Źródło w silniku | Stan |
|---|---|---|---|
| Nazwa terenu (`terrainLabelKey`) | `TEREN_LABEL`, `hexContextTooltip.ts:541` | `terrain` heksu → klucz `hctp-*` | JEST |
| Nagłówek heksu (`hex`) | `main.ts:6788-6792` | `q, r` z zapytania | JEST |
| Złoże widoczne i ukryte przez epokę (`deposit`, `visible`) | linie `:331-357` | `map.features.hexes[].deposit`, epoka gracza | JEST |
| Las (`forest`) | `:363` | `map.features` | JEST |
| Rzeka (`river`) | `:364` | `map.features.hexes[].river` | JEST |
| Ulepszenia postawione (`builtImprovementKeys`) | `:248-250` | klucze ulepszeń heksu | JEST (patrz pkt 5: gałąź martwa) |
| Plony (`tileYield`, `parts`, `total`, `production`) | `hexContextTooltip.ts:264-279` | `tile_yield_view` (ta sama funkcja co GetTileYield) | JEST, ale z błędem rzeki i złoża w `tile_yield_view` (pkt 4) |
| Miasto (id, właściciel, nazwa, ludność) | blok miasta w buildzie | dane miast silnika | JEST (`ownerId`, `city`) |
| Odblokowania ulepszeń (`improvementUnlocks`) | napisy PL, brak klucza | brak funkcji | BRAK → `gaps` (nie zero) |
| Możliwe ulepszenia (`possibleImprovements`) | lista „Możliwe ulepszenia” | brak jednej funkcji | BRAK → `gaps` |
| Wiersze „przy pracy” (`workedMagazyn`) | `hexWorkedForMagazyn` | brak | BRAK → `gaps` |
| Złoże Lamy (`lamaDeposit`) | `isLamaDepositVisibleForCiv` (`:349`, bramka typu cywilizacji, nie mgła) | brak odpowiednika | BRAK → `gaps` |
| Nawadnianie (`irrigation`) | `hexHasRiverAccess` | `is_hex_near_river` prywatna | BRAK → `gaps` |
| Etykieta właściciela (`cityOwnerLabel`) | `ownerDiploLabel` (tekst dyplomacji) | brak | BRAK → `gaps` |
| Flaga miasta-państwa (`cityStateFlag`) | `startCityState` | brak | BRAK → `gaps` |
| Nazwa epoki ukrytego złoża (`hiddenDepositEra`) | `hexHiddenDepositHint` (tylko PL) | brak klucza | BRAK → `gaps` |
| Moc pola, „Plony: 0 — nieużyteczne”, podatek | poza zakresem (`GetFieldPower`, pochodna `total`, stała) | — | POZA ZAKRESEM |

K1 zgodnie z dispatchem: pola „brak” pominięte w DTO i wypisane w `gaps`.

K3 — mgła/mapa: web nie filtruje podpowiedzi heksa po widoczności. Dowód: `buildHexContextPanelMessage` czyta `map.hexes[keyOf(q,r)]` bez sprawdzenia widoczności, jedyny warunek to `if (!hex) return null` (`main.ts:6790`). Dblclick (`main.ts:32727-32731`) bez filtra. Grep `hexContextTooltip.ts` po fog/visible/explored nie daje filtra mgły (jedyne `visible` to bramka Lamy po typie cywilizacji, `:349`). DTO nie czyta sesji mgły. Cztery przypadki: widoczny, odkryty-niewidoczny, nieodkryty dają te same dane (funkcja nie ma wejścia mgły); poza mapą = `engine_rejected` (`off_map_hex_is_rejected`, zielony). Pokrycie: NIE ma osobnych testów dla widoczny / odkryty / nieodkryty. Pokrycie pośrednie: `hex_without_features_gets_full_data` (heks bez wpisów, jak nieodkryty w stanie) i mutacja mgły (4 czerwone testy, pkt powyżej). Mutacja plonów: 1 czerwony test. Zgodnie z K3 z rundy 2 mutacje czerwienią testy.

K2: most. `bridge.rs`: wariant `EngineCommand::GetHexTooltip`, pole `hexTooltip` w odpowiedzi, adapter realny (`hex_tooltip_for_hex`), mock i trait. `bridge_contract.rs`: 66 pass, lista 35 wariantów, `every_command` serializuje i round-tripuje. `bridgeTypes.typetest.ts` ma `get_hex_tooltip`. Brak testu treści przez most (uwaga 2).

K4 (stan): cargo testy tematu, lib silnika, src-tauri: zielone. fmt --check i clippy -D warnings: zielone. Testy frontu kontraktu: zielone. `node tools/bramki-przed-push.mjs --base 89691554c8`: kod 0 z `node_modules`. `git diff --check`: czysto (bramka i `git diff --check 89691554c8 HEAD`).

NASTĘPNY KROK: Evaluator i Final Control: przegląd tej rundy (zarzuty 1-3 naprawione; zarzut 4 oddalony z uzasadnieniem; uwagi K2, K3, pkt 4 i 5 otwarte do decyzji). Integracja wyłącznie przez orkiestratora po Final Control. Bramki tylko-CI do potwierdzenia w CI.
RUNDY: 3/10 (po tej rundzie: 3 zużyte; ostatni werdykt Final Control rundy 2: PASS-WITH-NOTES; bez decyzji wymaganej przez właściciela, poza decyzją o zarzucie 4 i uwagach w „BLOKADY”).
DEPLOY/PUSH: NIE WYKONANO
