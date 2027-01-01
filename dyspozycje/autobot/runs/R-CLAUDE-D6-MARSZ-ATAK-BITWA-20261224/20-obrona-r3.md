# Obrona r3: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
RUNDA: 3/5

GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu zgodnie z pinem 07d2fbd72, a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie.

ZMIANY/COMMIT: Baza b511eb031 (dispatch wznowienia). Kod i dowody rundy 3: a213ec337 (commit obrony r3, pliki: rust-port/engine/src/domain/field_battle.rs, rust-port/engine/tests/suites/generate.py (przywrócony do stanu e5fad4d3f), rust-port/engine/tests/p6_marsz_bitwa_vectors_check.py (nowy), dyspozycje/.../k1-red-base/run.sh i k1_red_base.rs (nowe)). Poprawki z 0f99b2616 (zarzuty 5, 6, 7 Evaluatora) zweryfikowane w tym stanie, bez zmian. Commit tego raportu: patrz pole commit w odpowiedzi strukturalnej (dokument jest jedynym plikiem tego commita). Nie dotknięto gra/, render, mapgen, gpu3d, Cargo.toml, WERSJE.md; nic nie wypchnięto ani nie zmergowano.

## Odpowiedzi na zarzuty Evaluatora (numer odpowiedzi = numer zarzutu)

1. PRZYJMUJĘ. Liczby testów frontu zmierzone ponownie po dołączeniu wip e5fad4d3f.
   - Pliki: `cd src-tauri/frontend-v2 && find src tools -name '*.test.mjs' | sort | wc -l` → 85.
   - Komenda: `cd src-tauri/frontend-v2 && node --test $(find src tools -name '*.test.mjs' | sort)` → `# tests 796`, `# pass 795`, `# fail 0`, `# skipped 1`, EXIT 0, czas 3 min 18 s. Log poza repo: /tmp/claude-0/s/681008379446/scratchpad/d6-front-tests.log.
   - Wcześniejsze liczby 80/748/747 z FC r2 były zmierzone na 952de519f, przed merge wip (4fbf38c5a), który dołączył pliki testów. Liczby „79/737/736” z poprzedniej odpowiedzi były błędne. Commit a213ec337 nie zmienia frontu.

2. PRZYJMUJĘ. Nagłówek rust-port/engine/src/domain/field_battle.rs, pkt 6 uzupełniony o pięć brakujących skutków `applyMapBattleOutcome` (pin 07d2fbd72, gra/src/main.ts:34431-34730). Pozostałe linie z 0f99b2616 zweryfikowane.
   - Dopisane w field_battle.rs (linie 46-63 nagłówka):
     - `sweepFortCaptures()` main.ts:34615 (funkcja main.ts:16114, logika game/fort-territory.ts:331-349);
     - `checkBarbCampDestroyedAt(battleQ, battleR)` main.ts:34612 (funkcja main.ts:32013);
     - `validateActiveSieges()` main.ts:34744 (funkcja main.ts:18019; port: validate_storm_siege siege_battle_apply.rs:2031 i validate_active_sieges ai_auto_siege.rs:155 wywoływane z tury AI ai_turn_exec.rs:748, nie ze ścieżki bitwy);
     - `applyMilitiaDestroyedCooldown` main.ts:34569-34578 (tylko z miastem na heksie bitwy, pkt 3);
     - łup zasobowy `creditOwnerResourceStock` z capem `ownerResourceCap` main.ts:34640-34644 (obok złota z main.ts:34627, ta sama pozycja D6-55).
   - Sprawdzenie kompletności: przeczytano całe ciało `applyMapBattleOutcome` (main.ts:34431-34730) i `applyPostBattleMap` (game/post-battle-map.ts:431-467). Pozostałe skutki są albo w pkt 6 (loot, dyplomacja, punkty mocy, kronika, defLossesThisTurn, weteran), albo w pkt 3 (przejęcie miasta, cofnięcie na heksie), albo są czysto UI: `selectedId = null` (main.ts:34713) jest odwzorowane w port przez `state.selected_unit_id = None` tylko przy wygranej obrony (field_battle.rs:449-452, zgodnie z web); `forceVisibleUnitId = null` (main.ts:34715), `syncUnitsRender`, `showCityCaptureNoticeDeferred`, `openCityPanelForPlayer` to UI (część B).
   - Linie webu sprawdzone w pinie: chargeCombatCredibilityPenalties main.ts:12251 i wywołanie 34458; battlePowerPointsFromDefeatedEnemy 34487-34490 (game/power-objective.ts:103); noteBattleOutcome 34563 (ui/eliminationSpectacle.ts:102); BattleLoot 34617-34628; formatBattleLootNote 33755; onBattlefield 33559; runPlannedMarchesAtPlayerEndTurn 31684 (wywołanie 43718); executePlannedMarchesEndTurn 31562; tryLaunchMarchAttack 31132-31143 (wywołanie 31663); applyMarchSegmentInstant 31573; defLossesThisTurn post-battle-map.ts:316 i :453; registerVeteranProgressAfterBattle post-battle-map.ts:411 (wywołanie :441); pkt 13 i pkt 3 bez zmian.
   - Uwaga do decyzji (nie zmienia odpowiedzi PRZYJMUJĘ): dwa z dopisanych punktów to realne różnice w zachowaniu względem webu, a nie tylko brak miejsca w stanie. Port ma stan fortów z właścicielem (PlayableFort.owner_id, playable.rs:683-687) i funkcję apply_fort_capture_by_occupation (fort_territory.rs:134), której ścieżka bitwy nie wywołuje (`grep -rn apply_fort_capture_by_occupation src` → tylko definicja). Stąd zdobycie fortu przez zwycięzcę na heksie bitwy nie zachodzi w porcie. Podobnie checkBarbCampDestroyedAt (barbarians.rs:601 destroy_camp_at bez wywołania). Ta luka jest jawnie wpisana w K8, ale nie zamknięta. Zob. DO DECYZJI w podsumowaniu.

