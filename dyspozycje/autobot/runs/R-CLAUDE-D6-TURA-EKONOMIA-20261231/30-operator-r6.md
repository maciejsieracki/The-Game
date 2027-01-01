STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 6/10, Operator
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku.

## ZMIANY/COMMIT
Baza rundy 0cc63f84b7. Commity: 8ea0e11c86 (B2, C, K2, K3, L12), 5f8cd9106b (kolejność bankowania, podział handlu AI, korekty testów silnika), d8f9e17dac (testy klienta); raport w osobnym commicie. gra/ bez zmian.

- Nowy `engine/src/domain/turn_economy_session.rs` (moduł dołączony przez `#[path]` w `turn_economy_loop.rs`, mod.rs bez zmian): stan miast i magazynu centralnego, produkcja, wzrost ludności, utrzymanie puli Pracy.
- `turn_economy_loop.rs`: blok EmpireFood, jednostki w utrzymaniu i żywności armii, oblężone miasta, wartości założycielskie miasta, podział handlu AI jak `aiSeedPodzialHandlu`.
- `playable.rs`: faza Economy (tick, zapasy, wycinki, oblężenie, bankowanie), po kroku badań produkcja, wzrost i utrzymanie.
- Nowe pola stanu `economy.cityGrowthByCity` i `economy.empireFoodByOwner` (pomijane, gdy puste). Są częścią serializowanego PlayableState, więc pojawiają się też w stanie wysyłanym do frontu. Dispatch zakazuje zmian "DTO"; render_frame i typy DTO nie były ruszane, ale Evaluator powinien to ocenić.

Po drodze naprawione trzy błędy, które wykryły wyrocznie i testy: podział handlu AI z pinu 4bbef081d zamiast `ai.ts:7634`; bankowanie przed oblężeniem (web bankuje po nim); wzrost na kopii miast sprzed oblężenia cofałby utratę ludności przy zdobyciu.

## TESTY
Polecenia: cargo +1.100.1, --locked, CARGO_INCREMENTAL=0, debug=0, CARGO_TARGET_DIR w worktree (usunięty po bramkach).

- engine, pełny `cargo test --no-fail-fast` na kodzie silnika z 5f8cd9106b (później zmienił się tylko test klienta): 5996 passed, 4 failed, 11 ignored.
- engine, `clippy --all-targets -- -D warnings`: exit 0.
- client, wszystkie cele testowe (w trzech uruchomieniach z powodu limitu 10 min; ostatni przebieg każdego celu): 0 failed. `fmt --check` klienta: OK.
- `node tools/bramki-przed-push.mjs --base bad21376af` (bez --pelne): exit 0; git-diff-check, i18n-kod-en (0 trafień), bridge-contract-engine, engine-inputs-clippy zielone.
- `generate.py --check`: OK; `test_generate.py`: 7 OK; `git diff --check`: OK.
- NIE URUCHOMIONO: client clippy, src-tauri clippy, gpu3d-lokalnie, bridge-contract-cjs, joby tylko CI (w tym MSRV 1.88 i Windows).

Przed rundą: 9 czerwonych (suite_g08 4, suite_g11 5). Pomiar bazy bad21376af: trzy testy `p6_produkcja_nauka` były czerwone już na bazie.

4 czerwone po rundzie (suite_g10/g11):
- `p6_sesja_ai_c_players::kryterium_4b_round_trip_save_load_save_bajt_w_bajt`
- `p6_tura_ai_a::zapis_wczytanie_zapis_bajt_w_bajt_po_turach_ai`
- `p6_wojna_gracza::save_load_during_war_same_next_turns`
- `p6_wojna_hamulec::k5_zapis_i_odczyt_sesji_w_trakcie_wojny_z_hamulca`

Przyczyna: tura daje teraz ułamkowe wartości (np. pula Pracy 47.300000000000004), a domyślny parser `serde_json` gubi ostatni bit przy odczycie zapisu. Sprawdzone: z `serde_json = { version = "1.0", features = ["float_roundtrip"] }` w `engine/Cargo.toml` wszystkie 4 przechodzą (zmiana cofnięta, nie ma jej w commitach).

## BLOKADY / DECYZJA
1. Czy ten temat może zmienić wiersz zależności `serde_json` w `rust-port/engine/Cargo.toml` (włączyć `float_roundtrip`, wraz z ewentualną zmianą Cargo.lock), czy ma to zrobić D6-44 SEJW-UŁAMKI? Web rozstrzyga zachowanie (JSON.parse odtwarza liczby dokładnie), ale allowlista pozwala w tym pliku tylko na blok generatora. Do tego czasu K5 nie jest spełnione.

