# 00-dispatch — R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231

TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7 (poz. 105 -fc, zawiera 84; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ignor-en, gałąź claude-wip/d5-ignor-en

## WYZWALACZ
Rejestr D5 poz. 116: tools/ignorowane-testy.mjs i jego test mają prawdziwe ostrzeżenia KOD-EN (polskie identyfikatory i komunikaty; poz. 110 policzyła 42).

## GOAL
Kod i komunikaty obu plików po angielsku, zachowanie bez zmian.

## KRYTERIA
- K1: liczba ostrzeżeń przed (--base 38e8e9e9) i po (cel 0 dla tych plików).
- K2: zmienione tylko identyfikatory, komentarze, komunikaty i nazwy testów; klucze JSON listy (crate, plik, powod, dzial...) zostają, jeśli czyta je inny kod lub dane (uzasadnij).
- K3: te same testy przechodzą w tej samej liczbie; strażnik i tryb --grupy działają jak przed; workflow wywołujący narzędzie nietknięty albo dopasowany.
- K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN --base 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7, git diff --check zielone.

## ALLOWLISTA
tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu (i linie workflow cytujące komunikaty, jeśli są).

## PLAN TESTÓW
K3–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test dopasowany do nowego komunikatu musi nadal czerwienieć na błąd, który sprawdzał.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
