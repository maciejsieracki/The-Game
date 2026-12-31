# 00-dispatch — R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231

TEMAT: R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-persist, gałąź claude-wip/d5-persist

## WYZWALACZ
Rejestr D5 poz. 117: tylko actionlint.yml i tools-testy.yml mają persist-credentials: false.

## GOAL
Każdy checkout, po którym żaden krok nie potrzebuje tokenu gita, ma persist-credentials: false, i pilnuje tego test.

## KRYTERIA
- K1: spis wszystkich użyć actions/checkout: czy po nim któryś krok robi git fetch/push/ls-remote do origin wymagający tokenu (przeczytaj też skrypty wołane z kroków, np. web-pins.sh, płytkie fetch pinów). Repo jest prywatne: fetch bez tokenu się nie powiedzie.
- K2: dodaj tam, gdzie nie potrzeba; gdzie potrzeba, zostaw i opisz wyjątek w teście z powodem.
- K3: test w tools/: nowy checkout bez ustawienia i spoza listy wyjątków = czerwono; mutacja.
- K4: actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, KOD-EN --base be6aa18bd4c5315cdd44a3784865ebd0b5cef4fe, git diff --check zielone.

## ALLOWLISTA
.github/workflows/, tools/ (nowy test i skrypt), katalog runu.

## PLAN TESTÓW
K3–K4; potwierdzenie w CI po wypchnięciu przez dział.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony test lokalny nie dowodzi, że fetch w CI zadziała bez tokenu; każdy krok sieciowy gita wskaż z pliku.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
