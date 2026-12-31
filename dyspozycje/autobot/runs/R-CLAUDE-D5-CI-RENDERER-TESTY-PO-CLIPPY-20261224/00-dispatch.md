# 00-dispatch — R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224

TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: b4bb94000836e27dfbe3c399d94e2ef7c046a61a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-testy-po-clippy, gałąź claude-wip/d5-testy-po-clippy

## WYZWALACZ
Rejestr D5 poz. 75. W rust-renderer.yml czerwony krok Clippy zatrzymuje testy. W przebiegach 51656129859 i 51655128343 job linux skończył się po ok. 1 min bez testów, więc kilka działów nie znało ich wyniku.

## GOAL
Wynik testów CPU i GPU renderera jest widoczny w każdym przebiegu, także gdy fmt lub Clippy są czerwone, a job nadal kończy się czerwono.

## KRYTERIA
- C1: w jobie `linux` kroki testów (CPU, instalacja lavapipe, GPU) biegną po czerwonym fmt/Clippy, wzorem rust-engine.yml (`if: success() || failure()`). Nie biegną po nieudanym checkout lub instalacji Rust, bo dałyby mylący drugi błąd (warunek na wynik kroku, `steps.<id>.outcome`). Anulowany przebieg nadal się zatrzymuje (bez `always()`).
- C2: czerwony krok czerwieni job (bez continue-on-error).
- C3: ten sam przegląd dla pozostałych workflow Rust (rust-engine, rust-lint, tauri-gpu3d, msrv, bridge-contract): lista miejsc, gdzie wcześniejszy, niezależny krok ukrywa wynik późniejszego. Zmień tam, gdzie to ta sama klasa i ten sam prosty warunek; resztę opisz.
- C4: czas: sprawdź, że pełny przebieg z czerwonym Clippy mieści się w timeout-minutes; podaj liczby z prawdziwych przebiegów (gh api, tylko odczyt).
- C5: strażnik w tools/ (test): krok testów po kroku fmt/Clippy w tym samym jobie musi mieć taki warunek; mutacja (usunięcie `if`) czerwieni. Wybierz najprostszy sposób, bez nowych zależności, najlepiej w istniejącym narzędziu. Wyjątki jawne, z powodem.
- C6: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, kontrola KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/{rust-renderer,rust-engine,rust-lint,tauri-gpu3d,msrv,bridge-contract}.yml, jeden plik strażnika w tools/ z testem, tools/bramki-przed-push.map.json i jego test, katalog runu. Równolegle poz. 72 może zmieniać rust-lint.yml i tools/rust-lint-coverage.mjs: tych dwóch plików dotykaj tylko, gdy C3 tego wymaga, i jak najmniejszą zmianą. Komentarze i nazwy testów po angielsku.

## PLAN TESTÓW
C5, C6. Cargo niepotrzebne. Zachowania warunków GitHub Actions nie da się uruchomić lokalnie: opieraj się na dokumentacji i na działającym wzorze z rust-engine.yml, potwierdzi je CI działu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie pisz „testy biegną po czerwonym Clippy” jako faktu zmierzonego; to wniosek z warunku, dopóki nie ma przebiegu CI.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
