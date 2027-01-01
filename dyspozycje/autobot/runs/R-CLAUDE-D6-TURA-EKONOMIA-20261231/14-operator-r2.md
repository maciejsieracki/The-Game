STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6)
GOAL: advance_turn sesji Rust wykonuje ekonomie i produkcje miast jak web (pin 07d2fbd72): zywnosc i wzrost ludnosci, dochody i skarbiec, postep kolejki budowy z ukonczeniem budynku lub jednostki.
ZMIANY/COMMIT: bbc1823bab "D6-104 etap A: kontekst ekonomii tury ze stanu sesji" (baza: 62cb9e30f5, galaz claude-wip/d6-tura-ekonomia).
  Allowlista uzyta: rust-port/engine/src/domain/turn_economy_loop.rs (nowa funkcja run_session_economy_tick, struktura SessionEconomyTick, rozszerzenie YieldData o society-params i units.json); rust-port/engine/tests/p6_ekonomia_session.rs (nowy); rust-port/engine/tests/suites/{README.md,g05..g12.rs} wylacznie przez generator tests/suites/generate.py (Cargo.toml bez zmian, blok GENERATED zgodny).
  Etap B (wiazanie w advance_turn) NIE wykonany: brak zmian w rust-port/engine/src/domain/playable.rs.
  Etap C (advance_production dla city_prod_by_city) NIE wykonany.

PUNKTY WEBA (pin 07d2fbd72, sprawdzone git show w tej rundzie):
- gra/src/main.ts:38130 `runWorldEndTurn` (poczatek).
- gra/src/main.ts:38356 wywolanie `advanceCityEconomy(cities, map, data, _menuDifficulty, econUnits, growthMultMap, cityBuilt, player.era, player.zbadane, ownerCivMap, orderMultMap, ...)` - to jest wejscie ekonomii tury.
- gra/src/main.ts:38710 blok `hexClearingStates` (tickHexClearing), PO ekonomii.
- gra/src/main.ts:38808 blok N3 "TURA OBLEZENIA" (run_siege_turn), PO ekonomii.
- Kolejnosc faz zgodna z web: ekonomia miast (38356) -> wycinki (38710) -> oblezenie (38808). W Rust faza Economy (playable.rs, advance_turn) ma dzis tylko tick_hex_clearing i run_siege_turn; wiazanie ekonomii musi isc PRZED tick_hex_clearing.
- Pozostale linie z dispatchu (:35057-35246, :36009, :39930) nadal do szczegolowego odczytu w etapie B/C.

