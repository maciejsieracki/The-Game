# 00-dispatch — R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101

TEMAT: R-CLAUDE-D5-VERIFY-K08B-KOPIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 135d908b04431ca15ee67f983f851058ea9f39e0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k8bv, gałąź claude-wip/d5-k8bv

GOAL: Poz. 208: bramka verify-k08b-copies jest czerwona na bazie (owned 16, rail 24 różnic; nagłówki bloków podają pin 9b019a7d8, bramka oczekuje edb8fb56). Naprawić, w miarę możliwości bez src/controller.
KRYTERIA:
K1. Odtworzyć czerwień przed zmianą (komenda, liczby). Ustalić z historii gita, który pin i które różnice są zamierzone.
K2. Bramka zielona bez osłabiania: każdy blok weryfikowany wobec pinu, z którego faktycznie pochodzi, albo blok przegenerowany generatorem; kontrola negatywna (zmiana kopii) nadal czerwieni. Bez ręcznej edycji wygenerowanego kodu i bez zmiany zachowania portu; src/controller, Rust i gra/ nietykalne — jeśli są konieczne, BLOCK z dokładną listą.
K3. Harnessy K08B zielone jak przed zmianą; node --test narzędzi zielone; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, src-tauri/frontend-v2/src/ui/cityPanel/ (wyłącznie regeneracja kopii K08B), tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
