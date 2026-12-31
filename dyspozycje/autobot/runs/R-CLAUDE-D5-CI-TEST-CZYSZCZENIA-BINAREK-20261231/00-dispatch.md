# 00-dispatch — R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231

TEMAT: R-CLAUDE-D5-CI-TEST-CZYSZCZENIA-BINAREK-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: de3673eb04c4abdf6e799c340f52ddadcf8215ff
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-czysc, gałąź claude-wip/d5-czysc

## WYZWALACZ
Rejestr D5 poz. 120: tools/clean-test-binaries.test.sh nie biegnie w żadnym workflow (tools-testy.yml bierze tylko *.test.mjs).

## GOAL
Test biegnie w CI (i lokalnej bramce); żaden inny *.test.sh w repo nie zostaje bez uruchomienia.

## KRYTERIA
- K1: spis wszystkich plików *.test.sh i kto je uruchamia; wynik lokalny każdego nieuruchamianego.
- K2: uruchomienie w istniejącym workflow (tools-testy.yml albo actionlint.yml) i mapie bramek; test musi działać na runnerze (opisz wymagania).
- K3: strażnik: nowy *.test.sh bez uruchomienia = czerwono; mutacja.
- K4: actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, shellcheck jeśli dostępny, KOD-EN --base de3673eb04c4abdf6e799c340f52ddadcf8215ff, git diff --check zielone.

## ALLOWLISTA
.github/workflows/tools-testy.yml lub actionlint.yml, tools/ (strażnik i test), tools/bramki-przed-push.map.json, katalog runu.

## PLAN TESTÓW
K1, K3–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Skrypt, który kończy się 0 bez wykonania asercji, to nie zielony test.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
