STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Obrona po rundzie 4: odpowiedź na zarzuty 1-5 Evaluatora (23-evaluator-r4.md) z naprawą w worktree claude-wip/d6-wioski, bez integracji, bez push, bez PR, bez zmian gra/.
ZMIANY/COMMIT: 3131a686da64f8a9be4c218b1a4330b471061a10 (lokalna gałąź claude-wip/d6-wioski, baza b229531ede). Allowlista: rust-port/engine/src/domain/{village_rewards_session,playable,ai_turn_exec,village_rewards}.rs, rust-port/engine/tests/village_rewards_web_vectors.rs, rust-port/engine/tests/{p6_d4_terrain8_vectors/old-save-4-terrains.json, p6_unit_replace_l3_state_vectors/pre-etap2-state.json, p6_wire_war_pop_vectors/old_state_pre_pop.json, p6_wire_war_stores_vectors/save_pre_stores.json}. Diff: 9 plików, +69/-26. Plik 24-obrona-r4.md nie jest w commicie. Dodatkowo zmieniony tylko tymczasowo w mutacji (playable_movement.rs:748), przywrócony, cmp identyczny, git diff pusty.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — movement = 0 przy spawnie, movement_max = ruch (village_rewards_session.rs, spawn_reward_unit, ok. linii 295-298): „movement: MovementPoints::new(0.0), movement_max: ruch”. Web pin 07d2fbd72 gra/src/main.ts:31926-31936 ma `ruch, ruchLeft: 0`. Test czerwieniący przed poprawką: unit_branch_spawns_era_unit_on_free_neighbour z asercją movement == 0.0 na kodzie b229531ede dał FAILED, panicked at village_rewards_session.rs:501, „left: 3.0, right: 0.0”. Po poprawce ten test przechodzi. Odnowienie w następnej turze: nowy test unit_reward_regains_full_movement_next_turn (PlayableGame::from_state, advance_turn) — movement > 0 i movement == movement_max; odnowienie realizuje playable.rs:3374 (`unit.movement = unit.movement_max`). Test przechodzi. Wiersz K1 „jednostka, units.push: OK” w 22-operator-r4.md jest nadal wpisem historycznym; jego treść po tej poprawce jest zgodna z kodem.

2. PRZYJMUJĘ — wariant zamiast usunięcia (playable.rs:510): "villageRewardsEnabled:PARTIAL (luki: zwiadowca G6, marsz na koniec tury G7, hot-seat, wykluczenie wojsk na obcym terytorium, awans epoki z nauki, nauka AI jako pula zamiast natychmiastowego badania, komunikat UI)". Tekst jest widoczny dla użytkownika w main.ts:532-533 (frontend wyświetla listę unsupportedFeatures), więc opis luk ma sens. Zmieniono też wszystkie fixtury JSON zawierające stary tekst (4 pliki w tests/p6_*), bo test p6_unit_replace_l3_state porównuje wyjście generatora startu z fixturą: pierwszy pełny przebieg dał FAILED w zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu (tests/p6_unit_replace_l3_state.rs:388); po zmianie fixtur przebieg zielony. Wybór wariantu PARTIAL mieści się w dopisku D6 po r4 („może zostać, jeśli jego tekst mówi prawdę”); jeśli orkiestrator woli usunięcie wpisu, to jest zmiana jednej linii.

3. PRZYJMUJĘ — trzy miejsca przepisane na spójne komentarze: ai_turn_exec.rs (ok. 554-558): jeden 4-wierszowy komentarz po polsku/angielsku bez urwanego fragmentu „miejsca), a gdyby wystapil…”; village_rewards.rs (ok. 47-48, doc pick_village_reward): jedno zdanie „…exclude_unit moves the unit share to gold and tech proportionally (50:30 -> 0.625 / 0.375).”; village_rewards_session.rs (ok. 17-22, nagłówek): lista luk w jednym akapicie po angielsku, plus poprawione zdanie o HOT-SEAT (wcześniej „warunkiem … bo badania … dzialaja”). Dowód: git diff b229531ede -- tych plików; cargo fmt -- --check exit 0; git diff --check czysto.

