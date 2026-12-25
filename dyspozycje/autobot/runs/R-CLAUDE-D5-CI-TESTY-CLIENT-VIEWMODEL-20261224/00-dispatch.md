# 00-dispatch — R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224

TEMAT: R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 6f4bf519330a9f3fe07e4076e64599af1be0d3c2
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-client-vm, gałąź claude-wip/d5-testy-client-vm

## WYZWALACZ
Rejestr D5 poz. 72. Żaden workflow nie robi `cargo test` dla rust-port/client (83 testy) ani rust-port/view-model (160 testów). rust-lint.yml daje im tylko fmt i clippy, msrv.yml tylko cargo check.

## GOAL
Każdy push zmieniający client, view-model albo ich zależności uruchamia w CI wszystkie testy obu crate'ów, a czerwony test czerwieni CI.

## KRYTERIA
- V1: najpierw pomiar na bazie: `cargo +1.100.1 test --locked --all-targets` w obu crate'ach; liczba testów, czas real i user, lista czerwonych z przyczyną (plik:linia). Sprawdź, czy są testy pomijane bez adaptera GPU albo zależne od pinu weba lub pełnej historii Git.
- V2: kroki CI uruchamiające wszystkie testy obu crate'ów; miejsce wybierz tak, by nie kompilować drugi raz bez potrzeby (istniejące joby view-model i client w rust-lint.yml albo osobny job), uzasadnij pomiarem. `--locked`, wersja Rust jak w innych krokach, `timeout-minutes` z zapasem wobec pomiaru. Żaden test nie może być cicho pominięty.
- V3: `paths` obejmują wszystko, co te testy czytają i kompilują (engine z danymi, renderer z zasobami, i18n, locales, view-model, client), w push i pull_request tak samo.
- V4: czerwonych testów nie naprawiaj w kodzie innych działów, nie osłabiaj i nie dodawaj #[ignore]. Czerwony na bazie opisz (plik:linia, przyczyna, właściciel wg rejestru) i zakończ DECISION_REQUIRED tylko wtedy, gdy uniemożliwia włączenie kroku.
- V5: tools/bramki-przed-push.map.json: lokalne bramki testów obu crate'ów (szybka tylko, gdy pomiar na to pozwala), wpis dla kroków workflow (test K2).
- V6: strażnik: test w tools/ czerwieni się, gdy śledzony crate w rust-port/ lub src-tauri mający testy nie jest testowany w żadnym workflow; najprościej rozszerzyć tools/rust-lint-coverage.mjs. Wyjątki jawne, z powodem.
- V7: mutacje: zepsuty test w client i w view-model czerwieni polecenie z CI; usunięcie kroku czerwieni strażnik.
- V8: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, `node tools/cargo-locked-check.mjs`, `node tools/msrv-spojnosc.mjs`, kontrola KOD-EN, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/rust-lint.yml albo jeden nowy plik workflow, tools/rust-lint-coverage.mjs i jego test (lub nowy strażnik z testem), tools/bramki-przed-push.map.json i jego test, katalog runu. Komentarze i nazwy testów po angielsku.

## PLAN TESTÓW
V1, V7, V8. Cargo uruchamiaj w tle, gdy trwa ponad 2 minuty.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Liczba testów wykonanych w kroku CI ma być porównana z liczbą `#[test]` w kodzie; różnicę wyjaśnij, nie zaokrąglaj.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
