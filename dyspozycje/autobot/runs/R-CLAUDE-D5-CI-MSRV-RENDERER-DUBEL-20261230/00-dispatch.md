# 00-dispatch — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: fc3ddfba4dd83f80b905dd54288fa37c1da10cbc
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv-dubel, gałąź claude-wip/d5-msrv-dubel

## WYZWALACZ
Rejestr D5 poz. 86. msrv.yml powtarza na Rust 1.88 testy, w tym GPU; krok rust-renderer.yml (ok. 700 s według rejestru) powtarza zestaw joba linux (ok. 501 s) w tym samym przebiegu 51670077299.

## GOAL
Wiadomo, z pomiarem, co daje ta powtórka, i jest gotowy wariant skrócony do decyzji. Zakres CI nie zmienia się w tym temacie.

## KRYTERIA
- T1: ustal, który krok to jest (msrv.yml czy rust-renderer.yml; rejestr może mieć stary numer linii), i co dokładnie uruchamia; czasy z co najmniej 3 przebiegów CI (gh api, tylko odczyt).
- T2: co powtórka może wykryć, czego nie wykrywa check --all-targets na 1.88 ani testy na 1.100.1; historia: czy kiedykolwiek była czerwona z tego powodu (gh api).
- T3: 2-3 warianty z przewidywanym czasem i utratą pokrycia, rekomendacja, i gotowy diff wariantu w katalogu runu (niezastosowany).
- T4: żadnych zmian w .github, tools i kodzie. git diff --check zielone.

## ALLOWLISTA
Tylko katalog runu.

## PLAN TESTÓW
Odczyt CI i repo; cargo niepotrzebne (jeśli mierzysz lokalnie, CARGO_BUILD_JOBS=2 i sprawdź df).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Liczby z rejestru to nie pomiar; podaj numery przebiegów i linie logów.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
