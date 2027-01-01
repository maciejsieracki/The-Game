STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 4/5, Obrona
GOAL: Odpowiedzieć na zarzuty 1-7 Evaluatora r4 (23-evaluator-r4.md) i poprawić kod według ustaleń, na tym samym ID i gałęzi claude-wip/d6-marsz-bitwa; zmierzyć bramki na nowym commicie.

ZMIANY/COMMIT:
- Commit kodu: de5e061fc40fe9021e20ad7f0fc2b7db2d6eebd4 (baza 241e5418576be1f638b2cd4cbda71d22d9aaf97d). Pliki (allowlista tematu): rust-port/engine/src/domain/field_battle.rs, rust-port/engine/src/domain/playable.rs, rust-port/engine/src/domain/playable_movement.rs, rust-port/engine/tests/p6_marsz_bitwa.rs, src-tauri/frontend-v2/src/controller/bridgeTypes.ts (tylko komentarz).
- Commit raportu: ten plik, 24-obrona-r4.md (osobny commit po kodzie; SHA końcowego commita w polu commit).
- Nie commitowane (nie moje, poza zakresem): 18-logi/, 21-final-control-r3.md, 23-evaluator-r4.md.
- Nie zmieniano: gra/, WERSJE.md, render, mapgen, gpu3d, pliki danych, tests/bridge_contract.cjs, src-tauri/src. Nie wykonano push, merge, PR ani deployu.
- Worktree tematu zachowany; katalog cargo .target usunięty po bramkach. Dzienniki testów w /tmp/claude-0/s/681008379446/scratchpad/d6-r4-logs/ (poza repo, nie commitowane).

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — K5: produkcja i ulepszenia przy oknie przed bitwą.
   Poprawka: `self.ensure_no_field_battle()?;` dodane do sześciu metod w rust-port/engine/src/domain/playable.rs: enqueue_city_production (2569), remove_city_production (2585), promote_city_production (2596), set_city_production_paused (2608), build_improvement (3688), undo_improvement (3699). Test: rust-port/engine/tests/p6_marsz_bitwa.rs:371 `k5_production_and_improvements_are_refused_while_window_is_open` (zielony, suite_g08 p6_marsz_bitwa: 28 passed). Decyzja opisana w nagłówku rust-port/engine/src/domain/field_battle.rs, punkt 14 (linie 84-99 nagłówka), z liniami webu.
   Zastrzeżenie do wiedzy właściciela (fakt, nie pytanie): w webie okno jest nakładką modalną (`showPreBattle`, gra/src/ui/preBattle.ts:204-268, pushOverlay('pre-battle')), ale scrim `.pb-map-scrim` i `.pb-overlay` mają `pointer-events:none` (preBattle.ts:433-439), a w gra/src/main.ts nie ma logicznej blokady kolejki miasta ani applyBuildRequest (main.ts:16637). Port przyjmuje konwencję modalną, tak jak w siedmiu komendach już zablokowanych w punkcie 14. K8 wymienia tę decyzję.

2. PRZYJMUJĘ — nazwy w nowym kodzie.
   - Import: `use crate::domain::playable_movement::ruch_jednostka_of as unit_move_of;` (field_battle.rs:117); wywołania: 294, 304, 653 używają `unit_move_of`.
   - `pre_battle_szanse_atk_pct` -> `pre_battle_win_atk_pct` (pole field_battle.rs:150, funkcja 349, konstruktor 247); zachowany klucz wire: `#[serde(rename = "preBattleSzanseAtkPct")]` (field_battle.rs:149). bridgeTypes.ts (`preBattleSzanseAtkPct`) bez zmian; typetest zielony.
   - `szanse` -> `win_chance` (field_battle.rs:235); `lead_rola` -> `lead_role` (355, 421). Pole `rola_linia` z danych nietknięte.
   - Testy: tests/p6_marsz_bitwa.rs zaktualizowane do nowej nazwy pola (sed na jednym pliku).
   - Pozostaje (istniejące identyfikatory, nie nowe): nazwa funkcji `ruch_jednostka_of` w ścieżce importu (field_battle.rs:117), bo jest to istniejąca funkcja używana w ok. 10 plikach poza tym tematem; jej zmiana wykraczałaby poza pozycję. `pathfinding::ruch_jednostek` (moduł) też istniejący. Checker check-new-code-en.mjs na commicie: 0 blokujących; poza identyfikatorem tematu w komentarzach (R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224, uznany w FC r3) zostaje jedno ostrzeżenie: field_battle.rs:117 (ścieżka importu).

