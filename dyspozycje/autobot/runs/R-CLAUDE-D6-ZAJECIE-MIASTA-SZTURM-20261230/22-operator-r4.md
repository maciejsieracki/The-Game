STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w SiegeBattleErrorDto i własny komunikat jak web (main.ts:36814-36817). Runda 4: dopisek RUNDA 4 z dispatchu (clearCityStateFlagOnCapture, luki seedCityOwnerDefaults / applyLiveSafeRationForCity / inGarnizon, bramki tematu).

ZMIANY/COMMIT: w tej rundzie brak zmian kodu. Commit zawiera wyłącznie ten raport (`runs/.../22-operator-r4.md`). Baza kodu: HEAD gałęzi claude-wip/d6-zajecie-miasta = bf2ec54e3e (runda 3). Worktree: /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie. Powód braku zmian kodu: poprawka pkt 1 (clearCityStateFlagOnCapture) nie da się wykonać w allowliście (szczegóły niżej), a pkt 2 i 3 to luki udokumentowane albo już w kodzie, bez nowej zmiany.

USTALENIA RUNDY 4 (dopisek RUNDA 4):

1. clearCityStateFlagOnCapture: NIE ODWZOROWANO. Ustalenie: DECISION_REQUIRED.
   - Web (pin 07d2fbd72): `clearCityStateFlagOnCapture` = gra/src/game/display-names.ts:88; web czyta predykat PRZED czyszczeniem (gra/src/game/post-battle-map.ts:502).
   - Port, stan gry: `PlayableCity` (rust-port/engine/src/domain/playable.rs:744) NIE MA pola startCityState. Jest to już udokumentowane w kodzie: rust-port/engine/src/domain/diplo_list_view.rs:17, render_frame.rs:319, ai_turn_profile.rs:25, testy rust-port/engine/tests/diplo_list_web_vectors.rs:1085 (luka „flagaMiastaPanstwaStartowa” przypięta testem).
   - Poprawka Evaluatora r3 (ustalenie 3c) jest w tym punkcie NIETRAFNA: rust-port/engine/src/domain/city_view.rs:92 to pole `CityViewCityFacts` (dane wejściowe widoku dostarczane przez wołającego, nie stan). Powód „startCityState brak w stanie” w city_capture_apply.rs:134 i :155 jest prawdziwy.
   - Funkcja istniejąca `state::p6_6b::display_names::clear_city_state_flag_on_capture` (state.rs:1587) operuje na `Option<bool>` przekazanym przez wołającego. Wołana jest tylko w siege_transfer.rs:388 (`apply_transfer_with_effects`, pole TransferCity::start_city_state z siege_transfer.rs:244).
   - Pytanie „sprawdź też, czy ścieżka po bitwie ją woła”: NIE. `apply_storm_capture` (city_capture_apply.rs:1525), czyli ścieżka po bitwie i ścieżka bez bitwy (`apply_capture_without_battle`, :1465), nie wywołuje tej funkcji (grep: brak `clear_city_state_flag_on_capture` i `start_city_state` w city_capture_apply.rs poza komentarzami i NOT_APPLIED). `apply_transfer_with_effects` nie ma wołającego w produkcji (playable.rs:1530: „BRAK wolajacego w produkcji”).
   - Wniosek: odwzorowanie wymaga nowego pola per miasto w `PlayableCity` (playable.rs jest na allowliście tylko „do wywołań”) oraz zmiany schematu zapisu (migracja). To decyzja właściciela, nie zmiana w ramach tej allowlisty.
   - Obecny stan skutku: miasto-państwo zdobyte bez bitwy lub szturmem nie gubi flagi startowej (brak flagi w stanie), skutek jest jawny w `not_applied` (city_capture_apply.rs:155 wpis w NOT_APPLIED_ALWAYS, :241-246).
   - Test pinujący lukę już istnieje: rust-port/engine/tests/p6_zdobycie_miasta_a.rs:742 pętla `for s in NOT_APPLIED_ALWAYS` sprawdza, że każdy krok jest w `not_applied` wyniku zdobycia (zielony w 5918/0). Nie dodano nowego testu, bo nowy test nie miałby czego sprawdzać poza tym pinem.
   - Numer rejestru D6 dla tej luki: DO PRZYDZIELENIA przez dział (osobna pozycja obok D6-106, bo dispatch przypisuje D6-106 trzem innym krokom, nie temu).

