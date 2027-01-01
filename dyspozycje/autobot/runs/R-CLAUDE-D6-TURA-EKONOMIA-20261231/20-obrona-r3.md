STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 3/10, Obrona (poprawki Operatora wg zarzutów Evaluatora 19-evaluator-r3.md)
GOAL: odpowiedzieć na zarzuty 1-9 Evaluatora i naprawić trafne, bez łagodzenia testów K5; web (pin 07d2fbd72) rozstrzyga.
ZMIANY/COMMIT: commit tej rundy to commit z tematem "obrona (odpowiedzi na zarzuty 1-9)" na gałęzi claude-wip/d6-tura-ekonomia; baza 3557a3539927baac1c591269bbdf6937a2a0c218). Zmienione pliki (allowlista): rust-port/engine/src/domain/playable.rs (komentarz run_city_economy_phase, L12 zostaje jako luka); rust-port/engine/src/domain/turn_economy_loop.rs (:1226, :1413 numeracja L1-L13); rust-port/engine/tests/p6_ekonomia_session.rs (przywrócona asercja czystości :38-41, nazwa testu `economy_tick_runs_on_founded_session_and_keeps_state`, usunięty test `advance_turn_banks_the_city_economy_into_the_human_treasury` oparty na helperze); rust-port/engine/tests/p6_r7k7c.rs, p6_ulepszenia_budowa_r2.rs, p6_unit_replace_l3_state.rs (przywrócone do wersji z bad21376af: `git diff bad21376af -- <plik>` puste); rust-port/engine/tests/suites/generate.py (nagłówek grupy "plików" -> "files", bo bramka i18n odrzuca polskie znaki w nowych liniach); rust-port/engine/tests/suites/README.md (wygenerowany ponownie generatorem). Commit: wiadomość po polsku, zapis tylko tych plików i tego raportu (bez git add -A). gra/ nietknięte, Cargo.toml bez zmian.
TESTY:
- Pomiar Evaluatora (19-evaluator-r3.md) i Operatora (18-operator-r3.md) potwierdzone przy przywróceniu testów: 6 istniejących testów jest czerwonych na kodzie B1 (e35c9d60f0 + ta runda). Nie łagodzę ich.
- cargo +1.100.1 fmt --check: OK (exit 0) po cargo fmt w rust-port/engine.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: OK (exit 0).
- cargo +1.100.1 test --locked --no-fail-fast (engine, pełny, przed cofnięciem wpisu AI z punktu 8): 5980 passed, 16 failed. Rozbicie: r3d_sejw_stan_3d 6 (przyczyna: wpis AI-skarbca w punkcie 8, cofnięty; po cofnięciu `cargo test --test r3d_sejw_stan_3d`: 42 passed, 0 failed); p6_kapitulacja::advance_turn_runs_capitulation_end_to_end 1 (ta sama przyczyna; po cofnięciu suite_g06: 391 passed, 0 failed); p6_produkcja_nauka 3 (NIE z tej rundy: ten sam wynik na bazie bad21376af w osobnym worktree, `cargo test --test suite_g08 p6_produkcja_nauka`: 3 passed, 3 failed); p6_r7k7c::wiring::trzy_tury 1 + p6_ulepszenia_budowa_r2 4 + p6_unit_replace_l3_state 1 = 6 czerwonych testów K5 (punkt 1, decyzja orkiestratora).
- Subset po ostatniej zmianie kodu (cofnięcie punktu 8; lib + suite_g06 + suite_g08 + suite_g11 + suite_g12): lib 275 passed, 0 failed; suite_g06 391 passed, 0 failed; suite_g08 396 passed, 4 failed (3 p6_produkcja_nauka sprzed tej rundy + p6_r7k7c::wiring::trzy_tury_przyrosty_wojny_trafiaja_do_stanu); suite_g11 599 passed, 5 failed (p6_ulepszenia_budowa_r2: k3_wycinka_koszt_startu_cofniecie_plon_i_koniec_lasu :481, k3_zakonczona_wycinka_nie_plynie_ponownie :506, k4_zapis_w_srodku_wycinki_daje_ten_sam_dalszy_przebieg :589, k7_wycinka_zgodna_z_wektorami_weba :709; p6_unit_replace_l3_state::zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu :385); suite_g12 458 passed, 0 failed, 1 ignored (w tym trzy testy p6_ekonomia_session).
- cargo test rust-port/client: NIE URUCHOMIONO w tej rundzie (czas na obciążonej maszynie: sam engine trwał ok. 3 h; decyzja o kolejności bramek po rozstrzygnięciu K5).
- tools/bramki-przed-push.mjs --base bad21376af: NIE URUCHOMIONO (wymaga npm ci w frontendzie własnego worktree i pełnego zestawu; kolejny krok po decyzji o czerwonych testach).
- tools/i18n/check-new-code-en.mjs --base bad21376af, po commicie tej rundy: 0 trafień, 0 ostrzeżeń, 375 linii dodanych w zakresie, 11 plików.
- generate.py --check: OK (grupy i Cargo.toml zgodne z generatorem). test_generate.py: 7 passed.
- git diff --check bad21376af -- rust-port: czysto.
BLOKADY:
1. K5 (zarzut 1): 6 istniejących testów jest czerwonych na kodzie B1, bo przywrócono oczekiwania z bad21376af. Zostawiam je czerwone z opisem; decyzja orkiestratora: zostawić czerwone do K2 albo wpisać jawny wyjątek.
2. K2 i K3 (zarzut 6): NIE ZROBIONE. Brak rust-port/engine/tests/p6_ekonomia_vectors/ i gen-ekonomia.mjs (sprawdzono ls tests/ i git ls-files). Generator musi uruchomić kod pinu 07d2fbd72 (wzór p6_produkcja_vectors/gen-nauka.mjs, esbuild w scratchpadzie), a K3 wymaga N tur advance_turn na nowej grze. To zakres co najmniej rundy 4.
3. Luka L12 (zarzut 8): skarbiec AI bez wpisu zostaje pomijany jak w bazie. Wpis 0 jak web złamał pinowy test p6_kapitulacja (właściciel 101: pin oczekuje 0, port dawał 2.0) i r3d_sejw_stan_3d (wpis AI dla właściciela 5, który jest graczem ludzkim wg players; komunikat "skarbiec AI zawiera gracza ludzkiego 5"; przyczyny nie badałem głębiej, bo wariant został cofnięty). DO DECYZJI CZŁOWIEKA / ORKIESTRATORA: czy web w tej kolejności bankuje właściciela 101 (co wymaga wektora K2), czy port ma pominąć. Do tego czasu L12 jest jawnie w K6.
4. Etapy B2 (populacja, głód, EmpireFood) i C (advance_production) nadal nie zrobione (wcześniej przyznane w 16-obrona-r2.md i 18-operator-r3.md).
5. Trailer Co-Authored-By: polecenie zlecenia podaje Claude Sonnet 5.6, instrukcja systemowa sesji podaje Claude Haiku 5.5. Zastosowano Haiku 5.5 (model, który faktycznie wykonał tę rundę). Do rozstrzygnięcia przez orkiestratora.

