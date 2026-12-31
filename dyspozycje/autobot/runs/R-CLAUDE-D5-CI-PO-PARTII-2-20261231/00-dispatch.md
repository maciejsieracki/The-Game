# 00-dispatch — R-CLAUDE-D5-CI-PO-PARTII-2-20261231

TEMAT: R-CLAUDE-D5-CI-PO-PARTII-2-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 424b8e1981
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-p2, gałąź claude-wip/d5-ci-p2

## GOAL
Poz. 157: odczyt (gh api, tylko odczyt) wszystkich przebiegów CI na rust-port-wip/civ3-claude-20261220 po scaleniu partii 2 (od 0777f75b8) i 3, w tym Windows. Czerwone -> przyczyna z linią logu; poprawka w zakresie D5 (CI, narzędzia, i18n) albo przekazanie autorowi.

## KRYTERIA
K1: tabela workflow/job/SHA/wynik/id przebiegu. K2: każdy czerwony ma linię logu i właściciela. K3: czerwone "Tools tests / clean-test-binaries" ma już poprawkę na -fc claude-d5-clean-ci-fc (nie poprawiać drugi raz); map_flat w web vs rust to znany błąd D1. K4: poprawki tylko gdy dotyczą D5, z testem; inaczej sam raport. Bez rerunów.

## ALLOWLISTA
katalog runu; tools/**, .github/workflows/** tylko dla udowodnionej przyczyny po stronie D5.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
