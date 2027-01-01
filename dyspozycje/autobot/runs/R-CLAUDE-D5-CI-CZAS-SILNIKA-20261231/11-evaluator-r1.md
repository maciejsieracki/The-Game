STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZAS-SILNIKA-20261231
GOAL: Poz. 164: czas joba Rust engine. Rozbicie na kroki (gh api, tylko odczyt) i podział na równoległe części bez pomijania testów. Ocena commitu 60d3145b19aba3bd96bbe99384cb2274345198ea (claude-wip/d5-czas), baza 61d616a9fb.
ZMIANY/COMMIT: Zakres diffu 61d616a9fb..60d3145b19 = 5 plików, wszystkie w allowliście (.github/workflows/rust-engine.yml; rust-port/engine/tests/suite_guard.rs; tools/ci-persist-credentials.mjs; katalog runu). Brak zmian w gra/, tests/suites/*, Cargo.toml. Poza diffem commitu: tylko raport 11-evaluator-r1.md w worktree wt-czas (niezacommitowany). Worktree tematu czysty przed zapisem raportu. Mój worktree ewaluacji (eval-CI-CZAS-SILNIKA-20261231-r1) usunięty wraz z .target.

TESTY (własny świeży worktree na 60d3145b19, wykonane przeze mnie):
- actionlint .github/workflows/rust-engine.yml: rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=34, test-steps-after-lint=10, violations=0.
- node tools/ci-persist-credentials.mjs: 0 violation(s).
- node --test tools/*.test.mjs: tests 746, pass 746, fail 0.
- cargo test --locked --test suite_guard (CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty): 36 passed, 0 failed.
- git diff --check 61d616a9fb 60d3145b19: rc 0.
- Multiset poleceń cargo w workflow (grep "cargo test|clippy|bench"): PRZED i PO identyczne (9 unikalnych form, każda ta sama liczność). Zbiór celów bez zmian; cele slow (suite_slow, p6_d4_relief_seeds) mają test i clippy na linux i windows, w jobach *-slow.

WERYFIKACJA K1 (gh run view, tylko odczyt; run 53025429063 = przebieg A, run 53003866027 = przebieg B):
- Wszystkie wartości tabeli K1 zgadzają się z timestampami kroków, zaokrąglone do 0,1 min. Przykłady: Linux A All engine targets 19:50:58->20:27:13 = 36,2; Slow 20:27:13->20:41:19 = 14,1; razem 19:45:50->20:45:28 = 59,6. Windows A Slow 20:38:44->20:56:25 = 17,7; razem 19:41:59->21:03:01 = 81,0. Przebieg B: Windows All targets 43,9, Slow 15,7, razem 73,1; Linux razem 57,1, Slow 14,1.
- Udział slow: 14,1/59,6 = 24% (Linux), 17,7/81,0 = 22% (Windows). Zgodne z raportem.
- Uwaga metodologiczna: w tabeli K1 brak jednostki CPU (user). Raport to przyznaje (gh nie podaje). Akceptowalne.

WERYFIKACJA K2 (przegląd diffu, cały plik):
- rust-engine.yml: kroki Slow engine targets i Clippy (slow targets) usunięte z jobów linux/windows i przeniesione do jobów linux-slow/windows-slow (linia ~242 i ~293). Polecenia identyczne z bazą. Kroki wstępne (disk, checkout, pin, rust, autocrlf i readback na Windows) skopiowane z jobów macierzystych. timeout-minutes 90 w nowych jobach.
- Brak `needs:` w całym pliku: joby równoległe, zgodnie z opisem.
- suite_guard.rs: SLOW_JOBS i wszystkie fixtury przepięte; liczba testów 36 bez zmian; testy przechodzą.
- ci-persist-credentials.mjs: dwa wpisy TOKEN_EXCEPTIONS z tym samym powodem co joby macierzyste (pin fetch). Przechodzi.

WERYFIKACJA K3: punkty wykonane powyżej (actionlint, tools/*.test.mjs, rust-testy-po-lint, suite_guard, git diff --check). Koszt minut opisany w raporcie operatora (netto ok. +35-50 min równoważnych Linux na przebieg); szacunek, zgodnie z kryterium.

BLOKADY: brak twardych blokad w zakresie tego etapu. Niepotwierdzone (wymagają pushu, którego ewaluator nie wykonuje):
- czas buildu nowych jobów (linux-slow 25-30 min, windows-slow 30-35 min) jest szacunkiem; raport to oznacza poprawnie (komentarz G8 w workflow).
- lista wymaganych checków (branch protection / rulesets) nie została sprawdzona: gh api w tej sesji nie ma dostępu do ustawień repo.

USTALENIA (findings, do poprawy przed READY_FOR_DEPLOY):
1. Bramka: wymagane checki. Test slow przeniesiony do nowych jobów linux-slow (.github/workflows/rust-engine.yml:242) i windows-slow (:293). Jeśli wymagane statusy (branch protection / ruleset) wskazują tylko nazwy jobów "Public parity, tests, clippy and benchmarks" i "Native Windows parity, tests, clippy and benchmarks", to czerwony suite_slow lub p6_d4_relief_seeds przestaje blokować merge. Oczekiwana poprawka: orkiestrator/właściciel sprawdza listę wymaganych checków; dopisuje nowe joby albo zapisuje to jako blokadę przed READY_FOR_DEPLOY. Raport operatora tego nie rozważa. Nie zmieniać allowlisty tylko z tego powodu bez decyzji.
2. Niezgodność raportu z kodem: 10-operator-r1.md, sekcja K2, pisze „Warunki bez zmian”, a warunek Clippy (slow targets) został zmieniony z `success() || failure()` na `(success() || failure()) && steps.rust.outcome == 'success'` (rust-engine.yml:286 i :342). Oczekiwana poprawka: poprawić zdanie w raporcie operatora (zmiana funkcjonalnie prawie neutralna, bo bez toolchaina clippy i tak nie przejdzie), albo cofnąć zmianę warunku, jeśli dispatch ma być dosłownie zachowany.

NASTĘPNY KROK: Final Control (wersja raportu operatora poprawiona w punkcie 2; punkt 1 do rozstrzygnięcia przez właściciela lub orkiestratora przed READY_FOR_DEPLOY). Bez push, merge, PR i deployu do czasu osobnej autoryzacji.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO
