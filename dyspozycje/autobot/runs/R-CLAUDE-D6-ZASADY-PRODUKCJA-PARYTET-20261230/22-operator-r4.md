STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72); w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania.

ZMIANY/COMMIT: Brak zmian w kodzie (rust-port, tests, tools, gra/ nietknięte). Jedyny zapis: ten raport. Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja, gałąź claude-wip/d6-produkcja, baza HEAD 2c630c0a2f (dopisek rundy 4). Commit raportu: sekcja końcowa.

TESTY: Nie uruchomiono cargo +1.100.1 (test/clippy/fmt), generatora tests/suites ani bramki-przed-push. Powód: krok rundy 4 (city_economy_science z miast właściciela) nie został zaimplementowany, bo brakuje wejść wymienionych w pkt 1-3 poniżej; wynik testu byłby bazowym. CARGO_TARGET_DIR nie był tworzony (`.target` nie istnieje), nic do usunięcia.

Pomiar PRZED (odczyt kodu, bez wykonania), HEAD 2c630c0a2f:
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: `pub fn city_economy_science(_state: &PlayableState, _owner: PlayerId) -> f64 { 0.0 }` (stub bez zmian).
- Wołający stub: ai_turn_research.rs:543 (pula AI + bonus), player_research.rs:383 i :402 (pula gracza, `human_owner_id()`).
- rust-port/engine/tests/p6_produkcja_nauka.rs: nie istnieje (w tests/ są tylko p6_produkcja_kolejka.rs i p6_produkcja_kolejka_vectors*, z innego tematu; w tej rundzie nic nie utworzono).
- Faza Economy w advance_turn (playable.rs): bez wołania ekonomii miast, bez zmian.

POMIAR PO: bez zmian względem PRZED (stub = 0.0, brak nowego testu, brak commita kodu).

ANALIZA WYKONALNOŚCI RUNDY 4 (dlaczego krok nie został zrobiony):
1. Funkcja per miasto wymaga wejść, które PlayableState nie ma. Potwierdzone grepem: w playable.rs nie ma typu BuildMap ani TerrainContext; mapa stanu nie jest w formie, którą przyjmują `city_worked_hexes` i `hex_tile_yield` (turn_economy_loop.rs:382, turn_economy_territory.rs:146). Testy (np. tests/p6_adv_q4_pipeline.rs, build_map) budują BuildMap z JSON-wektorów, nie ze stanu gry. Adapter PlayableMap -> BuildMap nie istnieje.
2. Liczenie plonów miasta: produkcyjna ścieżka to turn_economy_loop.rs:747 (`city_yield_per_turn_from_worked_imp`), a jej wejścia (CityYieldInput, WorkedTileImpInput, CityBuildingFullInput) są składane z CityLoopData/CityLoopMaps, czyli z pełnego ticku. Nie ma publicznej, samodzielnej funkcji "plony jednego miasta z PlayableState". `city_worked_hexes` jest prywatna. Wybór pól (resolve_worked_tiles) wymaga okolicy i węzłów terytorium, których stan gry nie składa w tej formie.
3. Wejścia ekonomii, których stan nie ma (i nie są w PlayableState wg raportu rundy 3): domyślny podział handlu właściciela (owner_default_podzial_handlu_by_owner), parametry EconParams przez load_econ_params z trudnością stanu, matrix cywilizacji dla właściciela (owner_civ_by_owner_id). Dla nowego miasta web daje wartości startowe (cities.ts:1348-1400), ale ich przypisanie do stanu nie zostało tu zweryfikowane.
4. Oracle testu: dispatch wymaga, by liczba w teście była wynikiem kodu pinu 07d2fbd72, nie portu. Wzorzec istnieje (dyspozycje/autobot/runs/R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q4-Q1/gen-p6-adv-q4-vectors.mjs, użyty w p6_adv_q4_pipeline.rs), ale generatora dla nauki miasta w tym temacie nie napisano, a nie sprawdzono, czy kod TypeScript pinu da się uruchomić poza przeglądarką w tym środowisku. Nie wpisuję liczby z ręki ani z portu.

Ocena statusu: to nie jest błąd środowiska, więc według dispatchu BLOCK nie pasuje. Nie mogę też oznaczyć PASS-WITH-NOTES, bo nie powstał zielony krok. Wybieram DECISION_REQUIRED, bo potrzebna jest decyzja orkiestratora o zakresie (pkt 1-4).

BLOKADY:
(1) Brak adaptera stanu do ekonomii miasta: PlayableState/PlayableMap -> BuildMap i wejścia plonów miasta. Pliki w allowliście (playable.rs i podmoduły, turn_economy_loop.rs jest w allowliście jako turn_economy*.rs). Wymaga pub wrappera na city_worked_hexes/resolve_worked_tiles.
(2) Brak oracle'a webu dla nauki miasta: generator .mjs uruchamiający kod pinu 07d2fbd72 (wzorem Q4-Q1) do tests/p6_produkcja_vectors/. Nie sprawdzono, czy pin uruchamia się w node bez bundlera.
(3) Wartości startowe webu dla pól, których stan nie ma (racje, okolica, podział handlu/pracy, magazyn żywności): do wpisania jawnie z linią webu w tabeli raportu, po ustaleniu sposobu przydziału pól (computeView).
(4) Trasy handlowe: poza tym krokiem, luka nazwana (poz. 60, K7).

PYTANIE DO ORKIESTRATORA (zakres, nie "czy jak w webie"; web rozstrzyga zachowanie, pin 07d2fbd72):
(a) Zatwierdzić rozszerzenie allowlisty o adapter stanu (playable.rs / podmoduł, pub wrapper w turn_economy_loop.rs) i generator oracle'a w tests/p6_produkcja_vectors/, z podziałem na 2 rundy: runda A = adapter + generator + test K3 dla nauki; runda B = produkcja i wzrost (K2 wektory, poprawki różnic).
(b) Albo rozbić zakres: produkcja i wzrost jako osobny temat, a ten temat ograniczyć do nauki z zamrożonymi wartościami startowymi webu jawnie w teście.
Do czasu decyzji nie wykonuję kolejnej rundy.

LUKI WOBEC WEBU (K7, plik:linia, stan HEAD 2c630c0a2f):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: city_economy_science = 0.0 (web main.ts:38956-38983, aiEcon.nauka).
- rust-port/engine/src/domain/player_research.rs:383, :402: pula gracza bez dochodu z miast (web main.ts:39023-39057 zakres badań gracza).
- rust-port/engine/src/domain/playable.rs (advance_turn, faza Economy): brak ekonomii miast (web runWorldEndTurn, main.ts:38356 advanceCityEconomy).
- rust-port/engine/src/domain/turn_economy_loop.rs:382 (city_worked_hexes, prywatna) i :475 (advance_city_economy_loop): brak wołania w turze gry.
- rust-port/engine/src/domain/playable.rs:741-745 (PlayableCity): brak pól racji, okolicy, podziałów, magazynu żywności, budowy, wzrostu (web cities.ts:1348-1400).

NASTĘPNY KROK: decyzja orkiestratora (a) albo (b). Bez niej nie uruchamiam runda 5.

RUNDY: 4/10; zużyte 4; ostatni werdykt DECISION_REQUIRED (zakres i brak adaptera oraz oracle'a, nie błąd środowiska); decyzja wymagana w pkt (a)/(b).

DEPLOY/PUSH: NIE WYKONANO
