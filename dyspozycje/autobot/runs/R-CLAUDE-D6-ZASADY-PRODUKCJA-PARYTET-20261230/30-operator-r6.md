STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6), runda 6, etap A (nauka z miast)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72). W tej rundzie wykonana jest nauka z miast (etap A); produkcja i wzrost to etap B.

ZMIANY/COMMIT (worktree d6-produkcja, gałąź claude-wip/d6-produkcja, baza rundy bf3a0c21a4)
- 187af61a6f: adapter stanu sesji (`turn_economy_loop.rs`: `city_science_by_city`, `city_science_for_owner`), `city_economy_science` zamiast stuba 0.0. Liczenie plonu jednego miasta wydzielone z pętli ticku do `city_yield_of_worked`; pętla i adapter wołają tę samą funkcję.
- b54199143e: wyrocznia `tests/p6_produkcja_vectors/gen-nauka.mjs` (prawdziwe `foundCityAt` i `advanceCityEconomy` z pinu) z wejściami i wynikami, test `tests/p6_produkcja_nauka.rs`, `ai_seed_podzial_handlu` w `turn_economy_inputs_podzial.rs`, pliki `tests/suites` z generatora.
- e7ff5cfaf0: zmienione oczekiwania istniejących testów (K5).
- 647d9efebc: dopisek `i18n-allow` dla etykiet trudności.
- `player_production.rs` nie był potrzebny (rozszerzenie allowlisty niewykorzystane). `gra/`, DTO, gpu3d, mapgen, renderer bez zmian.

K1. TABELA WEBU (nauka; pin 07d2fbd72)
| wartość | funkcja webu (plik:linia) | wejście w porcie | wartość startowa, gdy stan pola nie ma |
|---|---|---|---|
| nowe miasto | `foundCityAt` cities.ts:1369 | id, właściciel, pozycja, populacja ze stanu | pozostałe pola jak przy założeniu |
| obrabiane pola | `cityWorkedTilesForEconomy` turn-economy.ts:633 | mapa sesji (teren, ulepszenia, złoże, rzeka), populacja | okolica automatyczna, fokus domyślny, bez pól ręcznych |
| plon miasta | `cityYieldPerTurn` economy.ts:832, wołanie turn-economy.ts:2117 | budynki i technologie ze stanu, epoka właściciela, cywilizacja | bez Mennicy (brak dostępu do Złota), bez administratora, bez Spichlerza z surowcem |
| korupcja | turn-economy.ts:2078 | dystans od pierwszego miasta właściciela, liczba miast, budynki, trudność | brak |
| podział Daniny | main.ts:6212-6236, `aiSeedPodzialHandlu` ai.ts:7634 | człowiek 20 % nauki, AI 60/20/20 | stan nie ma suwaków |
| mnożniki Porządku | turn-economy.ts:2119 | brak w stanie | puste (pierwsza tura rozkazu) |
| cuda | turn-economy.ts:2125 | `placed_world_wonders` | puste w nowej grze |
| szlaki handlowe | main.ts przed :38356 | `session_trade_route_cash()` = 0 | pusta lista (poz. 60) |
| podatek z Pracy | main.ts przed :38356 (`manualWorkTaxByCity`) | brak w stanie | 0 |
| suma właściciela | `sumEconomyForOwner` turn-economy.ts:1214 | suma po miastach właściciela | bez miast 0 |
| skutek na koniec tury, człowiek | main.ts:38900, potem `researchStep` main.ts:39013 | `player_research::run_turn_step` | bez premii trudności |
| skutek na koniec tury, AI | main.ts:38983 | `run_ai_research_selection` | nauka miast + premia trudności (główne AI) |

Produkcja i wzrost: tabela należy do etapu B.

K2 (nauka). Wyrocznia: 4 scenariusze (Normalny/rzymianie, Łatwy/grecy, Trudny/egipt oraz stan rozbudowany: dodatkowe miasta o populacji 4 i 7, biblioteka, Waluta), wszystkie miasta gracza i AI. Porównanie dokładne per miasto. Ponowne uruchomienie generatora dało identyczny plik. Tempo nie wpływa na dochód nauki (wpływa na koszt techniki), więc nie jest wymiarem wektorów.
K3. PASS dla nauki: `PlayableGame::new` + `found_first_city` + `advance_turn`; pula gracza równa wartości z webu, badanie kończy się po `ceil(koszt / nauka)` turach bez wstawiania czegokolwiek do stanu; pule AI = nauka miast + premia.
K4. PASS: właściciel bez miast dostaje 0.
K6. PASS dla nauki: zapis, odczyt i dwie tury dają ten sam stan co bez zapisu.
K5. Zmienione oczekiwania (założenie „nauka z miast = 0” przestało być prawdą; web main.ts:38900 i :38983):
- `playable.rs::research_turn_tests::complete_turn_spends_the_exact_cost_and_records_the_tech`: pula 0.5 + nauka miasta.
- `p6_badania_gracza::turn_completes_target_with_exact_cost_and_moves_to_the_next_plan_item`: jak wyżej.
- `p6_badania_gracza::turn_without_science_completes_nothing_and_keeps_the_target`: scenariusz bez miasta; dodany drugi test z jednym miastem (pula = nauka).
- `p6_tura_ai_d`: `easy_ai_...` (nazwa i oczekiwanie: pula = nauka miasta) oraz `city_state_owner_gets_no_difficulty_science_bonus` (pula = sama nauka, bez premii; kontrola = nauka + 2).

