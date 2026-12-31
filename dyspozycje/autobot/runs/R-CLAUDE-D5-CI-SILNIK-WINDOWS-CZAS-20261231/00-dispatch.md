# 00-dispatch — R-CLAUDE-D5-CI-SILNIK-WINDOWS-CZAS-20261231

TEMAT: R-CLAUDE-D5-CI-SILNIK-WINDOWS-CZAS-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 45642ad8c9acbe0afa4d58f06ee129507a2dde03 (zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-win-czas, gałąź claude-wip/d5-win-czas

## WYZWALACZ
Rejestr D5 poz. 90: job Windows silnika trwa 41–69 min (najdłużej run 51648476461) przy 31–50 min na Linuksie; integracje czekają.

## GOAL
Job Windows silnika jest krótszy, bez pomijania testów.

## KRYTERIA
- K1: rozbicie czasu z logów ostatnich zielonych przebiegów (kroki, kompilacja vs testy, najdłuższe binarki), z numerami runów.
- K2: propozycja i wdrożenie skrócenia; zbiór uruchamianych testów identyczny (porównaj nazwy).
- K3: actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, strażniki workflow, KOD-EN, git diff --check zielone; czas po zmianie zmierzy dział na CI.
Baza to wip bez poz. 51 (konflikt w wygenerowanych grupach testów): zmiany w rust-engine.yml trzymaj małe i opisz kolizję z rust-port-wip/claude-d5-grupy-stabilne-fc.

## ALLOWLISTA
.github/workflows/rust-engine.yml, tools/ (strażniki i testy), katalog runu.

## PLAN TESTÓW
K3.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Krótszy job z mniejszą liczbą testów to błąd, nie wynik.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
