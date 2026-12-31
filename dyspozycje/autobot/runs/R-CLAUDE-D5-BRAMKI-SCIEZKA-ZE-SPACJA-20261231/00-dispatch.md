# 00-dispatch — R-CLAUDE-D5-BRAMKI-SCIEZKA-ZE-SPACJA-20261231

TEMAT: R-CLAUDE-D5-BRAMKI-SCIEZKA-ZE-SPACJA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 44ef0ace7cc35ad5e86021a9b4581e7d53c4a043
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-spacja, gałąź claude-wip/d5-spacja

## WYZWALACZ
Rejestr D5 poz. 108: NODE_OPTIONS=--import=$(pwd)/... w tools/bramki-przed-push.map.json psuje się, gdy ścieżka repo ma spację (uwaga Evaluatora poz. 98).

## GOAL
Bramki działają w repo pod ścieżką ze spacją.

## KRYTERIA
- K1: odtworzenie błędu na kopii pod ścieżką ze spacją (scratch); spis wszystkich poleceń mapy i workflow wrażliwych na spację.
- K2: poprawka (np. file:// URL albo cytowanie NODE_OPTIONS) i test w tools/ na ścieżce ze spacją; mutacja.
- K3: node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN --base 44ef0ace7cc35ad5e86021a9b4581e7d53c4a043, git diff --check zielone.

## ALLOWLISTA
tools/bramki-przed-push.map.json, tools/bramki-przed-push.mjs i test, katalog runu.

## PLAN TESTÓW
K2–K3.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test, który nie używa spacji w realnej ścieżce, nic nie dowodzi.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
