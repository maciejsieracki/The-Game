STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Silnik sesji Rust zaklada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72, gra/src/main.ts tryFoundPlayerCityAt ~16451-16530 i powiazane funkcje) i wystawia to komenda mostu found_city { position } (K1-K5 z dispatchu).
ZMIANY/COMMIT: ocenione 6b66f940b52b966e14e700196f4bd698b346c91c (galaz claude-wip/d6-zakladanie, rodzic fb9e5ca62e, baza 5c4de4b83b).
Diff wzgledem bazy (10 plikow, +548/-33): rust-port/engine/src/bridge.rs, src/domain/playable.rs, src/domain/playable/first_city.rs, src/domain/playable/found_city.rs (nowy), tests/bridge_contract.rs, tests/d6_zaklad_found_city.rs (nowy), tests/suites/g10.rs, src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts, oraz katalog runu. Zakres MIESCI SIE w allowliscie. Brak zmian w gra/, mapgen, render_frame, src-tauri/src, WERSJE.md. bridge.rs tylko dodaje (0 usuniec). git diff --check czysty. generate.py --check: OK.
Zgodnosc z pinem web (sprawdzone na git show 07d2fbd72): tryFoundPlayerCityAt 16451, refreshFog 13475, finalizeCityFounding 16139, canFoundCity cities.ts:1262, foundCityAt cities.ts:1369, evaluateFoundCityAffordance city-founding.ts:84, pickSourceCityForFounding :60, foundCityWorkCost :23 - numery zgodne z raportem operatora. Logika praca/ludnosc (Math.max(1, pop - koszt)), record_ever_owned_city i kolejnosc odmow zgodne z webem.

TESTY (wykonane przez Evaluatora na WLASNYM świeżym worktree w 6b66f940b5):
- cargo check --locked -j1 --lib (civ-engine): EXIT 0.
- cargo test --locked -j1 --test suite_g10 d6_zaklad: EXIT 0, 43 passed, 0 failed (w tym found_city_charges_work_and_source_population_and_adds_non_capital, found_city_refuses_too_close_and_keeps_state, found_city_refuses_without_work_and_keeps_state, found_city_refuses_without_source_city_and_keeps_state, found_city_refuses_before_first_city, found_city_refuses_sea_and_mountains, found_city_survives_save_and_load_through_bridge, found_city_command_wire_shape).
- Pelny cargo test --all-targets (operator, 6049 passed, 0 failed, 10 ignored) - NIE powtorzony przez Evaluatora: host ma 16 GB wspoldzielone z innymi procesami, rownolegly build zostal ubity przez OOM (SIGKILL); probe z -j1 ograniczone do wskazanych testow.
- clippy: operator podal tylko --lib, suite_g10, bridge_contract (-D warnings, EXIT 0); Evaluator nie powtorzyl. clippy --all-targets NIE uruchomiony.
- suite_slow: NIE WYKONANO (operator: NIE WYKONANO).
- K3 (porownanie z uruchomionym webem): NIE WYKONANO.

BLOKADY:
1. K3 nie wykonane (dispatch K3: generator porownania jak gen-nauka.mjs, zrodlo tylko git archive/show pinu, dopuszczalnosc, koszt, wynik). Bez tego kryterium K3 nie jest spelnione.
2. K1 niepelne: dispatch wymaga tabeli web -> port dla KAZDEGO kroku z plik:linia, a luki z numerem linii. Tabela operatora ma wiele lucznych pozycji (limit miast cityLimitBase, foundingTerritoryOpts, seedCityOwnerDefaults, applyLiveSafeRationForCity, religia/odpornosc, fort takeover, transfer cudu) bez pelnych odnosnikow tam, gdzie wskazano tylko ogolnie; tekst "spawnPendingSameTypeRivals ... NIE SPRAWDZONE testem" jest przyznana luka bez testu.
3. Regresja poza K3 (ponizej, finding 1): komenda psuje stan mgly w trakcie gry.
4. K5 tylko czesciowo (patrz TESTY).

