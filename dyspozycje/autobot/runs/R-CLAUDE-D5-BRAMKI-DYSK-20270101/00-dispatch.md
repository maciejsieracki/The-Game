# 00-dispatch — R-CLAUDE-D5-BRAMKI-DYSK-20270101

TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 8169b5f0f6262c7afaf6280d424fcf587de79fec
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bdsk, gałąź claude-wip/d5-bdsk

GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
KRYTERIA:
K1. Pomiar: które bramki i testy tworzą jakie katalogi, ile zajmują i czy po sobie sprzątają (przed/po w bajtach). Nie uruchamiać pełnych długich buildów, jeśli wolnego < 8 GB.
K2. Narzędzie bramek usuwa po sobie tylko to, co samo utworzyło w tym biegu (śledzone ścieżki/katalogi tymczasowe); nigdy cudzych katalogów, cache współdzielonych ani plików istniejących przed biegiem. Test z kontrolą negatywną: cudzy plik/katalog przeżywa; cofnięcie sprzątania czerwieni test. Bez zmiany progów i wyników bramek.
K3. node --test tools/*.test.mjs zielone; git diff --check czysto; bramka języka 0 trafień.
UWAGA: w tym kontenerze działają równolegle inne tematy — nie usuwać niczego poza własnym worktree i własnymi katalogami tymczasowymi.
ALLOWLISTA: tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
