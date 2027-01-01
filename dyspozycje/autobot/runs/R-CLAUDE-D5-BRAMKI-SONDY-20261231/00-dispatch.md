# 00-dispatch — R-CLAUDE-D5-BRAMKI-SONDY-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-SONDY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 26d5e6ef31
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-sond, gałąź claude-wip/d5-sond

## GOAL
Poz. 187: lokalna bramka frontend-v2-harnesy-kb nie odtwarza sond NODE_OPTIONS (READ_PROBE, WEB_PINS_PROBE) ustawianych w kroku CI „K-series harnesses B”, więc zielony bieg lokalny nie dowodzi zachowania pod sondami.

## KRYTERIA
K1: bramka lokalna uruchamia harnessy pod tymi samymi sondami co CI i sprawdza ich wynik (strażniki reads i web pins) albo uzasadnij plik:linia, czemu się nie da.
K2: mutacja (harness czyta plik spoza paths albo pin spoza listy) czerwieni lokalnie; PRZED zielona.
K3: tools/**/*.test.mjs zielone; podaj czas bramki przed i po (real, user).

## ALLOWLISTA
tools/**, src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
