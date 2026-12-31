STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w SiegeBattleErrorDto i własny komunikat jak web (main.ts:36814-36817). Runda 4: dopisek RUNDA 4 z dispatchu (clearCityStateFlagOnCapture, luki seedCityOwnerDefaults / applyLiveSafeRationForCity / inGarnizon, bramki tematu).

ZMIANY/COMMIT: w tej rundzie brak zmian kodu produkcyjnego. Commit r4 (bf2ec54e3e..af05449678) zawiera wyłącznie dyspozycje/. Baza kodu: HEAD gałęzi claude-wip/d6-zajecie-miasta = bf2ec54e3e (runda 3). Worktree: /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie. Powód braku zmian kodu: pkt 1 (clearCityStateFlagOnCapture) wymaga nowego pola w PlayableCity i migracji zapisu, co wykracza poza allowlistę; zgodnie z dopiskiem dispatchu r4 jest to jawna luka z numerem D6-108, a pkt 2 i 3 to luki z numerami lub kod już istniejący.

USTALENIA RUNDY 4 (dopisek RUNDA 4):

1. clearCityStateFlagOnCapture: NIE ODWZOROWANO — JAWNA LUKA, numer rejestru D6-108 (z dopisku dispatchu, rozstrzygnięcie działu po r4). Status: PASS-WITH-NOTES, nie DECISION_REQUIRED.
   - Web (pin 07d2fbd72): `clearCityStateFlagOnCapture` = gra/src/game/display-names.ts:88; web czyta predykat PRZED czyszczeniem (gra/src/game/post-battle-map.ts:502).
   - Port, stan gry: `PlayableCity` (rust-port/engine/src/domain/playable.rs:744) NIE MA pola startCityState. Jest to już udokumentowane w kodzie: rust-port/engine/src/domain/diplo_list_view.rs:17, render_frame.rs:319, ai_turn_profile.rs:25, testy rust-port/engine/tests/diplo_list_web_vectors.rs:1085 (luka „flagaMiastaPanstwaStartowa” przypięta testem).
   - Poprawka Evaluatora r3 (ustalenie 3c) jest w tym punkcie NIETRAFNA: rust-port/engine/src/domain/city_view.rs:92 to pole `CityViewCityFacts` (dane wejściowe widoku dostarczane przez wołającego, nie stan). Powód „startCityState brak w stanie” w city_capture_apply.rs:134 i :155 jest prawdziwy.
   - Funkcja istniejąca `state::p6_6b::display_names::clear_city_state_flag_on_capture` (state.rs:1587) operuje na `Option<bool>` przekazanym przez wołającego. Wołana jest tylko w siege_transfer.rs:388 (`apply_transfer_with_effects`, pole TransferCity::start_city_state z siege_transfer.rs:244).
   - `apply_storm_capture` (city_capture_apply.rs:1525), czyli ścieżka po bitwie, i ścieżka bez bitwy (`apply_capture_without_battle`, :1465) nie wywołują tej funkcji (grep: brak `clear_city_state_flag_on_capture` i `start_city_state` w city_capture_apply.rs poza komentarzami i NOT_APPLIED). `apply_transfer_with_effects` nie ma wołającego w produkcji (playable.rs:1530: „BRAK wolajacego w produkcji”).
   - Wniosek: odwzorowanie wymaga nowego pola per miasto w `PlayableCity` (playable.rs jest na allowliście tylko „do wywołań”) oraz zmiany schematu zapisu (migracja). Skutek dla gracza: zdobyte miasto-państwo zachowuje flagę `startCityState` u zdobywcy.
   - Obecny stan skutku: jawny w `not_applied` (city_capture_apply.rs:155 wpis w NOT_APPLIED_ALWAYS, :241-246).
   - Test pinujący lukę już istnieje: rust-port/engine/tests/p6_zdobycie_miasta_a.rs:742 pętla `for s in NOT_APPLIED_ALWAYS` sprawdza, że każdy krok jest w `not_applied` wyniku zdobycia (zielony w 5918/0). Nie dodano nowego testu.

