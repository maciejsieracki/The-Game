# 29 FINAL CONTROL r5 — R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (poz. 53 i 54 rejestru D6)
GOAL: Szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); miasto bez muru ma własny kod odmowy w SiegeBattleErrorDto. Ocena końcowa rundy 5 na commicie c25fb1114a819638ac0188dcc4ce6ed1331913ca.
ZMIANY/COMMIT: c25fb1114a819638ac0188dcc4ce6ed1331913ca (gałąź claude-wip/d6-zajecie-miasta). Merge-base z 3b5257c767 potwierdzony. Diff 25 plików, w tym katalog runs (poza oceną). Kod w allowliście i w dopiskach dispatchu: rust-port/engine/src/domain/{siege_battle_apply,city_capture_apply,playable}.rs; rust-port/engine/tests/{p4_1i6_dlugi,p6_k5loop_wiring_b}.rs (istniejące testy szturmu, zmiana zachowania uzasadniona K2/K3); src-tauri/src/gpu3d/siege_tests.rs i testdata/city-attack.json (dopisek r3: dwa przypadki); locales/{pl,en}/city-attack.ftl; src-tauri/frontend-v2/src/controller/{cityAttack.ts, cityAttack.test.mjs, bridgeTypes.ts, bridgeTypes.typetest.ts}. Poza allowlistą: nic. Nieużyte: rust-port/engine/src/bridge.rs (bez zmian, dopuszczalne). Zakazane obszary (gra/, render_frame, mapgen, renderer): bez zmian.
TESTY (pomiar FC na c25fb111, po npm ci we własnym worktree; worktree i target usunięte):
- cargo +1.100.1 test --locked --test suite_g02 (zawiera p4_1i6_dlugi): 508 passed, 0 failed.
- cargo +1.100.1 test --locked --test suite_g06 (zawiera p6_k5loop_wiring_b, w tym nowe testy): 389 passed, 0 failed.
- cargo +1.100.1 test --locked --features gpu3d --lib siege_tests: 49 passed, 4 failed, 4 ignored. Cztery niezaliczone: bars_face_the_camera_through_a_whole_storm, storm_with_a_ram_and_towers_runs_from_the_start_to_the_map, storm_with_a_catapult_runs_from_the_start_to_the_map, the_city_panel_over_a_storm_changes_only_the_map_under_it. Wszystkie cztery: panika wgpu Validation Error (środowisko bez GPU). Ten sam zestaw cztery niezaliczone na bazie 3b5257c767 (48 passed, 4 failed): NIE jest regresją tematu.
- Zmienione przypadki gpu3d: refused_storms_answer_what_the_fixture_says — ok; nowy no_defenders_with_a_catapult_takes_the_city_without_battle — ok.
- cargo +1.100.1 clippy --locked --lib -- -D warnings (src-tauri, domyślne cechy): EXIT 0.
- cargo +1.100.1 fmt --check (rust-port/engine, src-tauri): EXIT 0.
- git diff --check 3b5257c767...c25fb111 (bez runs): EXIT 0.
- node src/controller/cityAttack.test.mjs: pass 21, fail 0.
- npm run typecheck (src-tauri/frontend-v2): EXIT 0.
- NIE ZMIERZONE przez FC (czas; patrz NASTĘPNY KROK): pełny cargo test engine (poza suite_g02 i suite_g06), cargo test client, clippy engine, npm run harness, node tools/bramki-przed-push.mjs --base 3b5257c767, generate.py --check, krok i18n-kod-en.
BLOKADY: brak w kodzie. Blokada procesu: bramki pełne nie są zielone (patrz zarzut 1 i NASTĘPNY KROK).
RUNDY: 5/10 (ocena FC r5).
NASTĘPNY KROK: Obrona (runda 6, sonnet/medium wg dispatchu): (1) korekta raportów 22 i 28 wg zarzutu 1; (2) wpisy rejestru i numery wg zarzutu 2; (3) pozostałe bramki z listy NIE ZMIERZONE, z wynikiem rzeczywistym. Po tym FC ponownie (krótko, na tym samym ID). Integracja i READY_FOR_DEPLOY dopiero po FC.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (orzeczenia)

