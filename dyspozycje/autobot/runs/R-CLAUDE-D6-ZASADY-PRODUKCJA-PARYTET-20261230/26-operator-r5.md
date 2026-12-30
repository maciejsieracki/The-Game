STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72); w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania.

ZMIANY/COMMIT: Brak zmian w kodzie silnika, testach, tools i gra/ (gra/ nietknięte). Jedyny zapis: ten raport. Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja, gałąź claude-wip/d6-produkcja, HEAD przed raportem 1288519f76 (dopisek rundy 5). Commit raportu: sekcja końcowa.

TESTY: Nie uruchomiono cargo +1.100.1 (test/clippy/fmt), generatora tests/suites, testów client ani bramki-przed-push. Powód: etap A rundy 5 (adapter, generator oracle, city_economy_science, test K3, bramki) jest większy niż jedna runda i nie został ukończony; żadnego kroku nie dało się zakończyć zielono, więc uruchomienie bramek testowałoby wyłącznie stan bazowy. CARGO_TARGET_DIR nie został utworzony (`.target` nie istnieje), nic do usunięcia.

Pomiar PRZED (odczyt kodu, bez wykonania), HEAD 1288519f76:
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: `pub fn city_economy_science(_state: &PlayableState, _owner: PlayerId) -> f64 { 0.0 }` (stub).
- Wołający stub: ai_turn_research.rs:543 (pula AI), player_research.rs:383 (run_turn_step) i :402 (view), oba dla `human_owner_id()`.
- Callery pełnej ekonomii miast: `run_economy_tick_for_game` (turn_economy_wire.rs:234/246) nie ma wołającego poza modułem; `advance_city_economy_loop` (turn_economy_loop.rs:475) wołany tylko z turn_economy_tick.rs:280 (ścieżka nie-PlayableState). `advance_turn` (playable.rs:2870) nie woła ekonomii miast.
- Test rust-port/engine/tests/p6_produkcja_nauka.rs: nie istnieje.
POMIAR PO: bez zmian względem PRZED (stub = 0.0, brak nowego testu, brak commita kodu).

KORYGOWANIE RAPORTU RUNDY 4 (22-operator-r4.md): tam napisano, że adapter PlayableState -> BuildMap nie istnieje. To jest nieprawda: istnieje `fn build_map_of(state: &PlayableState) -> BuildMap` w rust-port/engine/src/domain/player_production.rs:211 (prywatna; ta sama konwersja w render_frame::improvement_build_state). Plik player_production.rs NIE jest na allowliście rundy 5/1, więc przeniesienie lub wystawienie tej funkcji wymaga zgody orkiestratora (albo przeniesienia do allowlistowanego modułu playable*/turn_economy_*). Tak samo city_worked_hexes w turn_economy_loop.rs:382 jest prywatna (wymaga pub wrappera, plik na allowliście).

ANALIZA WYKONALNOŚCI ETAPU A (co już istnieje, co brakuje):
1. Mapa: build_map_of (player_production.rs:211, prywatna, poza allowlistą) -> BuildMap; TerrainContext (turn_economy_territory.rs:47) wymaga map + terrain_yields; tabela plonów terenu: parse_terrain_yields (src/data/terrain_map.rs:228).
2. Okolica i pola miasta: city_worked_hexes (turn_economy_loop.rs:382, prywatna) używa resolve_worked_tiles (okolica/auto.rs:63) i territory nodes; wejścia z PlayableCity (playable.rs:733-748) to tylko id, owner, nazwa, pozycja, populacja, kultura. Brak racji, okolicy, podziałów pracy/handlu w PlayableCity.
3. Podział handlu: helpery istnieją (turn_economy_inputs_podzial.rs: fresh_owner_default_podzial_handlu, default_podzial_handlu); wartość dla człowieka i jej źródło w stanie nie są jeszcze zmapowane.
4. Plony miasta: city_yield_per_turn_from_worked_imp (economy_yield.rs:938, pub) wymaga CityYieldInput (~30 pól) i CityBuildingFullInput; w ścieżce produkcyjnej (turn_economy_loop.rs ~700-765) składane z CityLoopData/CityLoopMaps, czyli z pełnego ticku, a nie z PlayableState.
5. Oracle webu: wzór istnieje (dyspozycje/autobot/runs/R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q4-Q1/gen-p6-adv-q4-vectors.mjs: esbuild z pluginem instrumentacji, git archive pinu do katalogu roboczego poza repo). Dla K2/K3 trzeba jednak zrzutu mapy i miast z sesji Rust do wejścia generatora, bo nowa gra ma mapę z ziarna, a web musi liczyć na tej samej mapie. Ten pipeline nie istnieje. esbuild jest dostępny: /tmp/claude-0/s/681008379446/scratchpad/esb/node_modules/esbuild/lib/main.js.
6. Test K3 przez advance_turn: advance_turn (playable.rs:2870) nie woła ekonomii miast; po podłączeniu trzeba ją dodać w fazie Economy, z dokładnie jednym źródłem naliczania (bez dublowania z tym, co advance_turn już robi).
7. Gates: pełny cargo +1.100.1 test dla engine na czystym target dir (build od zera) jest kosztowny czasowo; nie zmierzono.

