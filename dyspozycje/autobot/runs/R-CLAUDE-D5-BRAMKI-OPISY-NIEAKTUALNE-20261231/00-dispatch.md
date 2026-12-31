# 00-dispatch — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 (poz. 94 -fc plus wip)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-opisy, gałąź claude-wip/d5-opisy

## WYZWALACZ
Rejestr D5 poz. 107: opisy w tools/bramki-przed-push.map.json niezgodne z poleceniami (client-testy „bridge.rs w szesciu binarkach”, frontend-v2-testy-node „bez check-frontend-ci-paths.test.mjs”).

## GOAL
Opisy zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.

## KRYTERIA
- K1: przegląd wszystkich opisów i pól powod/tylkoCI wobec poleceń i workflow; spis niezgodności z dowodem.
- K2: poprawki tekstów; jeśli polecenie client-testy powinno odpowiadać krokom CI po poz. 94, zmień i je, z pomiarem.
- K3: test na mechanicznie sprawdzalne twierdzenia (np. wymienione pliki istnieją i są w poleceniu); mutacja.
- K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2, git diff --check zielone.

## ALLOWLISTA
tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu.

## PLAN TESTÓW
K3–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Opis sprawdzaj z poleceniem, nie z innym opisem.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Nowy kod po angielsku.
