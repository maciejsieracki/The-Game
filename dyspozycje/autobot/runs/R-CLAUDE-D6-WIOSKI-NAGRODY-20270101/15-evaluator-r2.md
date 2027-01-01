STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72). Ocena rundy 2 (commit 43a493c6cc): zakres diffu, kryteria K1-K4 zmierzone samodzielnie w świeżym worktree, sprawdzenie wad w zakresie tematu. Temat NIE jest zamknięty.
ZMIANY/COMMIT: Oceniany commit 43a493c6cc76934ce63b3ca62ae8b12f351b0bdf (gałąź claude-wip/d6-wioski). Zakres względem 2987c46c2d (poprzednia runda ewaluacji): 7 plików, wszystkie w allowliście: rust-port/engine/src/domain/mod.rs (+1), playable_movement.rs (+22/-1, hook w execute_march_segment_for_unit), player_research.rs (+31, grant_village_science, current_research), village_rewards.rs (tylko doc), village_rewards_session.rs (nowy, +552, 6 testów), tests/village_rewards_web_vectors.rs (tylko doc-nagłówek), runs/.../14-operator-r2.md. Brak zmian w gra/, src-tauri/, Cargo.toml, bridgeTypes, bridge.rs, mapgen, render_frame. git diff --check: OK. Ewaluator nie zmieniał kodu i nie commitował. Worktree oceny (detached 43a493c6cc) usunięty, CARGO_TARGET_DIR usunięty.

TESTY (wykonane samodzielnie w świeżym worktree 43a493c6cc):
- cargo test -j 2 --lib village_rewards: 6 passed, 0 failed (gold_branch_grants_pinned_amount_and_clears_village, looted_village_does_not_reward_again, unit_branch_spawns_era_unit_on_free_neighbour, tech_branch_without_research_falls_back_to_gold, move_unit_over_village_loots_it_and_serde_keeps_it_looted, spawn_search_skips_foreign_city_hex_g10).
- cargo test -j 2 --test suite_g06 village_rewards: 8 passed, 0 failed.
- cargo test -j 2 --test bridge_contract: 70 passed, 0 failed.
- cargo clippy -j 2 --lib --tests -- -D warnings: bez błędów i ostrzeżeń (Finished).
- Pełnego pakietu silnika (6021 testów, podawanych przez operatora) nie uruchomiono ponownie przy tej ocenie; przyjęto wynik operatora jako niezweryfikowany w tej rundzie.
- Kontrola porównawcza z webem (czytane z git show 07d2fbd72:gra/src/main.ts:31794-31990 i gra/src/game/villageRewards.ts): kolejność (spawn liczony przed losowaniem, roll kategorii, roll kwoty tylko dla zlota/fallbacku), usunięcie wioski przed nagrodą, fallbacki G1/G2, tempo świata dla jednostki, zapis map.features w PlayableState (serde) - zgodne z opisem.

BLOKADY (kryteria końca, stan faktyczny):
- K1 PARTIAL (deklarowane przez operatora, potwierdzone): brak AI/miasta-państwa (G5), zwiadowcy (G6), awansu epoki z nauki, komunikatu/zdarzenia UI, wykluczenia terytorialnego (patrz uwaga 3 niżej). Ścieżka gracza na marszu: obecna.
- K2 NIE ZROBIONE: pomiar sekwencji losowań uruchomionym kodem web nie wykonany (operator deklaruje; ewaluator nie mierzył). Test gold_branch potwierdza tylko kolejność w porcie.
- K3 PARTIAL: playable.rs:510 villageRewardsEnabled:NOT_IMPLEMENTED nadal obecne (zgodnie z deklaracją; bez AI/zwiadowcy usunięcie byłoby fałszywe). Test zapisu idzie przez serde stanu, nie przez save_json/load_json (cfg(not(test))).
- K4 PARTIAL: clippy, bridge_contract, suite_g06 zielone; pełny pakiet i "szybkie bramki" nie zmierzone w tej ocenie.

