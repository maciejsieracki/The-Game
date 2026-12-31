# Final Control r2: R-CLAUDE-D6-BADANIA-GRACZA-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6)
GOAL: Gracz przez komendy silnika wybiera cel badań i układa plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72): zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia i przetrwa zapis i odczyt.
ZMIANY/COMMIT: Stan oceniany: 77e15be2f1cc4fbe7c529f88a5c7f6fcb0361877 (gałąź claude-wip/d6-badania-gracza). Final Control nie zmienił kodu i nie commitował. Zakres tematu względem wip e5fad4d3f: 29 plików, z czego 5 w katalogu runs (dispatch, raporty Operatora i Evaluatora, obrona r2). Poza allowlistą: `rust-port/engine/src/domain/ai_turn_exec.rs` (F1).
TESTY: patrz sekcja 2 i 4 (pomiary Final Control na świeżym worktree fc--BADANIA-GRACZA-20261224-r2).
BLOKADY: F1 (allowlista), F2 (ścieżka błędu kroku człowieka cofa tylko część tury, komentarz twierdzi inaczej, brak testu), F3 (nazwa funkcji w tabeli K1). K9 nie da się zmierzyć w tym zakresie (sekcja 3).
RUNDY: 2/5
NASTĘPNY KROK: Runda 3 (ten sam ID, ta sama gałąź): F3 i F2 poprawić w kodzie i komentarzu, dodać test ścieżki błędu. F1 zamknie właściciel przez rozszerzenie allowlisty dispatchu o `rust-port/engine/src/domain/ai_turn_exec.rs` (decyzja, DO DECYZJI CZŁOWIEKA) albo wskazać inną drogę. Potem Evaluator, Final Control, integracja.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Świeży worktree: `git worktree add --detach .../fc--BADANIA-GRACZA-20261224-r2 77e15be2f` (usunięty po raporcie).
- Baza tematu: merge-base z f27e30ae6 = f27e30ae6. Wip e5fad4d3f jest przodkiem 77e15be2f (włączony). Zakres tematu liczony od e5fad4d3f (`git diff --name-status e5fad4d3f HEAD`).
- Piny weba: `git show 07d2fbd72:...` (main.ts, playerState.ts, research.ts). Numery linii z tabeli w `rust-port/engine/src/domain/player_research.rs` sprawdzone na pinie.
- Katalogu raportów nie czytałem (tylko nazwy plików, bez treści), zgodnie z zakresem zadania.

