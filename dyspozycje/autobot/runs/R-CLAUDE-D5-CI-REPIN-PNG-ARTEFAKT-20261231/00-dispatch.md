# 00-dispatch — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 5d655ff9d70b0e18dbd95993aef495f1b52893e0 (poz. 55 -fc plus wip)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-repin-png, gałąź claude-wip/d5-repin-png

## WYZWALACZ
Rejestr D5 poz. 106: krok repin w frontend-v2.yml nie zapisuje zrzutów PNG, więc różnic ui3b na runnerze (np. siege-m0-g0-snull) nie da się obejrzeć.

## GOAL
Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu.

## KRYTERIA
- K1: stan przed (co jest zapisywane, --png-dir).
- K2: harnessy zapisują PNG różniących się scen do katalogu; workflow wysyła je upload-artifact (wersja na Node 24) także przy zielonym kroku, gdy są różnice; rozmiar ograniczony i retencja krótka. Czas kroku bez istotnej zmiany (zmierz lokalnie).
- K3: test: sztuczna różnica daje dwa pliki; brak różnic = brak plików; bramkowanie DOM/VEC bez zmian.
- K4: actionlint, node --test dom-harness i tools, check-dom-harness-ci, KOD-EN, git diff --check zielone.

## ALLOWLISTA
.github/workflows/frontend-v2.yml (krok repin i upload), src-tauri/frontend-v2/tools/dom-harness/, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
K3–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Pusty artefakt to nie dowód braku różnic.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.