USTALENIA (odpowiedzi na zarzuty Evaluatora):

1. PRZYJMUJĘ — przywrócono p6_r7k7c.rs, p6_ulepszenia_budowa_r2.rs, p6_unit_replace_l3_state.rs do bad21376af (`git checkout bad21376af -- <pliki>`, `git diff bad21376af -- <pliki>` puste). Sześć testów jest czerwonych zgodnie z pomiarem (patrz TESTY). Nie łagodzę oczekiwań. Decyzja o czerwieni: BLOKADA 1.

2. PRZYJMUJĘ — usunięto wszystkie helpery liczące oczekiwania przez port: `ai_bank_income` (dawny p6_r7k7c.rs:219-226), `economy_wood_credit` (dawny p6_ulepszenia_budowa_r2.rs:144-170), `economy_tick_expectation` (dawny p6_unit_replace_l3_state.rs:419-438). Usunięto test `advance_turn_banks_the_city_economy_into_the_human_treasury` (dawny expected_tick w p6_ekonomia_session.rs). Dowód: `grep -rn "ai_bank_income\|economy_wood_credit\|economy_tick_expectation\|expected_tick" rust-port/engine/tests/` — brak trafień. Oczekiwania wrócą z wektorów K2 (poz. 6).

3. ODRZUCAM — nie ma osłabienia wzorca złotego: `git diff bad21376af -- rust-port/engine/tests/p6_unit_replace_l3_state.rs` jest puste, a w bazie (bad21376af) też nie ma usuwania kluczy cityStock/treasury. Plik jest identyczny z bazą. Warunek dowodowy spełniony przez przywrócenie: fixtura porównywana bez zmian. Uwaga: brak wektora K2 pozostaje jako BLOKADA 2.

4. PRZYJMUJĘ — k7_wycinka_zgodna_z_wektorami_weba przywrócone do bazy (`git diff bad21376af` puste); nie dolicza credit_total z portu. Test pozostaje czerwony na :709 (pomiar, patrz TESTY).

