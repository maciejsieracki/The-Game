# 00-dispatch — R-CLAUDE-D5-BROWSER-RECEPTURY-20261231

TEMAT: R-CLAUDE-D5-BROWSER-RECEPTURY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 6ee5349a65
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-browser-rec, gałąź claude-wip/d5-browser-rec

## GOAL
Poz. 158: uruchomić 5 receptur BROWSER z tools/fixtures-repro.mjs niezmierzonych w partii 2 (brak chromium-1194) na dostępnym Chromium z /opt/pw-browsers; wynik albo dokładna przyczyna, czego nie da się uruchomić.

## KRYTERIA
K1: każda z 5 receptur: zgodna / niezgodna (diff) / nie uruchomiona z przyczyną. K2: nie zmieniać fixtures, żeby pasowały; różnica wynikająca z innej wersji przeglądarki opisana. K3: git diff --check. Bez npm run build/dev w gra/, bez playwright install.

## ALLOWLISTA
katalog runu; tools/fixtures-repro.mjs tylko gdy potrzebna opcja wskazania przeglądarki, z testem.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
