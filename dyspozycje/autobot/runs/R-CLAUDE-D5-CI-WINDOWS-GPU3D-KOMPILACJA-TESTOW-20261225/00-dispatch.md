# 00-dispatch — R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225

TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: f5337bf88d3c351f3cd22cc577733320babde293
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-windows-testy, gałąź claude-wip/d5-windows-testy

## WYZWALACZ
Rejestr D5 poz. 85. tauri-windows-check.yml sprawdza na Windows tylko kod główny (`cargo check --locked`, raz domyślnie, raz z `--features gpu3d`). Kod testów gpu3d nie jest tam kompilowany, a niezgodność gpu3d z Windows już raz wykryto późno (poz. 14 i 32).

## GOAL
Test src-tauri, który nie kompiluje się na Windows, czerwieni kontrolę Windows przed scaleniem. Testów się tam nie uruchamia.

## KRYTERIA
- E1: pomiar PRZED z logów CI (tylko odczyt, gh api): czas obu kroków check w co najmniej 3 zielonych przebiegach (np. 51736651034, 51730479993, 51729646498).
- E2: kontrola Windows kompiluje także testy (`--all-targets`) dla cech domyślnych i dla gpu3d. Uzasadnij, czy krok kodu głównego zostaje osobno, czy zastępuje go `--all-targets`: dev-dependencies mogą włączyć cechę, której kod główny sam nie ma, i ukryć jego błąd. Nie wolno stracić tego, co dziś wykrywa krok bez testów.
- E3: spróbuj sprawdzić zgodność przed CI: `cargo +1.100.1 check --target x86_64-pc-windows-gnu` (albo msvc) `--all-targets` na Linuksie, oba zestawy cech. Jeśli potrzebny program lub target jest niedostępny, zapisz dokładny błąd i NIE pisz, że Windows jest zielony: rozstrzyga dopiero CI po wypchnięciu przez dział.
- E4: błędy znalezione w kodzie testów pod Windows wypisz (plik:linia, treść). Naprawiaj tylko drobne, bez zmiany sensu testu; większe oddaj w raporcie. Testów nie wyłączaj, by przejść kontrolę.
- E5: paths workflow (push i pull_request) obejmują wszystko, co kod testów wczytuje przy kompilacji (src-tauri/tests, include_str!/include_bytes!/#[path] poza obecnymi ścieżkami, dev-dependencies po ścieżce). Podaj spis odczytów i jak powstał.
- E6: przewidywany dodatkowy czas joba podany jako szacunek; faktyczny poda dział z CI. timeout-minutes bez zmian, chyba że pomiar tego wymaga.
- E7: mapa bramek i strażniki (rust-lint-coverage, cargo-locked-check, msrv-spojnosc, test K2) zgodne ze zmianą. Mutacja: usunięcie `--all-targets` z workflow czerwieni istniejący albo nowy, mały strażnik.
- E8: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, KOD-EN z `--base f5337bf88d3c351f3cd22cc577733320babde293`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/tauri-windows-check.yml, tools/bramki-przed-push.map.json i jego test, istniejący strażnik w tools/ i jego test (albo jeden nowy), drobne poprawki wyłącznie w kodzie testów src-tauri (E4), katalog runu. Bez zmian w kodzie głównym, Cargo.toml i Cargo.lock. Nowe komentarze po angielsku.

## PLAN TESTÓW
E3, E7, E8. Ciężkie cargo z CARGO_BUILD_JOBS=2.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony check na Linuksie nie dowodzi niczego o Windows. Każde zdanie o Windows oznacz: zmierzone w CI (numer przebiegu), sprawdzone przez --target, albo niesprawdzone.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
