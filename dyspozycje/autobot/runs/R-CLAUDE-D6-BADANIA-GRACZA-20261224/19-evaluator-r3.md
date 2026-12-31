# EVALUATOR R3: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (poz. 75 D6), runda 3/5

Ocenany commit: a01d4efaf660cc13c3b8ce149683324fb78cc43a (gałąź claude-wip/d6-badania-gracza). Baza wip do diffu: e5fad4d3f (wip po merge, wskazany w WZNOWIENIU dispatchu). Pin web: 07d2fbd72 (tylko `git show` / `git archive` poza repo). Ocena w świeżym worktree na a01d4efaf, usunięty wraz z katalogiem celu cargo.

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224, runda 3/5
GOAL: Ocena zgodności z dispatchem (zakres 1–4, K1–K9, rozstrzygnięcia F1–F3 i ustalenia Evaluatora r2) oraz z webem na pinie 07d2fbd72. Ocena sceptyczna, mierzona we własnym worktree.
ZMIANY/COMMIT: Evaluator niczego nie zmienia i nie commituje. Diff względem e5fad4d3f: 30 plików (6954+, 70−). Wszystkie w allowliście: bridge.rs, domain/player_research.rs (nowy), domain/mod.rs, domain/playable.rs, domain/ai_turn_research.rs (wspólne źródło dochodu), domain/ai_turn_exec.rs (F1, podział fazy AI wokół kroku człowieka), tests/bridge_contract.rs, tests/p6_badania_gracza*.rs, tests/p6_badania_gracza_vectors/** (generator, loader, vectors.json), tests/p6_unit_replace_l3_state.rs (tylko nowe pole i i18n-allow), tests/suites/** (wyłącznie generatorem). gra/ bez zmian (0 linii). Brak zmian w bridge.rs poza dopisaniem (172+, 0−), więc istniejące komendy zachowują JSON.

## Weryfikacja ustaleń Evaluatora r2

1. Kolejność kroku człowieka (r2 ust. 1, important): NAPRAWIONE. `advance_turn` w rust-port/engine/src/domain/playable.rs:2968-2998 wywołuje `ai_turn_exec::run_ai_phase_research` (badania AI), potem `player_research::run_turn_step` (krok człowieka), potem `run_ai_phase_after_research` (reszta fazy AI). Kolejność zgodna z pinem: main.ts:38990 → 39013 → akcje AI. Test `human_and_ai_research_steps_commute_in_the_turn` (playable.rs:5992) porównuje trzy warianty kolejności.
2. Fotele (r2 ust. 2, important): AKCEPTOWANE jako jawne ograniczenie zgodnie z rozstrzygnięciem działu w dispatchu („mapa per fotel wystarcza; jawne ograniczenie; nie jest to powód do FAIL”). Nagłówek player_research.rs:24-30 opisuje to wprost, z odwołaniem do D6-33. Stan jest mapą `economy.human_research_by_owner`, komendy i krok działają na `HUMAN_OWNER_ID` (turn_war_inputs.rs:82), jak web (main.ts:39005-39011).
3. Linie pinu w tabeli K1 (r2 ust. 3, important): NAPRAWIONE. Sprawdziłem na 07d2fbd72: playerState.ts:359 (doc), :375 researchStep, :509 setPlayerResearchTarget, :607 enqueueResearchTarget, :640 dequeueResearchTarget, :656 clearResearchQueue; research.ts:596 grantTechEpokWczesniejszych; main.ts:8578, 8630, 8642, 8660, 8674 (dequeue), 8675 (enqueue), 37214-37228 (zapis), 38130 runWorldEndTurn, 38896-38900, 38956, 38990, 39013, 39016, 39023, 39057, 43587, 43733, 44904 doStartGame, 44933, 44935-44936, 46225, 46415, 46417-46421. Wszystkie zgodne z opisem w tabeli (player_research.rs:1-40).
4. Wiersz „load” (r2 ust. 4, nit): NAPRAWIONE. Tabela opisuje, że web nie resetuje celu gracza głównego (main.ts:46415), a port po wczytaniu ma cel pusty (zgodne z przeładowaniem strony).
5. Test mostu na zwykłej nowej grze (r2 ust. 5, nit): NAPRAWIONE. rust-port/engine/tests/p6_badania_gracza_bridge.rs:109-160 (`research_commands_work_on_a_plain_new_game`, `research_query_works_after_founding_the_first_city_on_a_plain_game`) używa `PlayableGame::new` i `found_first_city(None)`.
6. Literał „Obróbka drewna” bez dopisku (r2 ust. 6, nit): NAPRAWIONE. p6_unit_replace_l3_state.rs (~linia 376) ma `// i18n-allow: web tech name from game data`.
7. Polskie komentarze w generatorze (r2 ust. 7, nit): CZĘŚCIOWO. generator.mjs nie zawiera polskich znaków i ma komentarze po angielsku. Pozostają ostrzeżenia checkera (pkt 2 poniżej).
8. Dowód bramki cargo +1.88.0 check dla src-tauri (r2 ust. 8, nit): CZĘŚCIOWO. Dowód z r2 (14-operator-r2 / 16-obrona-r2), przed zmianami r3. Pkt 3 poniżej.

Rozstrzygnięcia F2 i F3 (po Final Control r2):
- F2 (rollback ścieżki błędu kroku człowieka): NAPRAWIONE. playable.rs:2977-2995 przywraca ten sam zestaw migawek co niekompletna kolejka faz (kolejka, wojna, ekonomia, stores, koniec gry, flaga, ever_owned, jednostki, miasta, city_prod, mapa, hex_clearing). Test `research_turn_tests::failed_human_step_rolls_back_the_whole_turn` (player_research.rs; w lib: 4 passed) sprawdza całość stanu (`state() == before`). Seam `FORCE_STEP_ERROR` jest pod `#[cfg(test)]` (player_research.rs:364-367), więc nie działa w buildzie produkcyjnym.
- F3 (nazwa startu gry): NAPRAWIONE. Wiersz „start of a new game” wskazuje doStartGame main.ts:44904 i grantTechEpokWczesniejszych w main.ts:44933 (zweryfikowane).
- F1 (allowlista ai_turn_exec.rs): w allowliście dispatchu od c9c00a417 (sprawa techniczna działu). Zmiana 27 linii ogranicza się do podziału fazy AI wokół kroku człowieka, bez zmiany zachowania poza kolejnością. Zostawiam do potwierdzenia przez Final Control (zob. Notatki).

## Weryfikacja kryteriów K (własny pomiar, worktree a01d4efaf)

- K1 (tabela webu): zgodna, linie zweryfikowane (powyżej).
- K2 (komendy na nowej grze, JSON bez zmian, bridge_contract zielony): OK. bridge_contract: 66 passed. Nowe komendy (set_research_target, enqueue_research_target, dequeue_research_target, reorder_research_plan, get_human_research) dopisane na końcu. Istniejące komendy bez zmian w bridge.rs (0 usuniętych linii).
- K3 (wektory z generatora uruchamiającego kod pinu): OK. Ponowne uruchomienie generator.mjs na `git archive 07d2fbd72 gra/src gra/data` (poza repo, esbuild z scratchpadu) daje plik BAJT W BAJT identyczny z vectors.json (cases 18, ops 123). Pokryte: pełny plan (RESEARCH_QUEUE_MAX), duplikat, pozycja z niespełnionym warunkiem pomijana przy awansie, usunięcie aktywnego celu, zmiana kolejności (także indeks poza zakresem), kilka technologii w jednym kroku, brak celu, trzy tempa i trudności (granica koszt/koszt−1).
- K4 (odmowy bez zmiany stanu, klient podaje tylko id): OK. Testy `refused_commands_leave_the_state_unchanged`, `target_without_met_prerequisites_is_refused`, `full_plan_refuses_one_more_item_without_change`, `reorder_moves_items_and_bad_indices_are_refused` (tests/p6_badania_gracza.rs). Komendy przyjmują tylko `tech_id` lub indeksy.
- K5 (tura kończy badanie przez advance_turn, potem budynek i ulepszenie odrzucane wcześniej są przyjmowane): OK. tests/p6_badania_gracza.rs:389 `research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands`. Pula ustawiona przez `set_human_research_pool_for_scenario` (nazwa i komentarz mówią, że to wartość scenariusza); technologia zbadana przez advance_turn. Przed badaniem obie komendy są odrzucane przez bramkę technologii.
- K6 (zapis/odczyt/dalsza tura = stan bez zapisu; cel nie zapisany; stary zapis bez pól): OK. Testy `save_load_and_the_next_turn_match_the_game_without_save`, `save_keeps_pool_current_and_queue_but_not_the_explicit_target`, `explicit_target_that_is_not_current_is_lost_on_load_as_after_a_page_reload`, `save_without_research_loads_with_the_starting_research_values`. Suite g11: p6_unit_replace_l3_state poprawiony tylko o nowe pole.
- K7 (niedokończona tura cofa badania człowieka; badania AI bez łagodzenia): OK. `incomplete_turn_rolls_back_the_human_research_step` (playable.rs:5919) i F2. Badania AI: istniejące testy zielone bez zmiany asercji.
- K8 (blokada w bitwie oblężniczej): OK. `ensure_no_siege_battle` w czterech komendach (playable.rs:2638-2664); test `research_commands_are_refused_during_a_siege_battle_and_leave_the_state_unchanged`.
- K9 (lista luk wobec webu z plikiem i linią): OK. Nagłówek player_research.rs:24-44 wymienia D6-36 (playerState.ts:444-445, main.ts:39016, 39023-39057), D6-17 (city_economy_science, main.ts:38956 i 38983), D6-50 (main.ts:39023, 39057), D3 (main.ts:8578, 8615) i ograniczenie fotela. Linie sprawdzone na pinie.

Testy wykonane przez Evaluatora (worktree a01d4efaf, cargo +1.100.1, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2):
- `cargo test --lib research`: 4 passed, 0 failed (w tym failed_human_step_rolls_back_the_whole_turn).
- `cargo test --test suite_g04`: 379 passed, 0 failed, 4 ignored (zawiera p6_badania_gracza*, replay, bridge).
- `cargo test --test suite_g05`: 401 passed, 0 failed (moduły multiwar3 przeniesione z g04 do g05 przez generator, liczba testów nie spada).
- `cargo test --test suite_g11`: 509 passed, 0 failed (w tym p6_unit_replace_l3_state).
- `cargo test --test bridge_contract`: 66 passed, 0 failed.
- `python3 tests/suites/generate.py --check`: OK. `python3 -m unittest tests/suites/test_generate.py`: OK.
- `cargo +1.100.1 fmt -- --check`: exit 0.
- `git diff --check e5fad4d3f HEAD`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD`: 0 blokad, 38 ostrzeżeń (nieblokujące, pkt 2 poniżej).
- Generator wektorów: bajt w bajt zgodny z vectors.json.
- NIE powtórzono: pełny `cargo test` engine (Operator r3: 5833 passed, 0 failed, 8 ignored, EXIT 0), clippy, testy klienta, `cargo +1.88.0 check` (engine i src-tauri), pełny `bramki-przed-push.mjs`. Nie było sygnału, że któraś z tych bramek jest czerwona.

## USTALENIA (ponumerowane, plik:linia, poprawka)

1. [nit, doc] rust-port/engine/src/domain/playable.rs:2634-2635: dokumentacja `/// P6-WIRE-WAR-R7K7-C: ustawia pule Pracy wlasciciela ...` została nad nowym blokiem komend badań i teraz opisuje `set_research_target` (linia 2638). Funkcja `set_owner_praca_pool` (linia 2685) nie ma dokumentacji. Poprawka: przenieść dwie linie `P6-WIRE-WAR-R7K7-C` (2634-2635) bezpośrednio nad `pub fn set_owner_praca_pool` (2685), a blok `R-CLAUDE-D6-BADANIA-GRACZA` (2636-2683) zostawić nad własnymi funkcjami, bez zmiany kodu.

2. [nit, zasada języka] Ostrzeżenia checkera `check-new-code-en` (38, wzrost z 36 w r2; checker nieblokujący, krok i18n-kod-en zielony): polskie słowo „GRACZ/gracz” w nowych linii kodu i komentarzy: rust-port/engine/src/bridge.rs:112, 116, 119, 121, 124, 865, 1061, 1438; rust-port/engine/src/domain/playable.rs:922, 1648, 2094, 2636, 2643, 2649, 2655, 2665, 2672, 2679, 2897, 2971, 2978 (identyfikator tematu w komentarzu), 2988 (pole `gracz_kiedys_mial_miasto`, istniejąca nazwa przeniesiona w nowej linii); rust-port/engine/src/domain/player_research.rs:1, 17; rust-port/engine/tests/p6_badania_gracza.rs:1, p6_badania_gracza_bridge.rs:1, p6_badania_gracza_replay.rs:1-2, 15; rust-port/engine/tests/p6_unit_replace_l3_state.rs:358, 367; rust-port/engine/tests/suites/g04.rs:40-45 (nazwy modułów i ścieżki plików). Poprawka: przetłumaczyć komentarze i literały na angielski (np. „player” zamiast „gracz”) w liniach dodanych przez temat, a nazwy plików i identyfikator tematu wpisać jako jawny wyjątek w raporcie (dopisek `i18n-allow` lub wpis w tools/i18n/kod-en-dopuszczenia.tsv) albo zostawić z uzasadnieniem w raporcie Operatora. Nazwy plików p6_badania_gracza* należy rozstrzygnąć razem z konwencją istniejących p6_dyplomacja_* (Final Control).

3. [nit, dowody bramek] Raport Operatora r3 (18-operator-r3.md) podaje częściowy przebieg `node tools/bramki-przed-push.mjs --base e5fad4d3f` (zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy; nie uruchomione: bridge-contract-cjs, engine-clippy, engine-testy, client-testy, client-clippy, src-tauri-clippy). Engine-clippy, engine-testy i client-testy wykonano ręcznie (EXIT 0), ale `cargo +1.88.0 check` dla src-tauri podano tylko jako dowód z r2, sprzed zmian r3 (fb9d2281d). Zmiany r3 są wewnętrzne silnika, a src-tauri tylko konstruuje `EngineCommand` (nie robi wyczerpującego dopasowania), więc ryzyko jest małe. Poprawka: przed Final Control uruchomić `cargo +1.88.0 check --locked --lib` w src-tauri i dopisać wynik do raportu, albo zapisać, że nie wykonano, z powodem. Bez tego Final Control ma tylko dowód z r2.

## NOTATKI (nie są ustaleniami do poprawki)

- F1: rozszerzenie allowlisty o ai_turn_exec.rs jest zapisane w dispatchu (c9c00a417) jako „sprawa techniczna działu”, nie decyzja właściciela. Zmiana mieści się w tym rozszerzeniu, więc nie jest naruszeniem allowlisty. Final Control powinien potwierdzić, że dispatch ma to rozstrzygnięcie.
- Ograniczenie fotela (pkt 2 r2) jest akceptowane zgodnie z dispatchem; nie jest powodem do FAIL. Port ma jednego człowieka (HUMAN_OWNER_ID), a wielu ludzkich foteli czeka na D6-33.
- Przed zmianami tematu (pre-existing): niekompletna kolejka faz w advance_turn (playable.rs, gałąź `phases.len() != PHASE_COUNT`) i ścieżki błędu faz Diplomacy/Economy nie cofają `stores.ai_research_current_by_owner` ani wszystkich migawek. Operator r3 zgłosił to jako poza zakresem. Nie blokuje K7, bo K7 dotyczy badań człowieka, a te są cofane (economy i researched set).
- Brak wartości dochodu nauki gracza (0 do D6-17) i brak premii trudności dla człowieka są zgodne z dispatchem i z webem (sprawdzono: premia trudności tylko dla AI, main.ts:38983).

Porównanie z dispatchem: allowlista OK, gra/ bez zmian, K1-K9 spełnione w zakresie dopuszczonym przez dispatch, rozstrzygnięcia F1-F3 zrealizowane, ustalenia r2 1-7 zamknięte, ustalenie 8 częściowo (pkt 3 powyżej). Brak wady blokującej (żadnej z listy „CO JEST WADĄ” w dispatchu). Ustalenia 1-3 to nity; zgodnie z dispatchem nie blokują, ale Obrona powinna je naprawić przed Final Control.

BLOKADY: brak blokad po stronie Evaluatora. Nie było potrzeby zewnętrznych zasobów.
RUNDY: 3/5 (ocena). Po PASS-WITH-NOTES: Obrona naprawia pkt 1-3 na tym samym ID i gałęzi, potem Final Control r3.
NASTĘPNY KROK: Operator/Obrona r3 (nity 1-3), następnie Final Control. Bez integracji i bez deployu.
DEPLOY/PUSH: NIE WYKONANO
