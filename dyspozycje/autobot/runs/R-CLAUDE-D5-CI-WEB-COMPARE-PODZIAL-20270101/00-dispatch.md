# 00-dispatch — R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101

TEMAT: R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 5d7d5df25c2adb11cd81bf43f8d55345ac4a6fae
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wcmp, gałąź claude-wip/d5-wcmp

GOAL: PILNE (orkiestrator): CI na 48c5e325f1, .github/workflows/rust-renderer.yml job web-compare anulowany po limicie 45 min (ok. linii 218; krok high nie zdążył; zielone przebiegi trwały ok. 44 min, D1-70 dodaje sceny). Podzielić web-compare na równoległe joby (medium / high / low, w razie potrzeby high na 2 shardy).
KRYTERIA:
K1. Pomiar przed: czasy kroków web-compare z gh api (ostatnie zielone i anulowany przebieg), liczby scen na jakość. Podział dobrać z tych liczb; każdy job z zapasem względem limitu (szacunek oznaczony jako szacunek). Samo podniesienie limitu jest niedozwolone.
K2. Żadna scena, krok, próg ani artefakt nie ginie: lista scen i poleceń przed/po 1:1, shardy rozłączne i sumujące się do całości (test z kontrolą negatywną: pominięta scena/shard czerwieni). Strażniki pokrycia (m.in. check-web-compare-high, web-compare-podsumowanie/pin, ci-logi, ci-wyzwalacze, cargo-locked, mapa bramek, README-tabela) nadal widzą wszystko; podsumowanie łączy wyniki shardów, jeśli tego wymaga.
K3. WSZYSTKIE tools/*.test.mjs i tools/i18n/*.test.mjs zielone osobno; actionlint 0; git diff --check czysto; bramka języka 0 trafień. Nie uruchamiać CI ani pełnych renderów, jeśli wymagają godzin.
ALLOWLISTA: .github/**, tools/**, rust-port/renderer/tools/web_compare/** (tylko parametr shardu/wyboru scen, bez zmiany progów i scen), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
