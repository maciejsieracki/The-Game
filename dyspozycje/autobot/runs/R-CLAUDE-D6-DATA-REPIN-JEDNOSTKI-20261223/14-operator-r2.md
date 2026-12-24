STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika = pin web 07d2fbd72 (units.json bajt-w-bajt; tabele pochodne i wektory zależne od jednostek z generatorów uruchomionych na pinie; nowy test p6_repin_jednostki).
RUNDY: 2/5 (Operator, Haiku 5.5, effort high). Baza: 4b598446c, gałąź claude-wip/d6-repin-jednostki.

## ZMIANY/COMMIT
Commity tej rundy (na gałęzi claude-wip/d6-repin-jednostki, kolejno):
- 3cf651851: merge FETCH_HEAD = rust-port-wip/civ3-claude-20261220 @ 90bf5b6ed (DOPISEK pkt 8; zamiast merge aac0325240 z pkt 6). a1e5c34ac jest przodkiem 90bf5b6ed; aac0325240 jest już w wip (sprawdzone), więc pkt 6 jest spełniony przez pkt 8. Merge bez konfliktów; diff gra/ wobec 4b598446c: pusty.
- a472d667c: wynik generatora `python3 tests/suites/generate.py` (pkt 6): tests/suites/g09.rs, g10.rs, g11.rs, g12.rs, README.md. `--check` po zapisie: OK (grupy i blok w engine/Cargo.toml zgodne z generatorem).
- e7abee489: wektor tests/p6_adv_q3_vectors/q3.json (pkt 2, patrz niżej). Zmiana: 2 wartości unitTable.
- Commit raportu (ten plik + katalog r2-skrypty/): SHA w polu `commit`.
- Poza tą rundą, bez mojego udziału: d61df9739 „Dispatch: zakaz zatrzymywania cudzych procesów” (+2 linie w 00-dispatch.md) pojawił się na gałęzi w trakcie rundy. Nie zmieniałem go. Zgodnie z nową regułą PROCESY nie zatrzymywałem żadnego procesu (ani po nazwie, ani po PID); moje przebiegi kończyły się same.

