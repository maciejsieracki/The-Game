# 00-dispatch — R-CLAUDE-D5-BRAMKI-WYBOR-HARNESY-K-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-WYBOR-HARNESY-K-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: a98de1940d9cc4f13dc47efc4ef152aade24fb04
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bwhk, gałąź claude-wip/d5-bwhk

GOAL: Poz. 236 (orkiestrator): zmiana .github/workflows/frontend-v2.yml wybiera lokalnie bramki frontend-v2-harnesy-k, -kb i -kc.
KRYTERIA:
K1. --plan przed zmianą na zmianie samego frontend-v2.yml (bramki niewybrane); po zmianie wybrane trzy (kc tylko jeśli istnieje na tej bazie; jeśli nie — dodać k i kb, a dla kc test, który wymusi regułę po jej pojawieniu się, i powiedzieć to w raporcie).
K2. Test czerwienieje po usunięciu reguły; inne wybory bramek bez zmian (porównanie --plan na kilku zakresach).
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
