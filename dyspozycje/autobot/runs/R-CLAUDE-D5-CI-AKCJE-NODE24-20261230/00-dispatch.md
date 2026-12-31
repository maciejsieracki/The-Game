# 00-dispatch — R-CLAUDE-D5-CI-AKCJE-NODE24-20261230

TEMAT: R-CLAUDE-D5-CI-AKCJE-NODE24-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 0ed8772043a99c0723a062d0539b57c3cef7749f (wip e958e9c9b7 plus -fc poz. 93, 103, 84, 55; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-node24, gałąź claude-wip/d5-node24

## WYZWALACZ
Rejestr D5 poz. 91: akcje actions/*@v4 w .github/workflows, CI ostrzega, że Node 20 jest wycofywany i akcje są uruchamiane na siłę na Node 24 (run 51666097318, actions/checkout@v4).

## GOAL
Żadna użyta akcja nie działa na Node 20; zachowanie workflow bez zmian.

## KRYTERIA
- K1: spis wszystkich `uses:` w .github/ (także composite actions) z wersją i `runs.using` przed i po. Źródło `runs.using` i opisu zmian łamiących: publiczne action.yml i release notes czytane przez web (raw.githubusercontent.com, github.com/.../releases), nie z pamięci i NIE przez gh api cudzych repozytoriów. Nie wysyłaj tam żadnych danych o projekcie.
- K2: każda akcja na Node 20 podniesiona do najniższej wersji głównej na Node 24; dla każdej wypisane zmiany łamiące i czy dotyczą naszych parametrów (np. upload/download-artifact, cache, setup-node: automatyczny cache).
- K3: diff tylko w liniach `uses:` i koniecznych parametrach (każdy z uzasadnieniem); progi, kroki, klucze cache bez zmian.
- K4: akcje bez wersji na Node 24 albo przypięte do SHA: wypisane z powodem.
- K5: actionlint .github/workflows/*.yml, node --test tools/*.test.mjs tools/i18n/*.test.mjs, strażniki workflow z tools/, KOD-EN z --base 0ed8772043a99c0723a062d0539b57c3cef7749f, git diff --check zielone. Jeśli któryś test pilnuje wersji akcji, zaktualizuj go razem z dowodem.

## ALLOWLISTA
.github/ (workflow i actions), testy w tools/ pilnujące wersji akcji, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
K5. Cargo i build niepotrzebne. Dowód z CI zbiera dział po wypchnięciu (brak ostrzeżenia o Node 20).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Numer wersji z pamięci to nie dowód; dowodem jest przeczytane action.yml danego tagu (podaj URL).

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