## 2. Kryteria końca K1-K9 (pomiar na 77e15be2f)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela webu z liniami dla czterech akcji, startu, końca tury, zapisu i odczytu | `git show 07d2fbd72:gra/src/game/playerState.ts` i `main.ts`, sprawdzone linie: setPlayerResearchTarget 509, enqueueResearchTarget 607, dequeueResearchTarget 640, clearResearchQueue 656, researchStep 375 (komentarz od 359), selectPlayerResearchSlug 8578/8580, enqueueOrSetPlayerResearchSlug 8630, dequeuePlayerResearchSlug 8642, reorderPlayerResearchQueue 8660, dequeue/enqueue przy zmianie kolejności 8674-8675, runWorldEndTurn 38130, krok człowieka 39013, endActiveHumanTurn 43587 i wywołanie 43733, graczeSave 37214-37228, restoreGameFromSave 46225, pętla 46414-46421, primary seat 46415, resety celu 27421/44935/45297/45663/45897. Wszystkie linie zgodne z pinem. Błędna nazwa: wiersz startu gry podaje `newGame`, a funkcja pod linią 44933 to `doStartGame` (main.ts:44904). | niespełnione (F3: jedna nazwa do poprawy, linie poprawne) |
| K2 most: komendy na zwykłej nowej grze, JSON istniejących komend bez zmian, bridge_contract zielony, nowe komendy na końcu | `cargo +1.100.1 test --locked --test suite_g04 p6_badania_gracza`: 59 passed (w tym `research_commands_work_on_a_plain_new_game` i `research_query_works_after_founding_the_first_city_on_a_plain_game`, p6_badania_gracza_bridge.rs:120 i :151). `cargo +1.100.1 test --locked --test bridge_contract`: EXIT 0. `git diff e5fad4d3f HEAD -- rust-port/engine/src/bridge.rs \| grep '^-'`: brak usuniętych linii. Pięć nowych komend dopisanych na końcu COMMAND_KINDS (indeksy 34-38). | spełnione |
| K3 wektory z generatora uruchamiającego kod pinu, bez ręcznej edycji, z wymaganymi przypadkami | Regeneracja: `git archive 07d2fbd72 gra/src gra/data` do katalogu poza repo, `node --experimental-transform-types .../generator.mjs --web ... --esbuild .../esbuild --rust-tech ... --out <scratchpad>`: EXIT 0, "cases 18 ops 123". `cmp` z `vectors.json`: IDENTYCZNE. Przypadki: plan-full-refusals-and-reorder (pełny plan, duplikat, usunięcie aktywnego celu, zmiana kolejności), finish-skips-unmet-queue-item, several-techs-in-one-step, no-target-first-available, reorder-several-items, 3 tempa x 3 trudności (pace-*-difficulty-*). Replay w suite_g04 zielony. | spełnione |
| K4 odmowy bez zmiany stanu: nieznana, zbadana, niespełniony warunek, plan pełny, zły indeks; klient podaje tylko id | Testy zielone w suite_g04: refused_commands_leave_the_state_unchanged (nieznana, duplikat, nie w planie), target_without_met_prerequisites_is_refused (NotAvailable), starting_epoch_grants_earlier_techs_and_they_are_refused_as_targets (AlreadyResearched), full_plan_refuses_one_more_item_without_change (PlanFull), reorder_moves_items_and_bad_indices_are_refused (IndexOutOfRange). Komendy mostu przyjmują tylko tech_id, from_index, to_index (bridge.rs, nowe warianty). | spełnione (uwaga U4: bramka budynku przy ustawianiu celu nie ma osobnego testu; odmowa NotAvailable obejmuje wszystkie warunki) |
| K5 test przez advance_turn: pula wstawiona jawnie, tura zalicza badanie, potem budynek i ulepszenie odblokowane | research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands (p6_badania_gracza.rs:389) zielony. Pula ustawiona przez set_human_research_pool_for_scenario (opisana jako wartość scenariusza). Technologie zdobyte przez advance_turn (asercja researched_set). Przed badaniem odmowa technologiczna (is_tech_refusal). Po turze przyjęte enqueue_city_production(Budynek) i build_improvement. | spełnione |
| K6 zapis, odczyt i dalsza tura jak bez zapisu; stary zapis bez nowych pól | save_load_and_the_next_turn_match_the_game_without_save (p6_badania_gracza.rs:440), explicit_target_that_is_not_current_is_lost_on_load_as_after_a_page_reload (:473), save_without_research_loads_with_the_starting_research_values (:503), fresh_game_save_has_no_research_key (:332). Wszystkie zielone. Cel jawny ma `#[serde(skip)]` (player_research.rs). | spełnione |
| K7 niedokończona tura cofa badania człowieka; badania AI bez zmian | incomplete_turn_rolls_back_the_human_research_step (playable.rs:5906) zielony. `cargo +1.100.1 test --locked --lib`: 272 passed, 0 failed. Diff ai_turn_research.rs: wyłącznie zmiana nazwy funkcji (ai_city_economy_science -> city_economy_science), bez zmian testów AI. Ścieżka błędu kroku człowieka (playable.rs:2974-2986) nie cofa całej tury i nie ma testu (F2). | spełnione dla kolejki niekompletnej; ścieżka błędu niespełniona (F2) |
| K8 blokady w bitwie oblężniczej jak w D6-29a | research_commands_are_refused_during_a_siege_battle_and_leave_the_state_unchanged (p6_badania_gracza.rs:589) zielony. Cztery metody (set_research_target, enqueue, dequeue, reorder_research_plan) wołają ensure_no_siege_battle. | spełnione |
| K9 lista luk wobec webu dla D3 i tematów 17, 36, 50, z plikiem i linią | NIE MIERZONE, patrz sekcja 3 (powód: lista żyje w katalogu raportów, którego nie czytam). Częściowo w kodzie: nagłówek player_research.rs wymienia D6-36 (sekcja "Scope and gaps"), D6-17 i D6-33 bez linii pinu; nie wymienia D6-50 ani ekranów D3. | nie da się zmierzyć w tym zakresie |

## 3. Kryteria nie mierzone