4. PRZYJMUJĘ — nagłówek tests/village_rewards_web_vectors.rs zaktualizowany: usunięte „out of scope”/„still reports NOT_IMPLEMENTED”; opis wiringu (runda 2: ścieżka marszu gracza; runda 4: ruch AI G5); G10 opisane jako pokryte testem ręcznym spawn_search_skips_foreign_city_hex_g10 (village_rewards_session.rs, test zielony w cargo test --lib village_rewards: 11 passed), a wektory web nadal bez obcego miasta (gen.mjs:192 `cities: []`). Co do języka: raport operatora r4 (22-operator-r4.md) twierdzi, że komentarze nowego kodu są po angielsku, a diff ma polskie fragmenty; zarzut ma rację co do niezgodności opisu. Nie edytowałem 22-operator-r4.md (historia procesu). Bramki i18n-kod-en nie uruchamiałem ponownie w tej rundzie; zarzut sam stwierdza, że bramka przechodzi, więc nie zgłaszam jej złamania.

5. PRZYJMUJĘ (uzupełnienie dowodu, wykonane tu): mutacja w playable_movement.rs:748 — `if false && is_human_owner(...) && is_primary_human_owner(...)` — cargo test --test village_rewards_save_load looted_village_stays_looted -> FAILED; „panicked at tests/village_rewards_save_load.rs:107:5”, test looted_village_stays_looted_after_save_and_load_through_bridge: 0 passed, 1 failed. Plik przywrócony (cmp z kopią identyczny). Dowód dla raportu operatora r5: ten sam wynik co w 23-evaluator-r4.md.

TESTY:
- cargo test --lib village_rewards: 11 passed, 0 failed (w tym nowe/zmienione: unit_branch_spawns_era_unit_on_free_neighbour, unit_reward_regains_full_movement_next_turn, spawn_search_skips_foreign_city_hex_g10).
- Czerwień przed poprawką: unit_branch_spawns_era_unit_on_free_neighbour na b229531ede — FAILED, village_rewards_session.rs:501, left 3.0 / right 0.0.
- cargo test (pełny pakiet, --no-fail-fast, po zmianie fixtur): 6062 passed, 0 failed, 10 ignored, EXIT=0; log: /tmp/claude-0/s/681008379446/scratchpad/d6-wioski-r5-fulltest2.log. Wcześniejszy przebieg bez --no-fail-fast zatrzymał się na suite_g09 przez p6_unit_replace_l3_state (opisane w odp. 2); log pierwszego przebiegu: /tmp/claude-0/s/681008379446/scratchpad/d6-wioski-r5-fulltest.log.
- cargo clippy --all-targets -- -D warnings: Finished, bez ostrzeżeń.
- cargo fmt -- --check: exit 0. git diff --check: czysto.
- Nie uruchamiano: node tools/bramki-przed-push.mjs, bramka i18n-kod-en, bridge_contract osobno (objęte pełnym pakietem), aplikacja Tauri (zakaz).
- Target cargo usunięty po bramkach (.target w worktree nie istnieje).

BLOKADY: brak technicznych. Decyzja o wariancie tekstu flagi (odp. 2) jest w zakresie dopisku D6; orkiestrator może ją zmienić na usunięcie wpisu. Raport operatora 22-operator-r4.md pozostaje nieedytowany i zawiera nieprawdziwy wiersz K1 (odp. 1) oraz twierdzenie o angielskich komentarzach (odp. 4).

RUNDY: 4/10 (obrona runda 4; runda 5 to Operator po Evaluatorze, ten sam ID).

NASTĘPNY KROK: Evaluator rundy 5 na commicie 3131a686da64f8a9be4c218b1a4330b471061a10 (sprawdzić test czerwony przed poprawką i mutację w odp. 5), potem Final Control. Nie integrować, nie pushować, nie mergować, nie tworzyć PR.

DEPLOY/PUSH: NIE WYKONANO
