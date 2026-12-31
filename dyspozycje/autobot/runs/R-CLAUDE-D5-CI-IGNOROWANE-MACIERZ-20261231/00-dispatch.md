# 00-dispatch — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 625e500a8d9f6aa685dfd9642d9dce8fd069f11d (poz. 84 -fc; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-macierz, gałąź claude-wip/d5-macierz

## WYZWALACZ
Rejestr D5 poz. 105: job „ignorowane” w tauri-gpu3d.yml ma najgorszy przypadek z limitów (555 min) powyżej timeout-minutes 360.

## GOAL
Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.

## KRYTERIA
- K1: policz z listy tools/ignorowane-testy-lista.json limity i zmierzone czasy.
- K2: macierz (podział po grupach budowy lub dziale) w tym jobie; zbiór uruchamianych testów identyczny (test na to); liczba części mała (koszt budów opisany z szacunkiem minut).
- K3: strażnik sprawdza, że każdy wpis należy do dokładnie jednej części i suma limitów plus budowa mieści się w timeout; mutacja czerwieni.
- K4: actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, strażniki workflow, KOD-EN, git diff --check zielone. Nowy kod po angielsku.

## ALLOWLISTA
.github/workflows/tauri-gpu3d.yml (tylko job ignorowane), tools/ignorowane-testy*.mjs i lista, katalog runu.

## PLAN TESTÓW
K3–K4; bez uruchamiania testów GPU poza runnerem w trybie listy.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielona macierz, w której część nie ma testów, to utrata pokrycia.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
