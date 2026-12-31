# 00-dispatch — R-CLAUDE-D5-CI-CACHE-NODE24-20261231

TEMAT: R-CLAUDE-D5-CI-CACHE-NODE24-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 641d0eda3d26824f9006fe7b95e012e5b2e7188f (zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-cache-node24, gałąź claude-wip/d5-cache-node24

## WYZWALACZ
Rejestr D5 poz. 104: tools-testy.yml (job fixtures-generatory) używa actions/cache@v4 (Node 20), wbrew celowi poz. 91.

## GOAL
Żadne uses: w .github/workflows nie działa na Node 20, i pilnuje tego test.

## KRYTERIA
- K1: spis uses: z runs.using z action.yml tagu (czytane przez web, nie z pamięci, nie przez gh api cudzych repo).
- K2: actions/cache na najniższą wersję główną na Node 24; parametry bez zmian; zmiany łamiące wypisane.
- K3: test w tools/ czerwony na znaną wersję Node 20 (lista zakazanych akcja@major z dowodem); mutacja.
- K4: actionlint, node --test, KOD-EN, git diff --check zielone.

## ALLOWLISTA
.github/workflows/, tools/ (nowy test), katalog runu.

## PLAN TESTÓW
K3–K4.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Numer wersji z pamięci nie jest dowodem.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