WYNIK WYROCZNI, KTÓRY WYMAGAŁ POPRAWKI
Wszystkie miasta AI różniły się od webu (np. 3 zamiast 5), miasta człowieka się zgadzały. Przyczyna: port zasiewał AI podziałem 60/60/20 (pin 4bbef081d), a web na pinie 07d2fbd72 daje 60/20/20. Adapter używa nowej funkcji `ai_seed_podzial_handlu`.

TESTY
PRZED: `city_economy_science` zwracała 0.0 (odczyt kodu). Sprawdzian czerwieni: po tymczasowym przywróceniu 0.0 w nowym pliku testowym 4 testy czerwone, 2 zielone; plik przywrócony.
PO:
- `p6_produkcja_nauka`: 6 passed, 1 ignored (zrzut wejść wyroczni).
- Pełny `cargo +1.100.1 test --locked --no-fail-fast` (engine): przebieg ZATRZYMANY przez limit 90 minut w trakcie `suite_g12`. Do tego miejsca przeszły lib, binarki, targety samodzielne i g01-g11; czerwone były 5 testów wymienionych w K5. Po poprawkach dokończone osobno: g11 509/0, g12 496/0 (1 ignored), `suite_guard`, `terrain_movement_fix`, `view_overlays_siege_wonder_save` zielone; `--lib research_turn_tests` 4/0; `suite_g04 p6_badania_gracza` 60/0; doctesty 3/0. Po poprawkach nie było jednego ciągłego pełnego przebiegu.
- `rust-port/client` `cargo test --locked`: EXIT 0.
- `clippy --all-targets -D warnings`: zielony (przed commitem z dwoma komentarzami `i18n-allow`); `fmt --check`, `git diff --check`, `generate.py --check`, `test_generate.py`: zielone.
- `node tools/bramki-przed-push.mjs --base 6aa99e606d` na 647d9efebc: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy zielone; bramki długie i tylko-CI nieuruchomione przez skrypt.
- CARGO_TARGET_DIR usunięty.

K7. LUKI WOBEC WEBU (stan 647d9efebc)
1. Produkcja i wzrost miast: brak (etap B).
2. Szlaki handlowe: `turn_economy_loop.rs::session_trade_route_cash` zwraca 0 (poz. 60).
3. Suwaki Daniny (człowiek: komendy poz. 80; AI: `decideAIEconomySliders` main.ts:40858): stan ich nie ma, więc obowiązują wartości startowe.
4. Mnożniki Porządku (turn-economy.ts:2119), administrator (turn-economy.ts przed :2078, redukcja korupcji), podatek z Pracy: brak w stanie (`turn_economy_loop.rs::city_science_by_city`).
5. Dostęp do Złota i bramka surowcowa budynków (Mennica, budynki złożowe): stan nie ma magazynów właściciela w formie weba; przyjęto brak Mennicy i budynki aktywne.
6. `ai_turn_exec.rs:122` (`ai_owner_list`) pomija miasta-państwa będące kopiami typu gracza, więc nie dostają nauki; web bankuje ją wszystkim AI (main.ts:38983). Plik poza allowlistą.
7. Kolejność w turze: web liczy ekonomię (main.ts:38356) przed tickiem wycinek (:38710) i oblężeń (:38808); port liczy naukę w fazie AI, po nich. Różnica może dotyczyć jednej tury po zmianie heksu lub właściciela miasta. Poprawka wymaga `ai_turn_exec.rs`.
8. `init_owner_default_podzial_handlu` i `seed_city_owner_defaults_podzial` nadal mają stary podział AI (pin 4bbef081d); gra ich nie woła, wołają je testy `p6_state_src` i `p6_order_lane`.
9. Ekran badań (`player_research::view`) liczy teraz mapę plonów przy każdym wywołaniu; kosztu na dużych mapach nie mierzono.
10. Teren: port ma cztery rodzaje kafli (`render_frame::build_terrain`); wyrocznia używa tego samego mapowania.

BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: Evaluator etapu A; po PASS etap B (produkcja i wzrost) w osobnej rundzie.
DEPLOY/PUSH: NIE WYKONANO
