STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: Dane jednostek silnika jak w webie na pinie 07d2fbd72 (units.json bajt w bajt), dane pochodne i wektory zależne od jednostek z generatorów uruchomionych na pinie, test K5 (Falanga + GetFieldPower dla 9 jednostek z innym fieldPower) zielony na danych repinu i czerwony na danych bazy. Kryteria K1–K6 z dispatchu oraz dopiski rund 2–4.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie tworzy commitów. Stan mierzony: 4fde32190ed8128cef2b1cb219d1107a5259a959 (gałąź claude-wip/d6-repin-jednostki), worktree FC odłączony od gałęzi, usunięty po pracy. Zakres = 41 plików zmienionych względem 582e412d8 (wspólna gałąź wip scalona w rundzie 4): runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/** (18), rust-port/engine/data/units.json (1), rust-port/engine/data/derived/{unit-food,unit-gold-costs,unit-gold-states,unit-stock-costs}.json (4), rust-port/engine/src/domain/ai_turn_purchase.rs (1, komentarz), rust-port/engine/tests/** (17: data_compliance.rs, data_units_combat.rs, recruitment.rs, p6_repin_jednostki.rs, p6_tura_ai_d_purchase_gen.ts, p6_1d_vectors/web-vectors.json, p6_adv_q3/q5/q6_vectors, p6_empirefood_vectors, p6_repin_ai_zakup_purchase_vectors/purchase-vectors.json, p6_tura_ai_d_vectors/unit_price.json, suites/README.md, suites/g09–g12.rs). Wynik: wszystko w allowliście; 0 zmian w gra/; w src tylko komentarz w ai_turn_purchase.rs. Porównanie z bazą 97671f26c obejmuje także zmiany scalonych innych tematów (wip), więc zakres tematu liczony jest względem 582e412d8.
TESTY: patrz tabela K (kryteria) i tabela bramek poniżej.
BLOKADY: brak blokad technicznych po stronie FC. Elementy niemierzalne – sekcja „Nie da się zmierzyć”.
RUNDY: 4/5 (Final Control rundy 4).
NASTĘPNY KROK: integracja orkiestratora (bez FC). Przed integracją wpisać do raportu integracji uwagi U1–U4 (sekcja „Uwagi”). READY_FOR_DEPLOY nie wystawia FC.
DEPLOY/PUSH: NIE WYKONANO

---------------------------------------------------------------
1. Kryteria końca (K1–K6) – pomiar ponowny na 4fde32190
---------------------------------------------------------------

Pomiar: porównanie struktur JSON skryptem diffunits.py (python3 -I) oraz cmp bajtowy; wszystkie generatory uruchomione w katalogach poza repo na drzewie git archive 07d2fbd72 (gra/) i na kopii z units.json bazy (kontrola).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 – różnice stara → pin (jednostka, pole, było, jest) | diffunits.py 97671f26c:units.json vs 07d2fbd72:gra/data/units.json: 75 wspólnych jednostek, 0 różnic w nazwach; 35 zmienionych jednostek; zmiany pól: fieldPower 9 (Procarz 12→16, Łucznik 17.5→19, Procarz (Huaracoc) 12→16, Łucznik egipski 15→18, Łucznik nubijski 16→19, Łucznik sumeryjski 12→14, Łucznik akadyjski 15.5→18, Łucznik asyryjski 17→19, Falanga 52.5→58.5); Tech 27 (Hutnictwo żelaza / Jeździectwo / Obróbka żelaza / Oblężnictwo / „—” → Sztuka wojenna); Epoka 2 (Konnica, Jeździec chiński: Brąz → Żelazo); Top3 3 (Falanga, Hieros Lochos (Święty Zastęp), Mur tarcz (Sargonid)); Historia 2 (Evocati, iButho z iklwa); Falanga: Atak 6→7, Obrona 10→12, Przebicie 2→4, meleeAttack 5→7, meleeDefence 10→12, piercing 2→4, Bonus vs Spearman % 0→30. Liczby zgodne z pomiarem wstępnym dispatchu (Tech 27, fieldPower 9, Top3 3, Epoka 2, Historia 2; walka tylko Falanga). | Spełnione w danych. Obecność tabeli w raporcie: patrz „Nie da się zmierzyć”. |
| K2 – units.json równy plikowi z pinu co do bajtu; normalizacja opisana i testowana | cmp rust-port/engine/data/units.json vs git show 07d2fbd72:gra/data/units.json: identyczne (sha256 7b509817d1c613a5…, blob bc3fb0e7). Port wczytuje plik przez include_str! (src/data/units_combat.rs:15) i serde bez przekształceń; test units_parses_and_spot_checks sprawdza liczbę rekordów = liczba elementów surowego JSON. | Spełnione. Brak normalizacji. |
| K3 – pliki data/derived zależne od jednostek sprawdzone; zmienione wygenerowane skryptem z pinu | Generatory P3-19 (gen-round4.mjs, gen-work-gold.mjs, gen-web.mjs) na pinie: 13 plików wyjściowych. Dane (bez meta) względem HEAD: unit-food, unit-gold-costs, unit-gold-states, unit-stock-costs – EQUAL (zależne od jednostek; kontrola z jednostkami bazy różni się tylko w nich); building-gold-upkeep, building-work-states, improvement-work, racje, research-costs, wonder-work, building-work-costs, building-stock-costs – EQUAL i niezależne od jednostek (pin = kontrola); storage-caps – DATA DIFF, niezależne od jednostek (pin = kontrola), plik bazy też rozjechany z generatorem, poza tematem (U3). Meta: różni się od wyjścia generatora w 4 zmienionych plikach (ręczny opis, U5). | Spełnione (dane). Opis źródła w meta zgodny z pomiarem (07d2fbd72), ale ręczny (U5). |
| K4 – wektory zmienione z generatora na pinie; lista z powodem; brak ręcznej edycji | Zmienione wektory (względem 97671f26c) i wynik generatora na pinie (cmp bajtowy z plikiem w repo): (1) p6_adv_q3_vectors/q3.json, pin 23dd158e – generator na pinie z jednostkami 07d2fbd72 (wariant b w kopii generatora, units.json podmieniony w katalogu roboczym poza repo): IDENTYCZNE; kontrola (a) = plik bazy IDENTYCZNE. (2) p6_adv_q5_vectors/q5.json, (3) p6_adv_q6_vectors/q6.json, (4) p6_empirefood_vectors/empirefood.json, pin 9d8d4d7a – regen-ekonomia-r3.sh (SCRATCH poza repo): PIN = repo IDENTYCZNE; KONTROLA = plik bazy po zignorowaniu pola pin. (5) p6_repin_ai_zakup_purchase_vectors/purchase-vectors.json – gen-purchase-vectors.mjs (P6_WEB_ROOT = pin / kontrola): IDENTYCZNE / IDENTYCZNE. (6) p6_tura_ai_d_vectors/unit_price.json – p6_tura_ai_d_purchase_gen.ts (esbuild, UNITS_JSON): IDENTYCZNE / IDENTYCZNE. (7) p6_1d_vectors/web-vectors.json – gen-p61d-web-vectors.mjs: IDENTYCZNE z repo. Zmiana względem bazy dotyczy tylko pól dataFnv.units i strip.dataStringXor (hash danych jednostek); kontrola (jednostki bazy) = plik bazy poza polem node (wersja Node v22.22.0 w bazie, v22.24.0 u FC). Wariant mieszany: units pin z 21 polami „Zastąp specjalnie” z 180c08305 → q5/q6/empirefood IDENTYCZNE z PIN, czyli pole nie wpływa na wektory (U2). unit_table_0..5.json: PIN = repo; bez zmian w temacie. Różnice wektorów wynikają z pól K1 (Tech/Epoka/fieldPower/stats) i pól hash. | Spełnione. Żaden wektor nie został zmieniony ręcznie; żaden generator nie wymagał zastąpienia. |
| K5 – test Falanga + GetFieldPower dla jednostek z innym fieldPower = pin; czerwony na danych bazy | cargo +1.97.0 test --locked --test suite_g09 p6_repin_jednostki:: → 41 passed, w tym 5 testów pin_* (pin_falanga_combat_stats_match_web_pin, pin_field_power_cache_matches_pin_values, pin_field_power_formula_matches_cache, pin_horse_units_moved_to_iron_era, pin_get_field_power_command_matches_pin_values) i units_count_is_pin_count. Tak samo na cargo +1.100.1: 41 passed. Dane bazy (git show 97671f26c:…/units.json podmienione w worktree FC, po pomiarze przywrócone, cmp = pin): te same 5 testów pin_* FAILED (asercje: meleeAttack Falanga, cache fieldPower Falanga, era Konnica, formuła fieldPower, GetFieldPower). Pętla GetFieldPower obejmuje 9 jednostek (FIELD_POWER_CHANGED). | Spełnione. |
| K6 – komentarze o starym pinie danych jednostek zgodne z nowym stanem | grep po src/ i tests/ (słowa: 91dc998a, Jezdziec/Jeździec chiński, Konnica, Bronze/Brąz, pin 0…) – komentarze o danych jednostek zaktualizowane: ai_turn_purchase.rs:28–33 (pin 07d2fbd72, Konnica/Jeździec w Żelazie, ceny 11/14 ×4), data_units_combat.rs:44–47 (Kamień 11 / Brąz 37 / Żelazo 27 – zgodne z liczbami per epoka w units.json pinu), recruitment.rs:28–30 (Żelazo ×4, zapas 25→100), p6_tura_ai_d_purchase_gen.ts:13–14. Pozostałe wystąpienia 91dc998a dotyczą innych danych (economy, manpower, civs), nie opisują danych jednostek. | Spełnione (przeszukanie słów kluczowych, nie pełne). |

---------------------------------------------------------------
2. Bramki (pomiar FC na 4fde32190)
---------------------------------------------------------------

| Bramka | Polecenie | Wynik |
|---|---|---|
| Pełny test engine | cd rust-port/engine && CARGO_BUILD_JOBS=2 cargo +1.97.0 test --locked --no-fail-fast (CARGO_INCREMENTAL=0, debug wyłączone, target prywatny usunięty) | EXIT 0; 52 bloki wyników; passed 5760, failed 0, ignored 8. Zielone. |
| Clippy | cargo +1.100.1 clippy --locked --all-targets -- -D warnings | EXIT 0. Zielone. |
| Format | cargo +1.100.1 fmt --check | EXIT 0. Zielone. (1.97.0: brak komponentu rustfmt – U6.) |
| Testy docelowe | suite_g01 data_units_combat:: (1.97.0 i 1.100.1: 6 passed); suite_g01 data_compliance:: (1.97.0: 40 passed); suite_g12 recruitment:: (1.97.0 i 1.100.1: 8 passed) | Zielone. |
| MSRV | cargo +1.88.0 check --locked --lib | EXIT 0. Zielone (lib). `--tests` na 1.88 nie mierzono (zastany błąd wg dispatchu). |
| Diff check | git diff --check 582e412d8 HEAD | EXIT 0. Zielone. (Względem 97671f26c – białe znaki w plikach innych tematów z wip, poza zakresem.) |
| i18n kod po angielsku | node tools/i18n/check-new-code-en.mjs --mode error --base 582e412d8 / --base 97671f26c | 0 hit (obie bazy), 7 warning (identyfikatory REPIN-DATA-JEDNOSTKI / klucze schematu units.json), allowed 8. Zielone. |
| Bramki przed pushem | node tools/bramki-przed-push.mjs --base 582e412d8 | EXIT 0. Zielone: git-diff-check, i18n-kod-en, bridge-contract-engine (cargo test --test bridge_contract, 306 s), engine-inputs-clippy. NIE URUCHOMIONO (długie, bez --pelne): bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, src-tauri-clippy; tylko CI: rust-engine.yml, tauri-gpu3d.yml, msrv.yml, tauri-windows-check.yml. Skrypt sam podaje: „to nie jest zielony zestaw pełny”. Engine-clippy i engine-testy FC wykonał osobno (wiersze powyżej). |
| Spójność MSRV | node tools/msrv-spojnosc.mjs | OK: 8 crate, 12 workflow, 18 pinów toolchain (4 × MSRV 1.88, 14 × CI 1.100.1). Zielone. |

---------------------------------------------------------------
3. Nie da się zmierzyć (osobno, z powodem)
---------------------------------------------------------------

- K1, obecność tabeli „stara → pin” w raporcie Operatora/Obrony: FC nie czyta katalogu raportów (zakres zadania). Zmierzone były same dane (wiersz K1).
- Zarzut 3, korekta statusu i BLOKADY w 24-obrona-r4.md: treść raportu nie została odczytana z tego samego powodu. Ocena oparta na dopisku rundy 4, pkt 1 (dispatch).
- rustfmt na 1.97.0: komponent niezainstalowany w środowisku. Format zmierzony na 1.100.1 (toolchain CI).
- Błąd E0716 na 1.88 przy --tests: nie mierzono (zastany wg dispatchu, poza CI).
- Bramki tylko-CI i długie niewykonane przez skrypt: bridge-contract-cjs, client-clippy, src-tauri-clippy, rust-engine.yml, tauri-gpu3d.yml, msrv.yml (uruchomienie na 1.88 tylko dla lib), tauri-windows-check.yml. Aplikacja natywna Tauri nie była uruchamiana (zakaz dispatchu).

---------------------------------------------------------------
4. Zarzuty – rozstrzygnięcie
---------------------------------------------------------------

1. NAPRAW. Komentarze recruitment.rs:28–30 po angielsku; asercje (100/100/20) bez zmiany w tej rundzie (diff fac189ad7..HEAD: tylko linie komentarza). Checker i18n: 0 hit; jedyne ostrzeżenie na identyfikator REPIN-DATA-JEDNOSTKI.
2. NAPRAW. Markery `// i18n-allow` na liniach kodu p6_repin_jednostki.rs (także w tablicy FIELD_POWER_CHANGED i asercjach), dopuszczone nazwy w komentarzach (`Jeździec chiński` w backtickach) – checker przyjmuje je jako quoted, 0 hit na obu bazach.
3. NAPRAW (w raporcie, nie w kodzie). Dopisek rundy 4 pkt 1 rozstrzyga zarzut bez decyzji człowieka, więc status DECISION_REQUIRED i pozycja „zarzut 3 do decyzji człowieka” nie mają podstawy. Korekty w raporcie kolejnego etapu nie zweryfikowano (poza zakresem FC: katalog raportów).
4. NAPRAW. Pętla GetFieldPower obejmuje 9 jednostek z FIELD_POWER_CHANGED (przez EngineCommand::GetFieldPower), 5 testów pin_* zielone na 1.97.0 i 1.100.1, na danych bazy czerwone (K5).
5. ODDAL (uwaga przyjęta; bez zmiany kodu). Pola pin: q3 = 23dd158e; q5, q6, empirefood = 9d8d4d7a… (U4). Dispatch rundy 4 pkt 1 to akceptuje. Hash commita powtarza się (skrypt wypisał hybrid2=9d8d4d7a…).
6. ODDAL (uwaga przyjęta; bez zmiany kodu). meta.zrodlo / meta.pin_web są ręcznym opisem; dane są zgodne z wyjściem generatora na pinie 07d2fbd72 (K3). Etykieta „edb8fb56” w web-vectors.json to stała generatora (poza allowlistą, dane z 07d2fbd72 – potwierdzone uruchomieniem na drzewie pinu).
7. ODDAL. FC ponownie zmierzył te generatory na tej rundzie: purchase-vectors, unit_price i web-vectors są bajt w bajt zgodne z generatorem na pinie (K4). Zarzut nie był podstawą do zmiany.

---------------------------------------------------------------
5. Uwagi (bez blokady integracji; do wpisania w raport integracji)
---------------------------------------------------------------

U1. unit-gold-states.json, wiersz „Rydwan (woły)”: plik bazy (Brąz, koszt 30) był niezgodny z units.json bazy (Kamień, 15): generator na danych bazy daje Kamień/15, identycznie jak na pinie. Zmiana wiersza w HEAD (Brąz/30 → Kamień/15) nie wynika z różnic K1 (Rydwan nie jest w 35 zmienionych jednostkach). Jest to naprawa zastanego dryfu przez regenerację z pinu: zgodna z K3, ale wymaga osobnego wpisu w raporcie integracji.

U2. Kontrola wektorów economy (KONTROLA) użyła jednostek web 180c08305, a nie units.json bazy. Różnią się one od bazy w 21 polach „Zastąp specjalnie” (baza = pin na tych polach) oraz w tekście Historia (Evocati). Wariant mieszany (pin z zastąpieniem 180c08305) dał wektory bajt w bajt jak PIN: pole „Zastąp specjalnie” nie wpływa na wektory. Pola tekstowe nie były badane osobno.

U3. storage-caps.json: wyjście generatora różni się od pliku w repo (surowce_bonus_na_magazyn_epoki 500 vs null). Różnica nie zależy od jednostek (pin = kontrola), a plik bazy jest zgodny z generatorem tylko częściowo. Poza tematem (zgłoszone przez dział, dispatch rundy 4 pkt 3); nie zmieniać w tym temacie.

U4. Commit 9d8d4d7a… (pin q5, q6, empirefood) nie istnieje w historii przed uruchomieniem regen-ekonomia-r3.sh – powstaje z drzewa 1ec5ddd3… przez commit-tree z ustalonymi datami. Raport integracji ma to wskazać wprost.

U5. Metadane: meta.zrodlo, meta.pin_web i meta.wygenerowano w czterech plikach derived to opis ręczny (wyjście generatora różni się etykietami przy równych danych). web-vectors.json: pole "pin":"edb8fb56" to stała generatora; dane pochodzą z 07d2fbd72.

U6. Środowisko: rustfmt niezainstalowany dla 1.97.0; format zmierzony na 1.100.1 (CI). Nie zmieniano rustup default.

U7. Wektor q3: generator pinu 23dd158e używa własnych units (sha inne niż pin 07d2fbd72), dlatego wariant (b) w kopii generatora z units pin podmienionym w katalogu roboczym poza repo (zgodnie z dispatchem rundy 2 pkt 2b). Kontrola (a) = plik bazy bajt w bajt.

---------------------------------------------------------------
6. Zakres i granice
---------------------------------------------------------------

- Nie zmieniano gra/, nie pushowano, nie mergowano, nie tworzono PR, nie uruchamiano aplikacji natywnej.
- Pliki tymczasowe FC (worktree, katalogi docelowe Cargo, kopie web) w scratchpad poza repo; worktree i target usunięte po pracy.
- Pomiar i wynik: VERDICT PASS-WITH-NOTES, defenseNeeded=false (uwagi U1–U7 nie wymagają poprawki kodu przed integracją).
