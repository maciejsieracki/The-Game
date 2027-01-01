# 00-dispatch — R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101

TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 80a3cf45232d423586c88a18f94c926ab0527306
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ciczp, gałąź claude-wip/d5-ciczp

GOAL: Poz. 211: czasy jobów CI z ostatnich 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt), trzy najwolniejsze joby i propozycja skrócenia. Tylko raport, bez zmian kodu.
KRYTERIA:
K1. Tabela: workflow/job, przebiegi (ID, SHA), czasy min/mediana/max; przebiegi anulowane oznaczone osobno. Dane z API, nie z pamięci; bez rerunów i anulowań.
K2. Trzy najwolniejsze joby: rozbicie na kroki i konkretna propozycja skrócenia z szacunkiem (oznaczonym jako szacunek) bez wyłączania testów; odnieść się do poz. 200 (claude-d5-njob-fc: repin równolegle, CARGO_BUILD_JOBS 4 w windows).
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: tylko katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
