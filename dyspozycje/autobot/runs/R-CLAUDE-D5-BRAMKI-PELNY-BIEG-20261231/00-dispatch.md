# 00-dispatch — R-CLAUDE-D5-BRAMKI-PELNY-BIEG-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-PELNY-BIEG-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 4351c79dff
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-pbieg, gałąź claude-wip/d5-pbieg

## GOAL
Poz. 197: jeden pełny zielony bieg `node tools/bramki-przed-push.mjs --wszystkie` z pomiarem czasu per bramka (po npm ci i pobraniu pinów).

## KRYTERIA
K1: tabela per bramka: status i czas (real); łączny czas; SHA, na którym mierzono (aktualny wip; jeśli są na nim gałęzie D5, zapisz które).
K2: każda czerwona albo niesprawdzona bramka: przyczyna plik:linia; błędy narzędzi w allowliście naprawić z testem, błędy produktu poza allowlistą nazwać z właścicielem. Brak narzędzia w środowisku nazwać, nie obchodzić.
K3: tools/**/*.test.mjs zielone. Pilnuj dysku: cel cargo w jednym katalogu w worktree, usunięty po biegu; poniżej 8 GB wolnego przerwij i zgłoś.

## ALLOWLISTA
tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek r2 (D5, po BLOCK z r1)
- Worktree ma już aktualny wip (partia 16): `--wszystkie` istnieje. Mierz na tym HEAD; `--base` = HEAD~0 nie ma znaczenia przy --wszystkie.
- Dysk: uruchamiaj grupy cargo osobno i po każdej czyść cel cargo w swoim worktree; przerwij poniżej 8 GB. Bramki nie-cargo już zmierzone w r1 powtórz tylko, gdy to tanie (chcemy jeden spójny SHA).
- Procesy: zatrzymuj wyłącznie po własnym PID lub grupie procesów; nigdy `pkill -f cargo` ani podobnie szeroko.
