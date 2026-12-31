# 00-dispatch — R-CLAUDE-D5-KOD-EN-OSTRZEZENIA-20261231

TEMAT: R-CLAUDE-D5-KOD-EN-OSTRZEZENIA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: bd30c7278d65c8fee92e973652be08d5d09b6dd9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-ostrz, gałąź claude-wip/d5-kod-en-ostrz

## WYZWALACZ
Rejestr D5 poz. 110: check-new-code-en daje ok. 42 ostrzeżenia na zakresie od bazy sprzed wip (np. --base 38e8e9e9 przy gałęzi poz. 84).

## GOAL
Wiadomo, które ostrzeżenia to fałszywe alarmy; fałszywe nie pojawiają się, prawdziwe zostają.

## KRYTERIA
- K1: spis wszystkich ostrzeżeń dla --base 38e8e9e9 na bazie (plik:linia, słowo, klasyfikacja z uzasadnieniem), liczby przed.
- K2: poprawka tylko reguł/słownika narzędzia; test na każdy naprawiony fałszywy alarm i na prawdziwe trafienie, które nadal ostrzega; mutacja. Bez zmian w kodzie innych działów.
- K3: blokady (nie ostrzeżenia) bez zmian lub ostrzejsze; node --test tools/*.test.mjs tools/i18n/*.test.mjs, KOD-EN --base bd30c7278d65c8fee92e973652be08d5d09b6dd9, git diff --check zielone.

## ALLOWLISTA
tools/i18n/ (sprawdzacz i testy), katalog runu.

## PLAN TESTÓW
K2–K3.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Mniej ostrzeżeń przez wyłączenie reguły to nie naprawa.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