2. seedCityOwnerDefaults, applyLiveSafeRationForCity, inGarnizon: JAWNE LUKI Z NUMERAMI, bez nowego kodu.
   - seedCityOwnerDefaults (web main.ts:6318, wołane z onOwnerChanged/post-battle-map.ts:486): port ma `turn_economy_inputs_podzial::seed_city_owner_defaults_podzial` (turn_economy_inputs_podzial.rs:81), bez wołającego w produkcji (użycia tylko w tests/p6_state_src.rs i tests/p6_order_lane.rs). W `not_applied` od city_capture_apply.rs:146-147 i :245. Numer: D6-106.
   - applyLiveSafeRationForCity (web main.ts:6694): port ma `siege_transfer_q5::apply_live_safe_ration_for_city` (siege_transfer_q5.rs:137), bez wołającego w produkcji (użycie tylko w tests/p6_siege_transfer_q5.rs). W `not_applied` od city_capture_apply.rs:150-151 i :246. Numer: D6-106.
   - inGarnizon (web gra/src/game/post-battle-map.ts:535 @07d2fbd72: `if (live.inGarnizon) delete live.inGarnizon;`): port nie ma pola w PlayableUnit (playable.rs:775-787); `in_garnizon` jest tylko w EnterUnit (siege_transfer_q5.rs:28). Luka w `NOT_APPLIED_ALWAYS` jako „inGarnizon/oblegaCityId” (city_capture_apply.rs:242). Numer: D6-106.
   - Uwaga do tabeli K1 (16-obrona-r2.md, wiersze 13 i 18): wszystkie luki mają numer: 13 → D6-106; 18 (a), (b) → D6-106; 18 (c) → D6-108.

3. Ostrzeżenia i18n (cityAttack.test.mjs:338, :437): nieblokujące, bez zmian zgodnie z dispatchem. Wynik `node tools/i18n/check-new-code-en.mjs --base 3b5257c767`: 0 trafień, 2 ostrzeżenia; krok bramki i18n-kod-en: ZIELONY.

4. Bramki i testy wykonane w tej rundzie (sekwencyjnie, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2, toolchain +1.100.1; katalog .target usuwany po etapie). Logi: /tmp/claude-0/s/681008379446/scratchpad/d6-gates-r4/ (status.txt, bramki.log, engine-test.log, clippy.log, client.log, harness.log, generate.log).

TESTY:
- `python3 rust-port/engine/tests/suites/generate.py --check`: EXIT 0.
- `node tools/dom-harness/run.mjs --pin-dir <gra/src i gra/data z edb8fb56>` (npm run harness wymaga --pin-dir): EXIT 1. Wynik: „dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=6”. Różnice: minimapHud.ts (2), mapLoadingOverlay.ts (2, formatCaughtError null/undefined), saveLoadDialog.ts (2, tekst IndexedDB). Żaden z tych modułów nie jest zmieniony w tym temacie. Na bazie 3b5257c767 Evaluator r5 uzyskał ten sam wynik (różnic=6): dług przed-tematowy, nie regresja.
- `cargo +1.100.1 test --locked -p civ-engine --no-fail-fast`: EXIT 0, suma 5918 passed / 0 failed (53 binarek).
- `cargo +1.100.1 clippy --locked -p civ-engine -- -D warnings`: EXIT 0.
- `cargo +1.100.1 test --locked --all-targets` w rust-port/client: EXIT 0.
- `node tools/bramki-przed-push.mjs --base 3b5257c767 --pelne`: KONIEC, `bramki EXIT 2`, „WYNIK: NIEPELNY” (status.txt, bramki.log). Ten raport wcześniej podawał stan „W TOKU”; to jest wynik końcowy.
  - ZIELONE: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy, engine-inputs-clippy, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, i18n-testy.
  - NIE SPRAWDZONO: gpu3d-lokalnie („error: test failed”, 1388 s). Cztery testy wgpu (bars_face_the_camera_through_a_whole_storm, the_city_panel_over_a_storm_changes_only_the_map_under_it, storm_with_a_catapult_runs_from_the_start_to_the_map, storm_with_a_ram_and_towers_runs_from_the_start_to_the_map) padają także na bazie 3b5257c767 (Evaluator r3, r5: panika w wgpu_core.rs:1414, środowisko bez adaptera). Dwa zmienione przypadki siege PASS (Evaluator r5).
  - NIE SPRAWDZONO w r4: src-tauri-clippy (brak src-tauri/frontend-v2/dist). Uzupełnione w rundzie 5 (dist zbudowany, fmt --check, clippy -D warnings bez i z cechą gpu3d: EXIT 0), patrz 28-obrona-r5.md.
