# 00-dispatch — R-CLAUDE-D5-BRAMKI-SKRYPT-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: e96b2cb3ee
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bskr, gałąź claude-wip/d5-bskr

## GOAL
Poz. 175: jeden skrypt w tools/ uruchamiający wszystkie lokalne bramki integracji, z czytelnym podsumowaniem i kodem wyjścia.

Najpierw sprawdź, co już jest (tools/bramki-przed-push*.{mjs,json}, skrypt długich bramek z D5-150 na rust-port-wip/claude-d5-bramki-dlugie-fc). Nie buduj drugiego runnera: rozszerz istniejący. Partia 10 przeszła bramki orkiestratora z czerwonym testem narzędzi — wskaż, czemu, i domknij to.

## KRYTERIA
K1: jedno polecenie uruchamia wszystkie bramki (szybkie i długie, z możliwością pominięcia długich jawną flagą, widoczną w podsumowaniu jako POMINIĘTE).
K2: podsumowanie: per bramka status i czas; kod wyjścia != 0 przy czerwieni, braku narzędzia albo nieuruchomieniu (nigdy fałszywa zieleń).
K3: testy skryptu z mutacjami (czerwona bramka, brak narzędzia, pominięcie); tools/**/*.test.mjs zielone.

## ALLOWLISTA
tools/**, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
