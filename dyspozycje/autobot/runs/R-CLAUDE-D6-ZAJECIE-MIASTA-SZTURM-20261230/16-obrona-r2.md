STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230 (pozycje 53 i 54 D6)
GOAL: (53) szturm na miasto bez obrońców przy gotowych machinach zajmuje je bez bitwy jak web (pin 07d2fbd72); (54) „miasto bez muru" ma własny kod odmowy w `SiegeBattleErrorDto`.
ZMIANY/COMMIT: baza d832b7bb0528ffac1ebd21e85579da71fe097093 (runda 2, Evaluator 15-evaluator-r2.md). Zmienione pliki tej rundy:
- rust-port/engine/src/domain/city_capture_apply.rs (allowlista: moduł zdobycia): nowa funkcja `apply_capture_without_battle_on_copy` (kopia stanu, `apply_capture_without_battle`, `refresh_discovered`, `refresh_owner_labels`, zapis `*state = next`); import `PlayableFogSession`, `refresh_discovered`.
- rust-port/engine/src/domain/playable.rs (allowlista: tylko wywołania): gałąź `StormStart::CaptureWithoutBattle` zredukowana do jednego wywołania `apply_capture_without_battle_on_copy(&mut self.state, &self.fog, &plan)?`.
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs (allowlista: test cityAttack): dopiski `// i18n-allow:` w liniach 338, 339, 437.
- dyspozycje/autobot/runs/R-CLAUDE-D6-ZAJECIE-MIASTA-SZTURM-20261230/16-obrona-r2.md (ten raport).
Niezmienione: gra/, src-tauri/src/gpu3d (także testy i fixture), render_frame, mapgen, renderer, bridge.rs, Cargo.toml, tests/suites/**, locales/**, cityAttack.ts (kod produkcyjny), DTO klatki. `15-evaluator-r2.md` pozostaje nieśledzony (artefakt Evaluatora, nie dodawany przeze mnie). `git diff --check` EXIT 0; `cargo fmt` zastosowany (czysty `fmt --check` po zmianie).

TESTY (po zmianach, worktree tematu, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2, toolchain +1.100.1):
- `cargo +1.100.1 fmt -- --check`: EXIT 0 (po `cargo fmt` na dwóch plikach zmienionych w tej rundzie).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (rust-port/engine): EXIT 0.
- `cargo +1.100.1 test --locked -p civ-engine --no-fail-fast` (pełny silnik, RAZ): 5918 passed, 0 failed, EXIT 0 (log: /tmp/claude-0/s/681008379446/scratchpad/d6-zajecie-full-r2.log).
- `cargo +1.100.1 test --locked -p civ-engine --test bridge_contract`: 66 passed, 0 failed.
- `node --test src/controller/cityAttack.test.mjs` (src-tauri/frontend-v2): tests 21, pass 21, fail 0.
- `node tools/i18n/check-new-code-en.mjs --base 3b5257c767`: 0 trafień, 2 ostrzeżenia (niebloking). Po commicie nadal 2 ostrzeżenia (linie 338 i 437): checker nie wycisza ostrzeżeń dopiskiem `i18n-allow` (wg komentarza w checkerze „a warning needs no dispensation”); dopiski dodano do hitów blokujących i nie zmieniają wyniku (0 hit).
- NIE WYKONANO: test `refused_storms_answer_what_the_fixture_says` w gpu3d (poza allowlistą, patrz zarzut 1); `npm run harness` (DOM); `node tools/bramki-przed-push.mjs` (pełne i z --pelne); testy klienta `rust-port/client`; `generate.py --check`; clippy/test dla src-tauri. Powód: zakres rundy i budżet; zostają do wykonania w rundzie, którą wskaże orkiestrator.

BLOKADY:
- Zarzut 1 wymaga zmiany w `src-tauri/src/gpu3d` (siege_tests.rs, testdata/city-attack.json), a dispatch zakazuje tej ścieżki. Nie zmieniałem jej.
- Zarzut 4: ścieżka locales — decyzja orkiestratora.
- Zarzut 5: parytet UI (D2-53) — decyzja, czy uzupełniać w tym temacie, czy akceptować lukę.
- Nowa luka K1 (poniżej, pozycja 13): `inGarnizon` — brak numeru w rejestrze.

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. DO DECYZJI CZŁOWIEKA — zarzut trafny w treści, poprawka poza allowlistą. Dowód trafności z kodu (nie z uruchomienia): w `src-tauri/src/gpu3d/testdata/city-attack.json:16` odmowa „no defenders, a catapult" oczekuje `no_defenders_capture_requested`, a na tym commicie silnik dla tego przypadku wykonuje zdobycie bez bitwy (`rust-port/engine/src/domain/siege_battle_apply.rs:1146` zwraca `StormStart::CaptureWithoutBattle`; `playable.rs` gałąź `CaptureWithoutBattle`), więc `expect_err` w `siege_tests.rs:2253` nie ma błędu do zwrócenia. Wynik `cargo test ... refused_storms_answer_what_the_fixture_says` FAIL, zmierzony przez Evaluatora (nie powtórzony przeze mnie: ścieżka gpu3d jest poza allowlistą). Wpis `the wall is gone` (`city-attack.json:14`, kod `adapter`) jest nieaktualny: `SiegeBattleErrorDto::CityWithoutWall` (kod `city_without_wall`, test `kazdy_wariant_bledu_ma_kod_i_ten_sam_tekst`, wg r1). Proponowana poprawka do zatwierdzenia: (a) usunąć przypadek „no defenders, a catapult" z listy odmów w `siege_tests.rs` i przenieść go do przypadków zdobycia (oczekiwany wynik: zmiana właściciela, zużyte machiny); (b) `city-attack.json:14` → `{"code":"city_without_wall","cityId":900}`. Decyzja: dopisać `src-tauri/src/gpu3d/siege_tests.rs` i `src-tauri/src/gpu3d/testdata/city-attack.json` do allowlisty tego tematu (to wymaga zmiany dispatchu, nie mnie).

2. PRZYJMUJĘ — tabela K1 poniżej (sekcja „Tabela K1"). Dla każdego skutku web wskazano odwzorowanie w porcie albo lukę. Rozstrzygnięte trzy punkty otwarte z r1:
- `syncStackRuchLeft` (D6-53): NIE występuje w ścieżce bez bitwy. Web wywołuje go w `moveAtkRosterOntoBattleHex` (`gra/src/game/post-battle-map.ts:377`), a `captureCityWithoutBattle` (`gra/src/main.ts:36368`) tej funkcji nie woła. Efekt na ruchu zdobywców w `applyCityCaptureAfterBattle` to `ruchLeft - 1` (`post-battle-map.ts:534`), odwzorowany w `city_capture_apply.rs:1679-1680`.
- Religia: odwzorowana przez `apply_capture_religion` (`city_capture_apply.rs:1236-1250`, guard barbarzyński jak `main.ts:36202`, wywołanie w `city_capture_apply.rs` po `record_war_city_loss_for_pair`).
- `playerEverOwnedCityByOwner` (`main.ts:36218`): odwzorowane przez `state.record_ever_owned_city(atk_pid)` (`city_capture_apply.rs`, krok P9 / przed `end_map_siege_state`).
Jedna nowa luka (pozycja 13) znaleziona przy tabeli — patrz niżej.

3. PRZYJMUJĘ — logika przeniesiona. `playable.rs` (gałąź `CaptureWithoutBattle`) to teraz jedno wywołanie `city_capture_apply::apply_capture_without_battle_on_copy(&mut self.state, &self.fog, &plan)?`; klon stanu, `refresh_discovered`, `refresh_owner_labels` i zapis stanu są w `city_capture_apply.rs` (nowa funkcja, zaraz przed `apply_storm_capture`). Zachowanie bez zmian: błąd `refresh_discovered` mapowany na `SiegeBattleError::Producer`, stan zapisany tylko przy sukcesie. Dowód: clippy -D warnings EXIT 0; pełny silnik 5918/0.

4. DO DECYZJI CZŁOWIEKA — zmiana nieruszona. Fakty: `src-tauri/frontend-v2/locales` NIE istnieje; `src-tauri/frontend-v2/src/i18n` NIE zawiera `city-attack.ftl`. Pliki są w korzeniu: `locales/pl/city-attack.ftl`, `locales/en/city-attack.ftl`. Rekomendacja: dopisać te dwie ścieżki do allowlisty (zmiana w tekście `storm-no-defenders` jest potrzebna: stary tekst mówi „Zajęcia miasta bez bitwy jeszcze nie ma”, co jest nieprawdą po zmianie). Decyzja: allowlista → zatwierdzić.

5. DO DECYZJI CZŁOWIEKA — luka D2-53 otwarta, nie zamknięta w tej rundzie. Dowód z kodu: `src-tauri/frontend-v2/src/controller/cityAttack.ts:157-158` przekazuje `rows: []`, bez `eliminatedCivLabel`, bez `onEnterCity`, bez odświeżenia mapy 3D. Web: `captureCityWithoutBattle` (`gra/src/main.ts:36368-36380`) przekazuje `reportRows`, `eliminatedCivLabel`, `eliminatedDetails`, `onEnterCity: openCityPanelForPlayer`, a `refreshMapAfterCityCapture` (`main.ts:36270`) odświeża widok. Nie sprawdzono w tej rundzie, czy `SiegeNoBattleCaptureDto` niesie wiersze raportu (silnik buduje je w `city_capture_apply.rs` przez `build_city_capture_report_rows`); to rozstrzygnie, czy uzupełnianie jest tanie. Decyzja orkiestratora: uzupełnić w tym temacie albo jawnie zaakceptować lukę D2-53 z opisem skutku dla gracza (miasto zmienia właściciela, wiersze raportu i wejście do miasta z komunikatu nie działają).

6. PRZYJMUJĘ (częściowo) — dopiski `// i18n-allow:` dodane w `src-tauri/frontend-v2/src/controller/cityAttack.test.mjs:338`, `:339`, `:437`. Wynik checkera po commicie: 0 hit, 2 ostrzeżenia nadal na liniach 338 i 437 — ostrzeżenia są nieblokujące i checker ich nie wycisza dopiskiem (`tools/i18n/check-new-code-en.mjs:1223`: „A warning needs no dispensation”). Ostrzeżenia zostają jako nit do decyzji orkiestratora (alternatywa: wpis w tools/i18n/kod-en-dopuszczenia.tsv nie wycisza ostrzeżeń w tym trybie).

7. PRZYJMUJĘ — bramki wykonane: fmt --check EXIT 0, clippy -D warnings EXIT 0, pełny silnik 5918/0, bridge_contract 66/0, cityAttack 21/21. Niewykonane (wypisane w TESTY): gpu3d, harness DOM, bramki-przed-push, testy klienta, generate.py --check.

TABELA K1 — skutki `captureCityWithoutBattle` (pin 07d2fbd72)
Źródło web: `gra/src/main.ts:36368-36380` (captureCityWithoutBattle), `main.ts:36040-36184` (applyCityCaptureToMap), `gra/src/game/post-battle-map.ts:493-540` (applyCityCaptureAfterBattle). Port: `rust-port/engine/src/domain/city_capture_apply.rs` (`apply_storm_capture` i helpery). Oznaczenia: ODWZOROWANY = ten sam skutek w porcie; LUKA = skutek nie działa w porcie, z numerem pozycji rejestru lub nowym numerem do wpisania.

| # | Skutek web (miejsce) | Port | Status |
|---|---|---|---|
| 1 | Ukrycie panelu oblężenia i wyboru ataku (`main.ts:36372-36373`) | UI: `cityAttack.ts` (zamknięcie wyboru) | ODWZOROWANY (UI) |
| 2 | Zapis kroniki wojny `noteCityCapture` (`main.ts:36047`) | `apply_note_city_capture` (`city_capture_apply.rs`, krok 3) | ODWZOROWANY |
| 3 | Zmiana właściciela miasta, `applyCityCaptureAfterBattle` (P9, `post-battle-map.ts:493`) | `apply_storm_capture`: ustawienie `owner_id` | ODWZOROWANY |
| 4 | Ludność: strata P9 (`popBeforeCapture`) | `apply_capture_population_loss`; wiersz „Ludność” `capture_pop_loss_report_row` | ODWZOROWANY |
| 5 | Usunięcie jednostek starego właściciela z hexu miasta (`units.splice`) | pętla `state.units.remove`, `drop_unit_records` | ODWZOROWANY |
| 6 | Garnizon: kotwica i stos wchodzą do miasta, `movement - 1` (`post-battle-map.ts:530-534`) | garnizon: pętla `battle.atk_roster`, `movement = left - 1` (`city_capture_apply.rs`, ok. 1648-1681) | ODWZOROWANY |
| 7 | Cywile poza kotwicą nie wchodzą (`post-battle-map.ts:530`) | `civilian && !is_anchor` → `continue` | ODWZOROWANY |
| 8 | `oblegaCityId` jednostek kasowane, `endMapSiege` (`main.ts:36222`) | `end_map_siege_state` (pola oblężenia miasta i `oblegaCityId`) | ODWZOROWANY |
| 9 | Prawo po podboju `applyPostCaptureLawOnCapture` (przed zmianą właściciela, `post-battle-map.ts:573`) | `apply_capture_law` | ODWZOROWANY |
| 10 | Kolejka produkcji: barbarzyńca reset, zwrot Pracy, odfiltrowanie budynków stolicy (`main.ts:36134-36184`) | `apply_capture_production` | ODWZOROWANY |
| 11 | Religia miasta `onCityCapturedReligion` (pominięta dla barbarzyńcy, `main.ts:36202-36215`) | `apply_capture_religion` (`city_capture_apply.rs:1236`, guard `is_barbarian`) | ODWZOROWANY |
| 12 | Wojna/pokój: `recordWarCityLossForPair`, `triggerRebelProtectionWarConsequence` (brak efektu dla gracza-stron, Q3 pinu), `maybeResolveRegularWarOnCityCapture` | `record_war_city_loss_for_pair`; no-op przy graczu | ODWZOROWANY |
| 13 | **Ruch zdobywcy: `inGarnizon` kasowane dla jednostek, które zostają (`post-battle-map.ts:535`: `if (live.inGarnizon) delete live.inGarnizon;`)** | W porcie brak odpowiednika w pętli garnizonu (`city_capture_apply.rs` ok. 1655-1681). Pole `in_garnizon` występuje tylko w `EnterUnit` (`siege_transfer_q5.rs:28`), nie w `PlayableUnit` (`playable.rs:775`), więc port nie ma czego skasować. | LUKA — D6-106 (numer z dopisku dispatchu, rozstrzygnięcie działu po r4; pozycja do wpisu w rejestrze D6). Skutek: jednostka zdobywcy może zachować flagę garnizonu po wejściu do miasta. Poprawka mała (jedna linia w pętli garnizonu), ale poza zakresem tej rundy. |
| 14 | `playerEverOwnedCityByOwner.add(atkOwner)` (`main.ts:36218`) | `state.record_ever_owned_city(atk_pid)` | ODWZOROWANY |
| 15 | Wiersze raportu `buildCityCaptureReportRows` / stolica, `recordCityCaptureEvent` (`main.ts:36222-36258`) | `build_city_capture_report_rows`, `apply_record_city_capture_event` | ODWZOROWANY (w silniku) |
| 16 | Łup stolicy `runCapitalCapturePlunder` (`main.ts:36225`) | `capital_plunder` | ODWZOROWANY |
| 17 | `settleWonderTransfer` (cud, `main.ts:36181`) | `settle_wonders` / `wonder_snapshot` | ODWZOROWANY |
| 18 | Ostrzeżenie `seedCityOwnerDefaults` / `applyLiveSafeRationForCity` / `clearCityStateFlagOnCapture` (`onOwnerChanged`, `post-battle-map` callback) Sprawdzone w r3 (ścieżka `captureCityWithoutBattle` → `applyCityCaptureToMap` (`main.ts:36075`, `onOwnerChanged`) → `seedCityOwnerDefaults`, `applyLiveSafeRationForCity`, `clearCityStateFlagOnCapture`). Trzy podpunkty: (a) `seedCityOwnerDefaults`: LUKA — `apply_storm_capture` tylko dopisuje etykietę kroku (`city_capture_apply.rs:2001`), a `turn_economy_inputs_podzial::seed_city_owner_defaults_podzial` nie ma żadnego wołającego; `city_capture_apply.rs:146-148, 245, 1805` oznaczają to NOT_APPLIED, `siege_transfer.rs:153-156` ExistsNotWired. (b) `applyLiveSafeRationForCity`: LUKA dla zdobywcy-gracza — `siege_transfer_q5::apply_live_safe_ration_for_city` (`:137`) nie ma wołającego; `city_capture_apply.rs:150-151, 246` NOT_APPLIED. Web: dla właściciela 0 przycina racje do maxSafe; dla AI brak efektu (`main.ts:21803`). (c) `clearCityStateFlagOnCapture`: LUKA — `clear_city_state_flag_on_capture` (`state.rs:1587`) jest wołane tylko w `siege_transfer.rs:388` (`apply_transfer_with_effects`), nie w `apply_storm_capture`; `city_capture_apply.rs:134, 155` podaje powód „startCityState brak w stanie”, a pole istnieje (`city_view.rs:92`), więc powód w kodzie jest nieprawdziwy. Skutek: zdobyte miasto-państwo zachowuje flagę `startCityState` u zdobywcy. | LUKA (a) i (b): D6-106 (`seedCityOwnerDefaults`, `applyLiveSafeRationForCity`); LUKA (c): D6-108 (`clearCityStateFlagOnCapture`, pole `startCityState` w stanie i sejwie, poza tematem). Numery z dopisku dispatchu (rozstrzygnięcie działu po r4); pozycje do wpisu w rejestrze D6. |
| 19 | Odświeżenie mapy 3D i UI po zdobyciu (`refreshMapAfterCityCapture`, `main.ts:36270`) | Brak w `cityAttack.ts` (zarzut 5) | LUKA — D2-53 (przyjęta luka, dopisek r3 pkt 3). |
| 20 | Komunikat o zdobyciu z `onEnterCity` i etykietą eliminacji (`main.ts:36373-36380`) | `cityAttack.ts:157-158` `rows: []` | LUKA — D2-53 (przyjęta luka, dopisek r3 pkt 3). |

Wiersze 13, 18 (a–c) i 19-20 to luki z numerami: 13 → D6-106; 18 (a) i (b) → D6-106; 18 (c) → D6-108; 19-20 → D2-53. Wiersz 18 zweryfikowany w r3 (patrz wyżej). Dodatkowa luka przyjęta dopiskiem r3, nie w tabeli: D6-30 (BUNT-MIASTA, właściciel spoza `state.players`, `rust-port/engine/src/domain/siege_battle_apply.rs:1142-1146`). Pozycje D6-106 i D6-108 nie występują jeszcze w plikach rejestru w repo; wpis należy do działu.

RUNDY: 2/10; ten sam ID; poprzedni werdykt Evaluatora r2: FAIL.
NASTĘPNY KROK: decyzja orkiestratora w punktach 1, 4, 5 i w nowej luce 13 (wpis do rejestru). Po decyzji Operator (runda 3) wykonuje: poprawkę gpu3d (zarzut 1) po allowlistowaniu, pełny zestaw bramek tematu (bramki-przed-push, harness DOM, testy klienta, gpu3d), weryfikację checkera i18n po commicie. Commit tej rundy nie jest READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