Ocena: etap A obejmuje co najmniej 4 osobne kroki (dostęp do mapy/okolicy z PlayableState, zrzut stanu do oracle'a, wiązanie w advance_turn, test K3 i bramki). Nie da się go zamknąć w jednej rundzie z zieloną bramką, a niedokończony kod bez oracle'a zmieniłby dochód nauki i rozjechał istniejące testy badań (K5). Dlatego nie zmieniam zachowania silnika.

PROPOZYCJA PODZIAŁU (do decyzji orkiestratora):
- A1: wystawienie adaptera mapy (przeniesienie build_map_of do allowlistowanego modułu, np. turn_economy_territory.rs lub playable_map_adapter w domain/, z pub) i pub wrapper city_worked_hexes; test jednostkowy zgodności kafli z render_frame::improvement_build_state. Commit zielony.
- A2: generator oracle (wzorem Q4), wejście: JSON mapy i miast zrzucony z Rust; wyjście: nauka per miasto z webu w tests/p6_produkcja_vectors/ (co najmniej 3 miasta, trudności i tempa). Commit z wektorami.
- A3: city_economy_science(state, owner) z adaptera i wektorów; wiązanie w advance_turn (faza Economy, jedno naliczenie); test K3 (nowa gra, miasto komendą, advance_turn) i K4 (właściciel bez miast = 0); K6 (sejw). Bramki pełne.
- B: produkcja i wzrost (K2 wektory, poprawki różnic), zgodnie z dopiskiem rundy 5.

LUKI WOBEC WEBU (K7, plik:linia, stan HEAD 1288519f76):
- ai_turn_research.rs:414-416: city_economy_science = 0.0 (web main.ts:38956-38985, aiEcon.nauka z sumEconomyForOwner).
- player_research.rs:383, :402: pula gracza bez dochodu z miast (web: nauka gracza z ekonomii miast, main.ts:39023-39057).
- playable.rs:2870 (advance_turn): brak ekonomii miast (web runWorldEndTurn / advanceCityEconomy, pin: gra/src/main.ts).
- turn_economy_loop.rs:382 (city_worked_hexes, prywatna) i :475 (advance_city_economy_loop): brak wołania w turze gry PlayableState.
- playable.rs:733-748 (PlayableCity): brak pól racji, okolicy, podziałów, magazynu żywności, budowy, wzrostu (web cities.ts:1348-1400). Pola poza zakresem tej rundy: poz. 47.
- Trasy handlowe: poz. 60 (SZLAKI-POLA-ROBOTNIKOW-STAN), wg dopisku rundy 3; trade.rs poza allowlistą.

NASTĘPNY KROK: decyzja orkiestratora o podziale na A1/A2/A3/B (albo wpisanie etapu A jako jednej rundy o większym budżecie i zgodzie na player_production.rs). Bez decyzji nie wykonuję kolejnego kroku.

RUNDY: 5/10; zużyte 5; ostatni werdykt DECISION_REQUIRED (zakres etapu A większy niż runda, nie błąd środowiska); decyzja wymagana w pkt podziału A1/A2/A3/B.

DEPLOY/PUSH: NIE WYKONANO
