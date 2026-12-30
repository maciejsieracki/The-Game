STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-P6-TURA-EKONOMIA-20261231
GOAL: Koniec tury sesji Rust (advance_turn) wykonuje ekonomię i produkcję miast 1:1 jak web (pin 07d2fbd72): żywność/wzrost ludności, dochody/skarbiec, postęp kolejki budowy z ukończeniem budynku/jednostki.
ZMIANY/COMMIT: brak zmian w kodzie silnika. Commit tylko tego raportu (allowlista: ten katalog runu). SHA: patrz sekcja DEPLOY/PUSH i wpis w git log gałęzi claude-wip/p6-tura-ekonomia.
TESTY: NIE URUCHOMIONO. Powód: nic nie wpięto, więc nie ma czego testować (cargo fmt/test pominięte). Pomiar PRZED (grep w rust-port/engine/src, poza modułem definicji):
  - wywołania run_economy_tick_for_game / run_economy_tick_for_game_with_food poza turn_economy_wire.rs: 0 w kodzie produkcyjnym (2 trafienia to komentarze w playable.rs:752 i :5277 - patrz niżej; tylko testy w tests/ tworzą GameEconomyContext);
  - wywołania advance_production( poza production_queue.rs: 0 w src/ (użycie wyłącznie w tests/p6_8c_vectors.rs);
  - PO: bez zmian (0 / 0), bo brak zmian w kodzie.
BLOKADY:
  1. Zakres za duży na jeden przebieg. Tura sesji nie ma wejść wymaganych przez GameEconomyContext (turn_economy_wire.rs:~120-160): brak tras handlowych (trade_routes), cudów w stanie (placed_wonders, PlayableState ma tylko placed_world_wonders), kontekstu terenu (TerrainContext), macierzy cywilizacji (CivMatrixFile), listy budynków i jednostek ekonomicznych (buildings, unit_rows, econ_units), resolverów ery/technologii/zasobów (owner_era, owner_tech, native_zloto_access, empire_active_labels) oraz pending_manual_work_tax_by_owner. Każde z nich trzeba zbudować z PlayableState lub dodać do stanu, a to osobne tematy.
  2. Jawna luka udokumentowana w kodzie: playable.rs:752 (PlayableCity.population) - "PlayableState NIE symuluje fazy Economy, wiec wartosc nie rosnie miedzy turami (znana luka)". Wzrost ludności wymaga więc wpięcia całej fazy, nie tylko ticku.
  3. Dispatch pkt 2 zakazuje zastępowania brakującego wejścia stałą z głowy; dla części wejść (np. pending_manual_work_tax, placed_wonders dla ery) web-wartości dla nowej gry trzeba najpierw przeczytać w gra/src przez git show (nie wykonano w tej rundzie).
RUNDY: 1/10 (zużyta: rozpoznanie + raport; bez zmian w kodzie).
NASTĘPNY KROK (rekomendacja orkiestratora: rozbić temat na kolejne tematy A/B/C, każdy z własnym dispatchem):
  A. Budowa GameEconomyContext z PlayableState dla tury (dane statyczne: CivMatrixFile, buildings, unit_rows, wonders z pinu; resolvery z stanu sesji). Test: kontekst zbudowany bez paniki dla nowej gry.
  B. Wpięcie run_economy_tick_for_game w fazie TurnPhase::Economy w PlayableState::advance_turn (playable.rs ~2930, obok tick_hex_clearing i run_siege_turn), z migawką economy/cities przed fazą (wzorzec jak economy_before). Test: po N turach miasto rośnie, skarbiec się zmienia.
  C. advance_production dla kolejki budowy (city_prod_by_city) w tej samej fazie, kolejność jak web (advanceProduction po ticku). Test: budynek z kolejki powstaje; zapis/odczyt sejwu zachowuje postęp.
  Kolejność web do potwierdzenia przed A: gra/src/main.ts:38356 (advanceCityEconomy w runWorldEndTurn), :38130 (runWorldEndTurn), bankowanie :35057-35246, wzrost po centrali :36009 (applyPostCentralPopulationGrowth, main.ts:39930).
DEPLOY/PUSH: NIE WYKONANO