## K1. Tabela web -> port
Argumenty `advanceCityEconomy` (wywołanie `main.ts:38356-38394`, sygnatura `turn-economy.ts:2353`); port: `turn_economy_loop.rs`, `run_session_economy_tick` (:1442).

| web | linia pinu | port |
|---|---|---|
| cities, map, data | main.ts:38357 | :1454-1470 (`state_city` :1218, stan wzrostu i zapasy nakładane) |
| difficulty | main.ts:38357 | `params.difficulty` |
| econUnits | main.ts:38233-38246 | :1619-1640; `camping`/`inGarnizon` = false (luka) |
| growthMultByCity | main.ts:38357 | parametr martwy (turn_economy_wire.rs:17) |
| cityBuilt | main.ts:38357 | `stores.buildings_by_city` (:1514) |
| player.era, player.zbadane | main.ts:38358 | era `owner_epoch`; zbadane puste, technologie idą przez `owner_tech` |
| ownerCivMap | main.ts:38247-38252 | `civ` (:1494) |
| orderMultMap | main.ts:38358 | puste (luka) |
| empireEpochForOwner, unlockedTechSetForOwner | main.ts:38359 | :1540-1550 |
| wzrostLudnosciPace, cityRelig | main.ts:38360, :38362 | parametry martwe |
| trade bonus / income / maritime | main.ts:38361, :38389 | `trade_routes: &[]` (:1657, luka) |
| wonders | main.ts:38364 | `placed_wonders` (:1520) i `wonders` |
| zlotoAccess, activeLabels, empireStock | main.ts:38366-38369 | `StateSources` (ok. :1555-1600); zapas liczy wiązanie |
| podział Handlu / Pracy | main.ts:38370, :38388 | :1499-1512; AI `ai_seed_podzial_handlu` |
| manpowerHeal | main.ts:38371-38387 | `None` (:1720, luka) |
| manualWorkTax | main.ts:38390 | puste (:1534, luka) |
| trudność utrzymania per owner | main.ts:38393 | jak trudność gry w wiązaniu (luka dla miast-państw) |
| terrain, matrix, buildings, unit_rows, society_params | pole `map`, `data` | `yield_data()`, `session_yield_map` |
| capital_city_id_by_owner, human_owner_ids | main.ts:38375 i nast., :38897 | :1528, `humans` |

## Kolejność faz (port: playable.rs)
| web | port |
|---|---|
| tick :38356, EmpireFood :38569 | faza Economy, :2966 `run_city_economy_phase` |
| wycinki :38710 | :2969 `tick_hex_clearing` |
| oblężenie :38808-38872 | :2981 |
| bankowanie :38897-38978 | :2991 `bank_city_economy` |
| badania AI i gracza :38990, :39013 | :3030-3031 (faza Ai) |
| produkcja :39765-39800 | :3055 `run_city_production` |
| wzrost :39930 | :3056 `run_population_growth` |
| bezpieczne racje po zmianie ludności :39959-39961, :21803 (dopisane przez Obronę r6) | `turn_economy_session.rs:433` `apply_live_safe_rations` |
| utrzymanie Pracy :39967-39985 | `pay_praca_upkeep` |
| akcje AI :40305 i dalej | `run_ai_phase_after_research` |

## K2-K4
- K2: `tests/p6_ekonomia_vectors/gen-ekonomia.mjs` i `gen-kapitulacja.mjs` uruchamiają funkcje pinu przez esbuild. `main.ts` nie da się zaimportować, więc kolejność wywołań jest przepisana w generatorze z numerami linii; to miejsce warto sprawdzić przeciw main.ts. Wejścia pochodzą ze stanu portu (mapa, jednostki, technologie per tura).
- K3: `tests/p6_ekonomia_tury.rs`, 5 scenariuszy po 12 tur przez `advance_turn` (ludność, skarbiec, zapasy, kolejka, postęp, budynki, pula Pracy, żywność państwa), zielone. Porównywany jest tylko gracz.
- K4: test zapisu w środku rozgrywki porównuje stan z tolerancją 1e-9 (powód jak w 4 czerwonych). Po włączeniu `float_roundtrip` można porównywać dokładnie.

