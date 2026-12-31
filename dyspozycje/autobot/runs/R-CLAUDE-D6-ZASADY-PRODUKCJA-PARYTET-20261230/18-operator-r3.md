STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72): w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania; produkcja i wzrost zgodne z webem w teście tabelarycznym.

ZMIANY/COMMIT: Brak zmian w kodzie (rust-port, tests, tools, gra/ nietknięte). Jedyny zapis: ten raport. Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja, gałąź claude-wip/d6-produkcja, baza HEAD 07bfd9981f (dopisek rundy 3). Commit raportu: sekcja końcowa.

TESTY: Nie uruchomiono bramek cargo +1.100.1 (test/clippy/fmt), generatora tests/suites, testów client ani bramki-przed-push. Powód: brak zmian w kodzie, więc wynik byłby wynikiem bazowym, a wiązanie, które miałoby być sprawdzane, nie powstało. CARGO_TARGET_DIR nie był tworzony, nic do usunięcia. Pomiar PRZED i PO (odczyt kodu, bez wykonania):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: `city_economy_science(_state, _owner) -> f64 { 0.0 }` (stub, bez zmian względem rundy 2).
- rust-port/engine/src/domain/player_research.rs (run_turn_step): `income = city_economy_science(...)` = 0, bez zmian.
- rust-port/engine/src/domain/playable.rs:2918-2930 (faza Economy w advance_turn): tylko `tick_hex_clearing` i `siege_surrender::run_siege_turn`; brak wołania ekonomii miast, bez zmian.
- rust-port/engine/src/domain/turn_economy_wire.rs:234/246 (`run_economy_tick_for_game[_with_food]`): nadal wołane wyłącznie z tests/ (p6_adv_q6_wire.rs, p6_state_src.rs, p6_empirefood_e2e.rs, p6_order_lane.rs) oraz z unit_health.rs i order_effects_lane.rs (wywołania pomocnicze, nie tura gry).

ANALIZA WYKONALNOŚCI RUNDY 3 (dlaczego dispatch nie został wykonany w całości):
1. Wiązanie wymaga GameEconomyContext (turn_economy_wire.rs:180-215, ~25 pól) zbudowanego z PlayableState. Testy budują go z fixturów; produkcja nie ma tego źródła. PlayableState nie ma: tras handlowych (trade.rs poza allowlistą; dispatch r3 pkt 1 każe przekazać pustą listę, co dałoby składnik handlu 0 jako wartość zastępczą nazwaną w kodzie), pending_manual_work_tax_by_owner, order_mult_by_city, owner_default_podzial_handlu/pracy, placed_wonders, econ_units, terrain (TerrainContext z PlayableMap), matrix/buildings/unit_rows w formie wejść tury.
2. Konwersja PlayableCity (playable.rs:733-748: id, owner, nazwa, pozycja, stolica, population, culture) na `City` (state.rs:2096) wymaga pól, których PlayableCity nie ma: racje, okolica, podział handlu i pracy, magazyn żywności, budowa, ulepszenia, wzrost ułamkowy, wealth. Dispatch r3 pkt 2 pozwala wpisać wartości startowe z webu (cities.ts:1348-1400) jawnie, ale każde z nich to dopiero stan początkowy, a nie stan z tury: po pierwszej turze miasto zmienia te pola, a PlayableState ich nie zapisuje (K6 wymaga zapisu lub jawnego wykluczenia).
3. Wiązanie `run_economy_tick_for_game` zmienia też miasta, skarbiec, żywność i laski Mennicy. Dispatch każe dopuszczać tylko skutki zgodne z webem i pokryte testem, a tego zakresu nie da się wydzielić bez przepisania bankowania. To zakres kilku rund, nie jednej.
4. Brak K2 (generator .mjs z kodu pinu) i K1 (tabela z liniami) w tej rundzie. Odwołanie do rozstrzygnięć webu z raportów 10 i 14 nie zostało ponownie zweryfikowane tą rundą.

Wniosek: to nie jest błąd środowiska, lecz brak modelu stanu w porcie (miasto bez budynków, racji i stanu zapasów w PlayableCity, brak tras handlowych w stanie gry) poza allowlistą. Wykonanie dispatchu w całości wymagałoby albo przyjęcia wartości zastępczych (sprzeczne z K4 i regułą „wartość przyjęta po cichu”), albo rozszerzenia allowlisty i modelu stanu. Dlatego nie oznaczam tego PASS-WITH-NOTES: nie powstał kod, który miałby notatki.

BLOKADY:
(1) Zakres i allowlista: trade.rs oraz pola tras, budynków miast, zapasów, racji i okolicy w PlayableState/PlayableCity są poza allowlistą (rust-port/engine/src/domain/playable.rs i podmoduły są na liście, ale pola i zapis/wczytanie już nie są w zakresie K6 bez zmiany zapisu). Potrzebna decyzja orkiestratora: (a) rozszerzyć allowlistę o model miasta i zapis stanu (wtedy temat trzeba podzielić na co najmniej 3 rundy: wejście/model, wiązanie advance_turn dla nauki K3/K6, wektory K2 i produkcja/wzrost), albo (b) zawęzić temat do nauki z pustą listą tras jako nazwaną luką K7, z jawnie zaakceptowanymi wartościami startowymi w raporcie, po zatwierdzeniu przez Evaluatora.
(2) Nie ma pytania do właściciela o zachowanie: web rozstrzyga (pin 07d2fbd72). To pytanie o zakres i podział pracy, nie „czy zrobić jak w webie”.
(3) K1, K2, K3, K5, K6, K7 nie wykonane w tej rundzie.

LUKI WOBEC WEBU (K7, plik:linia, stan po rundzie 3):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: city_economy_science = 0.0 (web main.ts:38956-38983, aiEcon.nauka).
- rust-port/engine/src/domain/player_research.rs (run_turn_step): pula gracza bez dochodu z miast (web main.ts:38779, totalNauka).
- rust-port/engine/src/domain/playable.rs:2918-2930: faza Economy bez ekonomii miast (web runWorldEndTurn, main.ts:38356 advanceCityEconomy).
- rust-port/engine/src/domain/turn_economy_wire.rs:234, 246: wiązanie bez wołającego w turze gry.
- rust-port/engine/src/domain/playable.rs:733-748 (PlayableCity): brak pól racji, okolicy, podziałów, magazynu żywności, budowy, wzrostu (web cities.ts:1348-1400).
- rust-port/engine/src/domain/trade.rs (cały moduł): trasy nigdy nie tworzone w grze (web main.ts:38264 recomputeTradeRoutesNow); luka nazwana, właściciel: poz. 60.

NASTĘPNY KROK: decyzja orkiestratora w pkt (1), zanim zostanie uruchomiona runda 4. Bez niej żadna bramka K nie przechodzi bez wartości zastępczych.

RUNDY: 3/10; zużyte 3; ostatni werdykt BLOCK (zakres/model stanu, nie środowisko); decyzja orkiestratora wymagana w pkt (1).

DEPLOY/PUSH: NIE WYKONANO
