# 00-dispatch — R-CLAUDE-D5-BRAMKI-FRONT-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-FRONT-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 49012d1684
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bfront, gałąź claude-wip/d5-bfront

## GOAL
Poz. 165: tools/bramki-przed-push.mjs ma obejmować typecheck i testy node frontendu (src-tauri/frontend-v2), bo partia 6 przeszła bramki z czerwonym frontem. Ustalić, dlaczego (mapa bramek: szybka/wzorce), i naprawić.

## KRYTERIA
K1: przyczyna z plik:linia (która zmiana nie uruchomiła której bramki). K2: zmiana w src-tauri/frontend-v2/** (w tym locales/**, tools/i18n-overlay) uruchamia typecheck i testy node domyślnie (bez --pelne), z czasami; test mapy i mutacja czerwieni. K3: tools/*.test.mjs, git diff --check, check-new-code-en.

## ALLOWLISTA
tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