5. PRZYJMUJĘ — przywrócono asercję czystości `assert_eq!(game.state(), &state, "tick takes the state by reference only")` w p6_ekonomia_session.rs:38-41; test ma nazwę z rundy 2 `economy_tick_runs_on_founded_session_and_keeps_state` (:13). Porównanie dwóch ticków zostaje jako dodatek (deterministyczność), nie jako zamiennik. Dowód: `grep -n "game.state()," rust-port/engine/tests/p6_ekonomia_session.rs` -> :39; test w suite_g12 zielony (458 passed, 0 failed, 1 ignored).

6. PRZYJMUJĘ — K2 i K3 NIE ZROBIONE w tej rundzie. Dowód braku: w worktree nie ma katalogu rust-port/engine/tests/p6_ekonomia_vectors/ ani pliku gen-ekonomia.mjs (ls tests/ bez trafień na "ekonomia_vectors"). Nie zmyślam wektorów. Plan rundy 4: najpierw K2 (generator uruchamiający kod pinu, wzór gen-nauka.mjs), potem K3 na N turach przez advance_turn.

7. PRZYJMUJĘ — numeracja ujednolicona na L1-L13: turn_economy_loop.rs:1226 i :1413 mówią "gaps L1-L13" (dawniej L1-L11); playable.rs:4151 mówi "gap L12" (ta sama luka co w 16-obrona-r2.md, pozycja L12). Dowód: `grep -n "L1-L1\|L12" rust-port/engine/src/domain/turn_economy_loop.rs rust-port/engine/src/domain/playable.rs`.

8. PRZYJMUJĘ jako odchylenie do decyzji (NIE naprawione wpisem 0): zapis wpisu 0 jak web (gra/src/main.ts:38958, `(aiSkarbiecByOwner.get(oid) ?? 0) + pieniadz`, potwierdzone git show 07d2fbd72) wprowadzono i cofnięto po pomiarze: złamał pinowy test p6_kapitulacja (właściciel 101, pin 0 vs port 2.0) i r3d_sejw_stan_3d (6 testów). Kod run_city_economy_phase (playable.rs:4158-4175) wraca do bazy z wpisem L12 w komentarzu (playable.rs:4147-4152). Dowód: `git diff 3557a35399 -- rust-port/engine/src/domain/playable.rs` pokazuje tylko komentarz. Rozstrzygnięcie: BLOKADA 3.

9. PRZYJMUJĘ — bramki uruchomione i wyniki podane w TESTY (fmt OK, clippy OK, test engine pełny z wynikami, suite g06/g08/g11/g12 i lib po ostatniej zmianie, generate.py --check OK, test_generate.py 7 passed, i18n 0 trafień). Nie uruchomione: rust-port/client i bramki-przed-push (podano powód). Czerwone wyniki podano wprost.

ODPOWIEDZI (format do orkiestratora):
1. PRZYJMUJĘ — przywrócono do bad21376af, 6 testów czerwonych (decyzja: BLOKADA 1).
2. PRZYJMUJĘ — helpery i test expected_tick usunięte; brak trafień grep.
3. ODRZUCAM — p6_unit_replace_l3_state.rs identyczny z bad21376af (git diff pusty), brak usuwania kluczy.
4. PRZYJMUJĘ — k7 przywrócony do bazy.
5. PRZYJMUJĘ — asercja czystości przywrócona (p6_ekonomia_session.rs:38-41).
6. PRZYJMUJĘ — K2 i K3 nie zrobione; runda 4 zaczyna od K2.
7. PRZYJMUJĘ — L1-L13 w kodzie i raporcie.
8. DO DECYZJI CZŁOWIEKA — wpis 0 cofnięty z dowodem testowym (p6_kapitulacja, r3d_sejw_stan_3d); L12 otwarta.
9. PRZYJMUJĘ — bramki wykonane częściowo, wyniki podane; client i bramki-przed-push nie uruchomione.

RUNDY: 3/10 (ta runda: Obrona). Ostatni werdykt Evaluatora: FAIL (runda 3). Ta runda: FAIL (K2/K3 otwarte, 6 testów czerwonych wg K5, L12 do decyzji).
NASTĘPNY KROK: decyzja orkiestratora w sprawie 6 czerwonych testów K5 i L12 (czy czerwień zostaje do K2 czy wyjątek). Runda 4: K2 (gen-ekonomia.mjs z pinu 07d2fbd72, tests/p6_ekonomia_vectors/), potem K3 na N turach przez advance_turn, potem B2/C, potem pełne bramki z wynikiem każdej (w tym rust-port/client i bramki-przed-push). Commit tej rundy nie jest kandydatem na READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