3. PRZYJMUJĘ — ciche wartości domyślne.
   - combat_anchor (field_battle.rs:306-313): brak rekordu jednostki w stosie -> `PlayableError::FieldBattleUnsupported("no unit record for stack mate {id}")` zamiast wyniku 0.0 (`map_or(0.0)` usunięte).
   - owner_id (field_battle.rs:265-276, apply_difficulty): `i64::try_from` z `map_err` -> `FieldBattleUnsupported` zamiast `unwrap_or(i64::MAX)`.
   - set_position (field_battle.rs:636-646): współrzędna poza u16 -> `Err(FieldBattleUnsupported(...))` zamiast cichego return; apply_movement (488), move_atk_onto_hex (550) zwracają Result; resolve_field_battle_auto propaguje (463, `?`).
   - Uwaga uczciwości: na ścieżce bitwy błąd set_position nie jest osiągalny dla poprawnego stanu, bo współrzędne pochodzą z pozycji u16 z chwili otwarcia okna. Ścieżka błędu w resolve_field_battle_auto następuje po stratach (apply_losses), więc przy hipotetycznym błędzie stan byłby częściowo zmieniony; jest to niedostępne z poprawnych danych i zostało opisane w komentarzu funkcji. Brak osobnego testu tych ścieżek błędu.
   - Dowód kompilacji i testów: p6_marsz_bitwa 28 passed; cała engine test 5802 passed.

4. PRZYJMUJĘ — bramki niezmierzone i derive Eq -> PartialEq. Wyniki na de5e061fc4 (szczegóły w sekcji TESTY):
   - engine clippy 1.100.1 all-targets -D warnings: rc=0.
   - engine pełny cargo test --locked --no-fail-fast: rc=0, 53 binarki, 5802 passed, 0 failed, 8 ignored (poprzednio 5801; +1 nowy test K5).
   - engine MSRV 1.88.0 cargo check --locked --all-targets: rc=0.
   - client test 1.100.1 --all-targets: rc=0; client clippy 1.100.1: rc=0; client MSRV 1.88.0 check: rc=0.
   - view-model MSRV 1.88.0 check: rc=0; i18n MSRV 1.88.0 check: rc=0.
   - src-tauri clippy 1.100.1 --all-targets: rc=0; src-tauri MSRV 1.88.0 check --all-targets: rc=0 (kompilacja z derive PartialEq potwierdzona, downstream OK).
   - engine_inputs (renderer/tools/web_compare/engine_inputs): fmt --check rc=0, clippy 1.100.1 -D warnings rc=0.
   - frontend-v2: typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate: rc=0; node --test wszystkich *.test.mjs: tests 796, pass 795, fail 0, skipped 1 (on demand), rc=0.
   - bridge-contract-cjs (`node tests/bridge_contract.cjs`): rc=1 — CZERWONA BRAMKA, ALE ZASTANA NA BAZIE: ten sam błąd na e5fad4d3f (worktree tymczasowy, usunięty). Asercja: "Tauri handler list differs from EXPECTED_TAURI_HANDLERS": sześć uchwytów `save_slots::allocate_save_slot, delete_save, list_saves, read_save, set_last_played, write_save` jest w src-tauri/src/lib.rs (linie 464-469), a nie ma ich w EXPECTED_TAURI_HANDLERS w tests/bridge_contract.cjs (linia 67). Ani src-tauri/src/lib.rs, ani tests/bridge_contract.cjs nie zmieniły się między e5fad4d3f a HEAD (`git diff --stat` pusty). Naprawa wymaga zmiany pliku spoza allowlisty tematu: patrz DECYZJA poniżej.
   - Derive: BridgeResponse i BridgeDispatch (bridge.rs) z Eq na PartialEq; FieldBattleOutcome ma pola f64, więc Eq nie jest możliwe. Downstream (client, src-tauri, view-model, i18n) kompiluje się na 1.100.1 i 1.88.0 (wyżej).
   - Nie uruchomiono pełnej komendy `node tools/bramki-przed-push.mjs --pelne`; uruchomiono składowe bramki wymienione wyżej i git diff --check (rc=0).

5. PRZYJMUJĘ — liczba w raporcie 22. Zmierzone na tym commicie: `cargo +1.100.1 test --locked --test bridge_contract`: 70 passed, 0 failed, 0 ignored (log engine-test-1.100.1.log, sekcja "Running tests/bridge_contract.rs", wynik linia 371; zgodnie z log 1.97.0 też 70). Liczba 415 nie występuje w logach jako wynik bridge_contract (w logu jest test p4_415_attack_orders, prawdopodobnie źródło pomyłki); "1 ignored" też nieprawdziwe. Raport 22 pozostaje w historii; poprawną liczbę podaje ten raport.