2. seedCityOwnerDefaults, applyLiveSafeRationForCity, inGarnizon: JAWNE LUKI, bez nowego kodu.
   - seedCityOwnerDefaults (web main.ts:6318, wołane z onOwnerChanged/post-battle-map.ts:486): port ma `turn_economy_inputs_podzial::seed_city_owner_defaults_podzial` (turn_economy_inputs_podzial.rs:81), bez wołającego w produkcji (użycia tylko w tests/p6_state_src.rs i tests/p6_order_lane.rs). W `not_applied` od city_capture_apply.rs:146-147 i :245.
   - applyLiveSafeRationForCity (web main.ts:6694): port ma `siege_transfer_q5::apply_live_safe_ration_for_city` (siege_transfer_q5.rs:137), bez wołającego w produkcji (użycie tylko w tests/p6_siege_transfer_q5.rs). W `not_applied` od city_capture_apply.rs:150-151 i :246.
   - inGarnizon (web gra/src/game/post-battle-map.ts:535 @07d2fbd72: `if (live.inGarnizon) delete live.inGarnizon;`): port nie ma pola w PlayableUnit (playable.rs:775-787); `in_garnizon` jest tylko w EnterUnit (siege_transfer_q5.rs:28). Luka w `NOT_APPLIED_ALWAYS` jako „inGarnizon/oblegaCityId” (city_capture_apply.rs:242).
   - Numer rejestru D6-106: według dispatchu przypisuje dział (do wpisu: tak, jak w dispatchu). Operator nie przydziela numerów.
   - Uwaga do tabeli K1 (16-obrona-r2.md, wiersz 18): trzy pozycje 18a-c z r3 zostają; 18a i 18b = D6-106, 18c = numer do przydziału (pkt 1 powyżej).

3. Ostrzeżenia i18n (cityAttack.test.mjs:338, :437): nieblokujące, bez zmian zgodnie z dispatchem. Wynik `node tools/i18n/check-new-code-en.mjs --base 3b5257c767` i krok bramki i18n-kod-en: ZIELONY (0 trafień).

4. Bramki i testy wykonane w tej rundzie (sekwencyjnie, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2, toolchain +1.100.1; katalog .target usuwany po etapie). Logi: /tmp/claude-0/s/681008379446/scratchpad/d6-gates-r4/ (status.txt, bramki.log, engine-test.log, clippy.log, client.log, harness.log, generate.log).