FINDINGS (wady w zakresie tematu, do naprawy przez Operatora):
1. rust-port/engine/src/domain/playable_movement.rs:752 - `let _collected = village_rewards_session::check_village_rewards_along_path(...)` zwraca `Result<bool, PlayableError>`, a wynik Err jest cicho odrzucany (brak `?` ani obsługi). Scenariusz: `check_village_reward_at` najpierw usuwa wioskę z `map.features` (session.rs, przed `grant_village_science`/`research_data()`/`replace_difficulty_of`), potem wywołanie zwraca Err -> wioska znika, nagroda nie jest przyznana, marsz idzie dalej bez sygnału. Komentarz w linii 751 uzasadnia ignorowanie tylko wartością bool, nie błędem. Oczekiwana poprawka: propagować błąd (`?` albo mapowanie na `MarchSegmentOutcome` z powodem), albo zmienić kolejność tak, by usunięcie wioski następowało dopiero po operacjach, które mogą się nie udać (lub wycofywać zmianę przy Err), i dodać test wymuszający Err (np. nieprawidłowe dane badań) sprawdzający, że wioska pozostaje na mapie.
2. rust-port/engine/src/domain/player_research.rs (grant_village_science, ok. linia 398-417) używa `human_owner_id()` (stała HUMAN_OWNER_ID), podczas gdy `current_research(state, owner)` w tej samej ścieżce czyta plan `owner`. Bramka hooka w playable_movement.rs:744 to `is_human_owner(state, owner)` (dowolny gracz ludzki w `players`), a nie stała, więc przy drugim graczu ludzkim (hot-seat) postęp nauki trafia do planu gracza domyślnego, a badana jest sprawdzana dla właściciela wioski. Komentarz w village_rewards_session.rs (nagłówek i luki) twierdzi, że hot-seat nie jest podpięty, co nie zgadza się z faktyczną bramką. Oczekiwana poprawka: przekazać `owner` do grant_village_science (zamiast human_owner_id) albo zawęzić bramkę do właściciela stałego i poprawić komentarz; dodać test z drugim graczem ludzkim lub jawnie zadeklarować lukę w zakresie bramki.
3. (Uwaga do Operatora, nie wada kodu w tej rundzie) village_rewards_session.rs:`should_exclude_unit_reward(spawn.is_some(), None, raw_owner, false)` - parametr `rewardUnitIsMilitary` jest na sztywno `false`, a web liczy go z `isVillageRewardUnitMilitary(era)`. Luka jest deklarowana, ale przy wejściu modelu terytorium trzeba zmienić to wywołanie; proszę zapisać to jako punkt do rundy 3.

NOTATKI (zgodne z deklaracją, bez wymaganej zmiany w tej rundzie):
- Ścieżka trasy: hook używa `move_path` po przycięciu do limitu stosu (playable_movement.rs:721-743), web G4 używa trasy przed przycięciem. Różnica deklarowana w komentarzu; nie jest zgodnością 1:1.
- Era: port używa `floor(owner_epoch)`, web `player.era` (całkowity). Deklarowane do weryfikacji.
- Poprzednia ustalenie 1 ewaluatora z rundy 1 (nagłówek testu: "no pick/gold/spawn function", odwołanie do nieistniejącego 16-obrona-r2.md) - ZAMKNIĘTE w 43a493c6cc: nagłówek zaktualizowany, brak odwołania do 16-obrona-r2.md (grep czysty).
- Poprzednie ustalenie 2 ewaluatora z rundy 1 (G10 bez wektora web) - NIE zamknięte: gen.mjs nadal daje cities: [], test G10 jest ręczny; operator deklaruje to jako otwarte.
- Wywołania i kolejność losowania w web: web używa Math.random bez ziarna, port strumienia village_rolls(seed, tura, q, r); zgodność sekwencji wymaga pomiaru K2 (otwarte).

RUNDY: 2/10 (runda 2 ewaluowana; temat otwarty)
NASTĘPNY KROK: Operator runda 3 - usunąć wady 1 i 2 z sekcji FINDINGS (z testem dla Err), domknąć G5/G6 wg planu 14-operator-r2.md, wektor G10 w gen.mjs, pomiar K2 na kodzie web poza gra/, zapis przez save_json/load_json z testem integracyjnym. Dopiero po tym Final Control. Ewaluator nie integruje ani nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