Allowlista: rust-port/engine/tests/suites/**, rust-port/engine/tests/p6_adv_q3_vectors/q3.json, dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/** (plus pliki z rundy 1: units.json, derived/*, testy, wektory 1d/purchase/unit_price). Brak zmian w gra/, brak zmian w formułach, brak merge do wip, brak PR, brak pushu.

Pliki wektorów z rundy 1 (bez zmian w tej rundzie): units.json == pin 07d2fbd72 (cmp, bajt w bajt); derived/unit-stock-costs, unit-gold-costs, unit-food, unit-gold-states; tests/p6_repin_ai_zakup_purchase_vectors/purchase-vectors.json; tests/p6_tura_ai_d_vectors/unit_price.json; tests/p6_1d_vectors/web-vectors.json; nowy tests/p6_repin_jednostki.rs; komentarze K6.

## PUNKTY DOPISKU RUNDY 2
1. Commity 4bbef081d i edb8fb56 są w klonie (cat-file OK). esbuild: .../scratchpad/esb/node_modules/esbuild/lib/main.js (użyty; nie skopiowany do repo). Dodatkowo: commit 23dd158e944a3138a2ebca13db7b6b4c6705461d został dociągnięty (fetch --depth=1 OK) i jest lokalnie. f873221eeb497dc8351716f4dd882fd5506731af NIE da się dociągnąć (`upload-pack: not our ref`); `f873221ee` nie istnieje lokalnie.

2. REGENERACJA WEKTORÓW q3, q5, q6, empirefood — WYNIK: tylko q3 zregenerowany; q5, q6, empirefood NIE (K4 zgłoszony).
   Ustalenie kluczowe, sprzeczne z założeniem DOPISKU: pliki wektorów NIE powstały generatorami z katalogów R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q3/Q5/Q6-Q1 i R-RUSTPORT-P6-ECON-TICK-EMPIREFOOD-Q1 (te mają PIN 4bbef081d). Pola `pin` w plikach mówią co innego:
   - q3.json: pin 23dd158e9 → produkuje generator w R-RUSTPORT-REPIN-DELTA-4-Q1/tools/gen-p6-adv-q3-vectors.mjs.
   - q5.json, q6.json, empirefood.json: pin f873221e → przepis R4 (R-RUSTPORT-REPIN-EKONOMIA-CERAMIKA-GARNCARSTWO-Q1/regen-vectors-r4.sh, PIN_REF=f873221ee, hybrid2 + nakładka z 638e90bea). Ten pin nie jest osiągalny w klonie.

   Kontrole (a), czyli generator na pinie, z danymi jednostek sprzed repinu (units.json z 23dd158e):
   - q3: generator z tools (pin 23dd158e) odtwarza committed q3.json BAJT W BAJT. Kontrola ZALICZONA.
   - q3 z generatora z run-dir (pin 4bbef081d): 303 różnic (hdirect water/total, scenarios/out). Nie jest to pin tego pliku.
   - q5 / q6 / empirefood: generatory z tools (pin 23dd158e) NIE odtwarzają plików: 83155 / 13170 / 17663 różnic (np. buildingCatalogs 42 vs 43 wierszy). Generatory z run-dir (pin 4bbef081d): 83417 / 13529 / 18147 różnic. Kontrola NIEZALICZONA, przepisu R4 nie da się uruchomić (brak f873221ee).

   (b), czyli ten sam generator z units.json z pinu 07d2fbd72 podmienionym w katalogu roboczym poza repo (kopia generatora z patch_units.py, skrypty w r2-skrypty/):
   - q3 (b) vs kontrola (a): 2 różnice, obie w unitTable: „Konnica” 12→6 i „Jeździec chiński” 12→6. To jest zmiana zacommitowana w e7abee489.
   - q5 (b) vs (a): 237 różnic (scenariusze out.upkeep j/r/s, resUp/resUpU braz, unit_table_*). Nie zacommitowane.
   - q6 (b) vs (a): 71 różnic (w tym q6/banks resDeducted braz, upkeepApplied, skarbPo). Nie zacommitowane.
   - empirefood (b) vs (a): 1222 różnice. Nie zacommitowane.
   (c) pełne uruchomienie generatorów na 07d2fbd72 (zamiast 23dd158e w kopii generatora):
   - q3 (c) vs (b): 8126 różnic, głównie hriver (rzeki/mapa) i p5direct econ (magazyn_bonus, utrzymanie_surowce_wspolczynnik, huta przepustowość). To różnice niepochodzące z jednostek. Osobne ustalenie, nie zmieniane w tym temacie.
   - q5 (c) vs (b): 85570 różnic (ta sama przyczyna).
   - q6 i empirefood (c): generator nie przechodzi na 07d2fbd72 (TypeError: builtByCity.get w web-bundle.mjs, cityId).

   Dlaczego q5/q6/empirefood nie są zakomitowane: zmiana (b) wprowadzałaby do repo także różnice niepochodzące z jednostek (różnice (a) względem committed, których przyczyny nie wyjaśniono). Zgodnie z K4 nie zastępuję generatora ręczną edycją.

3. Każda zmieniona wartość w zregenerowanym q3 pochodzi od jednostek z K1. Dowód: wariant „mieszany” (units = 23dd158e, tylko wiersze „Konnica” i „Jeździec chiński” podmienione na wiersze z 07d2fbd72; plik mieszany odtworzony z git show, nie zapisany w repo). Wynik mieszany == wynik (b) dla q3, q5, q6 i empirefood: 0 różnic we wszystkich czterech. Zmieniają się wyłącznie wiersze Konnica i Jeździec chiński (K1: Epoka Brąz→Żelazo, Tech Jeździectwo→Sztuka wojenna). Pozostałe 49 wierszy (23dd158e→07d2fbd72) nie wpływa na wektory. Uwaga: baza dla tych wektorów to 23dd158e, nie 97671f26, więc lista różnic w tabeli K1 (rundy 1) i lista wektorów nie są tą samą bazą.

4. Testy osobno:
   - p6_repin_jednostki na units.json z bazy (97671f26, 259168 B), 1.97.0: 1 passed, 4 FAILED (czerwony, K5 spełnione):
     - pin_falanga_combat_stats_match_web_pin: meleeAttack 5 ≠ 7
     - pin_field_power_cache_matches_pin_values: fieldPower 52.5 ≠ 58.5
     - pin_field_power_formula_matches_cache: 52.5 ≠ 58.5
     - pin_horse_units_moved_to_iron_era: epoka „Brąz” ≠ „Żelazo”
     - units_count_is_pin_count: ok (75 jednostek w obu).
     units.json przywrócony z HEAD (cmp == pin, git status czysty w tym pliku).
   - p6_repin_jednostki na units.json z pinu, 1.100.1: 5 passed, 0 failed.
   - clippy na 1.100.1 (--locked --all-targets -- -D warnings): EXIT 0.

## BRAMKI (wszystkie)
- cargo test --locked --no-fail-fast, 1.97.0, PEŁNY engine, RAZ po zmianach (e7abee489 + wip): 51 binarek, passed 5585, FAILED 4, ignored 4. Czerwone:
  - p6_adv_q5_tick::whole_advance_city_economy_matches_running_web (suite_g04)
  - p6_adv_q5_tick::zloto_resolver_is_snapshot_before_drain_z_q4_3 (suite_g04)
  - p6_adv_q6_wire::game_economy_wiring_matches_running_web (suite_g04)
  - p6_empirefood_e2e::empire_food_block_matches_running_web (suite_g05)
  Wszystkie cztery to wektory, których nie da się zregenerować (punkt 2). Nie dopasowywałem wyników do Rust.
  Dla porównania: koniec rundy 1 to 6 czerwonych (5 wektorów + tauri); koniec rundy 2 to 4. Zmiany: q3 zielony; tauri_shell_wires_the_same_command_and_event_contract zielony po merge wip (wcześniej czerwony na bazie 97671f26; to był zastany błąd, naprawiony przez dołączenie wip, bez zmiany w tym temacie).
- clippy 1.97.0 --locked --all-targets -- -D warnings: EXIT 0.
- cargo fmt --check (domyślny toolchain, cargo 1.97.0): EXIT 0. Uwaga: `cargo +1.97.0 fmt` nie działa, bo na tym nazwanym toolchainie nie ma rustfmt.
- git diff --check (committed vs 90bf5b6ed i worktree): EXIT 0.
- MSRV 1.88 (CI msrv.yml: cargo check --locked oraz --test bridge_contract):
  - cargo +1.88.0 check --locked: EXIT 0.
  - cargo +1.88.0 check --locked --test bridge_contract: EXIT 0.
  - cargo +1.88.0 check --locked --test suite_g09 (zawiera p6_repin_jednostki): EXIT 0.
  - cargo +1.88.0 check --locked --tests (poza CI, dla pełnego obrazu): EXIT 101, jedyny błąd: tests/p6_forced_war_g2.rs:151:40, E0716 „temporary value dropped while borrowed”, target suite_g05. Plik nie zmieniony względem 90bf5b6ed, więc błąd jest zastany na wip. Poza allowlistą, nie naprawiany. Nie jest częścią msrv.yml.
- Strażnik MSRV: node --test tools/msrv-spojnosc.test.mjs: 11/11 pass; node tools/msrv-spojnosc.mjs: OK (8 crate'ów, 2 pliki workflow na 1.88).
- node tools/bramki-przed-push.mjs --cel-cargo <.target>: EXIT 0 (wszystkie uruchomione szybkie bramki zielone: git-diff-check, i18n-kod-en, bridge-contract-engine, engine-inputs-clippy).
  - Czerwone: brak. Niesprawdzone (exit 2): brak.
  - Nieuruchomione (dłuższe, wg skryptu zrobi CI, --pelne): bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, src-tauri-clippy. Engine-testy i engine-clippy wykonałem ręcznie powyżej (1.97.0), ale nie są to przebiegi skryptu.
  - Tylko CI, nieuruchomione lokalnie: rust-engine.yml, tauri-gpu3d.yml, msrv.yml (poza check powyżej), tauri-windows-check.yml.
  - Ostrzeżenia i18n-kod-en (tryb warn, nieblokujące): 9 trafień w nowym kodzie, głównie literały z polskimi znakami w p6_repin_jednostki.rs (np. linia 98 „Pieniądz (koszt)” to klucz pola z units.json; linia 93 komunikat „Epoka {name} (pin 07d2fbd72)”). Nit.
  - Nowego wpisu w tools/bramki-przed-push.map.json nie dodawałem: plan przypisuje p6_repin_jednostki.rs do istniejącej bramki engine-testy.
- Procesy: nie zatrzymywałem cudzych procesów. Katalog .target usunięty po bramkach (2.2 GB). Worktree nie usunięty.

## PRZED (K1) — bez zmian względem rundy 1
Tabela różnic stara (97671f26) → pin 07d2fbd72 w 10-operator-r1.md. Nie powtarzam.

## OCENA KRYTERIÓW
- K1 (tabela różnic): SPEŁNIONE (runda 1).
- K2 (units.json == pin bajt w bajt, bez normalizacji): SPEŁNIONE (cmp, także po merge wip).
- K3 (derived zależne od jednostek, generowane z pinu, opisane): SPEŁNIONE dla 4 plików (runda 1). Zastrzeżenie: generatory gen-web/gen-work-gold/gen-round4 to kopie logiki weba z etykietami edb8fb56, bez możliwości porównania z edb8fb56 (commit istnieje, ale nie sprawdzano tej równoważności w tej rundzie).
- K4 (wektory z generatora na pinie; lista z powodami; niewykonalne zgłoszone): CZĘŚCIOWO. Zregenerowane: purchase-vectors, unit_price.json, p6_1d (runda 1), q3 (runda 2; kontrola bajt-w-bajt zaliczona). ZABLOKOWANE: q5 (unit_table_*), q6, empirefood — przepis R4 wymaga f873221ee, którego nie ma w klonie i nie da się go dociągnąć z remote (`not our ref`); generatory z katalogów run-dir nie odtwarzają plików nawet na swoim pinie (4bbef081d albo 23dd158e). Zgłoszone.
- K5 (test statystyk Falangi i fieldPower z pinu, czerwony na bazie): SPEŁNIONE (czerwony na units.json z bazy: 4/5; zielony na repinie: 5/5 na 1.97 i 1.100.1).
- K6 (komentarze o starym pinie danych jednostek): SPEŁNIONE (runda 1).

## TEST P6_1D (punkt 5)
Plik tests/p6_1d_vectors/web-vectors.json: dane (units, cele, nazwy) pochodzą z 07d2fbd72 — generator uruchomiony na gra/src i gra/data z 07d2fbd72. Pole `pin` nadal mówi „edb8fb56”, bo etykieta jest zaszyta w generatorze poza allowlistą. Etykiety generatora nie zmieniałem.

## BLOKADY (do decyzji)
1. Trzy zestawy wektorów (q5, q6, empirefood) są czerwone (4 testy) i nie da się ich zregenerować z pinu w obecnym stanie wiedzy. Przyczyna: pinowany przepis R4 wymaga f873221ee (nieosiągalny), a generatory na pinach 23dd158e/4bbef081d nie odtwarzają plików nawet przed zmianą danych. Decyzja: (A) odtworzyć przepis R4 z innym źródłem hybrid2 (wymaga osiągalnego obiektu; nie znaleziono) albo (B) zaakceptować te 4 czerwone testy jako dług w osobnym temacie (bez tego gałąź nie jest zielona i nie może przejść do READY_FOR_DEPLOY).
2. Różnice 23dd158e→07d2fbd72 niepochodzące z jednostek (rzeki, econ-params, magazyn, utrzymanie surowców, huta): 8126 różnic w q3 (c). Osobne ustalenie.
3. Generator empirefood/q6 nie przechodzi na 07d2fbd72 (builtByCity). Osobne ustalenie.
4. p6_forced_war_g2.rs: E0716 na 1.88 w suite_g05 (błąd zastany na wip, poza allowlistą; msrv.yml tego nie sprawdza).

## OBSERWACJE POZA ZAKRESEM (nie ruszane)
- storage-caps.json vs gen-round4 (runda 1): osobny temat danych.

## NASTĘPNY KROK
Final Control: zweryfikować punkt 2 (kontrole (a), (b), mieszany == (b) w r2-skrypty/) i decyzję A/B z BLOKADY 1. Bez decyzji właściciela temat nie przechodzi do READY_FOR_DEPLOY, bo cztery testy są czerwone. Operator nie będzie dopasowywał wektorów do wyników Rust.

## DEPLOY/PUSH
NIE WYKONANO