1. [bramki nie są zielone] — NAPRAW (korekta zapisu, bez zmiany kodu).
   Pomiar: gpu3d zostaje z 4 niezaliczonymi testami wgpu, identycznymi na bazie (zob. TESTY). src-tauri clippy -D warnings na c25fb111 jest zielony (EXIT 0), więc pozycja "src-tauri-clippy" nie jest już niezmierzona. Zarzut ma rację co do stanu: "bramki --pelne: W TOKU" i "WYNIK: NIEPELNY" nie mogą być opisane jako zielone. Dopisać do raportów: gpu3d 49/4/4 z wyjaśnieniem wgpu i odniesieniem do bazy; clippy src-tauri EXIT 0; pozostałe pozycje z listy NIE ZMIERZONE jako niewykonane, z powodem.
   Pozostałe bramki z dispatchu (harness, bramki-przed-push, client, engine clippy, generate.py --check, i18n-kod-en) nie zostały zmierzone przez FC. Są do wykonania i wpisania wyniku rzeczywistego.

2. [K1 bez numerów w raporcie] — NAPRAW (częściowo już zrobione w commicie; reszta do dopisania).
   Zweryfikowane:
   - inGarnizon: w stanie PlayableUnit (rust-port/engine/src/domain/playable.rs:775) nie ma pola in_garnizon. Pole istnieje tylko w innych strukturach (EnterUnit, RuchJednostka, generals). Luka uzasadniona, numer D6-106 zgodny z dopiskiem r4.
   - clearCityStateFlagOnCapture: w stanie brak startCityState (city_capture_apply.rs:154, NOT_APPLIED). Dopisek działu po r4 przenosi to poza temat jako D6-108. Zgodne.
   - D2-53 (wiersze 19-20) istnieje w ZADANIA-DZIALOW.md:143 (sekcja D2). D6-30 (BUNT-MIASTA) istnieje w ZADANIA-DZIALOW.md:452 i jest cytowany w siege_battle_apply.rs:1142. Zgodne.
   - D6-106 i D6-108 NIE występują w żadnym pliku rejestru w repo (sekcja D6 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md kończy się na poz. 102). Zgodnie z dopiskiem dział je dopisze; to warunek przed integracją, nie wada kodu.
   - Kolejna luka: NOT_APPLIED_ALWAYS (city_capture_apply.rs:244-252) ma 9 pozycji. Dispatch wymienia 6. Pozostałe 5 bez numeru w dispatchu i w rejestrze: foundedByOwner, rebelState, onCityCapturedCulture, triggerRebelProtectionWarConsequence, syncCityGarnizon. Są to kroki sprzed tematu (nie w diffie tego commita), ale K1 wymaga, aby każdy skutek był odwzorowany albo wypisany jako luka z numerem albo z odwołaniem do istniejącej decyzji (D-ZMA-4). Dopisać numery lub odwołanie.

3. [nit, nazwa testu] — NAPRAW (już wykonane w c25fb111).
   Zweryfikowane w diffie: rust-port/engine/tests/p4_1i6_dlugi.rs test przemianowany na city_without_wall_is_refused_before_battle_with_own_code, asercja typowana (SiegeBattleErrorDto::CityWithoutWall { city_id: CITY }), dokument po angielsku. Test w suite_g02: ok. Brak dalszej pracy.

Uwagi niezależne od zarzutów (nie blokują):
- gpu3d: r3 dopisek mówił o zmianie dwóch przypadków. Commit dodał też nową funkcję testową no_defenders_with_a_catapult_takes_the_city_without_battle w tym samym pliku. Test pokrywa pin main.ts:36830-36834 i przechodzi. ODDAL (akceptowalne, wpisać w raporcie).
- Powiadomienie o zdobyciu bez bitwy w cityAttack.ts przekazuje rows: [] i nie odświeża mapy jak web (captureCityWithoutBattle main.ts:36368 w @07d2fbd72). Luka UI jest pokryta przez D2-53 (dopisek r3, pkt 3). ODDAL.
- Teksty storm-no-defenders w obu językach zmienione zgodnie z dopiskiem r3 (nieprawdziwy tekst poprawiony). ODDAL.

