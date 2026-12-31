# 00-dispatch — R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231

TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: b122257893
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-webzg, gałąź claude-wip/d5-webzg

## GOAL
Poz. 161: tylko raport — zgłoszenia vite/esbuild (i inne z npm audit) w gra/: warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/. Próby zmian tylko na kopii gra/package*.json w scratchpad.

## KRYTERIA
K1: npm audit --package-lock-only dla gra/ na SHA bazy; każde zgłoszenie: pakiet, wersja, czy dotyczy serwera dev czy wydawanej gry, poprawka. K2: warianty A/B/C z kosztem; rekomendacja. K3: git diff gra/ pusty.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