## K5. Zmienione oczekiwania istniejących testów
- `p6_produkcja_nauka`: wejścia i wyniki wygenerowane na nowo (`gen-nauka.mjs`).
- `p6_kapitulacja`: do migawek N3 z pinu dodane przyrosty ekonomii z `gen-kapitulacja.mjs` (skarbiec, pula Pracy, ludność); nowy test zgodności mapy.
- `p6_unit_replace_l3_state`: skarbiec i zapasy porównane z wektorem `fixture-start`; pozostałe nowe wpisy ekonomii usuwane przed porównaniem ze starym zapisem, z liniami webu.
- `p6_produkcja_kolejka`: postęp kolejki z wektora `default-build` (main.ts:39765).
- `p6_produkcja_nauka::research_ends_from_city_science_alone`: tura ukończenia liczona z sumy nauki przed każdą turą, bo miasto rośnie.
- `p6_ulepszenia_budowa_r2` (4 testy) i `clearing_city_tests` w `playable.rs`: plon wycinki i brak zwrotu Pracy liczone po odjęciu przyrostu z ekonomii tej tury (`run_session_economy_tick`; web main.ts:38356, :38710, :39765). Oczekiwanie przyrostu pochodzi więc z portu, sprawdzonego osobno wektorami K3.
- `client/tests/bunt_oblezenie_silnik.rs` (poza wyraźną allowlistą, na podstawie K5): miasta w ramce porównane z miastami silnika i cztery startowe muszą być, bo AI zakłada teraz nowe miasta z puli Pracy (main.ts:39747, :42551); porządek w pozostałych miastach porównany z raportami pętli porządku.
- Bez nowych `#[ignore]` na testach sprawdzających; dwa nowe `#[ignore]` to zapisy wejść wyroczni (`dump_ekonomia_inputs`, `dump_kapitulacja_map`), jak istniejący `dump_nauka_inputs`.

## K6. Luki wobec webu
| luka | port | web |
|---|---|---|
| mnożniki porządku, szczęście, zużycie obywateli | turn_economy_loop.rs:1537; turn_economy_session.rs:385 | main.ts:38358, :39930-39955 |
| szlaki handlowe | turn_economy_loop.rs:1242, :1659 | main.ts:38361, :38389 |
| ręczny podatek z Pracy | turn_economy_loop.rs:1536 | main.ts:38390 |
| leczenie z manpower i regeneracja manpower w stanie | turn_economy_loop.rs:1722 | main.ts:38371, turn-economy.ts:2906, :3037 |
| atrycja armii z głodu (D6-85) | turn_economy_loop.rs:1712 | main.ts:38590 i nast. |
| deficyt złota (D6-86) | brak | main.ts:39118 |
| garnizon / obozowanie jednostek w żywności | turn_economy_loop.rs:1638 | main.ts:38242-38245 |
| forty w węzłach terytorium, właściciel heksu | turn_economy_loop.rs:1575-1580 | buildAllTerritoryNodes, main.ts:5667 |
| produkcja i rekrutacja jednostek, cuda (element wraca na przód kolejki) | turn_economy_session.rs:267 | main.ts:4405-4443, :39800 i nast. |
| auto-budowa, administratorzy | brak | main.ts:38355, :39765-39800 |
| wykluczone heksy przy rebalansie po wzroście | turn_economy_session.rs:392 | main.ts:39936 |
| drugi fotel człowieka nie ma skarbca (D6-33) | playable.rs:4213 | main.ts:38897 |
| nauka kopii miast-państw gracza | ai_turn_exec.rs:122 | main.ts:38950 |
| akumulacja kultury miasta (port liczy z `culture` zasięg granic, ale tura jej nie zwiększa) | playable.rs:758; brak kroku po turn_economy_session.rs:210 | main.ts:39298-39303 (pętla miast od :39257) |
| konwersja i szerzenie religii, nacisk kulturowo-religijny | brak | main.ts:39278-39296, :39310-39407 |
| bunt miasta i przejście do rebeliantów | brak | main.ts:39446-39600 |
| migracja ludności przy buncie | brak | main.ts:39602-39615 |
| budowa cudów na mapie z puli Pracy imperium | brak | main.ts:39989-40013 |
| clamp racji na końcu tury liczony bez wymogu przepływu dla gracza portu (lista `[0]`, gracz portu to 1; znalezione przez Obronę r6, niepoprawione) | turn_economy_empirefood.rs:370 | main.ts:38397-38567, empire-food.ts:957 (`humanOwnerIds = [0]`, gracz web to 0) |

## RUNDY
6/10.

## NASTĘPNY KROK
Rozstrzygnięcie orkiestratora w sprawie `float_roundtrip`, potem Evaluator i Final Control (K1-K6, pełne bramki na commicie kandydata).

## DEPLOY/PUSH: NIE WYKONANO
