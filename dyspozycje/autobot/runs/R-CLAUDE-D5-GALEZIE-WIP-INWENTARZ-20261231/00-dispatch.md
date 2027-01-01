# 00-dispatch — R-CLAUDE-D5-GALEZIE-WIP-INWENTARZ-20261231

TEMAT: R-CLAUDE-D5-GALEZIE-WIP-INWENTARZ-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 831c6d115e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-inwentarz-galezi, gałąź claude-wip/d5-inwentarz-galezi

## GOAL
Poz. 151: spis gałęzi rust-port-wip/*-wip i *-fc (git ls-remote / fetch): które są już w rust-port-wip/civ3-claude-20261220, które czekają. Tylko raport, niczego nie usuwać.

## KRYTERIA
K1: każda gałąź z SHA i statusem ustalonym komendą (git merge-base --is-ancestor; dla nie-przodków sprawdzić, czy treść już jest, np. git cherry). K2: raport dyspozycje/autobot/runs/<ID>/inwentarz.md generowany komendą zapisaną w raporcie. K3: git diff --check.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5 (po r1)
Klon jest płytki, stąd "brak wspólnego przodka" (541 gałęzi) to artefakt płytkiej historii, nie fakt. Runda 2: zrobić pełną historię w OSOBNYM klonie bare w scratchpad (git clone --bare --filter=blob:none z origin URL; nie pogłębiać /home/user/The-Game), przypiąć cel do jednego SHA i na nim liczyć merge-base --is-ancestor oraz dla nie-przodków git cherry albo porównanie drzew, partiami, w tle. Klon bare usunąć po temacie.
