STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115)
GOAL: Silnik sesji Rust zaklada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72, gra/src/main.ts tryFoundPlayerCityAt ~16451-16530 i powiazane funkcje) i wystawia to komenda mostu `found_city { position }`. Temat NIE jest zamkniety: brak K3 (porownanie z uruchomionym webem) i pelnej tabeli K1 z numerami linii dla kazdego kroku.
ZMIANY/COMMIT: commit 6b66f940b52b966e14e700196f4bd698b346c91c (worktree /tmp/claude-0/s/681008379446/scratchpad/d6-zaklad, galaz claude-wip/d6-zakladanie, rodzic fb9e5ca62e). Allowlista zachowana, gra/ nietknieta, git diff --check czysty. Pliki:
- rust-port/engine/src/domain/playable/found_city.rs (nowy): PlayableGame::found_city(position).
- rust-port/engine/src/domain/playable/first_city.rs: wspolny found_context (wyciety z found_first_city, bez zmiany zachowania), widocznosc pub(super) dla check_can_found, push_city, REASON_*, used_city_names.
- rust-port/engine/src/domain/playable.rs: mod found_city, wariant PlayableError::FoundCityRejected { code, reason } (+ Display), set_city_population_for_scenario.
- rust-port/engine/src/bridge.rs: EngineCommand::FoundCity { position } (kind found_city), dwa ramiona match (adapter i mock sesji).
- rust-port/engine/tests/bridge_contract.rs: COMMAND_KINDS 43, arm 42, probka FoundCity.
- rust-port/engine/tests/d6_zaklad_found_city.rs (nowy) + rejestracja przez tests/suites/generate.py (grupa g10; Cargo.toml bez zmian, --check OK).
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts: wariant { kind: 'found_city'; position } + foundCityCommand.
- src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts: found_city w liscie, probka, Equal; licznik typow Rust 29 -> 30.
TESTY:
- Komenda: cargo test --locked --all-targets --no-fail-fast (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): EXIT 0, 6049 passed, 0 failed, 10 ignored. Przed zmiana nie uruchamiano calego zestawu (bramka bazowa nie byla w zakresie tej rundy).
- Nowe testy d6_zaklad_found_city (43 w suite_g10: 8 testow found_city i testy modulu bridge z pliku): koszt Pracy i ludnosci zrodla, nowe miasto nie jest stolica z populacja 1 i bez armii, odmowy too_close / no_work / no_source_city / first_city_missing / sea / mountains z zachowaniem stanu, zapis i wczytanie (save_json -> load_json, bridge LoadGame -> SaveGame bajt w bajt), wire JSON {"kind":"found_city","position":{x,y}} z wymagana pozycja.
- cargo clippy --locked --lib --test suite_g10 --test bridge_contract -- -D warnings: EXIT 0 (pelny clippy --all-targets NIE uruchomiony).
- rustfmt --check: czysto dla zmienionych plikow Rust.
- npx tsc --noEmit (frontend-v2, npm ci w worktree): EXIT 0.
- suite_slow (krok slow w CI): NIE WYKONANO.
- K3 (porownanie z uruchomionym webem dla dopuszczalnosci, kosztu i wyniku): NIE WYKONANO.
- Zapisy i wczytania w grze: pokryte testami silnika, nie w przegladarce (nie dotyczy, nie uruchamiano natywnej aplikacji Tauri).

BLOKADY:
1. K3 nie wykonane: brak generatora porownujacego uruchomiony web z portem (wymaga osobnego kroku w stylu gen-nauka.mjs na git archive pinu).
2. K1 tylko czesciowo: ponizej tabela kroków z liniami pinu; kroki bez odpowiednika sa jawnymi lukami.
3. suite_slow nie uruchomiony.

