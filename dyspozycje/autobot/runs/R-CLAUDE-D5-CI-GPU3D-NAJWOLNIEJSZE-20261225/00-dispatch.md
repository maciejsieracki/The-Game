# 00-dispatch — R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225

TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 9acda14d3296bcd02a0133d9fa110ae2d27d10da
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-gpu3d-wolne, gałąź claude-wip/d5-gpu3d-wolne

## WYZWALACZ
Rejestr D5 poz. 74. Testy gpu3d w CI zbliżały się do limitu czasu, bo pojedyncze testy trwają nawet ok. 157 s (przebieg 51666097318), a nikt nie widzi, który test urósł. Poz. 73 (w bazie) skróciła całość, ale nie pokazuje winowajców.

## GOAL
Strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekroczy próg, zanim job zbliży się do limitu.

## STAN (sprawdzony przez dział)
- tauri-gpu3d.yml: jeden krok `cargo test … -- --test-threads=1 2>&1 | tee gpu3d-tests.log`, potem strażnik czytający log. Stabilny libtest nie podaje czasu pojedynczego testu; testy biegną po kolei, więc czas da się policzyć z chwil pojawienia się linii.
- Między nazwą a „ok” mogą wejść linie stderr (nazwa adaptera); strażnik już to uwzględnia.

## KRYTERIA
- N1: czas każdego testu mierzony bez zmiany testów, zestawu i surowości (REQUIRE_GPU, seryjnie, ten sam kod wyjścia, `pipefail`). Mały skrypt Node w potoku znakuje linie czasem albo zapisuje je osobno; log dla strażnika pozostaje czytelny dla obecnych wyrażeń. Awaria skryptu pomiaru nie może ukryć wyniku testów ani zamienić czerwonego w zielone.
- N2: w podsumowaniu joba: 10 najwolniejszych (nazwa, sekundy, udział), suma czasu testów, czas kompilacji, czas do limitu; jedno `::warning::` na test ponad próg i jedno, gdy zapas joba spada poniżej 10 min.
- N3: próg na test z danych: czasy z co najmniej 3 zielonych przebiegów CI (logi przez gh api; znaczniki czasu w logu GitHuba) przeliczone na konfigurację poz. 73, z opisem, co jest zmierzone, a co przewidywane. Dziś najwyżej kilka testów ponad progiem, inaczej ostrzeżenie zostanie zignorowane.
- N4: test przerwany, zawieszony lub zakończony czerwono jest w tabeli oznaczony; przekroczenie czasu joba nie gubi już zmierzonych wyników, jeśli da się to zrobić prosto (opisz).
- N5: lista testów ponad progiem dla D2 w raporcie: nazwa, plik:linia, czas, co test robi najdłużej (odczyt kodu), bez zmian w kodzie D2.
- N6: testy skryptu na próbkach prawdziwego logu: zwykły, z linią adaptera między nazwą a ok, FAILED, ignored, urwany log, brak testów. Mutacja licząca czas od złej linii czerwieni.
- N7: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, cargo-locked-check, mapa bramek, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/tauri-gpu3d.yml, tools/ (skrypt z testem i próbkami), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w src-tauri/ i rust-port/. Teksty i komentarze po angielsku.

## PLAN TESTÓW
N3 (odczyt), N6, N7. Prawdziwy przebieg testów gpu3d lokalnie nie jest wymagany; jeśli go robisz, sprawdź df i użyj jednego katalogu kompilacji.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Pokaż, że suma czasów testów zgadza się z „finished in …s” z tego samego logu (różnica opisana). Bez tego czasy są domysłem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU, RUNDA 2 (2026-12-25): czerwone CI po Final Control r1
Przebieg 51734268321 (74c46bb18), job 159930149394: krok „Job clock start” pada w 0 s: „An error occurred trying to start process '/usr/bin/bash' with working directory '…/src-tauri'. No such file or directory”. Krok jest przed checkoutem, a job ma `defaults.run.working-directory: src-tauri`, którego wtedy jeszcze nie ma. Testy w ogóle nie ruszyły.
- P1: krok zegara działa przed checkoutem (jawny istniejący katalog, np. `working-directory: ${{ github.workspace }}`) albo zegar startuje inaczej, z opisem pominiętego czasu.
- P2: krok podsumowania (`always()`) działa także, gdy checkout, Node lub instalacja padły: brak katalogu, skryptu lub pliku czasów daje jedno zdanie, a nie drugi mylący błąd. continue-on-error zostaje.
- P3: przejrzyj wszystkie workflow pod kątem kroków `run` przed checkoutem przy domyślnym working-directory, który powstaje dopiero po checkoucie, i dodaj prostą kontrolę tej klasy w istniejącym strażniku tools/ z testem (actionlint tego nie wykrywa). Mutacja: przywrócenie obecnego błędu czerwieni.
- P4: uruchom lokalnie treść kroków zegara i podsumowania w katalogu bez src-tauri i z nim; wynik w raporcie.
Allowlista rozszerzona o plik strażnika w tools/ i jego test. Reszta wyniku rundy 1 bez zmian.
