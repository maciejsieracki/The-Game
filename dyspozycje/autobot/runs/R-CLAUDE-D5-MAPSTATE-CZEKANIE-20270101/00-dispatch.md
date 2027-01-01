# 00-dispatch — R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101

TEMAT: R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 7fc94368a045f4248f2bf3b917cae6b6de00a5b8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mpcz, gałąź claude-wip/d5-mpcz

GOAL: Poz. 237: main.mapState.test.mjs — stałe okna wait(40)/wait(20) zastąpić czekaniem na stan (kandydat flake'a z poz. 217, patrz claude-d5-flms-fc).
KRYTERIA:
K1. Odtworzyć czerwień sztucznym opóźnieniem mocka (kopia testu; 60 ms dawało 16 czerwonych).
K2. Po zmianie to samo opóźnienie (i większe, np. 200 ms) nie czerwieni; asercje bez osłabienia: kontrole negatywne (brak/nadmiarowe wywołanie silnika nadal czerwieni, mutacja main.ts na kopii). Testy "nic nie zostało wywołane" muszą nadal być czułe na spóźnione wywołanie.
K3. Plik 20/20 powtórzeń zielony, także pod obciążeniem; git diff --check czysto; bramka języka 0 trafień.
ALLOWLISTA: src-tauri/frontend-v2/src/main.mapState.test.mjs, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
