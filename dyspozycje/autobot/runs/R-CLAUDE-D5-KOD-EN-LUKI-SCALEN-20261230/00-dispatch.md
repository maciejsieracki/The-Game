# 00-dispatch — R-CLAUDE-D5-KOD-EN-LUKI-SCALEN-20261230

TEMAT: R-CLAUDE-D5-KOD-EN-LUKI-SCALEN-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 0418d4df5391225fff7de7522df43a818aa5588e
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-luki, gałąź claude-wip/d5-kod-en-luki

## WYZWALACZ
Rejestr D5 poz. 102, uwagi FC poz. 97 (dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKA-KOD-EN-NA-WIP-20261225/17-final-control-r2.md, zarzuty 3 i 4): (a) polskie linie dopisane ręcznie przy rozwiązywaniu konfliktu scalenia nie zawsze są wykrywane przez tools/i18n/check-new-code-en.mjs z --check-merged-side; (b) zwykły HEAD bez refu wip.

## GOAL
Linie dopisane przy rozwiązywaniu konfliktu są sprawdzane, a brak refu wip daje NIE SPRAWDZONO z poleceniem, nigdy zielone i nigdy cała historia.

## KRYTERIA
- W1: pomiar PRZED na odtworzonych przypadkach (V1, V2 z raportu FC) w klonie w scratchpadzie; wynik i kod wyjścia.
- W2: przyczyna plik:linia.
- W3: po poprawce linia dopisana w rozwiązaniu konfliktu (niewystępująca w żadnym rodzicu) czerwieni; linie przyniesione z rodziców bez zmian nie są liczone drugi raz.
- W4: HEAD bez refu wip: NIE SPRAWDZONO (kod 3) z poleceniem fetch.
- W5: zachowanie CI (--push z BASE_SHA, PR, nowa gałąź) bez zmian poza (a) i (b): porównanie przed/po na co najmniej 6 prawdziwych zakresach.
- W6: testy skryptu, node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN z --base 0418d4df5391225fff7de7522df43a818aa5588e, git diff --check zielone.

## ALLOWLISTA
tools/i18n/check-new-code-en.mjs i jego test, katalog runu. Workflow, progi i reguły językowe bez zmian. Komentarze po angielsku.

## PLAN TESTÓW
W1, W3, W5, W6. Próby tylko w klonach w scratchpadzie, sprzątaj po sobie. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kontrola, która przestaje coś liczyć, łatwo wygląda na szybszą i czystszą. Każde wyłączenie pokaż z przypadkiem, który nadal czerwieni.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
