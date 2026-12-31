STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (pozycja 17 D6)
GOAL: Nauka z miast, produkcja i wzrost miast w silniku liczą się jak w webie (pin 07d2fbd72): w zwykłej grze gracz i AI zbierają naukę ze swoich miast i kończą badania; produkcja i wzrost zgodne z webem w teście tabelarycznym.

ZMIANY/COMMIT: Brak zmian w kodzie (rust-port, tests, tools, gra/ nietknięte). Jedyny zapis: raport R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230/10-operator-r1.md. Commit: patrz sekcja końcowa (raport zatwierdzony commitem w worktree tematu, git add konkretnego pliku). Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-produkcja na claude-wip/d6-produkcja, baza 42007ecc65 (dispatch D6-17), stan przed raportem czysty.

TESTY: Nie uruchomiono bramek cargo, clippy, fmt, generatora tests/suites ani bramki-przed-push: nie było zmian w kodzie do sprawdzenia, a pełny zestaw bez zmian dałby tylko wynik bazowy. Pomiar PRZED (dowody z kodu, nie z wykonania):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: `pub fn city_economy_science(_state, _owner) -> f64 { 0.0 }`, komentarz DECISION (luka portu): zawsze 0. Wołane z ai_turn_research.rs:543 (pula AI) i player_research.rs:383, 402 (pula gracza; oba z komentarzem „0 until D6-17").
- Web (pin 07d2fbd72): main.ts:38956 `sumEconomyForOwner(econ, oid)`, main.ts:38983 `aiNaukaPoolByOwner += aiEcon.nauka + difficultyScienceBonusForOwner(oid)`; turn-economy.ts:1214 `sumEconomyForOwner` sumuje `perCity` (nauka per miasto); main.ts:38779 loguje `N=econ.totalNauka`.
- Port ma pełny odpowiednik ekonomii miast: rust-port/engine/src/domain/turn_economy_wire.rs:234 `run_economy_tick_for_game` (tick + bankowanie per owner, wiązanie „1:1" z main.ts:34417-34578 i :35045-35131) oraz turn_economy_wire.rs:77 `sum_economy_for_owner`, turn_economy_loop.rs:211 `total_nauka`, economy_yield.rs (nauka per miasto).
- KLUCZOWY DOWÓD (reguła przeciw samooszukiwaniu): `run_economy_tick_for_game` / `_with_food` są wołane WYŁĄCZNIE z testów (tests/p6_adv_q6_wire.rs:667, tests/p6_state_src.rs:483, tests/p6_empirefood_e2e.rs:970, tests/p6_order_lane.rs:1400). Grep po całym rust-port nie znajduje wywołania z playable.rs ani z ciała `PlayableGame::advance_turn` (playable.rs:2870-...). Faza TurnPhase::Economy (playable.rs:2918) wykonuje tylko `tick_hex_clearing` (wycinki) i blok oblężenia (`siege_surrender::run_siege_turn`). Ekonomia miast nie jest więc częścią tury: nauka z miast, produkcja i wzrost nie wchodzą do advance_turn, a funkcja-stub zwraca 0 zgodnie z tym.
- Badania: player_research.rs:373 `run_turn_step` i ai_turn_exec.rs:712 `run_ai_phase_research` działają na puli, która w zwykłej grze dostaje tylko premie trudności (`difficulty_science_bonus`, ai_turn_research.rs:398), więc badania stoją.

PLAN REALIZACJI (nie wykonany w tej rundzie):
1. Tabela webu K1: wartość → funkcja webu → wejścia → skutek na koniec tury dla nauki (sumEconomyForOwner/aiEcon.nauka, main.ts:38956-38983, computeView panelu), produkcji (cities.ts, main.ts koniec tury) i wzrostu. Nie wykonana.
2. Wiązanie: zbudować GameEconomyContext z PlayableState w fazie Economy (przed Diplomacy/AI, zgodnie z kolejnością weba: ekonomia miast przed researchem AI w runWorldEndTurn), wywołać run_economy_tick_for_game (lub _with_food), a wynik `per_city`/`total_nauka` zsumować przez sum_economy_for_owner i zapisać do city_economy_science (lub bezpośrednio do economy.ai_science_pool_by_owner / puli gracza). Wymaga: wejść kontekstu (reguły, matryca cywilizacji, trudność, trasy handlowe, heal, grace Mennicy), mapowanie CityLoopTick.nauka → pula. To zmienia wynik istniejących testów advance_turn (playable.rs:4257 i inne), więc K5 wymaga przeglądu każdej zmiany oczekiwań z linią webu.
3. K2: generator .mjs w tests/p6_produkcja_vectors/ uruchamiający kod pinu (wektory nauki/produkcji/wzrostu, ≥3 miasta, różne trudności i tempa). Nie wykonany.
4. K3: test przez advance_turn na nowej grze (PlayableGame::new, miasto komendą), pula rośnie o wartość z wektora, badanie kończy się po odpowiedniej liczbie tur, bez wstawiania do stanu. Nie wykonany.
5. K6: sejw + dalsza tura. Nie wykonany.

DECYZJA DLA ORKIESTRATORA: temat jest za duży na jedną rundę Operatora (wiązanie ekonomii miast do advance_turn, generator wektorów, test tabelaryczny, przegląd oczekiwań istniejących testów). Proponowany podział: (a) runda 2 — tylko wiązanie city_economy_science z run_economy_tick_for_game w fazie Economy + test K3 dla nauki gracza i AI; (b) kolejna runda — generator wektorów i produkcja/wzrost (K2, K7). Nie ma pytania do właściciela o zachowanie: web rozstrzyga (pin 07d2fbd72).

BLOKADY: (1) Zakres: brak kompletnego wiązania ekonomii miast z turą (dowód powyżej). (2) Wymagane wejścia GameEconomyContext w fazie tury nie są jeszcze zmapowane z PlayableState (do ustalenia w rundzie 2, przy kodzie). (3) Brak tabeli webu K1 i generatora K2 w tej rundzie.

RUNDY: 1/10; zużyte 1; ostatni werdykt BLOCK (techniczny, zakres); brak decyzji właściciela.

LUKI WOBEC WEBU (K7, plik:linia):
- rust-port/engine/src/domain/ai_turn_research.rs:414-416: city_economy_science = 0.0 (web main.ts:38956-38983).
- rust-port/engine/src/domain/player_research.rs:371-402: pula gracza bez dochodu z miast (web: totalNauka z econ, main.ts:38779).
- rust-port/engine/src/domain/playable.rs:2918-2930: faza Economy nie woła ekonomii miast (web runWorldEndTurn, main.ts:34417-34578 przez wiązanie turn_economy_wire.rs:234).
- rust-port/engine/src/domain/turn_economy_wire.rs:234: run_economy_tick_for_game bez wołającego w grze.

NASTĘPNY KROK: decyzja orkiestratora o rundzie 2 (wiązanie nauki z miast w advance_turn, K3 dla nauki); bez tej zmiany żadna bramka K nie przechodzi.

DEPLOY/PUSH: NIE WYKONANO
