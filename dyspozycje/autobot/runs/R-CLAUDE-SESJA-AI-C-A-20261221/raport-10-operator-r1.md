STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-AI-C-A-20261221
GOAL: AI (major + PM/kopie) jako pelni gracze w state.players; advance_turn bez UnknownOwner po found_first_city; migracja starego zapisu.
ZMIANY/COMMIT: bca73cb0e1325671e876f034b9759bf28132fb4a (gałąź claude-wip/sesja-ai-c-a)
 - playable.rs: PlayableState::sync_ai_players_from_plan (idempotentne); wolane na koncu from_params_and_plan i w from_save_snapshot (migracja)
 - playable/first_city.rs: wolane na koncu found_first_city
 - nowy tests/p6_sesja_ai_c_players.rs (6 testow: kryteria 1-5 + round-trip)
 - dostosowane testy (poza allowlista, konieczne): p4_364_awaiting_seat, p6_r7k7c, p6_r7k7c_wiring_work, p6_sesja_ai_a, p6_stan_ulepszenia(+_territory), p6_ustaw_trudnosc_a, p6_wire_war_pop, p6_wire_war_stores - AI o id 2/3 jest juz w planie (add_player dawalo DuplicatePlayer), liczba graczy w p6_sesja_ai_a, power_raw w p6_wire_war_pop = liczba graczy
TESTY: PRZED (HEAD 3e09dec18, before.log): passed 4337, failed 0, ignored 1 (540 wierszy "test result"; uwaga: wspolny CARGO_TARGET_DIR z rownoleglymi tematami - mozliwe niepelne pokrycie; 575 celow w PO).
 PO: passed 4589, failed 0, ignored 2 (575 celow), cargo fmt --check OK, cargo clippy --locked --all-targets -D warnings OK. Nowe 6/6 OK.
 Pierwszy przebieg PO mial 327 "never executed" - wspolny target dir z innymi tematami nadpisywal binarki; PO zmierzone na prywatnym CARGO_TARGET_DIR (usuniety po tescie).
 Pomiar bez regresji: brak nowych FAILED vs PRZED.
BLOKADY: brak. Uwagi: (1) dyspozycja wymaga wpisu w REJESTR-RUST.md - pliku nie ma w tej bazie (istnieje na innych galeziach, nie na civ3-claude-20261220); wpis NIE zrobiony, orkiestrator wpisuje przy integracji: D1 AI w players (civilization=civ_id, name=display_name, is_human=false), D2 players = zrodlo prawdy silnika, start_plan.ai_owners = rejestr planu, sync idempotentny (start, po zalozeniu miasta, po wczytaniu); D5 kryterium 5: AI z planu sa w players juz od startu sesji (advance_turn bez miast dalej Ok - test). (2) Skutek uboczny: power_raw/wejscia wojny obejmuja teraz wszystkich graczy AI takze bez miast (zgodne z allAiOwnerIdsOnMap webu). (3) NIE_ZMIERZONO: wplyw 35 graczy na czas render_frame/city_view/siege_battle; wersja release.
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
