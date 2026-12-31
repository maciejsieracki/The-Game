STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231
GOAL: Wszystkie śledzone skrypty *.sh z .github/ i tools/ przechodzą shellcheck w CI; nowy skrypt jest obejmowany automatycznie.
ZMIANY/COMMIT: commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-shellcheck, gałąź claude-wip/d5-shellcheck (pełny SHA w polu commit wyniku). Allowlista: .github/workflows/actionlint.yml (zmieniony), .github/scripts/shellcheck-sledzone.sh (nowy), tools/bramki-przed-push.map.json (zmieniony, mapa bramek), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-SHELLCHECK-SKRYPTY-20261231/10-operator-r1.md (nowy). Brak zmian w gra/, brak zmian w skryptach testowych (*.test.sh zachowują treść).
BAZA: 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a (merge-base potwierdzony).

## K1: spis śledzonych *.sh (128 plików, git ls-files)

Zakres obowiązkowy (.github/ i tools/), 10 plików (9 istniejących + nowy shellcheck-sledzone.sh), decyzja: OBEJMUJĘ wszystkie:
- .github/scripts/apt-install.sh, apt-install.test.sh, playwright-deps.sh (wcześniej sprawdzane w actionlint.yml)
- .github/scripts/fmt-check-batches.sh, web-pins.sh, web-pins.test.sh (wcześniej NIE sprawdzane)
- tools/clean-test-binaries.sh, clean-test-binaries.test.sh, tools/cloud-setup.sh (wcześniej NIE sprawdzane)

Poza zakresem, tylko spisane (decyzja: NIE obejmować, nie zmieniano):
- dyspozycje/autobot/runs/**: 107 plików (dowody i pomiary historycznych rund, nie są częścią CI)
- rust-port/: 9 plików (testy engine/renderer, web_compare, fixtures; obsługiwane przez działy rust-port)
- src-tauri/frontend-v2/tools/native-harness/: 2 pliki (run.sh, run-gpu3d-proba.sh)
- gra-robocza/tools/odtworz-srodowisko.sh: 1 plik (gra/-zależny obszar roboczy)

## K1: wynik shellcheck PRZED (shellcheck 0.9.0, lokalnie)
- Zakres .github/ + tools/ (9 istniejących plików, bez nowego skryptu): 0 findingów.
- Cały repo (128 plików): 27 plików z findingami, WSZYSTKIE poza zakresem: 24 w dyspozycje/, 2 w rust-port/, 1 w src-tauri/. Pełna lista z liczbami: /tmp/claude-0/s/978716030049/scratchpad/d5sc/przed-census.txt

Wniosek K1: problem nie był w treści skryptów, tylko w liście: CI sprawdzał 3 z 9 plików, a 6 pozostałych (w tym web-pins.sh, fmt-check-batches.sh, tools/*.sh) nie miało żadnej kontroli shellcheck.

## K2: poprawki bez zmiany zachowania
Nie były potrzebne poprawki kodu skryptów: wszystkie 9 plików były czyste już przed zmianą. Nie dodano żadnego wyłączenia reguł (ani w linii, ani na plik). Testy skryptów przed i po zmianie zielone (apt-install.test.sh, web-pins.test.sh, clean-test-binaries.test.sh: 85 ok, 0 FAIL).

## K3: lista wyznaczana z git ls-files, paths obejmują pliki
- Nowy .github/scripts/shellcheck-sledzone.sh: lista = `git ls-files -- '.github/*.sh' 'tools/*.sh'` (pathspec git '*' obejmuje podkatalogi), shellcheck na całej liście, błąd gdy lista pusta.
- actionlint.yml: krok "Shellcheck wszystkich śledzonych skryptów .github i tools" wywołuje ten skrypt; krok apt-install zostawia tylko test bash (shellcheck z niego usunięto, bo jest w kroku zbiorczym, bez duplikatu).
- paths (push i pull_request) rozszerzone o "tools/**/*.sh" (wcześniej tylko .github/**, więc zmiana tools/*.sh nie uruchamiała kontroli).
- Mapa bramek (tools/bramki-przed-push.map.json): nowa bramka "shellcheck-sledzone" (ta sama komenda co CI), reguła wzorce [".github/**", "tools/**/*.sh"], lokalne dla actionlint.yml. Test K2 mapy wymagał tego, bo ścieżka tools/**/*.sh nie miała lokalnej bramki.

MUTACJA (dowód czerwieni): tymczasowy plik tools/zz-m.sh z błędem (echo $1 | grep x; rm $UNSET_VAR_X), dodany `git add -N`, uruchomiony skrypt shellcheck-sledzone: exit code != 0 (SC2086 w pliku z listy). Plik usunięty, `git rm --cached` wykonany, git status czysty poza zmianami tematu.

## K4: bramki
- shellcheck (zakres .github/ + tools/, lista z ls-files, 10 plików łącznie z nowym skryptem): PO = 0 findingów, rc 0.
- actionlint -no-color (cały repo): rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: PRZED nie był uruchamiany w tym samym stanie; PO: 715 tests, 715 pass, 0 fail. Pierwsza próba po zmianie samego actionlint.yml dała 1 fail (test mapy K2: ścieżka tools/**/*.sh bez lokalnej bramki), naprawiony przez wpis w mapie; wynik końcowy zielony.
- testy *.test.sh: apt-install.test.sh rc 0, web-pins.test.sh rc 0 (all passed), tools/clean-test-binaries.test.sh rc 0 (85 ok, 0 FAIL).
- KOD-EN: node tools/i18n/check-new-code-en.mjs --base 58adcf5e2ec743bfd2f44864f6b59b5ca8e78e8a. Pomiar operatora (commit 62ddadf) był BŁĘDNY w raporcie: wynik faktyczny PRZED poprawką = rc 1, 3 hity (actionlint.yml:80-82, polskie znaki). Po poprawce 22b4fe7db0 (zarzut 1 Evaluatora): rc 0, 0 hit, 0 warning, 28 linii dodanych w zakresie.
- git diff --check: rc 0.

## Pomiar PO (skrót)
- Zakres: 10 plików (9 istniejących + nowy skrypt), 0 findingów, lista dynamiczna.
- Cały repo shellcheck: nie zmieniano plików poza zakresem; wynik tych plików jak PRZED.

## Uwagi / ograniczenia
- Lokalny shellcheck to 0.9.0; runner ubuntu-latest ma nowszą wersję i może zgłosić nowe reguły. Ryzyko niskie, bo wszystkie 9 plików czyste także w 0.9.0, ale wynik CI jest ostateczny po push (push poza zakresem tego tematu).
- Pliki poza zakresem (27 z findingami) NIE są objęte kontrolą; tematu nie rozszerzano na dyspozycje/ i rust-port/ zgodnie z dispatch.
- Nowy skrypt .github/scripts/shellcheck-sledzone.sh wymaga commitu, żeby ls-files go zobaczył; lokalnie użyto git add -N.
- Brak node_modules w worktree: nie były potrzebne (testy frontendu nie uruchamiane).
- Worktree tematu NIE usunięto (wymóg dispatch).

BLOKADY: brak. (Poza zakresem tematu: w tym samym repo istnieją inne worktree z gałęziami d5-chunks, d5-grupy-stabilne; nie dotykano ich.)
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja pomiarów PRZED/PO i mutacji), następnie Final Control. Orkiestrator decyduje o integracji; Operator nie integruje.
DEPLOY/PUSH: NIE WYKONANO
