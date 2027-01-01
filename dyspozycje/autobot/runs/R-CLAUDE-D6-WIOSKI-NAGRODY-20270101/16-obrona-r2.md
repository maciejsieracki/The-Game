STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101
GOAL: Odpowiedzieć na zarzuty Evaluatora rundy 2 (1-3) i poprawić kod nagród z wiosek na ścieżce gracza, bez zmian w gra/ i bez push/merge.
ZMIANY/COMMIT: 1c8aa71b2a2607c6bd7e60240c5ac87a2b02bf24 (baza 43a493c6cc). Allowlista: rust-port/engine/src/domain/village_rewards_session.rs, rust-port/engine/src/domain/playable_movement.rs, rust-port/engine/src/domain/player_research.rs. Brak zmian w gra/, brak git add -A, raport Evaluatora (15-evaluator-r2.md) nieśledzony i nie dodany do commita.

ODPOWIEDZI:

1. PRZYJMUJĘ — zarzut trafny. Przed poprawką `check_village_reward_at` zdejmowało wioskę (`feature.village = false`, przed krokiem nauki), a `check_village_rewards_along_path` zwracał `Err` przez `?`, który był gubiony w `playable_movement.rs` (`let _collected = ...`).
   Poprawka:
   - village_rewards_session.rs:108-125: zdjęcie wioski zapamiętuje `(village_before, population_before)`; logika nagrody przeniesiona do `apply_village_reward` (linia 130); przy `Err` (linia 120) wioska i populacja są przywracane, a `Err` wraca do wywołującego.
   - playable_movement.rs:747-768: `Err` z `check_village_rewards_along_path` nie jest już gubiony; zapisywany jest w `village_notice`.
   - playable_movement.rs:803-805: komunikat `Nagroda z wioski nie wykonana (...); wioska pozostaje na mapie.` jest doklejany do `state.status` po zakończeniu odcinka (sygnał dla UI/gracza).
   - player_research.rs: dodany seam testowy `FORCE_VILLAGE_SCIENCE_ERROR` (cfg(test), pub(crate)) wymuszający `Err` w `grant_village_science` przed jakąkolwiek zmianą stanu.
   Dowód testu: village_rewards_session.rs, test `failed_science_step_keeps_village_on_map`: badanie w toku, roll 0.6 (nauka), seam = true; asercje: `result.is_err()`, `has_village(&state, 2)`, populacja = 1. Wynik: PASS.

2. PRZYJMUJĘ — zarzut trafny w części merytorycznej (nauka i `current_research` dotyczą tylko głównego miejsca). Poprawka wybrała wariant „zawęź bramkę”, bo przeniesienie właściciela do `grant_village_science` wymagałoby przepięcia `plan_of`, `researched_of` i `store_player_state`, czyli całego modelu badań (poza zakresem tej rundy).
   - player_research.rs: `pub fn is_primary_human_owner(owner) -> bool { owner == human_owner_id() }` (nowa funkcja, linie dodane przed `run_turn_step`).
   - playable_movement.rs:748: `if is_human_owner(state, owner) && is_primary_human_owner(owner)`; drugie miejsce ludzkie nie dostaje nagród z wiosek.
   - Korekta nagłówka: w village_rewards_session.rs (moduł, sekcja „Luki jawne”) dopisano wprost, że hak bramkuje wyłącznie główne miejsce i że drugie miejsce ludzkie (D6-33) nie jest podpięte. Uwaga: zarzut wspominał o twierdzeniu „hot-seat nie jest podpięty” w nagłówku village_rewards_session.rs; w pliku przed poprawką takiego zdania nie było (grep po „hot”/„seat” bez trafień), więc dodano je jako nowe, jawne zastrzeżenie, a nie jako korektę istniejącego.
   Dowód: test `village_reward_gate_is_primary_human_seat_only` (owner 1 = true, owner 2 = false) oraz cytat bramki w playable_movement.rs:748.
   Skutek biznesowy (do wiadomości): drugie miejsce ludzkie przestaje dostawać złoto/jednostkę z wiosek w ścieżce gracza (wcześniej dostawało złoto i jednostkę, a naukę księgowało na głównym miejscu). To jawna luka D6-33, nie regresja poprawnie działającej funkcji.

3. PRZYJMUJĘ — jako notatka na rundę 3; NIE naprawiane w tej rundzie, bo zarzut sam stwierdza, że nie jest defektem rundy 2. Dowód stanu: village_rewards_session.rs:149 `should_exclude_unit_reward(spawn.is_some(), None, raw_owner, false)` — wartość `rewardUnitIsMilitary` nadal zahardkodowana na `false`; zmiana wraca do rundy 3 razem z modelem terytorium.

BLOKADY: brak technicznych. Luka jawna: drugie miejsce ludzkie (D6-33 HOT-SEAT) bez nagród z wiosek (pkt 2). Wykluczenie jednostki wojskowej na obcym terytorium nadal niepodpięte (pkt 3, runda 3).

TESTY:
- `cargo test --lib village_rewards` (CARGO_TARGET_DIR=/tmp/claude-0/s/681008379446/scratchpad/d6-wioski/.target, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0; w katalogu rust-port/engine): 8 passed, 0 failed (w tym nowe: failed_science_step_keeps_village_on_map, village_reward_gate_is_primary_human_seat_only).
- `cargo test --lib` (civ-engine, pełny): 289 passed, 0 failed.
- `cargo fmt -- --check`: exit 0 po rustfmt na trzech zmienionych plikach.
- `git diff --check`: czysto.
- Nie uruchamiano natywnej aplikacji Tauri; nie wykonywano npm ci ani testów frontendu (zmiany tylko w crate engine).
- Katalog .target usunięty po bramce.

RUNDY: 2/10 (obrona rundy 2)
NASTĘPNY KROK: Evaluator rundy 2 ponownie (weryfikacja pkt 1-2 i bramek), potem Final Control. Pkt 3 do rundy 3.
DEPLOY/PUSH: NIE WYKONANO