- K9 w całości: lista luk z plikiem i linią jest w raporcie (katalog runs). Zgodnie z zakresem nie czytam katalogu raportów. Do potwierdzenia przez Operatora w raporcie: D6-50 i D3 w nagłówku modułu nie są wymienione.
- Dispatch, dopisek "raport w commicie": obecność potwierdzona (`git ls-tree` na gałęzi: 16-obrona-r2.md). Treść nie czytana.
- Bramki nie uruchomione przez Final Control: `node tools/bramki-przed-push.mjs --base e5fad4d3f` (wymaga frontendu), pełny `cargo test --no-fail-fast` silnika, testy rust-port/client, clippy --all-targets z gpu3d. Wyniki Operatora nie były przeze mnie weryfikowane poza wskazanymi poniżej.

## 4. Pozostałe pomiary (dopiski rund i bramki)

| pomiar | polecenie i wynik |
|---|---|
| Kolejność badań AI, człowieka, reszty fazy AI (dopisek WZNOWIENIE pkt 1) | playable.rs:2974-2986 zgodny z kodem; test human_and_ai_research_steps_commute_in_the_turn (playable.rs:5944) zielony w `--lib`. |
| Allowlista | `git diff --name-status e5fad4d3f HEAD`: wszystkie pliki w allowliście, poza `rust-port/engine/src/domain/ai_turn_exec.rs` (M, 27 zmienionych linii, F1). Pliki `tests/suites/**` zmienione wyłącznie generatorem. |
| Generator suites | `python3 tests/suites/generate.py --check`: "OK: grupy i Cargo.toml zgodne z generatorem"; `python3 -m unittest tests/suites/test_generate.py`: 7 tests OK. |
| i18n nowego kodu | `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --mode error`: EXIT 0, 0 trafień. `--mode warn`: 36 ostrzeżeń (zgodnie z odpowiedzią na zarzut 7). |
| Testy silnika | `cargo +1.100.1 test --locked --lib`: 272 passed. `--test suite_g04 p6_badania_gracza`: 59 passed. `--test bridge_contract`: EXIT 0. `--test suite_g11 p6_unit_replace_l3_state`: 13 passed. |
| Kompilacja 1.88 | `cargo +1.88.0 check --locked --lib` w rust-port/engine: EXIT 0. W src-tauri: EXIT 0, 0 ostrzeżeń. |
| Clippy i fmt | `cargo +1.100.1 clippy --locked --lib -- -D warnings` w src-tauri: EXIT 0. `cargo +1.100.1 fmt --check` w engine i src-tauri: EXIT 0. `git diff --check e5fad4d3f HEAD`: EXIT 0. |
| Wektory | `cmp` regenerowanego vectors.json z repo: identyczne. |

## 5. Orzeczenie per zarzut

1. NAPRAW. Kolejność jak web wykonana (playable.rs:2974-2986), cofanie migawką stores/economy/war/phase_queue przy błędzie kroku, test zielony. Nowe ustalenia F1 i F2 dotyczą tej zmiany.
2. NAPRAW (jawne ograniczenie zgodne z decyzją działu). Wpisane w nagłówku player_research.rs (sekcja "Explicit limitation"). HUMAN_OWNER_ID = 1 potwierdzone (turn_war_inputs.rs:82). Web prowadzi krok badań tylko dla głównego fotela (main.ts:39005-39011), co potwierdzono. Zakres 1 spełniony dla jednego fotela, nie zamknięty.
3. NAPRAW częściowo. Linie poprawione i sprawdzone na pinie (509, 607, 640, 656, 375; 8674-8675; 38130; 39013; 43587/43733). Nazwa `newGame` w wierszu startu jest błędna (F3). Odpowiedź o korekcie tabeli jest prawdziwa tylko co do linii.
4. NAPRAW. Potwierdzone: restoreGameFromSave (main.ts:46225), pętla 46414-46421, primary seat = live `player` (main.ts:46415), resety celu tylko w 27421, 44935, 45297, 45663, 45897. Opis wiersza "load" i komentarz pola są zgodne z pinem. Test przemianowany (p6_badania_gracza.rs:473).
5. NAPRAW. Testy na zwykłej nowej grze (PlayableGame::new i found_first_city(None)) istnieją (p6_badania_gracza_bridge.rs:120 i :151) i są zielone.
6. NAPRAW. Literał w p6_unit_replace_l3_state.rs:376 ma dopisek i18n-allow, brak `\u{f3}`. Suite_g11: 13 passed.
7. NAPRAW. Komentarze generator.mjs po angielsku (brak znaków niełacińskich w pliku). Regeneracja z pinu: vectors.json identyczny. check-new-code-en: 0 blokad, 36 ostrzeżeń.
8. NAPRAW. Engine 1.88 check EXIT 0; src-tauri 1.88 check EXIT 0 (0 ostrzeżeń); clippy 1.100.1 src-tauri lib EXIT 0; fmt EXIT 0. Uczciwie pominięte bramki (gpu3d all-targets, client 1.88) przyjmuję jako opis, nie powtarzam ich.

