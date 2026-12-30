STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223
GOAL: dane jednostek silnika = pin web 07d2fbd72 (units.json bajt w bajt; wektory zależne od jednostek z generatorów uruchomionych na pinie; test p6_repin_jednostki zielony na danych z pinu, czerwony na danych bazy). Ocena rundy 3/5, oceniany commit 429d4483b.
ROLA: Evaluator (niezależna weryfikacja w świeżym worktree --detach 429d4483b, worktree usunięty po ocenie; katalog cache cargo usunięty).

## ZAKRES I ALLOWLISTA
- Własne zmiany rundy 3 (429d4483b względem 783475eaf): 3 pliki wektorów (q5.json, q6.json, empirefood.json, po 1 linii każdy), 18-operator-r3.md, r3-skrypty/cmp_ignore_pin.py, r3-skrypty/units-mixed-wariant.py. Wszystkie w allowlist.
- Commit 783475eaf to merge wip 4061c3ebe (dispatch r2 pkt 6/8, r3 pkt 5); konflikt tylko w rust-port/engine/tests/suites/README.md, rozwiązany generatorem. Commit a9f91ea51 dodaje dispatch dopisku r3, regen-ekonomia-r3.sh.
- Łączny wkład tematu ponad wip 4061c3ebe: 36 plików, wszystkie w allowlist: rust-port/engine/data/units.json; data/derived/{unit-food, unit-gold-costs, unit-gold-states, unit-stock-costs}.json; src/domain/ai_turn_purchase.rs (tylko komentarz K6); tests/{data_compliance, data_units_combat, recruitment}.rs; tests/p6_repin_jednostki.rs (nowy); tests/p6_1d_vectors/web-vectors.json; tests/p6_adv_q3/q5/q6_vectors; tests/p6_empirefood_vectors; tests/p6_repin_ai_zakup_purchase_vectors/purchase-vectors.json; tests/p6_tura_ai_d_purchase_gen.ts; tests/p6_tura_ai_d_vectors/unit_price.json; tests/suites/{README.md,g09,g10,g11,g12}.rs; dyspozycje/autobot/runs/R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223/**.
- gra/: brak zmian względem bazy 97671f26c i względem wip 4061c3ebe.
- Brak zmian w plikach asercji .rs w rundzie 3 (diff 783475eaf..429d4483b nie zawiera .rs).
- Uwaga do diffu względem bazy: 1445 plików, bo zawiera merge'e wip wymagane dispatchem. Nie jest to naruszenie allowlisty tematu; raport powinien to jawnie wskazać.

## KRYTERIA (pomiar ewaluatora)
- K1 (tabela stara -> pin): obecna w 10-operator-r1.md (Procarz 12->16, Łucznik 17.5->19 itd.). Spełnione.
- K2 (units.json == pin bajt w bajt): `cmp` rust-port/engine/data/units.json z `git show 07d2fbd72:gra/data/units.json` identyczne. Spełnione.
- K3 (derived zależne od jednostek): unit-gold-costs.json, 75/75 wierszy zgodnych z pinowym units.json (koszt źródłowy, utrzymanie źródłowe, epoka); 0 rozbieżności. Pełnej regeneracji derived nie powtarzałem; meta "generator uruchomiony na danych pinu" nie zostało przeze mnie potwierdzone poza tą spójnością.
- K4 (wektory z generatora na pinie, lista zmian z powodem): regen-ekonomia-r3.sh uruchomiony przeze mnie samodzielnie w katalogu poza repo, z wariantem MIX dopisanym przez ewaluatora:
  * KONTROLA (jednostki sprzed repinu) == pliki z 783475eaf dla q5, q6, empirefood, po pominięciu pola pin: zgodne.
  * PIN == pliki w 429d4483b bajt w bajt (łącznie z polem pin) dla q5, q6, empirefood: zgodne.
  * unit_table_0..5.json (q5): PIN == KONTROLA bajt w bajt, brak podmiany: zgodne.
  * MIX (baza 180c08305 z wierszami 8 Konnica i 14 Jeździec chiński z pinu 07d2fbd72) == PIN bajt w bajt dla q5, q6, empirefood: potwierdza, że wszystkie różnice wektorów pochodzą od tych dwóch jednostek (Epoka Brąz->Żelazo, Tech Jeździectwo->Sztuka wojenna). Zgodne z raportem operatora.
  * Hash hybrid2 odtworzony deterministycznie: 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e (tree 1ec5ddd3b60807e9b8f43d2100d4265aaeb22759). Patrz ustalenie 3.
  * Lista zmienionych wartości (różnice bez pola pin, mój licznik): q5 228 ścieżek w scenariuszach (zasoby, upkeep), q6 71, empirefood 1179 (raport operatora podaje 1194; zbiór jednostek się zgadza, różni się sposób liczenia).
- K5 (test statystyk Falangi i fieldPower z pinu; czerwony na bazie): p6_repin_jednostki 5/5 zielone na danych z pinu. Na units.json z bazy 97671f26c: 4 z 5 czerwone (pin_falanga_combat_stats_match_web_pin, pin_field_power_cache_matches_pin_values, pin_field_power_formula_matches_cache, pin_horse_units_moved_to_iron_era); units_count_is_pin_count zielony (liczba wierszy bez zmiany). Spełnione co do czerwoności i wartości; zakres ścieżki GetFieldPower: patrz ustalenie 2.
- K6 (komentarze o starym pinie danych jednostek): ai_turn_purchase.rs (komentarz w nagłówku modułu, ok. linii 28-32) zaktualizowany do pinu 07d2fbd72. Nie znaleziono innych komentarzy o starym pinie danych jednostek w src/ i tests/ (pozostałe wzmianki edb8fb56/91dc998a dotyczą innych plików danych). Spełnione.
- Dopisek r3 pkt 4 (cztery czerwone testy zielone bez zmiany asercji i wzorów): p6_adv_q5_tick (2 testy), p6_adv_q6_wire (game_economy_wiring + negative control) w suite_g04, p6_empirefood_e2e (empire_food_block + negative control) w suite_g05: wszystkie ok. Zgodne.

## TESTY (ewaluator)
cargo test --locked --no-fail-fast --test suite_g01 --test suite_g02 --test suite_g04 --test suite_g05 --test suite_g08 --test suite_g09 --test suite_g12, toolchain 1.97.0, CARGO_BUILD_JOBS=2, exit 0:
- suite_g01: 531 passed, 0 failed
- suite_g02: 494 passed, 0 failed
- suite_g04: 344 passed, 0 failed, 4 ignored (w kodzie: "run in --release")
- suite_g05: 382 passed, 0 failed
- suite_g08: 342 passed, 0 failed, 1 ignored
- suite_g09: 343 passed, 0 failed (w tym p6_repin_jednostki 5/5)
- suite_g12: 496 passed, 0 failed, 1 ignored
- Razem zielone: 2932 testów w 7 binarkach.
- Test K5 na danych bazy: patrz K5 (4 czerwone), wykonane i przywrócone do pinu w worktree ewaluatora.
- cargo fmt --check: exit 0.
- git diff --check: runda 3 (783475eaf..429d4483b) i względem wip 4061c3ebe: OK.
- python3 tests/suites/generate.py --check: OK.
Nie powtórzone przez ewaluatora (koszt czasu, brak dowodu zmiany): pełny cargo test --no-fail-fast (raport operatora: 52 binarki, 5608 passed, 0 failed, 8 ignored); clippy na 1.97.0 i 1.100.1; testy na 1.100.1; MSRV 1.88 check; node tools/bramki-przed-push.mjs. Wyniki operatora dla tych bramek nie są przeze mnie potwierdzone, z wyjątkiem braku testów na 1.100.1 (ustalenie 1).

## USTALENIA
1. (ważne, brama niewykonana) Nowy test p6_repin_jednostki nie został uruchomiony na toolchainie 1.100.1. Dispatch r2 pkt 4 wymagał "nowy test na 1.100.1", a dispatch r3 pkt 5 nakazuje "bramki jak w rundzie 2". Raport 18-operator-r3.md, sekcja TESTY, przyznaje: "Testy na 1.100.1 w tej rundzie NIE uruchamiane (tylko clippy)". Oczekiwana poprawka: w rust-port/engine uruchomić `cargo +1.100.1 test --locked --no-fail-fast --test suite_g09 p6_repin_jednostki` (najlepiej cały suite_g09), zapisać dokładny wynik w raporcie.
2. (ważne, zakres K5) rust-port/engine/tests/p6_repin_jednostki.rs, linie 1-8 (docstring): twierdzi, że test idzie "tą samą ścieżką co GetFieldPower". Testy wołają bezpośrednio domain::unit_power::field_power (linie 51-86), a nie komendę EngineCommand::GetFieldPower (rust-port/engine/src/bridge.rs, ok. linii 1140-1193). Most przed field_power dodatkowo mnoży statystyki przez bonus weterana (battles_survived) i mnożnik trudności dla jednostek AI (ai-params.json: poziom normalny = 0, więc mnożnik 1). Dla jednostki gracza bez weterana wynik jest identyczny, więc wartości są poprawne, ale K5 wymienia GetFieldPower, a docstring przesadza. Oczekiwana poprawka: albo dodać asercję przez most (get_field_power dla Falangi i jednego Procarza, właściciel = gracz, bez weterana), albo zawęzić docstring i raport do "wzór field_power, ta sama funkcja co most dla jednostki gracza bez weterana i bonusów budynków".
3. (informacja o pochodzeniu etykiety, decyzja FC; nie blokuje) Pole "pin" w rust-port/engine/tests/p6_adv_q5_vectors/q5.json:1, p6_adv_q6_vectors/q6.json:1 i p6_empirefood_vectors/empirefood.json:1 = 9d8d4d7a9ba756aeed0ca74c2c8dbe280c63782e. To korzeń bez rodzica, nieosiągalny z żadnej gałęzi lokalnej ani zdalnej (git branch -a --contains: pusto). Hash jest deterministyczny i odtwarzalny przez regen-ekonomia-r3.sh (sprawdzone), więc nie jest to niereprodukowalne, ale nie da się go rozwiązać po samym klonie. Drzewo generatora to hybrid2 = web 180c08305 + terrain-improvements.ts z 247f1ef2a + trade-routes.ts i buildings.json z 4bbef081d; units.json = 07d2fbd72 bajt w bajt. Zgodne z dispatchem r3 pkt 1-2, ale raport 18 (sekcje ZMIANY i K4) i meta derived mówią "generator na pinie 07d2fbd72". Oczekiwana poprawka w raporcie i w zgłoszeniu do FC: jednoznacznie nazwać źródła ("units.json z 07d2fbd72; reszta drzewa hybrid2 = 9d8d4d7a9, odtwarzalne skryptem regen-ekonomia-r3.sh"). Rekomendacja ewaluatora: akceptacja z tą adnotacją, decyzja FC wg BLOKADY 1 raportu operatora.

## UWAGI (bez wpływu na werdykt)
- Liczba różnic empirefood (1179 mój licznik, 1194 w raporcie): inna metoda liczenia; zbiór jednostek i MIX==PIN zgodne.
- Raport operatora podaje "52 binarki, 5608 passed"; nie potwierdzone przez ewaluatora (patrz TESTY).
- Worktree d6-repin i gałąź claude-wip/d6-repin-jednostki nietknięte przez ewaluatora. Nic nie commitowano, nie pushowano, nie zmieniano gra/, WERSJE.md ani plików tematu poza raportem.

RUNDY: 3/5 (ocena ewaluatora, runda 3)
NASTĘPNY KROK: Obrona (Operator) na tym samym ID i gałęzi: poprawka ustaleń 1 i 2 (test na 1.100.1; wzmocnienie testu przez most albo zawężenie docstringu i raportu). Ustalenie 3 do decyzji Final Control. Potem ponowna ocena Evaluatora i Final Control; integracja i READY_FOR_DEPLOY poza tą rolą.
DEPLOY/PUSH: NIE WYKONANO
