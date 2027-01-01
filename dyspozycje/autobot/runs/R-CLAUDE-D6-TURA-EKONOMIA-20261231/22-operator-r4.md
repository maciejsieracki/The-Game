STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 4/10, Operator
GOAL: naprawić ustalenia 1-11 Final Control rundy 3 (21-final-control-r3.md) wobec acd37801995da5e1e5de7ca0e3e20d037df8fa3f; web (pin 07d2fbd72) rozstrzyga; K1-K6 z dispatchu.
ZMIANY/COMMIT: w tej rundzie brak zmian kodu i gra/ (zero). Commit tej rundy zawiera wyłącznie ten raport (allowlista: runs/R-CLAUDE-D6-TURA-EKONOMIA-20261231/**). Baza: acd3780 (HEAD przed rundą). Pliki niezacommitowane w worktree, których nie dodawałem: runs/.../15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md, 21-final-control-r3.md (zapisy innych ról, zostają poza tym commitem).
TESTY (wykonane w tej rundzie, na acd3780):
- git diff --check bad21376af HEAD: czysto (exit 0).
- cargo +1.100.1 fmt --check (rust-port/engine): exit 0.
- python3 rust-port/engine/tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem".
- node tools/i18n/check-new-code-en.mjs --base bad21376af: 0 trafień, 0 ostrzeżeń, 375 linii dodanych w 11 plikach.
- git diff bad21376af HEAD --stat -- gra: pusty (gra/ bez zmian).
- Weryfikacja punktów 2-5 i 7 (wykonane w acd3780, potwierdzone ponownie): grep -rn "ai_bank_income\|economy_wood_credit\|economy_tick_expectation\|expected_tick" rust-port/engine/tests/ -> brak trafień; p6_unit_replace_l3_state.rs, p6_ulepszenia_budowa_r2.rs, p6_r7k7c.rs bez zmian względem bad21376af; p6_ekonomia_session.rs:38-41 ma assert_eq!(game.state(), &state, ...); numeracja L1-L13 w turn_economy_loop.rs i raporcie.
- NIE URUCHOMIONO w tej rundzie: cargo test engine pełny (ok. 3 h na obciążonej maszynie wg rundy 3), suite_g08/g11 (bez zmian kodu od pomiaru FC: 396/4 i 599/5), rust-port/client (ok. 12 min), clippy --all-targets -D warnings, node tools/bramki-przed-push.mjs --base bad21376af (wymaga npm ci we frontendzie własnego worktree). Powód: brak zmian kodu w tej rundzie, a pełny zestaw nie mieści się w rundzie; wyniki z rundy 3 (FC 21-final-control-r3.md) pozostają aktualne dla tego samego kodu.

PUNKTY FINAL CONTROL (r3) I STAN:
1. DO DECYZJI CZŁOWIEKA. Czerwone: p6_r7k7c::wiring::trzy_tury_przyrosty_wojny_trafiaja_do_stanu (p6_r7k7c.rs:272), p6_ulepszenia_budowa_r2 (k3 :481, k3 :506, k4 :589, k7 :709), p6_unit_replace_l3_state (:385). Przywrócone bajt-w-bajt do bad21376af. Nie łagodzę. Wybór (zostawić czerwone do K2 albo jawny wyjątek z numerem tematu) należy do orkiestratora/człowieka.
2. NAPRAWIONE wcześniej (acd3780), potwierdzone grepem w tej rundzie.
3. NAPRAWIONE wcześniej (acd3780), potwierdzone diffem.
4. NAPRAWIONE wcześniej (acd3780), potwierdzone diffem.
5. NAPRAWIONE wcześniej (acd3780), potwierdzone odczytem p6_ekonomia_session.rs.
6. NIE NAPRAWIONE w tej rundzie (K2, K3). Brak rust-port/engine/tests/p6_ekonomia_vectors/ i gen-ekonomia.mjs (sprawdzone find/grep). Powód: zakres nie mieści się w jednej rundzie operatora (patrz niżej). Zebrane ustalenia do następnej rundy:
   - Wzorzec do skopiowania: tests/p6_produkcja_vectors/gen-nauka.mjs (esbuild z git archive pinu 07d2fbd72 do katalogu roboczego poza repo; import advanceCityEconomy z gra/src/game/turn-economy.ts:2353 i foundCityAt).
   - advanceCityEconomy zwraca perCity (CityEconomyTick, turn-economy.ts:1162); gen-nauka czyta z niego tylko pole nauka. Wektory K2 wymagają pól żywność/ludność/pieniądz/kolejka, których kształt trzeba odczytać z pinu przed napisaniem generatora.
   - Tura web nie jest pojedynczą funkcją: runWorldEndTurn (main.ts:38130) wywołuje advanceCityEconomy w main.ts:38356, po czym wiele innych kroków (wycinki, obleganie, produkcja per miasto w main.ts:39765 advanceProduction). N-turowy wektor K3 wymaga zdefiniowania, które kroki web wchodzą w zakres, i odtworzenia pętli sprzężenia zwrotnego (ludność i zapasy z tury poprzedniej).
   - Port: run_city_economy_phase (playable.rs:4159) bankuje skarbiec i surowce miast z run_session_economy_tick; wzrost ludności i głód (B2) oraz advance_production (C) nie są podłączone do advance_turn. Dlatego test K3 po N turach będzie czerwony, dopóki B2/C nie wejdą; test ma czekać na wektory, a nie na wynik portu.
7. NAPRAWIONE wcześniej (acd3780), potwierdzone grepem.
8. DO DECYZJI CZŁOWIEKA. Web: main.ts:38958 `(aiSkarbiecByOwner.get(oid) ?? 0) + aiEcon.pieniadz` (potwierdzone na pinie w rundzie 3). Port pomija właściciela bez wpisu (playable.rs:4158-4175, luka L12). Wpis 0 łamie pinowy test p6_kapitulacja (właściciel 101) i r3d_sejw_stan_3d (6 testów) według pomiaru Obrony r3. Konflikt z pinowym wektorem wymaga weryfikacji wektora względem web przez K2 (punkt 6) albo decyzji człowieka. Nie rozstrzygam tu samodzielnie.
9. NIE NAPRAWIONE w pełni (wymaga ~3 h cargo test engine plus client plus bramki-przed-push). Zmierzone w tej rundzie: fmt, generate.py --check, git diff --check, i18n-kod-en (0 trafień). Pełne bramki zostają do wykonania w rundzie z wektorami K2 (po zmianie kodu, na commicie kandydata).
10. DO DECYZJI CZŁOWIEKA. p6_produkcja_nauka (3 czerwone testy). Obrona r3 podaje pomiar na bad21376af w osobnym worktree: `cargo test --test suite_g08 p6_produkcja_nauka` -> 3 passed, 3 failed. To pomiar Obrony, nie mój; nie powtarzałem buildu bazy w tej rundzie. Jeśli potwierdzone, czerwień jest zastana, nie spowodowana tą turą: wymaga jawnego wyjątku w K5 z numerem tematu naprawczego albo naprawy.
11. NIE NAPRAWIONE w pełni. K1 (tabela web -> port z liniami i kolejnością faz) pozostaje częściowe: raport 16-obrona-r2.md ma punkty web z liniami i L1-L13, brak pełnej tabeli pól GameEconomyContext i tabeli kolejności faz dla C (advance_production). Pola GameEconomyContext i fazy web trzeba zebrać razem z punktem 6 (ta sama lista kroków tury).

KRYTERIA KOŃCA (stan po rundzie 4):
- K1: CZĘŚCIOWO (punkt 11).
- K2: NIESPEŁNIONE (punkt 6), brak generatora i wektorów.
- K3: NIESPEŁNIONE (punkt 6), brak testu N tur z wektorami; B2 i C nie podłączone.
- K4: SPEŁNIONE na 1 turze (saved_and_restored_session_takes_the_same_next_turn, suite_g05 387/0 wg FC r3); pełne K4 wymaga N tur wraz z K3.
- K5: NIESPEŁNIONE (punkty 1, 8, 10): czerwone testy bez decyzji o wyjątku.
- K6: SPEŁNIONE dla listy luk L1-L13 (turn_economy_loop.rs, playable.rs:4151 "gap L12"); spójność z K1 niepełna.

BLOKADY:
1. Punkt 1 i 10: czerwone testy K5 (g08 4 testy, g11 5 testy) bez decyzji człowieka o wyjątku.
2. Punkt 8: L12 (skarbiec AI bez wpisu) wymaga weryfikacji wektorem K2 albo decyzji człowieka.
3. Punkt 6 i 11: K2, K3 i K1 wymagają osobnej rundy (zakres, patrz punkt 6). Operator nie zmienił kodu w tej rundzie, bo nie chciał zostawiać w kodzie nieukończonego generatora bez zielonej bramki.
4. Trailer Co-Authored-By: zlecenie podaje Claude Sonnet 5.6, instrukcja systemowa sesji podaje Claude Haiku 5.5 (model wykonujący tę rundę). Użyto Haiku 5.5 zgodnie z atrybucją sesji; do rozstrzygnięcia przez orkiestratora (tak samo jak w rundzie 3).
5. Brak czasu na pełne bramki (engine ok. 3 h, client ok. 12 min, bramki-przed-push wymaga npm ci) w jednej rundzie operatora.

RUNDY: 4/10 (ta runda: Operator). Ostatni werdykt Final Control: FAIL (runda 3). Ta runda: FAIL (punkty 6 i 11 niewykonane, 9 niepełne; 1, 8, 10 do decyzji człowieka).
NASTĘPNY KROK: (a) decyzja orkiestratora/człowieka w sprawie punktów 1, 8, 10 (wyjątek K5 albo czerwień do K2); (b) runda 5: K2 jako osobny zakres (gen-ekonomia.mjs dla pól advanceCityEconomy.perCity, pojedyncza tura, potem N tur), z wektorami w tests/p6_ekonomia_vectors/ wg wzorca gen-nauka.mjs; (c) K1 razem z tą rundą; (d) pełne bramki z wynikiem każdej po zmianie kodu.
DEPLOY/PUSH: NIE WYKONANO
