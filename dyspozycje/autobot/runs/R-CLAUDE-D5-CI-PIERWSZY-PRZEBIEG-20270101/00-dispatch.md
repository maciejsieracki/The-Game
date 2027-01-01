# 00-dispatch — R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101

TEMAT: R-CLAUDE-D5-CI-PIERWSZY-PRZEBIEG-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 447c24d9e4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cipp, gałąź claude-wip/d5-cipp

## GOAL
Poz. 195 (z 192 i 193): odczyt przebiegów na prawdziwym CI na rust-port-wip/civ3-claude-20261220 po partiach 14-17. Tylko odczyt (gh api REST), nic nie uruchamiać ani anulować.

## KRYTERIA
K1: dla najnowszych zakończonych przebiegów każdego workflow: wynik, SHA, czas; każda czerwień z przyczyną (krok, linia logu, plik:linia) i właścicielem (D5 albo inny dział).
K2: 192: czy czerwony job naprawdę zapisał artefakt z logami (także Windows). 193: czasy i minuty linux-slow / windows-slow.
K3: czerwienie z przyczyną w narzędziach CI D5: opisać poprawkę; zmiany kodu tylko gdy małe i w allowliście, z testem.

## ALLOWLISTA
.github/**, tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
