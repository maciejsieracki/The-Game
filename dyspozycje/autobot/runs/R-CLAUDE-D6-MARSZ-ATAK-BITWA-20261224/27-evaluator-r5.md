STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 5/10, ten sam ID i gałąź claude-wip/d6-marsz-bitwa
GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu jak web tryLaunchMarchAttack → openPlayerMapUnitAttack (pin 07d2fbd72), a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie co w webie.

ZMIANY/COMMIT: ocenione b1cdef259e (gałąź claude-wip/d6-marsz-bitwa). Kod rundy 5 to ca0cfd1f97 (rust-port/engine/src/domain/field_battle.rs, rust-port/engine/tests/p6_marsz_bitwa.rs); merge 3a8c633418 przyniósł wip e8115e5f29. Allowlista: delta D6 względem wip e8115e5f29 mieści się w allowlist (bridge.rs, domain/**, tests/**, bridgeTypes*.ts, commands.ts, runs/). Brak zmian w gra/, WERSJE.md, render, mapgen, gpu3d, danych. Merge nie wprowadził plików poza allowlistą w zakresie D6. Nie zmieniano kodu i nie commitowano.

TESTY (świeży worktree --detach b1cdef259e, usunięty po ocenie; CARGO_TARGET_DIR prywatny, usunięty):
- cargo +1.100.1 test --locked --test bridge_contract: 70 passed, 0 failed.
- cargo +1.100.1 test --locked --test suite_g08 (zawiera p6_marsz_bitwa): 412 passed, 0 failed, 1 ignored (p6_order_lane::e2e::dump_tick1_econ_for_web_generator, nie z D6). W tym: k1_hidden_target_at_order_is_rejected_without_state_change, k1_visible_target_at_order_opens_battle_on_arrival, k1_target_in_reach_after_march_opens_battle_and_clears_plan, k1_target_farther_than_1_does_not_open_battle, k1_segment_ends_two_hexes_from_visible_target_keeps_plan_without_battle, k1_nonexistent_target_does_not_open_battle (wszystkie ok), k3_fort_on_battle_hex_is_captured_only_when_attacker_stands_alone (ok).
- python3 tests/suites/generate.py --check: OK (grupy i Cargo.toml zgodne).
- python3 tests/p6_marsz_bitwa_vectors_check.py: OK (K3 vectors match the pin and the generator).
- cargo +1.100.1 fmt --check (rust-port/engine): zielony.
- git diff --check e8115e5f29..HEAD: czysto.
- node tools/i18n/check-new-code-en.mjs --base e8115e5f29 --mode error: 0 trafień, 33 ostrzeżeń nieblokujących (słowo BITW w identyfikatorze rundy, nazwy plików p6_marsz_bitwa*), zgodnie z dopiskiem 3 rundy 5.
- NIE uruchomiono w tej ocenie: suite_g01 (zawiera p4_1h_move_q6, zmieniony test K7), clippy, pełny cargo test, tsc, node tools/bramki-przed-push.mjs. Wynik operatora (pełny test silnika zielony, 5477 s; clippy zielony) przyjęty z raportu, nie odtworzony.

Weryfikacja względem web (pin 07d2fbd72):
- planMarchTo odrzuca rozkaz przy celu ukrytym mgłą (main.ts:31248-31251) i tak działa port (AttackTargetHidden, bez zmiany stanu).
- tryLaunchMarchAttack (main.ts:31132-31143): widoczność, hexDistance <= 1, clearPlannedMarch(force), openPlayerMapUnitAttack. Zgodne z playable_movement.rs (ok. 750-770) i plan_march_to (ok. 820-850).
- sweepFortCaptures (definicja main.ts:16114, wywołanie main.ts:34615) jest bezwarunkowe po każdym rozstrzygnięciu applyMapBattleOutcome. Port wywołuje sweep_fort_captures dla każdego wyniku różnego od None, co jest zgodne.
- applyFortCaptureByOccupation: kolejność argumentów isEnemy(unit, fort) i filtr barbarzyńców zgodne z sweep_fort_captures (field_battle.rs:493-531).

USTALENIA (blokują, FAIL):
1. Zdobycie fortu nie przenosi cudów świata na terytorium zdobytego fortu. Web sweepFortCaptures otacza zdobycie beginWonderTransferWatch() (main.ts:16116) i settleWonderTransfer(...) po zdobyciu (main.ts:16124, R-WEB-WONDER-TRANSFER-ON-CONQUEST-Q1). Port ma placed_world_wonders (rust-port/engine/src/domain/playable.rs:1129) oraz gotowe begin_wonder_transfer_watch (siege_wonder_wrappers.rs:45) i settle_wonder_transfer (siege_wonder_wrappers.rs:107), ale sweep_fort_captures (field_battle.rs:493-536) ich nie wywołuje. Cichy pominięty krok, skutek inny niż w webie. Oczekiwane: w sweep_fort_captures owinąć apply_fort_capture_by_occupation watchem przed i settle po, z settle tylko gdy zdobyto co najmniej jeden fort (jak web, `if (evs.length === 0) return 0` przed settle). Dodać test K3: cud na terytorium fortu, zdobycie przez atakującego, cud przechodzi na nowego właściciela. Jeśli port tego świadomie nie robi, wpisać to do listy K8 z linią webu, ale to byłoby odstępstwo od webu i wymaga osobnej decyzji (web rozstrzyga, więc przeniesienie jest oczekiwane).
2. Lista K8 w nagłówku field_battle.rs jest nieprawdziwa. Linie 47-50 mówią, że „ścieżka bitwy nie wywołuje” apply_fort_capture_by_occupation, co przeczy kodowi (field_battle.rs:470 i :493). Oczekiwane: usunąć tę pozycję z listy odstępstw (albo oznaczyć jako przeniesioną w ca0cfd1f97) i dopisać w K8 pominięte skutki sweepFortCaptures, których port nie zapisuje, z linią webu: refreshFog (R-WEB-FORT-VISION-FOG-Q1, main.ts:16137-16139; port liczy widoczność na żądanie, więc to uzasadnione, ale ma być wpisane), markCityStateDirty i komunikaty hint (UI, poza pozycją). Po poprawce 1 pozycja o cudach znika z listy odstępstw.
3. Raport 26-operator-r5 pisze „Port robi to samo” o sweepie. To twierdzenie jest niepełne z powodu ustalenia 1 i ma być poprawione w raporcie operatora przy następnej rundzie.

Uwagi (nie blokują):
- Test k3_fort_on_battle_hex_is_captured_only_when_attacker_stands_alone sprawdza niezmiennik na 12 turach i wymaga co najmniej jednego zdobycia; ustawienie fortu jest zgodne z regułą „bez ręcznej edycji stanu bitwy”, bo bitwę otwiera komenda MoveUnit (move_unit_with_attack). Zdobycie fortu nie ma testu z cudem (ustalenie 1).
- Nazwa testu używa prefiksu k3 zamiast odniesienia do K-kryterium z dispatchu. Nit.

RUNDY: 5/10 (ocena rundy 5, ten sam ID). Nie przekroczono limitu 10 rund. Po FAIL procedura naprawcza: runda 6 (Operator), potem Evaluator i Final Control z tym samym ID.

NASTĘPNY KROK: Operator r6 (ten sam ID, ta sama gałąź): ustalenia 1-3 powyżej, test z cudem w p6_marsz_bitwa.rs, aktualizacja nagłówka field_battle.rs i K8, bramki dla zmienionych plików (suite_g08, generate.py --check, fmt, i18n-kod-en). Potem Evaluator r6 i Final Control.

DEPLOY/PUSH: NIE WYKONANO (brak push, brak PR, brak merge do wip; gra/ nietknięte; WERSJE.md nietknięte).
