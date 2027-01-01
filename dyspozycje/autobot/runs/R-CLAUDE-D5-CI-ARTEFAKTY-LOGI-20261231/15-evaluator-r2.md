# 15 Evaluator, runda 2 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba). K1 lista jobów z testami; K2 wyjście do pliku (tee/run-logged, pipefail, kod zachowany), upload tylko przy failure(), akcja przypięta SHA; K3 test/strażnik reguły, actionlint, tools/*.test.mjs, git diff --check, rust-testy-po-lint zielony.
ZMIANY/COMMIT: oceniany commit cb4bedb7901d2d41fc191b49a1e943954b6c86e0 (gałąź claude-wip/d5-logi; kod w 5f107a674b, raport operatora w cb4bedb790). Diff względem bazy 0f451c4675: 19 plików, wszystkie w allowliście (.github/workflows/**, .github/scripts/run-logged.sh, tools/ci-logi-guard.mjs, tools/ci-logi.test.mjs, tools/bramki-przed-push.test.mjs, tools/rust-lint-coverage.test.mjs, katalog runu). Brak zmian w gra/, src/, rust-port/, Cargo.*, WERSJE.md. git diff --check: rc=0. Tryb run-logged.sh: 100755. Evaluator nie commitował i nie zmieniał kodu.
TESTY (świeży worktree detached na cb4bedb790, usunięty po ocenie):
  - node tools/ci-logi-guard.mjs: "ok (14 workflows, 32 jobs)", rc=0.
  - node --test tools/ci-logi.test.mjs: 16/16 pass.
  - find tools -name '*.test.mjs' | xargs node --test: tests 884, pass 884, fail 0, skipped 0, cancelled 0.
  - node tools/rust-testy-po-lint.mjs: jobs=32, test-steps-after-lint=12, violations=0, rc=0.
  - node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs: 298/298 pass.
  - actionlint .github/workflows/*.yml: rc=0. shellcheck .github/scripts/run-logged.sh: rc=0.
  - Mutacje strażnika (kopia workflows w katalogu scratch): (a) owinięcie usunięte z rust-engine.yml linux parity → rc=1 (wykryte); (b) usunięte "shell: bash" z kroków windows → rc=1, 4 naruszenia (wykryte); (c) upload if: failure() zamieniony na always() → rc=1 (wykryte).
  - Lista niezawiniętych poleceń testowych (grep po wszystkich workflow): jedyne pozostałe to tauri-gpu3d.yml:213 (job gpu3d, wyjątek liniowy z własnym logiem i uploadem failure(), ostatni krok joba) — zgodne z opisem. Nie znaleziono innych niezawiniętych cargo test / node --test / harness.
  - Akcja upload-artifact: 19 wystąpień, wszystkie przypięte do b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6 (spójne z resztą repo).
  - Cargo: nie uruchamiano — zmiany nie dotykają kodu Rust (zgodnie z raportem operatora). Aplikacja Tauri nie uruchamiana. Gra (web) tylko odczyt, nie potrzebny pin.

DEFEKTY (zakres tematu):

1. [important, regresja pokrycia bramki] Przy owinięciu poleceń testowych w run-logged.sh zmiana tekstu kroków wyłączyła je z ekstrakcji `workflowChecks` w tools/bramki-przed-push.test.mjs. Strażnik `unwrapLogged` (tools/bramki-przed-push.test.mjs:~592) usuwa wyłącznie prefiks `${{ github.workspace }}/.github/scripts/run-logged.sh NAME `, a kroki Windows używają formy `bash ../../.github/scripts/run-logged.sh NAME ...`, której nie rozpoznaje. Pomiar (ten sam test-plik, workflowChecks na bazie 0f451c4675 vs cb4bedb790):
   - rust-engine.yml: 19 → 15 sprawdzeń; utracone: windows|cargo test --locked --test parity_suite; windows|cargo test --locked --all-targets --no-fail-fast; windows|cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast; windows|cargo test --locked --release --bench engine_modules -- --nocapture (w bazie 7 sprawdzeń windows, teraz 3).
   - tools-testy.yml: 2 → 1; utracone: tools-testy|node --test "$file" >"$log" (linia tools-testy.yml:104 zmieniona na "$rl" "$name" node --test "$file", więc nie jest rozpoznana).
   - Razem sprawdzeń: 84 → 79. Żaden test nie wykrywa tego spadku (wszystkie 298 + 884 testów zielone), bo asercje bramki nie wymagają konkretnych kroków Windows.
   Skutek: lokalna bramka przed pushem przestaje widzieć 5 poleceń testowych CI; kolejne dodanie testu Windows bez lokalnej bramki nie zostanie zgłoszone. Naprawa (plik:linia):
   - tools/bramki-przed-push.test.mjs:~592 (LOGGED_PREFIX): rozszerzyć o opcjonalne `bash ` przed ścieżką oraz o ścieżkę względną `(?:\$\{\{ github\.workspace \}\}|\.\./\.\.)/\.github/scripts/run-logged\.sh` (i ewentualnie `"$rl"` w tools-testy.yml:104 — albo wyjąć z tej pętli z osobną asercją).
   - Dodać test: workflowChecks(rust-engine.yml) dla job windows zwraca 7 sprawdzeń (parity_suite, all-targets, suite_slow, clippy x2, bench --no-run, bench release), a tools-testy.yml zwraca polecenie node --test z pętli.
   - Po poprawce ponownie uruchomić: node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs oraz porównanie liczby sprawdzeń (84 w bazie wobec 84 po zmianie, bez utraconych pozycji).

NIE-DEFEKTY (sprawdzone, zgodne z kontraktem):
  - run-logged.sh: kod wyjścia z PIPESTATUS[0], set -uo pipefail, walidacja NAME, log dopisywany (tee -a), upload tylko przez if: failure() i jako ostatni krok każdego joba (strażnik to wymusza).
  - tools-testy.yml: awk czyta teraz log nazwany per plik; przy czerwonym pliku nadal `cat "$log"` i ::error::; test-logs/ zachowuje 26 logów.
  - rust-renderer.yml: grep SKIPPED czyta ${RUNNER_TEMP}/test-logs/gpu-tests.log (zaktualizowane); set -eo pipefail zachowane.
  - tauri-gpu3d.yml: job ignorowane — krok owinięty, upload failure() ostatni; artefakt nazwany per job-index (matrix). Job gpu3d: wyjątek liniowy EXEMPT_LINES dokładnie na tekst linii 213 w jobie gpu3d; upload failure() z gpu3d-tests.log jest ostatnim krokiem joba.
  - Windows (rust-engine.yml): shell: bash na 4 krokach; ścieżka względna ../../ zgodna z domyślnym working-directory rust-port/engine.

RYZYKA RESZTKOWE (nie zmierzone lokalnie, bez wpływu na werdykt):
  - Realny artefakt na runnerze GitHub nie jest zweryfikowany (brak CI; zakaz rerunów dla agentów). Wymaga czerwonego joba po integracji.
  - Windows: RUNNER_TEMP z backslashami (np. D:\a\_temp) w run-logged.sh pod Git Bash (mkdir -p / tee -a) — niezweryfikowane na windows-latest (zgodnie z blokadą 2 obrony r1).
  - Wykonanie clean-test-binaries.sh pod sudo nie uruchomione lokalnie (brak sudo).

BLOKADY:
  - Brak DECISION_REQUIRED. Brak blokad wymagających decyzji właściciela; defekt 1 jest naprawialny w zakresie allowlisty (tools/**).

RUNDY: 2/10 (ocena rundy 2; po FAIL wraca do Operatora z tym samym ID)
NASTĘPNY KROK: Operator r3: naprawić defekt 1 (tools/bramki-przed-push.test.mjs, ewentualnie tools-testy.yml:104), dodać asercję utraconych sprawdzeń, następnie Evaluator r3 i Final Control. Integracja i READY_FOR_DEPLOY: nie w tej roli.
DEPLOY/PUSH: NIE WYKONANO
