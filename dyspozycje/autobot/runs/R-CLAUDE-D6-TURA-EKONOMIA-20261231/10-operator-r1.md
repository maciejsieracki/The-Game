STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6)
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.
ZMIANY/COMMIT: brak zmian kodu. Commit zawiera wyłącznie ten raport (allowlista: dyspozycje/autobot/runs/R-CLAUDE-D6-TURA-EKONOMIA-20261231/**). Baza: ea259870d0 (dispatch), gałąź claude-wip/d6-tura-ekonomia.

PUNKTY WEBA (pin 07d2fbd72, zweryfikowane):
- `runWorldEndTurn` : gra/src/main.ts:38130 (potwierdzone).
- wywołanie `advanceCityEconomy` : gra/src/main.ts:38356 (potwierdzone).
- Pozostałe linie z dispatchu (:38356 bankowanie, :35057-35246, :36009, :39930) NIE zostały jeszcze przeczytane szczegółowo; do potwierdzenia w rundzie z etapem B/C.

TESTY:
- PRZED: `cargo +1.100.1 check --locked --lib` w rust-port/engine, CARGO_TARGET_DIR prywatny (scratchpad/d6-ekonomia/.target), CARGO_INCREMENTAL=0: EXIT=0, 2m06s. Log: scratchpad/d6-ekonomia-logs/pred-check.log. Rozmiar .target: 80M.
- NIE URUCHOMIONO: cargo test (civ-engine, civ-client), clippy, fmt --check, generate.py / --check / test_generate.py, node tools/bramki-przed-push.mjs. Powód: na dysku / (vda) zostało 6.5 GB z 252 GB (91% zajęte; dysk wspólny z trzema tematami). Silnik ma 641 plików w rust-port/engine/tests, z których każdy to osobny binarny target linkowany osobno; pełny `cargo test` nie mieści się w tym zapasie i grozi zapełnieniem dysku innym tematom.
- PO: brak (nic nie zmieniono poza tym raportem).

BLOKADY:
1. Środowisko: wolne miejsce na dysku (6.5 GB) uniemożliwia bramkę K5 (istniejące testy zielone) i pełne bramki z dispatchu w tej rundzie. Wymagana decyzja właściciela: zwolnić miejsce poza tym tematem albo zgodzić się na testy celowane (`cargo +1.100.1 test --locked --test <nazwa>` dla testów dotkniętych zmianą + `--lib`).
2. Zakres, etap A nie zrealizowany (brak zmian kodu). Stan faktyczny w porcie:
   - `advance_turn` (rust-port/engine/src/domain/playable.rs:2892) na fazie Economy wywołuje wyłącznie `tick_hex_clearing` (wycinki) i `run_siege_turn` (oblężenie). Nie wywołuje `run_economy_tick_for_game` ani `run_economy_tick_for_game_with_food` (turn_economy_wire.rs:234, :246). Dowód: grep po `run_economy_tick` w rust-port wskazuje tylko testy i moduły pomocnicze, nie fazę tury.
   - `GameEconomyContext` (turn_economy_wire.rs:180) wymaga ok. 25 pól. Stan sesji ma część z nich: skarbiec `economy.treasury` i `economy.ai_treasury_by_owner`, `economy.city_stock`, `stores.buildings_by_city`, `stores.researched_techs_by_owner`, `placed_world_wonders`. Brakuje: trasy handlowe (`session_trade_route_cash` zwraca (0,0), luka wiersza 60 rejestru), ręczny podatek z Pracy, mnożniki porządku (`order_mult_by_city`), podział Handlu/Pracy per właściciel poza domyślnym, rozwiązania `owner_*` dla Mennicy.
   - Populacja nie rośnie między turami: komentarz w playable.rs:752 („PlayableState NIE symuluje fazy Economy, wiec wartosc nie rosnie miedzy turami”). To jest luka, którą etap B musi zamknąć przez zapis pól do `PlayableState` z `serde(default)`, a to dotyka zapisu gry (K4).
   - Istniejący adapter `city_science_by_city` (turn_economy_loop.rs:1213) buduje już wejścia z `PlayableState` dla nauki. Zgodnie z dispatchem nie należy pisać drugiego adaptera; GameEconomyContext ma powstać obok niego.
3. K2 wymaga generatora `.mjs` uruchamiającego kod pinu. Nie został napisany. esbuild jest dostępny (scratchpad/esb/node_modules/esbuild/lib/main.js).

USTALENIA DO NASTĘPNEJ RUNDY (propozycja, bez wykonania):
- Runda 2: etap A = builder GameEconomyContext z PlayableState w turn_economy_loop.rs (obok city_science_by_city) + generator K2 w tests/p6_ekonomia_vectors/ (wzór: tests/p6_produkcja_vectors/gen-nauka.mjs), bez wiązania z advance_turn.
- Runda 3: etap B = wiązanie w fazie Economy advance_turn (po tick_hex_clearing i przed/po oblężeniu zgodnie z kolejnością weba, do potwierdzenia na pinie) + zapis treasury, city_stock i population do PlayableState z serde default.
- Runda 4: etap C (advance_production dla city_prod_by_city) + K4 (sejw i dalsza tura) + K6 (lista luk z plikiem i linią).
- Każda runda wymaga dostępnego dysku albo zgody na testy celowane (pkt 1 BLOKADY).

RUNDY: 1/10. Zużyta 1 runda. Ostatni werdykt: BLOCK (środowisko: dysk; zakres: etap A nieukończony). Decyzja wymagana: zwolnienie dysku lub zgoda na testy celowane przed rundą 2.
NASTĘPNY KROK: decyzja właściciela/orkiestratora w sprawie dysku i zakresu testów; następnie runda 2 (etap A) przez Operatora ze wzorem z pkt USTALENIA.
DEPLOY/PUSH: NIE WYKONANO
