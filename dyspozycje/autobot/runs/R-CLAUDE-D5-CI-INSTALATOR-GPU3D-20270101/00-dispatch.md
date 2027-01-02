# 00-dispatch — R-CLAUDE-D5-CI-INSTALATOR-GPU3D-20270101

TEMAT: R-CLAUDE-D5-CI-INSTALATOR-GPU3D-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-02
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: bc89fe4427
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-inst, gałąź claude-wip/d5-inst

## GOAL
Poz. 123: instalator Windows powstaje bez cechy gpu3d (src-tauri/Cargo.toml default = []), więc nie ma okna 3D, choć 3D ma być domyślne (D2 poz. 7). Najpierw sprawdzić, czy temat „3D domyślne” już to zmienił.

## KRYTERIA
K1: ustalić stan na świeżym wip: Cargo.toml, tauri.conf*, tauri-windows.yml i status D2 poz. 7 (plik:linia).
K2: jeśli instalator nadal bez gpu3d i 3D domyślne jest już zdecydowane i wdrożone w kodzie: dodać cechę w kroku budowania instalatora (tylko workflow), zmierzyć lokalnie to, co się da (cargo check z cechą), i opisać, czego nie da się sprawdzić bez Windows. Jeśli decyzja lub wdrożenie jeszcze nie ma: tylko raport z gotową zmianą jako diff w katalogu runu, bez zmian w workflow.
K3: actionlint 0; tools/*.test.mjs i tools/i18n/*.test.mjs zielone; git diff --check czysty; bramka języka 0. Nie uruchamiać natywnej aplikacji. Nie rozszerzać wyzwalaczy (poz. 122 czeka na decyzję o koszcie).

## ALLOWLISTA
.github/workflows/tauri-windows.yml, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