TESTY:
- `python3 rust-port/engine/tests/suites/generate.py --check`: EXIT 0.
- `node tools/dom-harness/run.mjs --pin-dir <gra/src i gra/data z edb8fb56>` (npm run harness wymaga --pin-dir): EXIT 1. Wynik: „dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=6”. Różnice: minimapHud.ts (2), mapLoadingOverlay.ts (2, formatCaughtError null/undefined), saveLoadDialog.ts (2, tekst IndexedDB). Żaden z tych modułów nie jest zmieniony w tym temacie (`git diff --name-only 3b5257c767 HEAD` nie zawiera ich). NIE ZWERYFIKOWANO na bazie 3b5257c767 — orkiestrator decyduje, czy to dług przed-tematowy.
- `cargo +1.100.1 test --locked -p civ-engine --no-fail-fast`: EXIT 0, suma 5918 passed / 0 failed (53 binarek; zgodnie z r2).
- `cargo +1.100.1 clippy --locked -p civ-engine -- -D warnings`: EXIT 0.
- `cargo +1.100.1 test --locked --all-targets` w rust-port/client: EXIT 0.
- `node tools/bramki-przed-push.mjs --base 3b5257c767 --pelne`: W TOKU w chwili pisania raportu (runner nadal działa; wynik końcowy w status.txt, linia „bramki EXIT”). Stan na chwilę zapisu:
  - ZIELONE: git-diff-check, i18n-kod-en, bridge-contract-engine (506 s), frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy, engine-inputs-clippy, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy.
  - NIE SPRAWDZONO: gpu3d-lokalnie („error: test failed”, 1388 s). Znane z r3 (ustalenie 7 Evaluatora): cztery testy wgpu „mesh pipeline” (bars_face_the_camera_through_a_whole_storm, the_city_panel_over_a_storm_changes_only_the_map_under_it, storm_with_a_catapult_runs_from_the_start_to_the_map, storm_with_a_ram_and_towers_runs_from_the_start_to_the_map), identycznie padają na bazie 3b5257c767 wg Evaluatora r3. Nazwy padających testów w tym logu nie zostały zweryfikowane przeze mnie w tej rundzie.
  - W TOKU: engine-testy (krok bramki, powtórzenie testów silnika; wynik z osobnego uruchomienia powyżej: 5918/0).
- Weryfikacja w przeglądarce: NIE WYKONANO (zakaz uruchamiania natywnej aplikacji Tauri).
- `git diff --check`: ZIELONE w bramce.

BLOKADY:
- Ustalenie 1 (clearCityStateFlagOnCapture) wymaga decyzji właściciela: nowe pole w PlayableCity (poza allowlistą „tylko wywołania” w playable.rs) + migracja zapisu, albo jawna akceptacja luki z numerem rejestru. Operator nie rozstrzyga tego sam.
- Numery rejestru D6 dla 18a/18b (D6-106) i 18c (nowy) — przydział przez dział.
- Harness DOM: 6 różnic w trzech modułach nietkniętych przez temat; orkiestrator decyduje, czy to dług przed-tematowy (nie sprawdzono na bazie).
- Luki D2-53 (UI: „Wejdź do miasta”, bilans, „ELIMINACJA!”, odświeżenie mapy 3D; cityAttack.ts:157-158 `rows: []`) i D6-30 (BUNT-MIASTA, właściciel spoza state.players, siege_battle_apply.rs:1140-1146) — przyjęte w r3 dopiskami; nieruszone.

ODPOWIEDZI NA PUNKTY DISPATCHU RUNDY 4:
- Pkt 1 (clearCityStateFlagOnCapture): NIE ZREALIZOWANO — patrz ustalenie 1, DECISION_REQUIRED.
- Pkt 2 (luki D6-106): udokumentowane jako jawne luki, zgodne z kodem (not_applied), bez zmiany kodu.
- Pkt 3 (ostrzeżenia i18n): bez zmian.
- Pkt 4 (bramki): wykonane poza bramką przed-push (generate, harness z --pin-dir, engine test, clippy, client); bramka --pelne w toku.

RUNDY: 4/10 (ten sam ID). Poprzedni werdykt Evaluatora r3: FAIL (ustalenia 1-5 w r3 zamknięte w r3 commicie 17b457f3ed; ustalenie 3c i 4 zamknięte tu jako DECISION_REQUIRED i luka bez numeru).

NASTĘPNY KROK: (1) orkiestrator: decyzja dla clearCityStateFlagOnCapture (nowe pole PlayableCity z migracją albo jawna luka z numerem); (2) dział: numery D6-106 (18a, 18b) i nowy numer (18c, inGarnizon już w pozycji 13); (3) po wynikach bramki --pelne (status.txt, „bramki EXIT”) i decyzji: Evaluator r5 i Final Control. Nie READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
