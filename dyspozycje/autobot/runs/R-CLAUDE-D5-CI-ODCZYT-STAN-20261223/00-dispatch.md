# 00-dispatch — R-CLAUDE-D5-CI-ODCZYT-STAN-20261223

TEMAT: R-CLAUDE-D5-CI-ODCZYT-STAN-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: B — osobne subagenty (brak zgody właściciela na Workflow w tej sesji)
MODEL + EFFORT per rola: Operator opus/low; Evaluator opus/low; Obrona opus/low; Final Control opus/low

## WYZWALACZ
Przydział orkiestratora: ZADANIA-DZIALOW.md, sekcja D5 poz. 1 (commit 5aa0efdb9), decyzja właściciela 2026-12-23 o dziale D5.

## KONTEKST I STAN PRZED
- Baza: 5aa0efdb94417e67f092d17a29505f7cdf74b92e (tip rust-port-wip/civ3-claude-20261220).
- check-runs na tipie: total_count 0. Tip zmienia tylko dokumentację, a workflow mają filtry paths. Brak przebiegu NIE oznacza zielonego.
- Workflow w repo: frontend-v2.yml, rust-engine.yml, rust-renderer.yml, tauri-windows.yml.
- Ostatnie przebiegi na wip: rust-engine 51204577778 (f668ff23a, failure); rust-renderer 51257829252 (66d56854c, success); frontend-v2 51129728777 (c2aae11a9, success); tauri-windows 50624195667 (659faae09, success, workflow_dispatch).
- Seria przebiegów o nazwie „.github/workflows/rust-renderer.yml” (failure, 2026-12-22) oznacza plik workflow odrzucony przez GitHub.
- Web pin 07d2fbd72: nie dotyczy (temat nie przenosi zachowania gry).

## GOAL
Istnieje sprawdzony raport stanu każdego z 4 workflow CI dla tipu wip, z listą czerwonych jobów/kroków i dowiedzioną przyczyną każdego.

## KRYTERIA KOŃCA — binarne
K1. Dla każdego z 4 workflow: ostatni miarodajny przebieg na wip (run id, SHA, data, wynik), wynik każdego joba oraz lista plików z filtra paths zmienionych między SHA przebiegu a bazą (git diff --name-only). Gdy lista niepusta: wynik oznaczony „nieaktualny dla tipu”.
K2. Każdy czerwony job: nazwa kroku, nazwy padających testów lub błąd oraz cytat z logu (gh api .../actions/jobs/<id>/logs).
K3. Każda czerwona pozycja ma przyczynę dowiedzioną logiem lub kodem (plik:linia); hipoteza jest jawnie oznaczona jako hipoteza.
K4. Dla każdej czerwonej: czy baza zawiera już naprawę (commit + git merge-base --is-ancestor), czy nadal otwarta; oraz która pozycja D5 ją pokrywa albo „kandydat”.
K5. Czy historia odróżnia awarię od anulowania (cancelled przez concurrency) i od niepoprawnego pliku workflow.
K6. Czas każdego joba z ostatniego miarodajnego przebiegu.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223/** — nic poza tym. Zmian w .github/ i kodzie brak.

## BRAMKI
git diff --check; git diff --name-only 5aa0efdb94417e67f092d17a29505f7cdf74b92e..HEAD tylko w allowliście. Cargo i npm: pominięte (temat odczytowy).

## IZOLACJA
Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-odczyt, gałąź lokalna claude-wip/d5-ci-odczyt-stan, baza jawna jak wyżej.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz nazywania zielonym workflow, który nie biegł na zmienionych plikach. Zakaz podawania przyczyny z tytułu commita lub pamięci: wyłącznie z logu albo kodu. Niedostępny log = „nieustalone”.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator wskazuje konkretną pozycję raportu i poprawkę; Obrona poprawia na tej samej gałęzi, to samo ID. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Rerun CI w tym temacie: nie. Operator, Evaluator i FC nie pushują; push gałęzi -fc robi dział po FC.

## OBIEG
Operator → Evaluator → Obrona (gdy zarzuty) → Final Control → push rust-port-wip/claude-d5-ci-odczyt-stan-fc → meldunek do orkiestratora.

## DOPISEK 2026-12-23 (runda 1, przed oceną Evaluatora)
- ŚCIEŻKA: od etapu Evaluatora A (Workflow) — zgoda właściciela wpisana w sesji D5. Etap Operatora (66353bcc2) przebiegł ścieżką B.
- MODEL + EFFORT: Operator rundy 1 — opus/low (wykonane). Evaluator, Obrona i Final Control — haiku/low; dyspozycja właściciela przekazana przez orkiestratora: prace nie-3D idą na haiku na wszystkich etapach.
- Dwa wcześniejsze przebiegi Evaluatora zatrzymane przez dział przed werdyktem (zmiana ścieżki, potem modelu); nie powstał żaden raport, runda i ID bez zmian.
- GOAL, kryteria i allowlista bez zmian.

## KOREKTA 2026-12-23 (runda 1, przed oceną Evaluatora)
- EFFORT: Evaluator, Obrona i Final Control — haiku/HIGH (korekta orkiestratora; zastępuje haiku/low z dopisku wyżej). Przebieg Evaluatora na haiku/low zatrzymany przed werdyktem, bez raportu; runda i ID bez zmian.
