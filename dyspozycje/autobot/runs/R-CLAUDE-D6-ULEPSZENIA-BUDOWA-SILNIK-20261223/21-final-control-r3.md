# 21 Final Control r3: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: ocena rundy 3 (Final Control) na stanie 149751b11e52e21f9db70a18c5d47e174d6ac5d6 (gałąź claude-wip/d6-ulepszenia): zarzuty 1-6, kryteria końca K1-K8 z dispatchu oraz dopiski rund (A-D z dopisku rundy 2).
ZMIANY/COMMIT: FC nie zmieniał kodu i nie commitował. Badany stan: HEAD 149751b1, merge-base z bazą 6d6d7485 potwierdzony. Zakres (22 pliki): bridge.rs, domain/** (bez mapgen), render_frame.rs, tests/** (p6_ulepszenia_budowa_r1/r2, wektory, bridge_contract), dyspozycje/** runs. Wszystko w allowliście. Brak zmian w gra/, frontend, WERSJE.md. git diff --check: czysto.
TESTY: patrz tabela w sekcji 2 (pełny cargo test engine na 1.97.0: 4875 passed, 0 failed, 2 ignored, EXIT 0; testy tematu i bridge_contract na 1.100.1: 34+4+37 passed).
BLOKADY: brak twardych blokad. Nie uruchomiono builda bazy 6d6d7485 (porównanie z bazą sprowadzone do zerowej liczby niepowodzeń na HEAD). Katalog raportów runs poza odczytem (zasada FC); zdania w raporcie Obrony nie sprawdzono. Clippy 1.97.0: `cargo +1.97.0 clippy` nieosiagalny (brak komponentu), uzyto domyslnego toolchaina stable 1.97.0 (ta sama rustc 2d8144b78).
RUNDY: 3/5
NASTEPNY KROK: Obrona, runda 4: poprawka ustalenia 1 (test hooka fazy AI). Potem kolejna ocena FC.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Worktree FC: `git worktree add --detach .../fc-A-BUDOWA-SILNIK-20261223-r3 149751b1`. Usunięty po pomiarach, wraz z katalogiem targetu. Gałąź claude-wip/d6-ulepszenia bez zmian.
- Dispatch odczytany przez `git show`. Odniesienia webowe przez `git show 07d2fbd72:...`.
- Kryteria: K1-K8 z dispatchu oraz dopisek rundy 2 (A-D) i jego punkty 1-6 (interpretacja liczb i zakresów).

## 2. Kryteria końca (K1-K8) i dopisek rundy 2 (A-D)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 komendy budowy/cofnięcia w EngineCommand z walidacją jak web; odmowa nie zmienia stanu; test na każdą przyczynę | bridge.rs: warianty BuildImprovement/UndoImprovement (adapter i mock). `cargo +1.97.0 test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: 34+4+37 passed. Przyczyny z testem: pula Pracy (r1 `Za malo Pracy`, r2 wycinka), technologia (r1 `Wymaga technologii`), heks poza mapą (r1), cywilizacja (r2 `k1_ulepszenie_niedostepne_dla_cywilizacji`), kwalifikacja (r2 `k1_nie_mozna_tu_postawic_gdy_brak_kwalifikacji`), terytorium (r2 `k1_poza_terytorium_gracza`), obcy heks (r2 `k1_heks_innego_panstwa_odrzucony_przed_mutacja`), las (r2 `k1_wycinka_odrzucona_poza_lasem`), teren (r2 `k1_owce_na_rownine_odrzucone_przez_teren`), odroczone fort/posterunek/stadnina (r2), cofnięcie po końcu tury (r1 `k2_undo_after_end_of_turn_is_rejected`). Każda odmowa sprawdza niezmieniony stan. | spełnione |
| K2 budowa zapisuje warstwy w map.improvements i pobiera Pracę; cofnięcie w turze przywraca warstwy i Pracę; po końcu tury niemożliwe | r1: `k2_build_places_layer_and_takes_work_cost` (asercja w map.improvements i koszt Pracy), `k2_same_turn_undo_restores_layers_and_work`, `k2_undo_after_end_of_turn_is_rejected`; r2: `k2_cofniecie_przelicza_ulepszenie_na_ostatnia_warstwe`. Wszystkie passed. | spełnione |
| K3 wycinka: start z kosztem; drewno co turę przez advance_turn; na końcu las znika razem z zależnymi; cofnięcie jak web; założenie miasta i usunięcie lasu pod miastem kończą ją wcześniej; las stoi do końca | Koszt startu 2.5, plon 50 drewna po 1 turze z danych, las -1, cofnięcie: `k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu` (passed). Zależny tartak znika: `k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu`. Zakończona wycinka nie płynie: `k3_zakonczona_wycinka_nie_plynie_ponownie`. Miasto kończy wycinkę bez zwrotu Pracy: `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy` (playable.rs:4264, passed). MUTACJA usunięcia wywołania w fazie AI (playable.rs:2452): `cargo test --lib clearing_city_tests` nadal 3/3 PASSED, więc hook nie jest pokryty. Wielu tur: tylko białoskrzynkowo (`tick_wycinki_trzy_tury_zgodny_z_wektorem_weba`, passed). | spełnione w kodzie; dowód klauzuli o mieście niepełny (ustalenie 1) |
| K4 stan budowy i wycinki w sejwie; zapis i odczyt w środku wycinki daje ten sam przebieg; sejw bez pól wczytuje się jako pusty | save_load.rs: pola `pending_improvements_turn` i `hex_clearing_states` z `#[serde(default)]`. `k4_zapis_w_srodku_tury_zachowuje_cofniecie_budowy`, `k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg`, `k4_sejw_bez_pol_wczytuje_sie_jako_pusty`, `k4_zapisany_stan_wycinki_blokuje_druga_wycinke_na_heksie`: passed. | spełnione |
| K5 kontrakt mostu: komendy i pola odpowiedzi w bridge_contract; typy frontu wymagane przez ten test; istniejące komendy bez zmian | bridge_contract: 37 passed (1.97.0 i 1.100.1). COMMAND_KINDS 24 -> 26 (dodane build_improvement, undo_improvement), every_command z próbkami. Front nie zmieniony (`git diff --stat -- src-tauri/frontend-v2` puste) i nie jest wymagany przez ten test. Lustro frontu rozjechane już w bazie (zarzut 4). | spełnione (lustro frontu: zarzut 4) |
| K6 wejścia clearing_hex_keys i pending_undo_keys dostają dane ze stanu; brak nowego pola DTO render_session | render_frame.rs diff: `ImprovementTurnKeys` (crate-private, nie DTO), jedyna produkcyjna ścieżka (render_frame.rs ~1593) przekazuje klucze z `improvement_turn_keys()`. Brak nowego pola DTO. `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` passed. MUTACJA clearing (1558) -> FAILED na r2.rs:919. | spełnione |
| K7 test przebiegu zgodny z webem: wektor z generatora .mjs tam, gdzie reguła w osobnym module; tabela asercji z liniami web dla logiki z main.ts | `node gen.mjs --repo /home/user/The-Game --pin 07d2fbd72 --tmp ... --out ...` i `diff clearing.json` -> IDENTICAL. `k7_wycinka_zgodna_z_wektorami_weba` passed. Tabela asercji z liniami main.ts w nagłówku r2. Zgodność z main.ts dla logiki spoza modułu sprawdzana tylko przeglądem tabeli (nie automatycznie). | spełnione (część przeglądowa: nie da się zmierzyć automatem) |
| K8 AI: web usuwa las AI od razu; jeśli brak budowy AI w Rust, zapisać jako kandydata, nie dodawać | Brak plików AI w diffstat. Nagłówek r2: "Budowa wycinki przez AI ... NIEPORTOWANE: kandydat, bez kodu". | spełnione |
| A limit magazynu drewna (ownerResourceCap z epoką i trudnością); test przy pełnym i prawie pełnym magazynie; brakujące wejścia nazwane | `k3_cap_drewna_pelny_magazyn_nie_dodaje_plonu`, `k3_cap_drewna_prawie_pelny_magazyn_obcina_plon`, `k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy` (60000), `k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap`: passed. Nieznana trudność daje błąd ResourceCapUnknown, nie zero (`k3_nieznana_trudnosc_daje_resource_cap_unknown`, passed). Luka epoki właściciela nazwana (turn_war_inputs.rs:100). | spełnione |
| B odmowy lasem i terenem (compute_improvement_build_impact) oraz heks innego państwa; każdy sprawdza niezmieniony stan | r2: `k1_wycinka_odrzucona_poza_lasem`, `k1_bydlo_na_lesie_odrzucone_przez_kwalifikacje`, `k1_owce_na_rownine_odrzucone_przez_teren`, `k1_heks_innego_panstwa_odrzucony_przed_mutacja` (asercje assert_rejected_unchanged), `k1_impact_*` (6 testów funkcji). Wszystkie passed. | spełnione |
| C test, że klucze wycinki i cofnięcia docierają do ramki przez komendę renderera | `c_klucze_...`: helper frame_highlight wysyła EngineCommand::GetRenderFrame przez most. Passed. Mutacje M2 (filtr 1098) -> FAILED r2.rs:962, M3 -> FAILED r2.rs:919. | spełnione (zakres: filtr; kwalifikator bez skutku w ramce, zarzut 1) |
| D raport 11-evaluator-r1.md w commicie | `git diff --stat 6d6d7485..HEAD` zawiera 11-evaluator-r1.md (obecność sprawdzona; treść nie czytana). | spełnione |
| Bramka: pełny cargo test engine --no-fail-fast (1.97.0) | 4875 passed, 0 failed, 2 ignored, 604 bloki wyników, EXIT 0. Porównanie z bazą: baza nie uruchomiona. Zerowe niepowodzenia na HEAD oznaczają brak regresji względem bazy. | spełnione (bez porównania z bazą) |
| Bramka: clippy --all-targets -D warnings | 1.97.0 (domyślny stable, rustc 2d8144b78): EXIT 0, 0 ostrzeżeń. 1.100.1: EXIT 0, 0 ostrzeżeń. | spełnione |
| Bramka: fmt --check | 1.97.0 rc=0; 1.100.1 rc=0. | spełnione |
| Bramka: git diff --check | rc=0 (base..HEAD). | spełnione |
| Bramka: testy tematu i bridge_contract na 1.100.1 | 34+4+37 passed, EXIT 0. | spełnione |
| Bramka: view-model/client, front node test | Nie dotknięte (diffstat). | nie dotyczy |
| Nie da się zmierzyć automatem | (a) zgodność z main.ts dla logiki spoza modułu (K7, przegląd tabeli); (b) dowód hooka fazy AI w produkcji (K3) bez testu przechodzącego przez advance_turn; (c) zgodność katalogu raportów (zdanie w obronie r3) — poza zakresem odczytu FC. | wymienione osobno |

## 3. Zarzuty (werdykt per numer)

1. NAPRAW. Zarzut trafny co do kwalifikatora. Komentarz części (2) w p6_ulepszenia_budowa_r2.rs (ok. 936-940) zawęża dowód do filtra. Zweryfikowano mutacje: M1 kwalifikator (render_frame.rs:1559 `Some(Vec::new())`) -> PASSED; M2 filtr (render_frame.rs:1098 `HashSet::new()`) -> FAILED na r2.rs:962 (komunikat "wpis tej tury nie dotarl do ramki"); M3 wycinka (render_frame.rs:1558) -> FAILED na r2.rs:919; M4 łączona (1559+1098) -> PASSED, co wynika z tego, że M1 usuwa heks już na etapie kwalifikacji. Zdanie w raporcie Obrony nie sprawdzone (poza zakresem odczytu FC).
2. NAPRAW. Doc `end_clearings_under_cities` (playable.rs:3368-3373) zawężony do zrealizowanego zakresu. Web zweryfikowany: main.ts:16171-16173 (hexClearingStates.delete, bez zwrotu Pracy), main.ts:16199-16200 (clearForestUnderCity dla każdego miasta), gra/src/game/city-hex-clear.ts:56-58. Rust filtruje tylko hex_clearing (playable.rs:3374-3383). Kandydat K-1 zapisany w kodzie; zapisu w raporcie nie sprawdzono.
3. ODDAL. Nieosiągalność potwierdzona. 3102: build_improvement kieruje wpis tury do cofnięcia (playable.rs:3023-3026), a create_build_request wywołuje qualifies, które dla WYRAB odrzuca każdy heks z clearing_hex_keys (improvement_build.rs:1347-1352; improvement_turn_keys playable.rs:3210 zbiera wszystkie hex_clearing). 3115: jedyny wpis typ "wycinka" to wyrab (terrain-improvements.json:175), clearing_yield zwraca Some. 3169: build_terrain jest wspólne dla budowy i kwalifikatora (render_frame.rs:1474 i playable.rs:3163), a qualifies kończy na tym samym compute_improvement_build_impact (improvement_build.rs:1403). Gałęzie zostają jako obrona niezmienników. Bez zmiany kodu.
4. DO DECYZJI CZŁOWIEKA (nie blokuje). Potwierdzone: bridgeTypes.typetest.ts:82-107 ma 22 wpisy, a Rust w bazie 24 (z clear_selection); rozjazd istniał przed tą zmianą. Test w zakresie (bridge_contract) nie czyta frontu; K5 wymaga typów frontu tylko wymaganych przez ten test (żadnych). Odświeżenie lustra to decyzja właściciela.
5. DO DECYZJI CZŁOWIEKA (nie blokuje). Ograniczenie jawne w kodzie: turn_war_epoch.rs:118-128 (DerivedFromStartEra), turn_war_inputs.rs:100 (LUKA), render_frame.rs:1206-1208. Poprawka wymaga awansu epoki gracza (D6-36), poza allowlistą. Decyzja: czy temat przyjmuje to ograniczenie do D6-36.
6. ODDAL. Odchylenie jawne (playable.rs:3176-3177). Według kwalifikatora ulepszenie stojące nie kwalifikuje się (improvement-build.ts:1089, jak w nagłówku r2), więc ścieżka `prev.includes` jest nieosiągalna także w webie. Odmowa przed mutacją jest zgodna z K1. Bez zmiany kodu.

## 4. Ustalenia do naprawy (defenseNeeded=true)

1. [K3, test-coverage, important] Hook fazy AI (playable.rs:2452: wywołanie end_clearings_under_cities po run_ai_phase_session) nie jest pokryty testem. Test playable.rs:4264 wywołuje funkcję wprost. Mutacja (linia 2452 zakomentowana) daje PASSED w clearing_city_tests (3/3). Naprawa: test wprowadza miasto do stanu, ale zakończenie wycinki uruchamia przez advance_turn() i asertuje: hex_clearing puste, las zniknął, Praca bez zmian. Kryterium przyjęcia: po zakomentowaniu playable.rs:2452 test daje FAILED. Zaktualizować komentarz testu (playable.rs:4262-4263) i wiersz tabeli w nagłówku p6_ulepszenia_budowa_r2.rs ("Zalozenie miasta konczy wycinke").

## 5. Uwagi bez blokady

- Test wieloturowy (playable.rs:4341) jest białoskrzynkowy i wywołuje tick_hex_clearing wprost. Dane pinu mają tury 1, więc wg dopisku 1 K3 tego nie wymaga. Ścieżka wieloturowa przez zapis i advance_turn nie jest przetestowana.
- Porównanie z bazą nie wykonane. Zerowe niepowodzenia na HEAD (1.97.0) oznaczają brak regresji. Na 1.100.1 pełny zestaw nie był uruchamiany (wg dopisku wystarcza zestaw tematu).
- Ogólna reguła lasu pod miastem (web enforceNoForestUnderCities, main.ts:16199-16200) nie jest zaimplementowana poza wycinką. Kandydat K-1, poza zakresem K3.
- Zarzuty 4 i 5: decyzje właściciela (jw.).

## 6. Sprzątanie i procedura

- Worktree FC usunięty (`git worktree remove --force`, `prune`), katalog targetu `fc-A-target` usunięty. Gałąź claude-wip/d6-ulepszenia nie zmieniona.
- Raport nie został zapisany jako plik .md (zasada systemowa). Pełna treść w polu report. Planowana ścieżka w reportPath, do zapisu przez orkiestratora, jeśli wymagany.

## Werdykt

PASS-WITH-NOTES z defenseNeeded=true. Wszystkie bramki zielone. Jedna realna luka dowodu w K3 (ustalenie 1) wymaga kolejnej rundy Obrony. Zarzuty 1 i 2 są naprawione. Zarzuty 3 i 6 odrzucone z uzasadnieniem. Zarzuty 4 i 5 do decyzji właściciela, bez blokady.
