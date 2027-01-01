# 00-dispatch — R-CLAUDE-D5-KOMENTARZE-PIN-20270101

TEMAT: R-CLAUDE-D5-KOMENTARZE-PIN-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 146a9726ab119998f9b5d736589efbf65db6f0d1
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kpin, gałąź claude-wip/d5-kpin

GOAL: Poz. 213 (niski priorytet): zaktualizować stare komentarze o pinie edb8fb56 w src-tauri/frontend-v2/src/ui/cityPanel/k08b-*.ts, generatorze/bramce K08B i dokumentach, tam gdzie kopie faktycznie pochodzą z pinu 9b019a7d8.
KRYTERIA:
K1. Lista plik:linia przed; dla każdej linii ustalić z historii, czy odnosi się do kopii z 9b019a7d8 (poprawić) czy do rzeczywistego pochodzenia z edb8fb56 (zostawić). Nie ruszać kodu ani kotwic/markerów sprawdzanych przez bramki, jeśli zmieniłoby to wynik.
K2. Tylko komentarze i dokumentacja; verify-k08b-copies (4 partie) i harnessy K08B z tym samym wynikiem przed i po; dokumenty historyczne w dyspozycje/autobot/runs i docs/archiwum bez zmian.
K3. git diff --check czysto; bramka języka 0 trafień (nowe/zmienione komentarze w kodzie po angielsku).
ALLOWLISTA: src-tauri/frontend-v2/src/ui/cityPanel/k08b-*.ts, src-tauri/frontend-v2/tools/dom-harness/*k08b*, dokumentacja portu (P5-8-*.md, PORTING-QUEUE.md), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