## 6. Ustalenia do naprawy

1. F1 (allowlista, blokada z dispatchu "naruszenie allowlisty"). `rust-port/engine/src/domain/ai_turn_exec.rs` zmieniony o 27 linii (nowe pub funkcje `run_ai_phase_research` i `run_ai_phase_after_research`, podział `run_phase_with` na `run_phase_body`). Plik nie jest w allowliście. "playable.rs i jego podmoduły" nie obejmuje siostrzanego modułu `domain/ai_turn_exec.rs` (domain/mod.rs:17). Odpowiedź na zarzut 1 tego nie zgłasza. Rozwiązanie wymaga decyzji właściciela: rozszerzenie allowlisty o ten plik (DO DECYZJI CZŁOWIEKA). Bez tego zmiana podziału nie jest możliwa w dozwolonych plikach, bo funkcje `run_phase_body`, `ai_owner_list` i `complete_ai_recruitment` są prywatne w ai_turn_exec.
2. F2 (ścieżka błędu kroku człowieka). playable.rs:2974-2986: przy `Err` z `run_turn_step` przywracane są tylko phase_queue, war, economy i stores, po czym następuje `return Err`. Wcześniej w tej samej wywołaniu faza Economy zmienia stan (tick_hex_clearing, playable.rs:3863, zmienia hex_clearing i mapę), a faza oblężenia zmienia miasta i jednostki (run_siege_turn). Te zmiany nie są cofane na tej ścieżce. Gałąź `phases.len() != PHASE_COUNT` (playable.rs:2999-3008) cofa je wszystkie. Ponowne advance_turn po Err zastosowałoby tick i oblężenie drugi raz. Komentarz w playable.rs (blok "Order of the end-of-turn research") mówi "rolled back with the rest", co dla tej ścieżki jest nieprawdziwe. Ścieżka nie ma testu. Błąd kroku wymaga błędu danych (research_data, replace_difficulty_of, cost), więc w normalnej grze to ryzyko jest latentne. Naprawa: cofać ten sam zestaw migawek co gałąź niekompletnej kolejki (albo wykryć błąd przed mutacjami), poprawić komentarz i dodać test wymuszający błąd kroku.
3. F3 (tabela K1). W nagłówku player_research.rs, wiersz "start of a new game": zmienić `newGame` na `doStartGame` (main.ts:44904). Linia 44933 i 44935-44936 są poprawne.

Uwagi (bez wymogu poprawki przed integracją):
- U1. Zmiana kolejności: port czyści cel i kolejkę i wstawia plan ponownie (player_research.rs, `reorder`), web używa dequeue i enqueue (main.ts:8674-8675). Równoważność sprawdzona: dequeueResearchTarget (playerState.ts:640) przy usuwaniu celu awansuje kolejkę, enqueueResearchTarget (607) przy pustym celu ustawia cel. Wektory K3 są identyczne. Opis w tabeli jest uczciwy.
- U2. Generator przesunął niepowiązane rejestracje testów między grupami: g04 do g05 (p6_dyplomacja_multiwar3_e/f/g), g11 do g12 (p6_zapis_*), a g11 otrzymał p6_tickdiplo, p6_tower_target, p6_tower_target_wiring. Zgodne z generatorem (--check OK), ale może powodować konflikty z równoległymi tematami.
- U3. p6_unit_replace_l3_state.rs: zmieniona asercja istniejącego testu. Klucz humanResearchByOwner jest usuwany przed porównaniem i sprawdzany osobno. Zgodne z duchem "tylko nowe pole", ale to zmiana asercji; opisana w komentarzu.
- U4. Bramka budynku przy ustawianiu celu nie ma osobnego testu (odmowa NotAvailable).

## 7. Werdykt

FAIL. defenseNeeded = true. Naprawa w rundzie 3: F3 i F2 w kodzie i komentarzu (z testem ścieżki błędu) oraz decyzja właściciela w sprawie F1 (rozszerzenie allowlisty albo inna droga). Zakres K2-K8 i zarzutów 2-8 zweryfikowany i spełniony. K9 wymaga potwierdzenia w raporcie Operatora.
