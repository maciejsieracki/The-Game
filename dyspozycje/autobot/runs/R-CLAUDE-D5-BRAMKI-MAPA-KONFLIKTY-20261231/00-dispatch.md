# 00-dispatch — R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: PROCESS
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 7305ff1d43958e6db37b170a8ca1bd18bc63b31d
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-mapa, gałąź claude-wip/d5-mapa

## WYZWALACZ
Rejestr D5 poz. 109: tools/bramki-przed-push.map.json daje konflikty przy prawie każdym scaleniu paczek.

## GOAL
Zmierzona skala konfliktów i gotowa propozycja formatu, który je ogranicza (bez wdrożenia bez zgody orkiestratora).

## KRYTERIA
- K1: z historii git: ile merge'ów na wip i gałęziach -fc D5 miało konflikt w tym pliku (odtwórz git merge-tree dla par rodziców), które fragmenty.
- K2: 2–3 warianty (np. plik per wpis, sortowane klucze i jedna linia na element), dla każdego symulacja na zmierzonych konfliktach: ile by zostało.
- K3: koszt zmiany (skrypt, testy), rekomendacja. Zero zmian poza katalogiem runu.
- K4: git diff --check czysto.

## ALLOWLISTA
katalog runu (RAPORT.md, skrypt pomiaru).

## PLAN TESTÓW
K1–K2 powtarzalne skryptem; Evaluator uruchamia go.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Symulacja na ręcznie wybranych przykładach to nie pomiar.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
