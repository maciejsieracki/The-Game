# 29 FINAL CONTROL r5 (runda 5/5): R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223
GOAL: Final Control r5: zweryfikować zarzuty 1-3 i ich odpowiedzi na stanie 7ae8f796ced6fd78488a96c6ea1af91c0b706544, zmierzyć kryteria końca K1-K6 oraz punkty dopisku rundy 5, wydać werdykt. Bez zmian kodu, bez commita.
ZMIANY/COMMIT: brak zmian w repo i brak commita przez FC. Stan zweryfikowany: 7ae8f796c (merge, rodzice 8c54eb1c1 = temat i b241c8c39 = wip). Względem wip b241c8c39 zmieniono wyłącznie pliki z allowlisty: rust-port/engine/src/bridge.rs, src/domain/mod.rs, src/domain/playable.rs, src/domain/player_production.rs (nowy), tests/bridge_contract.rs, tests/p6_produkcja_kolejka.rs, tests/p6_produkcja_kolejka_vectors.rs, tests/p6_produkcja_kolejka_vectors/{gen.mjs,vectors.json}, tests/suites/README.md oraz g08-g12.rs, runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/**. Brak zmian w gra/, src-tauri/, rust-port/client/, rust-port/renderer/, rust-port/engine/Cargo.toml, plikach ai_*. `git diff --check` czysty. gen-err.txt nie jest śledzony.
TESTY: (szczegóły niżej, sekcja „Pomiary”)
 - cargo test --locked --no-fail-fast (rust-port/engine, CARGO_BUILD_JOBS=2): rc=0; 51 podsumowań, passed 5620, failed 0, ignored 4; bridge_contract 66 passed; testy tematu zielone.
 - cargo clippy --locked --all-targets -- -D warnings: rc=0, 0 ostrzeżeń.
 - cargo fmt --check: rc=0.
 - MSRV 1.88.0: engine check --locked rc=0; engine test bridge_contract (build) rc=0; src-tauri check --locked rc=0 i --features gpu3d rc=0 (frontend-v2 npm ci + npm run build rc=0 we własnym worktree); client, view-model, i18n, renderer/tools/web_compare/engine_inputs: check --locked rc=0 każdy.
 - node tools/msrv-spojnosc.mjs rc=0; msrv-spojnosc.test.mjs 11/11.
 - tests/suites/generate.py --check: OK; test_generate.py 7/7.
 - gen.mjs odtworzony z git archive 07d2fbd72 gra/src: bajt w bajt identyczny z vectors.json.
 Logi: /tmp/claude-0/s/681008379446/scratchpad/fc-r5-logs/ (engine-test.log, clippy.log, fmt.log, msrv-engine.log, msrv-libs.log, msrv-tauri.log, spoj.log, spoj-test.log); logi npm usunięte z katalogu po wykonaniu (rc=0 zapisane w tym raporcie).
BLOKADY: brak blokad technicznych. Niezmierzone (z powodu): (a) cargo test na 1.88 nie uruchomiony, tylko build bridge_contract; (b) --all-targets na 1.88 poza CI, tezy o E0716 w tests/p6_forced_war_g2.rs:151 nie sprawdzano; (c) liczba tur do końca produkcji (zależność od D6-17) wymaga raportu operatora w katalogu raportów, którego FC nie czyta; (d) uruchomienie aplikacji natywnej zakazane.
RUNDY: 5/5 (po tej rundzie: LIMIT-5-EXCEEDED nie dotyczy, werdykt końcowy FC).
NASTĘPNY KROK: integracja przez orkiestratora po osobnej decyzji (FC nie integruje). Przed integracją zalecane sprostowanie komentarzy nagłówka rust-port/engine/src/domain/player_production.rs (uwagi U1-U4 niżej), comment-only, bez zmiany zachowania.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Werdykty per zarzut

Zarzut 1 (scalenie z wip, konflikt w tests/bridge_contract.rs, generator, bramki): NAPRAW (zweryfikowane).
- Parenty 7ae8f796c: 8c54eb1c1 i b241c8c39, zgodnie z odpowiedzią.
- `git merge-tree --write-tree 8c54eb1c1 b241c8c39` daje konflikt tylko w rust-port/engine/tests/bridge_contract.rs (plik jest jedynym konfliktem). Drzewo auto-merge różni się od HEAD wyłącznie w: bridge_contract.rs (rozstrzygnięcie), player_production.rs (sprostowanie nagłówka z tej rundy), tests/suites/g08-g12.rs i README (regeneracja), oraz runs/…/28-obrona-r5.md (dodany w tej rundzie). Nic poza tym.
- bridge_contract.rs względem wip: jedyne usunięcie to `[&str; 28]` → `[&str; 32]` oraz przesunięcie indeksów wip GetUnitCard/GetCityPanel/GetTurnEvents/GetDiploList z 24-27 na 28-31 (treść wpisów wip zachowana). Względem tematu: usunięte są wyłącznie linie wprowadzone przez wip (komentarz i asercje `handle_request`), zachowane przez merge. Obie strony są w pliku.
- Suites: zbiór modułów w g01-g12 wynosi 584 w wip i 586 w HEAD; różnica to dokładnie p6_produkcja_kolejka i p6_produkcja_kolejka_vectors. Zadnego modułu nie zgubiono; g08-g11 mają przeniesione wpisy (zmiana grupy), g12 ma 47 modułów.

Zarzut 2 (brak dowodu kompilacji na Rust 1.88.0): NAPRAW (zweryfikowane).
- Wszystkie komendy z msrv.yml przechodzą na 1.88.0 (lista w sekcji „Pomiary”). Build bridge_contract jest wykonany; uruchomienie testów na 1.88 nie.
- `--all-targets` na 1.88 nie było sprawdzane. To poza CI, więc nie blokuje. Teza o E0716 (tests/p6_forced_war_g2.rs:151) nie była weryfikowana i nie jest potrzebna do werdyktu.

Zarzut 3 (nagłówek player_production.rs: zakres linii w wierszu 55 i zdanie o BattleScene): NAPRAW częściowo (uwagi U1-U4).
- Zdanie o BattleScene: zweryfikowane. gra/src/main.ts:33573 i :34304 otwierają `new BattleScene` w zwykłych bitwach (`rosterToBattleUnits`, atak gracza i atak przychodzący); :36980 jest w przepływie `launchSiegeStormFromMap` (main.ts:36799-37019 według komentarza silnika). Dopisek rundy 5 (blokada oblężnicza zostaje) jest w nagłówku.
- Numery playable.rs: ensure_no_siege_battle 2301, wywołania 2430/2445/2455/2466, params.difficulty 348, set_human_researched_techs_for_scenario 2501. Wszystkie zgodne.
- Numery linii „ok. 308-313” i „ok. 284-291”: NIEPRAWIDŁOWE (szczegóły U1). Odpowiedź twierdzi, że są poprawne; nie są.

## 2. Uwagi nieblokujące (komentarze, bez zmiany zachowania)

U1. player_production.rs:55-57: odczyt `researched_techs_by_owner` przez `unwrap_or_default` jest w liniach 312-315 (`.researched_techs_by_owner` w 312, `.unwrap_or_default()` w 315). Linie 308-313 to odczyt `city_prod_by_city` z `unwrap_or_default` (308) i początek odczytu techów. Doc-komentarz `player_available_items` zajmuje linie 286-293 (funkcja w 294), a nie 284-291. Poprawka: „ok. 312-315” i „ok. 286-293”.
U2. Tabela K1 (linie 8-16 nagłówka) nie wymienia `stripLegacyUnitsFromPracaQueue` (gra/src/main.ts:5168, wywołanie 39651), którą dispatch wskazał w sanityzacji (`sanitizeProductionQueue` :5123 jest opisany, sam `setCityProduction` :5185 też). Wiersz `wstrzymana` nie podaje linii 191 (gra/src/game/production.ts:191 — pole w typie). Poprawka: dopisać oba odniesienia.
U3. Zdanie „`isBattleSceneOpen` (main.ts:6742) steruje tylko kamerą i trybem jednostek mapy (`isWorldMapUnitMode`), nie HUD” jest nieprecyzyjne. Główny kod wywołuje `isBattleSceneOpen()` także w watchdogu i healu odłożonej pre-bitwy (main.ts:37805, 37820, 38093) oraz w aktualizacji kamery (44285). Słowo „tylko” i „nie HUD” należy usunąć lub doprecyzować. Wniosek dla bramki nie zmienia się: overlay BattleScene (z-index 9999, position fixed) zasłania UI niezależnie od tego.
U4. Uzasadnienie „skutek dla gracza jest ten sam” wymaga w nagłówku jednego zdania: trwały stan bitwy w silniku to wyłącznie `siege_battle` (playable.rs, sesyjny, poza zapisem, ustawiany w `start_siege_storm`, czyszczony w 2392/2402). Zwykłe bitwy nie zostawiają stanu między komendami, więc bramka oblężnicza odpowiada całemu trwałemu oknu bitwy. Na tym opiera się werdykt i należy to zapisać w komentarzu.

Dla pozostałych odniesień sprawdzonych w pinie 07d2fbd72 (50 odniesień: main.ts, ui/cityPanel.ts, game/production.ts, battle/battleScene.ts, ui/hud.ts, ui/sideListHud.css.ts, ui/sidePanelHud.ts) wszystkie wskazują właściwe konstrukcje; odchyłki to wyłącznie U1-U3.

## 3. Kryteria końca (K1-K6) i dopisek rundy 5

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela web: 4 akcje (+ jednostka), linie i skutki uboczne | Odczyt tabeli w nagłówku player_production.rs:7-22; sprawdzenie 50 odniesień przez `git show 07d2fbd72:gra/src/...` (zgodne, U1-U3). Braki: stripLegacy (main.ts:5168) i linia 191 bez numeru. | spełnione z zastrzeżeniem (U2) |
| K2 komendy mostu: dodanie, usunięcie, przeniesienie na początek, wstrzymanie i wznowienie; kształt JSON bez zmian; bridge_contract zielony | `EngineCommand`: EnqueueCityProduction{city_id,item_kind,id}, RemoveCityProduction{city_id,index}, PromoteCityProduction{city_id,index}, SetCityProductionPaused{city_id,paused} (wznowienie = paused:false). `cargo test … bridge_contract`: 66 passed, 0 failed. `git diff b241c8c39 HEAD -- bridge_contract.rs`: tylko dodane wpisy oraz przesunięcie indeksów. | spełnione |
| K3 wektory z generatora .mjs z kodu pinu, bez ręcznej edycji, równe co do bitu | `git archive 07d2fbd72 gra/src` → `node tests/p6_produkcja_kolejka_vectors/gen.mjs <root> 07d2fbd72f758705f8e1d59cc4968027ffbafe75` → `cmp` z vectors.json: identyczne (110684 B). Test `vectors_from_pinned_web_match_engine_commands_bit_for_bit` ok; wektory wykonują komendy `enqueue/remove/promote/set_city_production_paused`, nie wpis do city_prod. Test `removing_a_front_with_progress_banks_it_and_readding_restores_it` ok. | spełnione |
| K4 odmowy bez zmiany stanu: cudze, nieistniejące miasto, indeks poza kolejką, niedozwolona pozycja (brak technologii, już zbudowana, już w kolejce, jednostka); klient nie podaje kosztu | `refused_commands_leave_the_state_unchanged` ok (obce miasto AI, miasto 999999, remove/promote poza kolejką, duplikat stolarnia, brak technologii garncarnia, już zbudowana targowisko, jednostka Wojownik, brak surowca palisada). `client_cost_field_is_ignored_and_refused_items_stay_refused` ok. | spełnione |
| K5 test na zwykłej nowej grze (PlayableGame::new, found_first_city(None)): komendy, zapis, odczyt, identyczna kolejka; advance_turn nie gubi ani nie zmienia kolejki; kolejki AI bez zmian | `new_game_queue_survives_save_load_and_advance_turn` ok (PlayableGame::new(StartGameParams::default()), found_first_city(None), save/load, advance_turn, wstrzymanie w tej samej grze). Kolejki AI: brak osobnej asercji w teście tematu; `git diff --name-only b241c8c39 HEAD | grep ai_` puste; cały silnik zielony. | spełnione (kolejki AI pośrednio, uwaga) |
| K6 luka danych wypisana wprost (pole webu, brak w stanie), bez cichej wartości domyślnej | Nagłówek (LUKA K6): web `ownerResearchedTechs` (main.ts:4092), stan `stores.researched_techs_by_owner` pusty w sesji (sesja nie symuluje badań). Kod: `unwrap_or_default` (player_production.rs:315), zadeklarowany w komentarzu. Skutek: w każdej sesji dozwolone są tylko budynki bez technologii (test w nowej grze: palac). | spełnione (luka jawna, nie cicha) |
| Dopisek 1: merge z wip, obie strony zachowane, dowód | Sekcja 1, zarzut 1. | spełnione |
| Dopisek 2: generate.py, zatwierdzony wynik | `generate.py --check`: OK; `test_generate.py`: 7/7 OK; zbiór modułów = wip + 2. | spełnione |
| Dopisek 3: MSRV 1.88.0 (silnik, bridge_contract, src-tauri, client, view-model, i18n) | Sekcja „Pomiary”: wszystkie rc=0. | spełnione (test na 1.88 nie uruchomiony, tylko build) |
| Dopisek 4: nagłówek (linia 55, BattleScene) | Sekcja 2, U1-U4. | częściowo (U1-U4) |
| Dopisek 5: pełne bramki po scaleniu; czerwony test na wip | cargo test: 5620 passed, 0 failed; clippy -D warnings rc=0; fmt rc=0; brak czerwonych testów, więc sprawdzenie na wip zbędne. | spełnione |
| Dopisek 6: raport w katalogu runs, commit raportu, bez gen-err.txt | Raport w runs tego tematu (ten plik). Commit raportu leży w gestii temat/orkiestratora. gen-err.txt nieśledzony (git ls-files: 0). | spełnione (commit raportu poza zakresem FC) |
| Nie symulować postępu; brak liczby tur do końca zapisać jako zależność od D6-17 | Nie da się zmierzyć z repo (wymaga raportu operatora, którego FC nie czyta). | nie zmierzono (powód wyżej) |

## 4. Pomiary (polecenia i wyniki)

- `git merge-base HEAD ca6f9fad2` = ca6f9fad2 (baza tematu).
- `git merge-tree --write-tree 8c54eb1c1 b241c8c39`: konflikt tylko w bridge_contract.rs; `git diff <drzewo> HEAD --stat`: 9 plików (wyjaśnione w zarzucie 1).
- `git diff --name-only b241c8c39 HEAD`: 33 pliki, wszystkie w allowliście.
- `git diff --check b241c8c39 HEAD`: rc=0.
- `cargo test --locked --no-fail-fast` (CARGO_BUILD_JOBS=2, CARGO_TARGET_DIR własny FC, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): EXIT=0; 51 wyników; passed 5620, failed 0, ignored 4; bridge_contract 66 passed.
- `cargo clippy --locked --all-targets -- -D warnings`: CLIPPY_RC=0; 0 ostrzeżeń, 0 błędów.
- `cargo fmt --check`: rc=0.
- `cargo +1.88.0 check --locked` (engine): OK; `cargo +1.88.0 test --locked --test bridge_contract --no-run`: OK.
- `cargo +1.88.0 check --locked` w rust-port/client, view-model, i18n, renderer/tools/web_compare/engine_inputs: rc=0 każdy.
- src-tauri: `npm ci` rc=0, `npm run build` rc=0 (frontend-v2 we własnym worktree); `cargo +1.88.0 check --locked` rc=0; `--features gpu3d` rc=0.
- `node tools/msrv-spojnosc.mjs`: rc=0; `node --test tools/msrv-spojnosc.test.mjs`: 11/11.
- `python3 tests/suites/generate.py --check`: OK; `test_generate.py`: 7/7.
- `node …/gen.mjs` (wektory z git archive 07d2fbd72): bajt w bajt = vectors.json.
- `git ls-files | grep gen-err`: 0.

Worktree FC (7ae8f796c, detached) został usunięty po zakończeniu pomiarów; logi zostały w katalogu fc-r5-logs.
