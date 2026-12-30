# 00-dispatch — R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230

TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: c74ee2b7516da3f3709e32ef55cba214d08655ef (poz. 93 -fc plus wip d288dc433; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv-no-run, gałąź claude-wip/d5-msrv-no-run

## WYZWALACZ
Rejestr D5 poz. 103. Orkiestrator 2026-12-30 wybrał wariant V1 z poz. 86: kompilacja na 1.88 zostaje, testy wykonują się tylko na bieżącym toolchainie. Pomiar i diff: origin/rust-port-wip/claude-d5-msrv-dubel-fc, dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230/ (10-operator-r1.md, 11-wariant-V1-msrv-no-run.diff).

## GOAL
Job msrv w rust-renderer.yml kompiluje i linkuje testy na 1.88 (cargo test --no-run), bez Mesa i bez wykonania; nazwa joba i komentarze mówią prawdę; decyzja zapisana.

## KRYTERIA
- X1: zastosowany V1 (ta sama lista flag i cech co dziś, plus --no-run); instalacja Mesa usunięta tylko z joba msrv, o ile nic innego w nim jej nie wymaga.
- X2: nazwa joba i komentarze zgodne z nowym zachowaniem (sprawdź, czy nazwa joba nie jest gdzieś wymagana jako status).
- X3: w TYM SAMYM commicie wpis decyzji w dyspozycje/rust-port/REJESTR-RUST.md (kto, kiedy, co, co tracimy, numer pomiaru), w formacie tego pliku.
- X4: strażniki (rust-testy-po-lint, rust-lint-coverage, msrv-spojnosc, cargo-locked-check), mapa bramek, node --test tools/*.test.mjs tools/i18n/*.test.mjs, actionlint, KOD-EN z --base c74ee2b7516da3f3709e32ef55cba214d08655ef, git diff --check zielone; strażnik lub test czerwieni, gdy ktoś usunie kompilację testów na 1.88.
- X5: realny czas joba zmierzy dział po wypchnięciu (nie jest podstawą FAIL).

## ALLOWLISTA
.github/workflows/rust-renderer.yml, dyspozycje/rust-port/REJESTR-RUST.md, testy strażników w tools/ (tylko gdy potrzebne do X4), tools/bramki-przed-push.map.json, katalog runu. Komentarze po angielsku.

## PLAN TESTÓW
X4; lokalnie cargo +1.88.0 test --no-run z tymi samymi flagami (CARGO_BUILD_JOBS=2, prywatny target, sprawdź df).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
--no-run nie uruchamia testów: nie pisz, że testy na 1.88 przechodzą.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI.

## DOPISEK DZIAŁU (przed rundą 1): X3
dyspozycje/rust-port/REJESTR-RUST.md nie istnieje na wip (jest tylko na origin/claude/rust-sivvrn). X3 brzmi teraz: w TYM SAMYM commicie co zmiana workflow dodaj w katalogu runu plik wpis-REJESTR-RUST.md z gotowym wpisem w formacie tamtego pliku (git show origin/claude/rust-sivvrn:dyspozycje/rust-port/REJESTR-RUST.md). Nie twórz REJESTR-RUST.md w tej gałęzi. Miejsce docelowe wpisu wskazuje orkiestrator.