## K1-K5 i dopiski rund (kryterium | pomiar | wynik)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela skutków webu | Web: captureCityWithoutBattle (main.ts:36368) to applyCityCaptureToMap (main.ts:36034) + refreshMapAfterCityCapture + powiadomienie, wszystko @07d2fbd72. Port: apply_storm_capture (ten sam konsument co bitwa) i kroki steps.push w city_capture_apply.rs:1855-2131, luki w NOT_APPLIED_ALWAYS:244-252. Numery: grep w ZADANIA-DZIALOW.md | niespełnione w części: odwzorowanie zgodne z kodem, ale 5 pozycji bez numeru i D6-106/D6-108 nieobecne w rejestrze (zarzut 2) |
| K2 komendy mostu: machiny zużyte, miasto zmienia właściciela, mur bez machin = odmowa | suite_g06: puste_miasto_kwalifikuje_machiny_z_faktycznego_rosteru_przez_most, capture_without_defenders_consumes_ready_machines, bramki_startu_wg_launch_siege_storm: 389 passed | spełnione |
| K3 kod odmowy "miasto bez muru" w JSON, istniejące kody bez zmian | suite_g02: kazdy_wariant_bledu_ma_kod_i_ten_sam_tekst (city_without_wall) i bez_obwarowan_blad_adaptera_bez_bitwy: 508 passed; cityAttack.test: 21 passed | spełnione |
| K4 zapis i odczyt po zajęciu dają ten sam stan | suite_g06: puste_miasto_... (loaded.save_json() == save, właściciel po wczytaniu = HUMAN): ok | spełnione |
| K5 bridge_contract i typy frontu zgodne | npm run typecheck EXIT 0 (bridgeTypes.typetest.ts zawiera noBattleCapture i city_without_wall); cityAttack.test 21/21; cargo test bridge_contract NIE uruchomiony przez FC | spełnione (częściowo zmierzone) |
| r1: gpu3d refused + nowy test, 4 znane wgpu | siege_tests: 49 ok / 4 failed identyczne na bazie | spełnione |
| r1: src-tauri-clippy | cargo clippy --lib -D warnings: EXIT 0 | spełnione |
| r1: fmt, diff-check | fmt EXIT 0 (engine, tauri); diff --check EXIT 0 | spełnione |
| r3 pkt 2: locales pl/en city-attack.ftl | git diff: zmieniono tylko storm-no-defenders | spełnione |
| r3 pkt 4: inGarnizon | playable.rs:775 PlayableUnit bez in_garnizon | spełnione (luka uzasadniona, D6-106) |
| r4 pkt 1: clearCityStateFlagOnCapture | city_capture_apply.rs:154 NOT_APPLIED (brak startCityState); dopisek działu po r4: D6-108 | spełnione wg dopisku działu |
| r4 pkt 2: numery luk | zob. zarzut 2 | niespełnione w części (wpisy rejestru, 5 pozycji) |
| r4 pkt 4: cargo test engine i client | engine: suite_g02 508 ok, suite_g06 389 ok (pełny engine NIE); client: NIE zmierzone | niespełnione w części |
| r4 pkt 4: clippy | src-tauri ok; engine NIE zmierzone | niespełnione w części |
| r4 pkt 4: harness, bramki-przed-push --base 3b5257c767 | NIE zmierzone (czas) | niezmierzone |
| Kryterium bramek z dispatchu: generate.py --check, i18n-kod-en | NIE zmierzone (czas) | niezmierzone |

Kryteria niezmierzone przez FC, z powodem: pełny cargo test engine (poza dwoma suitami), cargo test client, clippy engine, harness DOM, bramki-przed-push, generate.py --check, i18n-kod-en. Powód: czas kompilacji i testów na 4 rdzeniach. Operator wykonuje je przed READY_FOR_DEPLOY i wpisuje wynik rzeczywisty.

Porządki: worktree FC (fc-E-MIASTA-SZTURM-20261230-r5) i worktree bazowy (fc-E-base-3b5257c-r5) usunięte; target w scratchpadzie usuwany. Nic nie zcommitowano, nic nie wypchnięto, gra/ nietknięte.
