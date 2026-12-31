# 00-dispatch — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 16de03b37dcaca03f83ebff04b1b4b1968194cd5
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-front-oom, gałąź claude-wip/d5-front-oom

## WYZWALACZ
Rejestr D5 poz. 101 (orkiestrator 2026-12-30, uwaga FC D3): src/main.newgame-error.test.mjs pada na brak pamięci w pełnym lokalnym przebiegu testów frontendu przy domyślnym limicie Node, a osobno daje 21/21 (poz. 82 i 92: SIGKILL; w CI 52708582597 zielone).

## GOAL
Pełny przebieg testów frontendu kończy się na tej maszynie bez braku pamięci, a plik testu zużywa rozsądną ilość pamięci. Przyczyna usunięta, nie limit podniesiony.

## KRYTERIA
- M1: pomiar PRZED: szczyt RSS tego pliku osobno i w pełnym przebiegu; co zajmuje pamięć (esbuild, jsdom, wiele instancji aplikacji, wyciek), z dowodem, nie domysłem.
- M2: przyczyna wskazana plik:linia. Jeśli to kod aplikacji (np. nasłuchy nie są zdejmowane), napisz, czy dzieje się to także u gracza.
- M3: po poprawce szczyt RSS wyraźnie niższy, PRZED/PO w tych samych warunkach; 21 testów i sens asercji bez zmian; żaden test nie usunięty ani pominięty.
- M4: pełny node --test frontendu (lista z frontend-v2.yml) zielony, z liczbą testów.
- M5: mutacje, które te testy dziś wykrywają, nadal czerwienią (co najmniej 3).
- M6: typecheck, check, KOD-EN z --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5, git diff --check zielone.
Nie podnoś --max-old-space-size i nie dziel pliku tylko po to, by ukryć zużycie.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.newgame-error.test.mjs i jego pomocnicze pliki testowe; kod aplikacji tylko gdy M2 to wykaże; katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
M1, M3, M4, M5, M6. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Mniejsze zużycie przez wyłączenie części testu to nie naprawa. Porównaj liczbę asercji i przypadków przed i po.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