TESTY:
- Etap A, PRZED zmiana: `cargo +1.100.1 check --locked --lib` EXIT=0 (runda 1).
- Etap A, PO:
  - `cargo +1.100.1 check --locked --lib` EXIT=0.
  - `cargo +1.100.1 test --locked --test suite_g05 p6_ekonomia_session` : 2 passed, 0 failed (economy_tick_runs_on_founded_session_and_keeps_state, economy_tick_runs_on_session_without_cities).
  - `cargo +1.100.1 test --locked --test suite_guard` : 7 passed, 0 failed.
  - `cargo +1.100.1 clippy --locked --lib --test suite_g05 -- -D warnings` : EXIT=0, bez ostrzezen.
  - rustfmt +1.100.1 --edition 2021 --check (zmienione pliki .rs) : EXIT=0.
  - `git diff --check` : EXIT=0.
  - `python3 tests/suites/generate.py --check` : OK, zgodne z generatorem.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base bad21376af --push` : 0 trafien, 279 dodanych linii w 10 plikach.
- NIE URUCHOMIONO (swiadomie, z powodu zakresu i dysku): pelne `cargo test --locked` w rust-port/engine (wszystkie grupy i testy standalone), `cargo test` w rust-port/client, `cargo +1.100.1 fmt --check` dla calego crate'a, `node tools/bramki-przed-push.mjs --base bad21376af`, `generate.py` testy test_generate.py. Powod: etap A nie zmienia zachowania gry (builder nie jest podpiety do advance_turn), wiec istniejace testy nie maja nowej przyczyny do regresji; pelna bramka K5 pozostaje do zrobienia przy etapie B, ktory zmienia stan tury.
- Dysk w tej rundzie: 33 GB wolne na / (vda) przed budowa.
- Wektory K2 (generator .mjs uruchamiajacy kod pinu, tests/p6_ekonomia_vectors/): NIE wykonane.

KRYTERIA KONCA:
- K1 (tabela web -> port z liniami i kolejnoscia faz): CZESCIOWO. Linie i kolejnosc faz Economy ustalone (powyzej). Tabela pelna pol GameEconomyContext -> zrodlo stanu nie jest jeszcze gotowa (patrz K6).
- K2 (wektory z generatora .mjs): NIE.
- K3 (test przez advance_turn na nowej grze, ludnosc/skarbiec/kolejka jak w wektorach): NIE. Test etapu A wola run_session_economy_tick, a nie advance_turn.
- K4 (sejw i dalsza tura jak bez zapisu): NIE (brak nowych pol stanu; zapis bez zmian).
- K5 (istniejace testy zielone bez lagodzenia): CZESCIOWO. Brak zmian zachowania i brak zmian oczekiwan; pelny zestaw testow nie uruchomiony (patrz TESTY).
- K6 (lista luk wobec webu z plikiem i linia): ponizej.

BLOKADY:
1. Etap B nie zrobiony: wiazanie run_session_economy_tick w fazie Economy advance_turn wymaga zapisu wynikow do PlayableState. Stan sesji nie ma dzis pol na: magazyn zywnosci miasta (City.magazyn_zywnosci, FoodBuffer), zapasy surowcow miasta (City.surowce vs economy.city_stock), extras (oblegane, garnizon, manpower), stan Mennicy (MennicaZlotoGraceState). Bez tego tura nie przenosi zywnosci i stanu miast miedzy turami. Wymaga zmiany formatu zapisu (serde default, K4), wiec decyzja zakresu.
2. Wiazanie zmieniloby skarbiec i ludnosc w kazdej turze, co dotyka wielu istniejacych testow advance_turn; K5 wymaga pelnego przebiegu testow, ktorego ten etap nie zrobil (dysk wspolny, trzy tematy).
3. Ludnosc: PlayableCity.population jest u32 (playable.rs:754), a City.population f64; zapis zaokraglony wymaga decyzji (floor czy round) zgodnej z webem. Komentarz playable.rs:752 ("nie rosnie miedzy turami") pozostaje prawdziwy do etapu B.

LISTA LUK (K6), plik i linia:
- L1 order_mult_by_city = pusta mapa (web: trwala orderMultMap, argument main.ts:38356). Plik: turn_economy_loop.rs, run_session_economy_tick. Pinowane web: StateSources::order_mult_map (turn_economy_inputs_native.rs:~340) liczy mapy dla kolejnego ticku, ale nic nie trzyma ich miedzy turami.
- L2 pending_manual_work_tax_by_owner = pusta (reczny podatek Pracy). turn_economy_loop.rs, run_session_economy_tick.
- L3 trade_routes = pusta lista; session_trade_route_cash zwraca (0,0) (turn_economy_loop.rs, funkcja session_trade_route_cash). Luka wiersza 60 rejestru D6.
- L4 econ_units = pusta (web econUnits, main.ts:38356). Wplywa na utrzymanie jednostek i EmpireFood (wejscie food: tylko przy run_economy_tick_for_game_with_food).
- L5 extra_territory_nodes = pusta (fortTerritoryNodes, Z-SS-1 w turn_economy_inputs_native.rs naglowek).
- L6 hex_owners = pusta (hex.wlasciciel, Z-SS-3 w turn_economy_inputs_native.rs naglowek).
- L7 player_zbadane (web player.zbadane, main.ts:38356) = pusty zbior: PlayableState nie ma zbadanych technologii osobno; uzyto researched_techs_by_owner tylko dla owner_tech.
- L8 owner_era dla wlascicieli spoza players i miast (barbarzyncy/rebelianci) = 1.0 (domyslnie w zamknietym resolverze). turn_economy_loop.rs.
- L9 Stan trwaly miedzy turami nieobecny: magazyn zywnosci, extras, MennicaZlotoGraceState - SessionEconomyTick je zwraca, ale stan sesji ich nie przechowuje (playable.rs, PlayableCity ma tylko id, owner, position, population, culture).
- L10 population u32 vs f64 (playable.rs:754 vs state.rs City.population) - zaokraglenie do zapisu nieokreslone.
- L11 Nauka: tick zwraca nauke w outcome.tick.result; NIE wolno jej zapisac drugi raz obok istniejacej nauki (ai_turn_research, player_research). Decyzja przy etapie B (dispatch: nie dublowac).

USTALENIA DO NASTEPNEJ RUNDY (propozycja):
- Runda 3: etap B. (a) Dodac w PlayableCity pola z #[serde(default)] dla magazynu zywnosci (food buffer), stanu extras i ludnosci u32 z decyzja zaokraglenia; (b) w advance_turn, faza Economy, PRZED tick_hex_clearing, wywolac run_session_economy_tick i zapisac: ludnosc miast, skarbiec gracza (economy.treasury) i AI (economy.ai_treasury_by_owner) przez OwnerBank::apply_treasury, zapasy surowcow (economy.city_stock); (c) test przez advance_turn na PlayableGame::new_with_founded_start_city, rollback w migawce economy_before/cities_before przy bledzie fazy; (d) K4: serde round-trip z sejwem i druga tura.
- Runda 4: etap C (advance_production dla city_prod_by_city), K2 (generator .mjs i wektory z pinu, wzor tests/p6_produkcja_vectors/gen-nauka.mjs), K6 domkniecie (L1-L11), pelna bramka K5 (cargo +1.100.1 test --locked, client, bramki-przed-push --base bad21376af) z kontrola dysku.

RUNDY: 2/10. Zuzyte 2 rundy. Ostatni werdykt: PASS-WITH-NOTES (etap A zielony; etap B i C do rundy 3-4).
NASTEPNY KROK: Final Control przeglada etap A (bbc1823bab) i potwierdza zakres; runda 3 = etap B wg USTALEN powyzej.
DEPLOY/PUSH: NIE WYKONANO