- Weryfikacja w przeglądarce: NIE WYKONANO (zakaz uruchamiania natywnej aplikacji Tauri).
- `git diff --check`: ZIELONE w bramce.

BLOKADY:
- Bramka --pelne r4 NIEPELNA (gpu3d-lokalnie: 4 testy wgpu w środowisku bez adaptera; src-tauri-clippy bez dist). Runda 5 uzupełniła src-tauri-clippy (EXIT 0); gpu3d bez zmian (49 PASS, 4 znane wgpu FAIL), patrz 28-obrona-r5.md.
- Luki z numerami: D6-106 (13, 18a, 18b), D6-108 (18c), D6-30 (siege_battle_apply.rs:1142-1146), D2-53 (19-20). Wpis D6-106 i D6-108 do rejestru po stronie działu; w kopii rejestru na gałęzi tematu ich nie ma, są na wip (dbc15165dc).
- Harness DOM: 6 różnic w trzech modułach nietkniętych przez temat; dług przed-tematowy (Evaluator r5 potwierdził na bazie).

ODPOWIEDZI NA PUNKTY DISPATCHU RUNDY 4:
- Pkt 1 (clearCityStateFlagOnCapture): ODWZOROWANIE NIEMOŻLIWE W ALLOWLIŚCIE — jawna luka D6-108 (ustalenie 1).
- Pkt 2 (luki D6-106): udokumentowane jako jawne luki z numerami, zgodne z kodem (not_applied), bez zmiany kodu.
- Pkt 3 (ostrzeżenia i18n): bez zmian.
- Pkt 4 (bramki): wykonane poza bramką przed-push (generate, harness z --pin-dir, engine test, clippy, client); bramka --pelne zakończona EXIT 2 NIEPELNY.

RUNDY: 4/10 (ten sam ID). Poprzedni werdykt Evaluatora r3: FAIL. Werdykt Evaluatora r5: FAIL (zarzuty 1-3 w 27-evaluator-r5.md; odpowiedzi w 28-obrona-r5.md).

NASTĘPNY KROK: Evaluator r6 i Final Control po rundzie 5 (poprawki K1 z numerami, nazwa testu, raport bramki). Nie READY_FOR_DEPLOY.

SPROSTOWANIE (runda 6, pomiar Final Control r5 na c25fb1114a): `cargo test --features gpu3d --lib siege_tests` w src-tauri: 49 passed, 4 failed, 4 ignored; na bazie 3b5257c767: 48 passed, 4 failed. Cztery niezaliczone testy wgpu (panika Validation Error, środowisko bez GPU) są te same na bazie, więc nie są regresją. `cargo clippy --lib -- -D warnings` (src-tauri) na c25fb1114a: EXIT 0, pozycja nie jest już niezmierzona. Bramek pełnych (`--pelne`) nie nazywać zielonymi. Wyniki pozostałych bramek zmierzone w rundzie 6: 30-operator-r6.md.

DEPLOY/PUSH: NIE WYKONANO
