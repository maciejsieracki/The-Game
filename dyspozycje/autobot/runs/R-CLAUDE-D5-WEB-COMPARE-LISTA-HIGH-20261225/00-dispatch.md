# 00-dispatch — R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225

TEMAT: R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 1dfff3ee389ebb6c19a46d1d3814baef1868e7d2
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-lista-high, gałąź claude-wip/d5-lista-high

## WYZWALACZ
Rejestr D5 poz. 76. Krok web_compare w jakości high bierze sceny z ręcznej listy (56 nazw, rust-renderer.yml, WEB_COMPARE_SCENES), a krok medium z `run.sh --list-scenes`. Scena dodana przez D1 bez wpisu na ręczną listę nie ma kontroli high i nikt się o tym nie dowie.

## GOAL
Każda scena web_compare jest w CI sprawdzana w jakości high albo ma jawny wyjątek z powodem; brak jednego i drugiego czerwieni CI z nazwą sceny.

## STAN (sprawdzony przez dział)
- Źródło listy scen: rust-port/renderer/tests/gpu_web_compare.rs (stała SCENES), czytane przez tools/web_compare/run.sh `--list-scenes`; na bazie obie listy mają 56 scen.
- Komentarz w workflow mówi, że lista jawna obejmuje sceny zmierzone w progach high.

## KRYTERIA
- W1: porównaj obie listy na bazie (różnice w obie strony) i opisz.
- W2: wybierz najprostsze rozwiązanie: (a) krok high też bierze `all`, a wyjątki są krótką listą z powodem w jednym pliku obok run.sh, albo (b) jawna lista zostaje, a strażnik porównuje ją ze źródłem. Uzasadnij jednym akapitem. W (a) zestaw scen high na bazie ma być dokładnie ten sam co dziś.
- W3: strażnik lub krok czerwieni się: gdy scena ze źródła nie ma high ani wyjątku; gdy lista lub wyjątek wymienia nieistniejącą scenę; gdy wyjątek nie ma powodu; gdy lista scen jest pusta (błąd odczytu nie może dać zieleni). Kontrola trwa sekundy i nie wymaga GPU, przeglądarki ani cargo.
- W4: strażnik działa też lokalnie (tools/bramki-przed-push.map.json) przy zmianie gpu_web_compare.rs, run.sh i workflow.
- W5: progi, preset, polecenie run.sh i wymóg MSAA bez zmian.
- W6: mutacje: scena dodana do SCENES bez wpisu; scena usunięta z listy high; wyjątek bez powodu: każda czerwieni.
- W7: actionlint, shellcheck zmienionych skryptów, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, tools/ (strażnik z testem), tools/bramki-przed-push.map.json i jego test, rust-port/renderer/tools/web_compare/run.sh i README.md tylko, gdy wybrane rozwiązanie tego wymaga, plik wyjątków obok run.sh, katalog runu. Bez zmian w tests/gpu_web_compare.rs i w kodzie renderera (D1 pracuje na nich równolegle). Komentarze po angielsku.

## PLAN TESTÓW
W1, W6, W7. Samego web_compare nie uruchamiaj; zestaw scen potwierdź odczytem `run.sh --list-scenes` i rozwinięciem zmiennych.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie pisz „zestaw scen bez zmian” bez wklejonego porównania dwóch posortowanych list.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