3. PRZYJMUJĘ. Dowód czerwieni K1 na bazie jest odtwarzalny skryptem w repo (nie w poza-repo harnessie):
   - `dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/k1-red-base/run.sh <katalog repo> <katalog roboczy poza repo>` eksportuje bazę 59b222ed przez `git archive` (rust-port/engine, rust-port/view-model), dopisuje cel `k1_red_base` do kopii Cargo.toml i uruchamia `cargo +1.100.1 test --test k1_red_base`. Repo nie jest zmieniane.
   - Wynik uruchomienia na bazie (4 min 30 s): `test k1_red_arrival_at_distance_1_clears_march_plan ... FAILED`; `panicked at tests/k1_red_base.rs:81:5: K1: plan with force cleared on attack arrival`; `test result: FAILED. 0 passed; 1 failed`; `CARGO_EXIT=101`. Czerwień jest na asercji zachowania, nie na kompilacji (base kompiluje się z tym testem).
   - Część niemierzalna na bazie: połowa K1 „otwiera się oczekująca bitwa w polu”. Na 59b222ed nie ma modułu field_battle ani komend ResolveFieldBattle / CancelFieldBattle (`git grep -n "ResolveFieldBattle\|mod field_battle" 59b222ed -- rust-port/engine/src` → brak trafień), więc nie ma czego zmierzyć. Powód: brak API bazy.

4. PRZYJMUJĘ (wykonano). Bramki po dołączeniu wip, na stanie a213ec337 (kod). Każda bramka uruchomiona raz, prywatny CARGO_TARGET_DIR `/tmp/claude-0/s/681008379446/scratchpad/d6-marsz/.target` z `CARGO_BUILD_JOBS=2 CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, usuwany po każdej bramce (`ls -d .target` → brak). Logi poza repo: /tmp/claude-0/s/681008379446/scratchpad/d6-r3-logs/.

   | Bramka (komenda) | Wynik |
   |---|---|
   | `cd rust-port/engine && cargo +1.100.1 fmt --check` | EXIT 0 |
   | `cd rust-port/engine && cargo +1.100.1 clippy --locked --all-targets -- -D warnings` | EXIT 0 |
   | `cd rust-port/engine && cargo +1.100.1 test --locked --no-fail-fast` | EXIT 0; 53 plików wykonywalnych; 5801 passed, 0 failed, 8 ignored |
   | `cd rust-port/client && cargo +1.100.1 fmt --check` | EXIT 0 |
   | `cd rust-port/client && cargo +1.100.1 clippy --locked --all-targets -- -D warnings` | EXIT 0 |
   | `cd rust-port/client && cargo +1.100.1 test --locked --no-fail-fast` | EXIT 0; 10 plików; 293 passed, 0 failed |
   | `cd rust-port/engine && cargo +1.88.0 check --locked --lib --test bridge_contract` | EXIT 0 |
   | `cd rust-port/client && cargo +1.88.0 check --locked` | EXIT 0 |
   | `cd src-tauri && cargo +1.88.0 check --locked --lib` | EXIT 0 (Finished, 2 min 29 s) |
   | `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD` | EXIT 0; 0 trafień blokujących; 37 ostrzeżeń nie blokuje (pkt 10) |
   | `node tools/bramki-przed-push.mjs --base e5fad4d3f` (szybkie) | WYNIK: wszystkie szybkie zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-szybkie (typecheck, check, harness:i18n), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy; PREFLIGHT_EXIT=0 |
   | `node --test` frontu (pkt 1) | 796 testów, 0 fail |
   | `python3 tests/suites/generate.py --check` (rust-port/engine) | EXIT 0 |
   | `node tests/bridge_contract.cjs` (repo root, długa, poza listą zarzutu) | EXIT 1: CZERWONA, nie z tego tematu (pkt „Blokady”) |

   Bramki długie i tylko CI, nie uruchomione: src-tauri clippy, gpu3d i Tauri (tauri-gpu3d.yml, tauri-windows*.yml), msrv.yml, rust-engine.yml (job Windows wymaga runnera Windows), frontend-v2.yml (Playwright/Chromium). Preflight oznacza je jako NIE URUCHOMIONO; zostają dla CI.
   Uwaga: git diff --check dla commitów tematu czysty; `git diff --cached --check` przed commitem a213ec337 czysty.

5. PRZYJMUJĘ (potwierdzone). `EngineCommand` (rust-port/engine/src/bridge.rs): `EnqueueCityProduction` pozostaje na linii 99 (nie przesunięta), a nowe `ResolveFieldBattle` (linia 289) i `CancelFieldBattle` (linia 292) są ostatnimi wariantami przed zamknięciem enum na linii 293. Dopasowania: most (bridge.rs:2196-2203) i adapter mock (bridge.rs:2515) na końcu list. `RUST_COMMAND_KINDS` (src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts): `'resolve_field_battle'` i `'cancel_field_battle'` na liniach 118-119, lista zamknięta na linii 120; `_TwentyEightKinds` (liczność 28) sprawdzone przez typecheck w preflighcie (zielony). Próbki `every_command` w bridge_contract.rs również na końcu.

6. PRZYJMUJĘ (wykonano w 0f99b2616, potwierdzone uruchomieniem). Test K5 `k5_during_battle_move_and_end_turn_are_rejected` (rust-port/engine/tests/p6_marsz_bitwa.rs:307) zawiera asercję `game.select_unit(MOVER)` → `Err(PlayableError::FieldBattleInProgress { .. })` (linie 321-322). Strażnik w kodzie: playable.rs:2292-2295 (`select_unit` wywołuje `ensure_no_field_battle`). W logu: `test p6_marsz_bitwa::k5_during_battle_move_and_end_turn_are_rejected ... ok`.

7. PRZYJMUJĘ (wykonano w 0f99b2616, potwierdzone uruchomieniem). Test K1 przez komendę mostu: `EngineCommand::MoveUnit` w rust-port/engine/tests/bridge_contract.rs:
   - pozytywny: `field_battle_bridge_answers_with_state_and_outcome` (linia 2278, `EngineCommand::MoveUnit` na linii 2332, asercja `fieldBattle.defenderUnitId` i `canRetreat` w stanie); log: `ok`;
   - negatywny (odcinek kończy się w odległości 2 od widocznego celu, brak okna, plan z celem zostaje): `move_unit_segment_ending_two_hexes_from_target_opens_no_window_through_the_bridge` (linia 2510); log: `ok`.
   Odpowiedź bridge_contract.cjs (pkt 4) — poza tym zakresem.

8. PRZYJMUJĘ (opis poprawiony tą odpowiedzią). `FieldBattleStateFieldsDto` (bridgeTypes.ts:476-480) jest addytywnym interfejsem: deklaracja z polami `fieldBattle?` i `fieldBattlesResolved?`, typotest bridgeTypes.typetest.ts:44 i :368. NIE jest podpięty do żadnego typu stanu frontu: `grep -rn FieldBattleStateFieldsDto src-tauri/frontend-v2/src` → tylko definicja i typetest. Front odczytuje okno bitwy z odpowiedzi komendy (`fieldBattle?: FieldBattleOutcomeDto`, bridgeTypes.ts:435; commands.ts:158). Stan po stronie Rust (PlayableState::field_battle, serializowany addytywnie, pole `fieldBattlesResolved` tylko gdy > 0) jest w odpowiedzi stanu (test `field_battle_bridge_answers_with_state_and_outcome`). Podpięcie do typu stanu nie jest częścią tego tematu.

9. PRZYJMUJĘ. `generate.py` przywrócony do stanu wip: `git diff e5fad4d3f -- rust-port/engine/tests/suites/generate.py` → 0 linii. Sprawdzenie wektorów K3 przeniesione do osobnego skryptu `rust-port/engine/tests/p6_marsz_bitwa_vectors_check.py` (sprawdza pin, SHA-256 generatora zapisane w k3.json i niepuste sekcje resolve/geometry).
   - `cd rust-port/engine && python3 tests/p6_marsz_bitwa_vectors_check.py` → `OK: K3 vectors match the pin and the generator`, EXIT 0.
   - `cd rust-port/engine && python3 tests/suites/generate.py --check` → `OK: grupy i Cargo.toml zgodne z generatorem`, EXIT 0.
   - `cd rust-port/engine && python3 -m unittest discover -s tests/suites -p 'test_*.py'` → Ran 7 tests, OK (test_generate.py zielony).
   - Uzasadnienie dla innych tematów: po przywróceniu generate.py jest bajt-w-bajt jak w wip, więc wynik generatora grup dla innych tematów nie ulega zmianie. Poprzednia zmiana dotyczyła tylko ścieżki `--check` i tylko sprawdzała k3.json; nie wpływała na generowanie grup.
   - DO DECYZJI CZŁOWIEKA (poza allowlistą): CI (.github/workflows/rust-engine.yml:91) uruchamia tylko `generate.py --check`, więc nowy skrypt nie jest w CI. Podpięcie wymaga zmiany workflow, a `.github/` nie jest w allowliście tematu.

10. PRZYJMUJĘ częściowo (gate zielona, ostrzeżenia opisane). `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD` → EXIT 0, `new-code-en: 0 hit(s); 37 warning(s)`, own commits 17. Ten sam wynik z `--base 59b222ed` (cała gałąź tematu): EXIT 0, 0 hit(s), 37 warning(s). Krok i18n-kod-en w preflighcie: ZIELONA. Nazwy testów i identyfikatory nowych testów są angielskie (np. `k1_nonexistent_target_does_not_open_battle`, `k5_scenario_setters_are_refused_while_window_is_open`).
    Ostrzeżenia (gate: „Ostrzeżenie, nie blokuje”), 37 pozycji:
    - 22 × pełny identyfikator tematu `R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224` w komentarzach (ID z dispatchu, pozostaje);
    - 9 × nazwy plików i modułów `p6_marsz_bitwa*` (allowlista dispatchu nazywa te pliki; zmiana nazwy łamie allowlistę);
    - 2 × `'Jednostka'` i `'Wojownik'` w rust-port/engine/tests/p6_marsz_bitwa_gen.mjs:204 (klucze danych units.json). Nie dodano znacznika `i18n-allow`: edycja generatora zmienia SHA-256 zapisany w k3.json i wymagałaby regeneracji wektorów z pinu, poza zakresem tej rundy;
    - 4 × `RuchJednostka` / `ruch_jednostka_of` (istniejące identyfikatory portu, playable_movement.rs; użyte w field_battle.rs:24, 109, 280, 290, 626). Nie zmieniano, bo to nie są nowe identyfikatory tematu.
    DO DECYZJI CZŁOWIEKA: czy nazwy plików `p6_marsz_bitwa*` (sprzeczne z allowlistą dispatchu) i istniejące polskie identyfikatory portu (RuchJednostka) mają być przemianowane w tym temacie, czy zostają jako ostrzeżenia.

## Blokady i ustalenia poza zarzutami

- BLOKADA NIE Z TEGO TEMATU: `node tests/bridge_contract.cjs` (repo root) kończy się EXIT 1: `Tauri handler list differs from EXPECTED_TAURI_HANDLERS`, nowe handlery `save_slots::allocate_save_slot`, `save_slots::delete_save`, `save_slots::list_saves`, `save_slots::read_save`, `save_slots::set_last_played`, `save_slots::write_save`. Ten sam wynik na e5fad4d3f (`git archive e5fad4d3f` do katalogu roboczego, uruchomienie skryptu): czerwony już w wip. Temat nie zmienia src-tauri/src ani tests/ (`git diff --stat e5fad4d3f HEAD -- src-tauri/src tests` puste). Przyczyna: merge wip e5fad4d3f dołączył handlery save_slots bez aktualizacji EXPECTED_TAURI_HANDLERS. Poprzedni wynik PASS z FC r2 dotyczył 952de519f, przed tym merge. Naprawa wymaga działu wip (plik poza allowlistą tematu). Ten skrypt zostawia katalog tymczasowy przy błędzie; usunięto jeden taki pozostały katalog /tmp/civ-engine-bridge-dgyLai (mtime 06:19) po własnym uruchomieniu.
- DO DECYZJI CZŁOWIEKA (luka K3/K8): zwycięzca bitwy stojący na wrogim forcie/posterunku nie zdobywa go w porcie (pkt 2 wyżej). Pytanie: domknąć w tym temacie (wpięcie apply_fort_capture_by_occupation po rozstrzygnięciu, z testem i powtórzeniem bramek) czy osobną pozycją rejestru. Obecny stan spełnia K8 w zapisanej formie, ale K3 („na mapie jak web”) można czytać szerzej.
- Pozostałe zapisane luki (fortyfikacja, miasto na heksie, barbarzyńcy, sieges po bitwie) są jawne w K8 i bez zmian w tej rundzie.
- K1 pozytywna i negatywna: pełne pokrycie przez most (pkt 7) i przez PlayableGame (p6_marsz_bitwa.rs), wszystkie `ok`.

## Tabela kryteriów (skrót po zmianach rundy 3)

| Kryterium | Stan |
|---|---|
| K1 (test czerwony na bazie) | czerwony potwierdzony skryptem run.sh; połowa „bitwa się otwiera” niemierzalna na bazie (brak API) |
| K1 przez komendę mostu | bridge_contract.rs: field_battle_bridge_answers_with_state_and_outcome i move_unit_segment_ending_two_hexes_... — ok |
| K2 linie webu w nagłówku | kompletne po pkt 2 (pkt 6, 7, 13 z liniami pinu) |
| K3 wektory z generatora | k3.json zgodny z generatorem (vectors_check OK); generate.py --check OK |
| K4-K6 | bez zmian; testy ok w pełnym cargo test |
| K7 | bridge_contract i typy zgodne; tsc (preflight) zielony |
| K8 | lista rozszerzona o pięć pozycji (pkt 2); luka fortów jawna i do decyzji |

## Notatki procesowe

- Wszystkie cargo bramki uruchomione z prywatnym CARGO_TARGET_DIR i usuwanym po każdej bramce; żadnego pkill/kill po nazwie. Procesy innych tematów na maszynie (cargo test) nie były ruszane.
- Commit kodu bez `git add -A`; katalog 18-logi (untracked, logi testów) nie jest w commicie.
- Nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięte, WERSJE.md nietknięte.

NASTĘPNY KROK: decyzja właściciela w sprawie luki fortów (K3/K8) i nazw plików/identyfikatorów; naprawa czerwonego bridge_contract.cjs przez dział wip (poza tym tematem); potem Evaluator r4 i Final Control r3 na tym samym ID.
DEPLOY/PUSH: NIE WYKONANO
