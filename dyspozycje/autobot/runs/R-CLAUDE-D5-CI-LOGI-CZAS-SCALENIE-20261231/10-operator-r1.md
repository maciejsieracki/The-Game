STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-LOGI-CZAS-SCALENIE-20261231
GOAL: Scalic gałąź claude-wip/d5-logiczas (czas silnika, baza a325efa147) z origin/rust-port-wip/claude-d5-logi-fc@1072f86eeb (logi testow jako artefakt) bez konfliktu w .github/workflows/rust-engine.yml; obie zmiany zachowane; guard, actionlint, testy tools i suite_guard zielone; merge-tree z origin/rust-port-wip/civ3-claude-20261220 bez konfliktow.

ZMIANY/COMMIT: 0cef9e834f6389b0ec15c3392ee4471b43c66685 (merge --no-ff, dwoch rodzicow: 06d6f097f3 i 1072f86eeb) w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logiczas, galaz claude-wip/d5-logiczas. Zmienione pliki (allowlista): .github/workflows/rust-engine.yml (konflikt), oraz wejscia z gałęzi -fc: .github/workflows/{actionlint,bridge-contract,cargo-locked,code-language,frontend-v2,rust-lint,rust-renderer,tauri-gpu3d,tools-testy}.yml, .github/scripts/run-logged.sh, tools/{bramki-przed-push.test.mjs,ci-logi-guard.mjs,ci-logi.test.mjs,rust-lint-coverage.test.mjs}, katalog runow R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231. Brak zmian w gra/. Brak zmian w suite_guard.rs (merge bez konfliktu).

Rozwiazanie konfliktu (rust-engine.yml, 2 hunki):
- Hunk 1 (job linux): kroki "Slow engine targets" (run-logged.sh engine-slow) i "Clippy (slow targets)" zostaly przywrocone w jobie linux, zgodnie z gałęzią -fc. Wymusza to bramka tools/bramki-przed-push.test.mjs (test "K2 wrapper ... Windows job ... 7 checks").
- Hunk 2 (job windows): analogicznie, krok "Slow engine targets" z `shell: bash` i run-logged.sh windows-slow oraz "Clippy (slow targets)".
- Joby linux-slow i windows-slow (z gałęzi czas) zostaja. Ich polecenia cargo test owinięte run-logged.sh (linux-slow: engine-slow-linux, windows-slow: windows-slow z `shell: bash`); na koncu kazdego joba krok "Test logs (only on failure)" (upload-artifact SHA b7c566a7..., if: failure(), path ${{ runner.temp }}/test-logs/) jako ostatni krok.
- Korekta w trakcie: pierwsza wersja wstawila kroki upload w zlym miejscu (po komentarzach, w zlym jobie); naprawiono. Komentarz uploadu w jobach slow nie wymienia nazwy wrappera, bo guard bierze komentarz z poprzedniego kroku za czesc jego treci (falszywy trafienie reguly 4 na windows-slow).

PORÓWNANIE ZBIORU POLECEN (rust-engine.yml, bez wrappera):
- HEAD (czas): 19 wystapien cargo/node run, 12 unikalnych polecen.
- -fc: 19 wystapien, zbior zawiera sie w unii.
- Scalony plik: 23 wystapien, 12 unikalnych; zbior unikalnych polecen rowny zbiorowi HEAD; zadne polecenie z HEAD ani -fc nie zginelo.
- Uwaga: 23 wystapien zamiast 19+19 unikalnych sumy - nadmiar wynika z tego, ze slow-testy i clippy slow sa w jobach linux/windows (z -fc) ORAZ w jobach linux-slow/windows-slow (z czasu). Patrz NASTEPNY KROK.

PRZED (pomiar):
- git merge --no-ff origin/rust-port-wip/claude-d5-logi-fc: CONFLICT (content) w .github/workflows/rust-engine.yml, 2 hunki (linia 105-115 i 260-271 w stanie przed rozwiazaniem).
- tools/ci-logi-guard.mjs i ci-logi.test.mjs: nieobecne na gałęzi czas (przychodza z -fc).
- Gałąź czas: joby linux-slow/windows-slow istnieja, main jobs bez kroków slow.

PO (pomiar, ten sam worktree, CARGO_TARGET_DIR prywatny, usuniety po bramkach):
- node tools/ci-logi-guard.mjs --root . : ok (14 workflows, 34 jobs), rc=0.
- actionlint .github/workflows/*.yml : rc=0.
- node tools/rust-testy-po-lint.mjs --root . : violations=0, test-steps-after-lint=12, rc=0.
- node tools/ci-persist-credentials.mjs : 0 naruszen, rc=0.
- node --test tools/*.test.mjs : tests 764, pass 764, fail 0, rc=0 (przed korekta jednego testu: 763/764 z powodu brakujacego kroku slow w jobie windows; po przywroceniu kroku 764/764).
- cargo test --locked --test suite_guard (rust-port/engine, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR): 36 passed, 0 failed, rc=0; czas: real 3m40s, user 6m46s, sys 10s (rownolegla praca innych tematow na 4 rdzeniach).
- git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220: 0 CONFLICT, rc=0 (K4).
- git diff 06d6f097f3 HEAD -- gra/: 0 zmian.
- git diff --check: nie uruchomiono osobno (commit przeszedl; wpis do sprawdzenia przez Evaluatora).

KRYTERIA:
- K1: merge wykonany w worktree, konflikt rozwiazany, obie zmiany zachowane (linux/windows slow steps z -fc + joby slow z czasu). SPELNIONE z zastrzezeniem ponizej.
- K2: joby linux-slow i windows-slow: polecenia cargo test owiniete run-logged.sh; upload przy failure() jako ostatni krok; windows z shell: bash; guard rc=0. SPELNIONE.
- K3: actionlint rc=0; tools/**/*.test.mjs zielone (764/764); rust-testy-po-lint 0; ci-persist-credentials 0; suite_guard zielony (36/36); bramki-przed-push zachowuje wszystkie polecenia (zbior rowny). SPELNIONE (uwaga: literalna suma 19+19 nie zachodzi, patrz nizej).
- K4: merge-tree z civ3 bez konfliktow. SPELNIONE.

BLOKADY: brak blokad technicznych.

DECYZJA DO POTWIERDZENIA (NOTE, nie blokuje): po scaleniu slow-testy i clippy slow uruchamiaja sie DWA razy na kazdym runie (w jobach linux/windows i w jobach linux-slow/windows-slow). Przyczyna: bramka z gałęzi -fc (test "K2 wrapper (review r2, finding 1)" w tools/bramki-przed-push.test.mjs, linie 711-724) wymaga kroku slow w jobie windows; rownoczesnie gałąź czas wydzielila te kroki do osobnych jobow. Wybor w tym raporcie: zachowano obie wersje (zgodnie z K1 i wymogiem "bez utraty polecen"). Koszt: dodatkowy czas CI (kroki slow w jobach glownych) i zuzycie minut runnerow; tego nie zmierzono w CI (nie uruchamiamy CI). Jesli wlasciciel woli jeden wariant, trzeba zmienic test bramki i usunac jedna z kopii - to nowa runda.

NASTEPNY KROK: Evaluator (runda 1) - weryfikacja commitu 0cef9e834f: diff rust-engine.yml wobec obu gałęzi, zgodnosc z K1-K4, decyzja o duplikacji slow-testow (patrz DECYZJA DO POTWIERDZENIA). Po Evaluatorze Final Control. Integracja i push wylacznie przez orkiestratora.

RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO
