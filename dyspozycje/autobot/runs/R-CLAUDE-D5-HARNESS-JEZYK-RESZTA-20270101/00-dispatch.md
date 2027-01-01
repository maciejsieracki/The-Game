# 00-dispatch — R-CLAUDE-D5-HARNESS-JEZYK-RESZTA-20270101

TEMAT: R-CLAUDE-D5-HARNESS-JEZYK-RESZTA-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: d229ff8445516690dec1e793b0e8bd895668053c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hjr, gałąź claude-wip/d5-hjr

GOAL: Poz. 216: przełożyć na angielski pozostałe polskie linie w src-tauri/frontend-v2/tools/dom-harness/run.mjs i pin-label.mjs (ok. 61), bez zmiany zachowania.
KRYTERIA:
K1. Lista plik:linia przed i po; linie będące danymi gry/weba (porównywane literały) zostają z i18n-allow i powodem.
K2. Wyniki harnessu identyczne przed i po (przypadki, różnice, mutanty mutate.mjs) na pinie 07d2fbd72; node --test zielone; nic nie parsuje zmienionych komunikatów (sprawdzić grep).
K3. git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
