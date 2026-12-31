# 00-dispatch — R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231

TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFORMATIONAL
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 45642ad8c9acbe0afa4d58f06ee129507a2dde03
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-map-flat, gałąź claude-wip/d5-map-flat

## WYZWALACZ
Rejestr D5 poz. 113: job „Web vs Rust screenshot comparison” (rust-renderer.yml) czerwony na map_flat, ROI zloze_sol@16,7#1 (SSIM ok. 0.89), na wielu gałęziach (np. runy 52824896229, 52812797354, 52830891181).

## GOAL
Wiadomo, od którego commita map_flat przekracza próg i dlaczego; raport dla D1.

## KRYTERIA
- K1: tabela przebiegów rust-renderer (gh api tego repo): run, gałąź, sha, wynik map_flat, wartości ROI; pierwszy czerwony i ostatni zielony.
- K2: zakres commitów między nimi i zmiany w plikach renderera, web i progach; wskazany commit z dowodem (lokalne odtworzenie, jeśli możliwe narzędziem tools/web_compare; inaczej „nie odtworzono” z powodem).
- K3: stan na aktualnym wip; raport WNIOSEK.md z propozycją dla D1.
- K4: tylko katalog runu; git diff --check czysto.

## ALLOWLISTA
katalog runu. Zero zmian kodu i progów.

## PLAN TESTÓW
K4; Evaluator sprawdza liczby z logów.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zbieżność w czasie to nie dowód przyczyny.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