USTALENIA:
1. [important] rust-port/engine/src/domain/playable/found_city.rs:130 wywoluje self.fog = PlayableFogSession::for_new_game(&self.state). Ta konstrukcja (rust-port/engine/src/domain/playable.rs:2083-2115) ustawia explored_by_human na pusty zbior (playable.rs:2103-2104), fog_on=true i reveal_all_land=false. Skutek: zalozenie drugiego i kolejnego miasta w trakcie gry kasuje cala eksplorowana mape gracza (pola wracaja do nieodkrytych), zapis po tym nie zawiera eksploracji, a wylaczona mgla zostaje wlaczona z powrotem. Web refreshFog (main.ts:13475) nie resetuje eksploracji. Oczekiwana poprawka: nie budowac nowej sesji mgly; zaktualizowac tylko kotwice startu (player_start_hex_by_owner) albo przeliczyc widocznosc zachowujac explored_by_human, fog_on, reveal_all_land i active_seat. Dodac test: odkryj pola (np. ruch jednostka lub refresh), zaloz miasto przez found_city, sprawdz ze zbior eksploracji i fog_on sa nienaruszone oraz ze save/load zachowuje eksploracje. Uwaga: first_city.rs:136 ma ten sam wzorzec dla found_first_city; tam skutek jest mniejszy (zwykle brak eksploracji przed pierwszym miastem), ale wspolny helper powinien byc poprawiony tak samo albo swiadomie udokumentowany.
2. [important] Brak K3 z dispatchu: nie ma generatora porownujacego uruchomiony web (pin 07d2fbd72, git archive) z portem dla dopuszczalnosci, kosztu i wyniku zakladania kolejnego miasta. Oczekiwana poprawka: dodac skrypt/artefakt porownania w runie (bez gra/ w worktree, zrodlo tylko git archive/show) i wynik w raporcie.
3. [important] Brak pelnej tabeli K1 z plik:linia dla kazdego kroku (tryFoundPlayerCityAt -> found_city; canFoundPlayerCityAt 12923 -> check_can_found bez limitu miast i granicy; resolveFoundCityName 16430 czesciowo; ensureCitySaveDefaults 16484, reconcileAllWorkedTiles 16489 i applyLiveSafeRationForCity 21803 - wszystko luki). Oczekiwana poprawka: uzupelnic tabele w raporcie (11 lub kolejnym raporcie) o kazdy krok z numerem linii pinu i jawna luke przy kazdym brakujacym.
4. [important] K5 nie domkniete: brak pelnego cargo test --all-targets i clippy --all-targets w tej rundzie oraz brak suite_slow. Oczekiwana poprawka: po naprawie z finding 1 uruchomic pelna bramke (bez rownoleglych buildow na tym hoscie, najlepiej -j1) i zapisac wyniki.
5. [nit] rust-port/engine/src/domain/playable.rs:~1930-2025 (Display FoundCityRejected): komunikat "Nie można założyć miasta: {reason} [{code}]" rozni sie od webowego prefiksu 'Nie można założyć: ' + powod (main.ts:16454). Mozliwe dopasowanie tekstu, ale nie blokuje.
6. [nit] rust-port/engine/src/domain/playable/found_city.rs (remis miasta-zrodla): port wybiera pierwsze w kolejnosci zakladania (rand = || 0.0), web losuje Math.random. Deterministyczne i opisane w module; zostawic jako swiadoma luka z numerem linii (city-founding.ts:60).

DECYZJA: STATUS FAIL (brak K3 i niepelne K1/K5 sa wymaganymi kryteriami konca z dispatchu; finding 1 to realna regresja stanu gry w zakresie komendy). Kod kompiluje sie, nowe testy przechodza (43/43 w suite_g10 d6_zaklad), allowlista zachowana.

RUNDY: 1/10 (Evaluator, runda 1; nastepna runda po poprawkach Operatora z tym samym ID).
NASTEPNY KROK: Operator (ta sama galaz, ten sam temat) naprawia finding 1 i dopisuje test eksploracji, dopisuje K3 i pelna tabele K1, uruchamia pelna bramke K5 (-j1). Po tym Evaluator runda 2 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
