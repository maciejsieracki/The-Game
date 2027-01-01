# 00-dispatch — R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231

TEMAT: R-CLAUDE-D5-KOD-EN-ZAKRES-PUSHU-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 3c146c6902
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kenz, gałąź claude-wip/d5-kenz

## GOAL
Poz. 194 (decyzja orkiestratora po D5-186): bramka języka (KOD-EN, code-language.yml) na pushu wip ma sprawdzać cały zakres pushu before..after, łącznie z liniami wniesionymi przez scalenia z rust-port-wip/claude-* (które same nie uruchamiają już CI). Bez przywracania CI na claude-*.

## KRYTERIA
K1: najpierw zmierz, co skrypt tools/i18n/check-new-code-en.mjs faktycznie liczy dla merge commitów (PRZED: pokaż na prawdziwym przypadku, czy linia z polską literą wniesiona scaleniem przechodzi). Jeśli luki nie ma, udowodnij testem i nie zmieniaj zachowania.
K2: test z prawdziwym repo tymczasowym: scalenie gałęzi z nową polską linią czerwieni push na wip; także bezpośredni commit; linie przeniesione z bazy nie są liczone.
K3: ręczny workflow_dispatch nie daje fałszywej zieleni; actionlint, tools/**/*.test.mjs zielone; uruchom bramkę na ostatnim prawdziwym zakresie pushu wip i podaj wynik.

## ALLOWLISTA
tools/**, .github/workflows/code-language.yml, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
