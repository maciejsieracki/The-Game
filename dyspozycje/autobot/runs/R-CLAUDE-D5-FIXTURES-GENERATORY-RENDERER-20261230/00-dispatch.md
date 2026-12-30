# 00-dispatch — R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230

TEMAT: R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: c96fa1fcdb9fba870b4a805ae6297722815168cc (wip plus -fc poz. 91; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fixtures, gałąź claude-wip/d5-fixtures

## WYZWALACZ
Rejestr D5 poz. 83: generatory w rust-port/renderer/tests/fixtures/*/ nie biegną w żadnym workflow.

## GOAL
Wiadomo, które generatory odtwarzają fixture bajt w bajt i od czego zależą; odtwarzalne pilnuje test w CI, reszta jest opisana.

## KRYTERIA
- K1: spis wszystkich generatorów (liczbę zmierz, rejestr mówi 13): polecenie, wejścia, zależności (gra/, node_modules, sieć, GPU), wynik porównania bajt w bajt na kopii w scratch. Przy różnicy: co się różni.
- K2: generatory i fixtures są plikami działu D1: TYLKO ODCZYT. Żadnych zmian w rust-port/. Niezgodność opisz, nie przegenerowuj.
- K3: nowy strażnik w tools/ (z testem node) uruchamia odtwarzalne generatory z wyjściem poza repo i porównuje bajty; drzewo repo po przebiegu bez zmian; nie nadpisuje nic w gra/. Nieuruchomiony generator = błąd, nie zielone. Nowy generator spoza spisu = czerwono.
- K4: krok w istniejącym lekkim workflow (tools-testy.yml) albo bramka w mapie; zmierz czas.
- K5: mutacja bajtu w kopii fixture czerwieni strażnika; node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN --base c96fa1fcdb9fba870b4a805ae6297722815168cc, git diff --check zielone.

## ALLOWLISTA
nowe pliki w tools/, .github/workflows/tools-testy.yml, tools/bramki-przed-push.map.json i jego test, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
K1, K5. Bez npm run build/dev w gra/. Sprawdź df.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Generator, który niczego nie zapisał, porównany z oryginałem wygląda jak zgodny: porównuj świeżo utworzone wyjście w pustym katalogu.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują.

## DOPISEK 2026-12-30, RUNDA 2 (rozstrzygnięcia działu, sprawy techniczne)
1. Metadane node/V8 w wyjściu: porównuj resztę bajt w bajt, a pola wersji pomijaj jawną listą (plik i pole). Dane muszą być identyczne.
2. Liczba generatorów: obowiązuje zmierzona (37), rejestr jest nieaktualny. K1 obejmuje wszystkie.
3. Grupa esbuild: zależności pinowane instaluj w scratch i zmierz. Grupa Chromium z innym pinem przeglądarki: nie instaluj przeglądarek; opisz każdy generator jako „niepilnowany” z powodem i wymaganiem. Strażnik pilnuje odtwarzalnych i czerwienieje na generator spoza spisu.
Zrób K1, K3, K4, K5.

## DOPISEK 2026-12-30, RUNDA 3 (rozstrzygnięcia działu, sprawy techniczne)
1. Zakres K3: wariant b. Strażnik w CI uruchamia też LOCAL i REPIN: piny pobierane płytko (tylko potrzebne commity, wzorem .github/scripts/web-pins.sh i web-pins.tsv), bez fetch-depth 0; zależności pinowane z cache. Dozwolona edycja .github/workflows/tools-testy.yml (albo osobny job w nim). Brak pinu lub zależności w CI = czerwono, lokalnie jawne NIE SPRAWDZONO z kodem różnym od 0. Zmierz czas; powyżej 10 min osobny job.
2. misc/gen.ts: zmierz przy re-pinie i sklasyfikuj; nie zostawiaj NOT_MEASURED.
3. BROWSER (12): zostają niepilnowane z powodem; bez pobierania przeglądarek.
4. gen_dynamics.ts bez patcha: tylko opisać (pliki D1).