6. PRZYJMUJĘ — klonowanie stanu przy rozkazie marszu.
   Poprawka: rust-port/engine/src/domain/playable_movement.rs:809-827 (funkcja plan_march_to; kopia w linii 827): kopia `state.clone()` tylko gdy rozkaz może otworzyć bitwę (`attack_unit_id.is_some()` albo jednostka na heksie docelowym); rozkaz na pusty heks działa na `state` bezpośrednio. Uzasadnienie: w plan_march_to_inner wszystkie odrzucenia (kroki 1-5) są przed pierwszą mutacją (playable_movement.rs:864, mutacja od `mark_player_moved_unit`, linia 961), a po mutacji nie ma ścieżki Err (execute_march_segment_for_unit zwraca wynik, nie Result). Ścieżka z kopią zostaje dla rozkazu z atakiem, bo odmowa wojny i otwarcie bitwy następują po zaplanowaniu marszu. Testy: p6_marsz_bitwa 28 passed, p4_1h_move_q6 25 passed.

7. PRZYJMUJĘ z zastrzeżeniem — typ FieldBattleStateFieldsDto nie jest podpięty.
   Nie da się go dołączyć do typu stanu, bo w tym repo nie istnieje TS typ PlayableState: bridgeTypes.ts:377 mówi, że S = PlayableState, a kształt stanu jest poza #411 (bridgeTypes.ts:45). Typu nie usunięto, bo jest przypięty w bridgeTypes.typetest.ts:368 (`FIELD_BATTLE_STATE_FIELDS satisfies FieldBattleStateFieldsDto`). Dodano opis w bridgeTypes.ts:476-482 (gdzie podpiąć). tsc rc=0.

DO DECYZJI CZŁOWIEKA (jedno, nie wpływa na odpowiedzi 1-7):
- Czerwona bramka bridge-contract-cjs na bazie e5fad4d3f (save_slots poza EXPECTED_TAURI_HANDLERS w tests/bridge_contract.cjs). Pytanie: czy temat D6-38 ma dostać zgodę na jednorazową zmianę tests/bridge_contract.cjs (dodanie sześciu uchwytów save_slots, zgodnie z src-tauri/src/lib.rs:464-469), mimo że leży poza allowlistą, czy naprawę prowadzi osobny temat na wip? Nie zmieniono tego pliku.

BLOKADY:
- bridge-contract-cjs: czerwona, wyjaśniona wyżej, pre-existing na bazie, poza allowlistą.
- Brak innych blokad. Nie wykonano: pełnego `tools/bramki-przed-push.mjs --pelne` (tylko składowe).

TESTY (commit de5e061fc4, gałąź claude-wip/d6-marsz-bitwa):
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (rust-port/engine): rc=0.
- cargo +1.100.1 test --locked --no-fail-fast (rust-port/engine): rc=0; 53 binarki; 5802 passed, 0 failed, 8 ignored; bridge_contract 70 passed, 0 failed, 0 ignored; suite_g08 p6_marsz_bitwa 28 passed; p4_1h_move_q6 25 passed.
- cargo +1.100.1 fmt --all -- --check (rust-port/engine): rc=0 po cargo fmt --all na tym commicie.
- cargo +1.88.0 check --locked --all-targets: rust-port/engine, rust-port/client, rust-port/view-model, rust-port/i18n, src-tauri: wszystkie rc=0.
- cargo +1.100.1 test --locked --all-targets (rust-port/client): rc=0; clippy --locked --all-targets -D warnings (client, src-tauri): rc=0.
- engine_inputs: fmt --check rc=0; clippy -D warnings rc=0.
- node tests/bridge_contract.cjs: rc=1 (pre-existing, patrz wyżej).
- Frontend: typecheck chain rc=0; node --test: 796 tests, 795 pass, 0 fail, 1 skipped, rc=0.
- node tools/i18n/check-new-code-en.mjs --base e5fad4d3f: 0 blokujących; 33 ostrzeżenia (32 identyfikator tematu w komentarzach, 1 ścieżka importu field_battle.rs:117).
- git diff --check: rc=0.
- Ręczny ślad K1 red-base nie był powtarzany w tej rundzie.

RUNDY: 4/5 (ta runda: obrona po FAIL Evaluatora r4). Po następnym FAIL w rundzie 5/5 wynik to LIMIT-5-EXCEEDED.

NASTĘPNY KROK: Decyzja człowieka w sprawie bridge-contract-cjs (patrz DO DECYZJI). Po decyzji: Evaluator r5 i Final Control na tym samym ID; przy zgodzie na zmianę tests/bridge_contract.cjs, jedna poprawka i ponowna bramka. Bez tego: Evaluator może ocenić bramkę jako pre-existing i przepuścić do Final Control.

DEPLOY/PUSH: NIE WYKONANO
