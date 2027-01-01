# 00-dispatch — R-CLAUDE-D5-RDME-BWHK-PARTIA26-20270101

TEMAT: R-CLAUDE-D5-RDME-BWHK-PARTIA26-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 52785c4451dea0f9d978fb788f40e26b7252ea0c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rb26, gałąź claude-wip/d5-rb26

GOAL: Zlecenie orkiestratora (priorytet): scalić wip (partia 26, 48c5e325f1 lub nowszy) i claude-d5-bwhk-fc do claude-d5-rdme-fc, dodać kc do reguły wyboru i brakujące wiersze README; jedno SHA po FC.
KRYTERIA:
K1. git merge (bez rebase) obu; konflikty jako suma obu stron, bez utraty i duplikatów testów/wpisów mapy.
K2. Reguła dla .github/workflows/frontend-v2.yml wybiera harnesy-k, -kb i -kc (test warunkowy kc staje się wykonywany i zielony; usunięcie kc z reguły czerwieni). tools/README.md zgodne z mapą (test README-tabela zielony).
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; testy strażników frontendu; actionlint 0; git diff --check i bramka języka 0 w liniach własnych.
ALLOWLISTA: tools/**, katalog runu; treść z wip i bwhk wchodzi scaleniem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).

## DOPISEK (orkiestrator) — trzecia gałąź
Do scalenia dochodzi claude-d5-sfix-fc@6c1809aaf4 (konflikt z wip 48c5e325f1 w tools/fixtures-repro.mjs: poz. 218 pin cache i poz. 228 tracker). Rozwiązanie = suma obu zachowań: pin cache działa, katalog roboczy idzie przez runTracker, cache nie jest sprzątany; testy obu stron zostają i są zielone, kontrole negatywne nadal czerwienią. Jedno SHA.
