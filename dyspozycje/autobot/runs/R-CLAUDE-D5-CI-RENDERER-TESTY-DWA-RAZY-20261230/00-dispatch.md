# 00-dispatch — R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230

TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-renderer-dwa, gałąź claude-wip/d5-renderer-dwa

## WYZWALACZ
Rejestr D5 poz. 93. rust-renderer.yml uruchamia testy CPU i testy z cechą gpu, oba z --all-targets; w przebiegu 51670077299 krok CPU trwał 240 s, a GPU 501 s.

## GOAL
Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.

## KRYTERIA
- S1: spis testów (nazwy) wykonywanych w kroku CPU i w kroku GPU, z cargo test -- --list; część wspólna i różnice; czasy z logów co najmniej 3 przebiegów CI (gh api, tylko odczyt).
- S2: usuń powtórkę tylko wtedy, gdy krok GPU uruchamia każdy test kroku CPU w tej samej konfiguracji, która może wykryć inne błędy; kompilacja bez cechy gpu musi być nadal sprawdzana (np. cargo check/clippy bez cech). Jeśli powtórka jest potrzebna, zostaw i uzasadnij pomiarem.
- S3: liczba różnych testów wykonywanych przed i po taka sama, pokazana z listy.
- S4: strażniki workflow (rust-testy-po-lint, rust-lint-coverage, cargo-locked-check), mapa bramek, node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN z --base e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd, git diff --check zielone.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, katalog runu. Bez zmian w kodzie Rust. Komentarze po angielsku.

## PLAN TESTÓW
S1, S3, S4. Cargo z CARGO_BUILD_JOBS=2, prywatny target w worktree; df przed budową, przy mniej niż 8 GB zgłoś.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Szybszy job bez dowodu równości list testów to utrata pokrycia.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU 2026-12-30, RUNDA 2 (decyzja techniczna działu)
Wybrany wariant A z 10-operator-r1.md: usunąć krok „Tests (CPU only)” w rust-renderer.yml; krok GPU ma biec, gdy instalacja Rust się udała (steps.rust.outcome), żeby testy nie znikały po padniętym apt. Allowlista ROZSZERZONA o tools/rust-testy-po-lint.test.mjs (i rust-testy-po-lint.mjs tylko gdy konieczne). Powód: krok GPU uruchamia każdy test kroku CPU (856/856), brak cfg(not(feature = "gpu")), kompilację bez cechy sprawdza clippy.
Dodatkowo do sprawdzenia: co robią testy GPU w kroku po nieudanej instalacji lavapipe (REQUIRE_GPU, SKIPPED): wynik ma być czerwony albo nazwany, nie cicho zielony; testy CPU mają się wtedy nadal wykonać. Guard ma czerwienić, gdy krok GPU zostanie usunięty albo dostanie inny zestaw bez --all-targets.