TABELA K1 (web @ 07d2fbd72 -> port):
- tryFoundPlayerCityAt: gra/src/main.ts:16451 -> found_city.rs (found_city).
- canFoundPlayerCityAt: main.ts:12923 -> check_can_found (first_city.rs) bez limitu miast na epoke i bez granicy terytorium (ponizej).
- canFoundCity (teren, odleglosc, miasto-panstwo): gra/src/game/cities.ts:1262 -> check_can_found; luka: limit miast (cityLimitBase, main.ts:12932, 2027) i foundingTerritoryOpts (main.ts:12906) NIE PORTOWANE.
- evaluateFoundCityAffordance: gra/src/game/city-founding.ts:84 -> evaluate_found_city_affordance (state.rs, bez zmian); wywolanie z owner 0 (web HUMAN_OWNER_PRIMARY=0, gra/src/game/human-owners.ts:21; port fotel = 1).
- pickSourceCityForFounding: city-founding.ts:60 -> pick_source_city_for_founding_with; remis: web Math.random, port: pierwsze miasto w kolejnosci zakladania (decyzja deterministyczna).
- foundCityWorkCost / populacja kosztu: city-founding.ts:23 / :31 -> parametry z miasto-params.json (found_city_params).
- resolveFoundCityName: main.ts:16430 -> pick_next_city_name(pule civ, bez lancucha zapasowego clusterPlayerStartCityName); czesciowo.
- Odjecie Pracy (main.ts:16466) i ludnosci zrodla (main.ts:16472) -> add_praca i population zrodla (max 1); port sprawdza wszystko PRZED mutacja, web odejmuje koszt przed foundCityAt (roznica tylko w sciezce odmowy).
- foundCityAt (wywolanie main.ts:16478): gra/src/game/cities.ts:1369 -> push_city (population 1, is_capital false). Luka: reconcileAllWorkedTiles (main.ts:16489) i ensureCitySaveDefaults (main.ts:16484) NIE PORTOWANE.
- finalizeCityFounding: main.ts:16139 -> end_clearings_under_cities (wycinka pod miastem). Luka: finalizeCityFoundingCore main.ts:16147-16178 (applyCityFoundingToHex, macierz B ulepszen, syncHexUlepszenie) NIE PORTOWANE dla kolejnych miast (tak samo jak w found_first_city).
- seedCityOwnerDefaults: main.ts:6318 -> LUKA (nie portowane).
- applyLiveSafeRationForCity: main.ts:21803 -> LUKA (nie portowane; web: no-op dla populacji 1).
- seedCityReligionAtFounding / seedWealthImmunityAtFounding: main.ts:5547 / :5553 -> LUKA.
- applyFortTakeoverAndEvacuation: main.ts:16051 -> LUKA.
- beginWonderTransferWatch / settleWonderTransfer: main.ts:4232 / :4240 -> LUKA.
- grantPlayerStartUnits: main.ts:11227 -> swiadomie NIE dla kolejnego miasta (web: isFirstCityForOwner); zgodne.
- spawnPendingSameTypeRivals: main.ts:11057 i spawnPendingForeignClusters: main.ts:11304 -> wywolywane w webie przy kazdym miescie; port zaklada, ze kolejki sa wyczerpane przez found_first_city (NIE SPRAWDZONE testem).
- refreshFog: main.ts:13475 -> przebudowa PlayableFogSession::for_new_game (przyblizenie jak w found_first_city).
- refreshDiplomaticDiscovery: port playable.rs (jak found_first_city).
- Komunikat statusu "Miasto X założone!": main.ts:16519-16520 -> state.status.

RUNDY: 1/10 (poprawka finding 1 wykonana: wszystkie komendy Cargo z podanymi zmiennymi, jeden prywatny CARGO_TARGET_DIR usuniety po bramkach, dlugie komendy w tle z logami w scratchpad).

NASTĘPNY KROK: Evaluator sprawdza commit 6b66f940b5; przed zamknieciem tematu potrzebne: K3 (generator porownania z web dla dopuszczalnosci, kosztu i wyniku) oraz uzupelnienie tabeli K1 o pozostale kroki i luki z numerami linii.

DEPLOY/PUSH: NIE WYKONANO
