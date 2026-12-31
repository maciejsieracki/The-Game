STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CANCEL-WIP-20261231
GOAL: Na gałęzi rust-port-wip/civ3-claude-20261220 trwający przebieg CI dobiega do końca; nowszy push go nie anuluje. Na innych gałęziach zachowanie bez zmian. Strażnik w tools/ pilnuje reguły.
ZMIANY/COMMIT: commit e05b7f30bc693a1f51e8b8818a8e44aaab8d5ffa na gałęzi claude-wip/d5-ci-cancel (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-cancel), baza 5c0d709ef8.
Allowlista (14 plików): .github/workflows/{actionlint,bridge-contract,cargo-locked,dependency-audit,frontend-v2,msrv,rust-engine,rust-lint,rust-renderer,tauri-gpu3d,tauri-windows-check,tauri-windows,tools-testy}.yml (cancel-in-progress: true -> ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}, plus jednoliniowy komentarz nad concurrency), tools/ci-cancel-wip.test.mjs (nowy strażnik).
code-language.yml NIE zmieniony: już ma regułę zdarzenia (${{ github.event_name == 'pull_request' }}); push na wip dostaje grupę z run_id, więc nigdy nie jest anulowany.
Dla K1 wszystkie 14 workflow z concurrency sprawdzone: 13 z literalnym true przerobione, code-language zostaje z wyjątkiem.

PRZED (pomiar):
- grep cancel-in-progress: 13 linii literalnych true, 0 linii z regułą wip.
- actionlint: real 0,643 s, user 0,771 s, sys 0,134 s.

PO (pomiar):
- 13 linii z regułą wip, 0 literalnych true (grep -n 'cancel-in-progress: true' pusty).
- actionlint: real 0,653 s, user 0,682 s, sys 0,217 s (ten sam poziom; zmiana wyrażenia nie kosztuje).
- node --test tools/ci-cancel-wip.test.mjs: 5/5 pass, real 0,238 s (user 0,080 s).

TESTY:
- actionlint -no-color: OK (zero błędów), po zmianie.
- node --test dla każdego tools/**/*.test.mjs (23 pliki, pętla jak w tools-testy.yml): 23 pliki, 0 niezdanych, wall 71 s.
- ci-persist-credentials.test.mjs + workflows-node24.test.mjs: 20/20 pass.
- Mutacje w ci-cancel-wip.test.mjs (w pamięci, kopia zawartości, bez zapisu na dysk): literal true w tools-testy.yml -> czerwone (1 naruszenie); inny ref w msrv.yml -> czerwone; literal true w code-language.yml -> czerwone.
- git diff --cached --check: OK.
- Cargo: nie uruchamiany (zmiany tylko YAML i node), więc prywatny CARGO_TARGET_DIR nie powstał i nie było czego usuwać.
- npm: nie uruchamiany (tools/ nie wymagają node_modules).

BLOKADY: brak techniczny. Uwaga do K4 (dokumentacja): GitHub trzyma co najwyżej jeden oczekujący przebieg w grupie concurrency. Na wip przebiegi nie są anulowane, więc trwający dobiega do końca, ale kolejne pushe w trakcie kolejki zastępują oczekujący przebieg (ten sam ref = ta sama grupa). Pośrednie SHA mogą więc nie dostać przebiegu. To ograniczenie GitHub, nie zmiana tematu.
Uwaga: sam komentarz w tauri-gpu3d.yml (linie 127-129) nadal mówi ogólnie "cancel-in-progress is true"; zdanie jest prawdziwe dla innych gałęzi, nie zmieniano go.
Nie zrobiono: push, merge, PR, zmian w gra/, uruchomienia rerunów CI, natywnej aplikacji Tauri.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (R-CLAUDE-D5-CI-CANCEL-WIP-20261231, runda 1) sprawdza commit e05b7f30bc i powyższe pomiary; Final Control po werdykcie PASS; integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
