# 14 Operator, runda 2 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba). K1 lista jobów z testami; K2 wyjście do pliku (tee/run-logged, pipefail, kod zachowany), upload tylko przy failure(), akcja przypięta SHA; K3 test/strażnik reguły, actionlint, tools/*.test.mjs, git diff --check, rust-testy-po-lint zielony.
ZMIANY/COMMIT: gałąź claude-wip/d5-logi, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logi, baza wejściowa 1c798e40b3 (stan po obronie r1).
  Commit kodu rundy 2: 5f107a674b ("D5-167 runda 2: logi testow w rust-renderer, tauri-gpu3d (ignorowane) i tools-testy").
  Commit raportu: ten plik, osobny commit po commicie kodu (SHA końcowego commita: patrz pole commit w wyniku orkiestracji).
  Pliki kodu (allowlista: .github/workflows/**, tools/**, katalog runu):
  - .github/workflows/rust-renderer.yml: job linux, krok "Tests (feature gpu, ...)" (:156-164) owinięty przez run-logged.sh (nazwa gpu-tests, set -eo pipefail zachowane); grep SKIPPED czyta ${RUNNER_TEMP}/test-logs/gpu-tests.log; nowy ostatni krok "Test logs (only on failure)" (if: failure(), upload SHA b7c566a772e6b6bfb58ed0dc250532a479d7789f, path ${{ runner.temp }}/test-logs/). Finding 1 zamknięty.
  - .github/workflows/tauri-gpu3d.yml: job ignorowane, krok "Run the listed #[ignore] tests..." (:357) owinięty run-logged.sh (nazwa ignorowane-tests); nowy ostatni krok "Test logs (only on failure)" z if: failure(), name test-logs-ignorowane-${{ strategy.job-index }}-..., ten sam SHA i path. Job gpu3d bez zmian (ma własny upload failure() gpu3d-tests.log). Finding 2 zamknięty.
  - .github/workflows/tools-testy.yml: job tools-testy: pętla node --test idzie przez run-logged.sh (nazwa node-test-<ścieżka z zamienionymi znakami>, log każdego pliku w ${RUNNER_TEMP}/test-logs/<nazwa>.log zamiast mktemp; mktemp i rm usunięte, bo log ma zostać do uploadu); krok clean-test-binaries.sh owinięty run-logged.sh (nazwa clean-test-binaries, sprawdzenie ^  SKIP czyta log z test-logs); nowy ostatni krok "Test logs (only on failure)". Finding 3 zamknięty.
  - tools/ci-logi-guard.mjs: EXEMPT_FILES = pusta Map (finding 3 i 4). Nowe EXEMPT_LINES: wyjątek na poziomie linii dla tauri-gpu3d.yml, job gpu3d, dokładny tekst linii cargo test (:213, tee/pipefail, własny upload failure() w jobie) — finding 4, wariant "wyjątek na poziomie linii". TEST_COMMAND rozszerzony o node "$GITHUB_WORKSPACE/tools/ignorowane-testy.mjs" --uruchom (cudzysłów i zmienna przed ścieżką; --straznik nie jest testem). Finding 2 (strażnik nie widzi joba ignorowane) zamknięty.
  - tools/ci-logi.test.mjs: 4 nowe testy (16/16): niewinięte ignorowane --uruchom to naruszenie; owinięte z uploadem ostatnim krok przechodzi; --straznik nie jest testem poleceniowym; linia gpu3d zwolniona tylko w jobie gpu3d tauri-gpu3d.yml (w innym jobie i w innym pliku to naruszenie).
  - Brak zmian w gra/, brak zmian w WERSJE.md, brak git add -A (commit kodu: pięć jawnych plików).

ODPOWIEDZI NA FINDINGS FC r1 (dispatch rundy 2, pkt 1-6):
  - Pkt 1 (rust-renderer linux): NAPRAWIONE. Test wrapped, upload if: failure() ostatni krok, SHA b7c566a7, path test-logs; rust-renderer.yml usunięty z EXEMPT_FILES (pusta mapa). Test syntetyczny: "an unwrapped test command is a violation" pokrywa regułę; repo przechodzi strażnika.
  - Pkt 2 (ignorowane): NAPRAWIONE. Owinięte przez run-logged.sh, failure()-only upload ostatnim krokiem joba; TEST_COMMAND rozszerzony o cudzysłów przed ścieżką; testy: "an unwrapped ignored-tests run with the quoted workspace path is a violation", "a wrapped ignored-tests run with the failure-only upload as last step passes".
  - Pkt 3 (tools-testy): NAPRAWIONE. Log każdego pliku w test-logs (zamiast mktemp), run-logged.sh, upload failure() ostatnim krokiem; tools-testy.yml usunięty z EXEMPT_FILES. Zachowane wypisywanie błędów (cat "$log" przy czerwonym pliku). Uwaga: log pliku to test-logs/node-test-<ścieżka>.log, nie mktemp; to celowe, żeby log trafiał do artefaktu.
  - Pkt 4 (tauri-gpu3d): NAPRAWIONE wariantem "wyjątek na poziomie linii :213": EXEMPT_LINES z dokładnym tekstem linii i job gpu3d; EXEMPT_FILES nie zawiera już tauri-gpu3d.yml. Reguły 2 nie stosuję do gpu3d, bo ten job nie ma run-logged (ma własny mechanizm tee + upload gpu3d-tests.log).
  - Pkt 5 (korekta odpowiedzi): przyjęte. Plik tauri-gpu3d.yml był zmieniony w r1 (upload :280-287), a numer reguły 4 to tools/ci-logi-guard.mjs:105-115. Ta runda nie powtarza fałszywej tezy "tauri-gpu3d.yml nie zmieniono".
  - Pkt 6 (bramki po poprawkach): wykonane, wyniki poniżej. EXEMPT_FILES jest pusty.

TESTY (dokładne wyniki, lokalnie w worktree, bez CI):
  - node tools/ci-logi-guard.mjs (EXEMPT_FILES pusty): "ci-logi-guard: ok (14 workflows, 32 jobs)", rc=0. Przed poprawką tej rundy na tej samej bazie: rc=1 (tools-testy:99 i :167; ignorowane:357), co potwierdza, że strażnik łapie wcześniej niewidoczną lukę.
  - node --test tools/ci-logi.test.mjs: tests 16, pass 16, fail 0 (poprzednio 12).
  - find tools -name '*.test.mjs' | xargs node --test: tests 884, pass 884, fail 0, cancelled 0, skipped 0, todo 0, rc=0 (r1 zmierzone 880; +4 nowe testy).
  - Ekstrakt kroku "Run every tools test file" z tools-testy.yml uruchomiony lokalnie (GITHUB_WORKSPACE=worktree, RUNNER_TEMP=katalog tymczasowy): "Files run: 26 of 26. Tests: 884, pass: 884", rc=0; w test-logs powstało 26 plików logów node-test-*.log.
  - node tools/rust-testy-po-lint.mjs: violations=0, jobs=32, test-steps-after-lint=12, rc=0.
  - actionlint .github/workflows/*.yml: rc=0.
  - shellcheck .github/scripts/run-logged.sh: rc=0 (plik nie zmieniony w tej rundzie).
  - git diff --check (tracked zmiany): rc=0.
  - Pozostałe bramki z r1 (mutacja shell: bash, run-logged PIPESTATUS, exit 4 -> rc=4) nie zmieniły się w kodzie; ci-logi.test.mjs obejmuje je ponownie w 16/16.
  - Cargo: nie uruchamiano w tej rundzie (zmiany są w YAML i w JS/mjs); katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia. Natywna aplikacja Tauri nie była uruchamiana.
  - Gra: nie dotknięta (web tylko git show, pin 07d2fbd72 nie był potrzebny do rozstrzygnięć tej rundy).

K1 (lista jobów z testami) po poprawkach: wszystkie joby z linią testową są owinięte run-logged.sh i mają failure()-only upload jako ostatni krok, poza jobem gpu3d (wyjątek na poziomie linii, własny upload failure() gpu3d-tests.log) oraz msrv w rust-renderer (tylko cargo test --no-run, nie jest testem).

BLOKADY:
  - Zielony wynik i upload artefaktu w GitHub Actions nie są zmierzone (brak CI; push zakazany). To jest K2/K1 "niemierzalne lokalnie".
  - Zachowanie sudo w kroku clean-test-binaries.sh (run-logged opakowuje sudo env ...) nie zostało uruchomione lokalnie (brak sudo w tej sesji); zmiana jest mechaniczna: kolejność, log i kod wyjścia jak wcześniej.
  - Zachowanie shell: bash na windows-latest bez zmian w tej rundzie (joby windows nie są przedmiotem poprawek r2).
  - Brak DECISION_REQUIRED.

RUNDY: 2/10
NASTĘPNY KROK: Evaluator r2 (ta sama gałąź claude-wip/d5-logi, to samo ID), następnie Final Control. Integracja i READY_FOR_DEPLOY: nie w tej roli.
DEPLOY/PUSH: NIE WYKONANO
