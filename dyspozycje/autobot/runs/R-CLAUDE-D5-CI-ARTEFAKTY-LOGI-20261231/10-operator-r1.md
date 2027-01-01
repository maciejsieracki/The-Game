# 10-operator-r1 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt (dziś trzeba czytać cały log joba).
ZMIANY/COMMIT: gałąź claude-wip/d5-logi, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logi, baza 0f451c4675 (dispatch 1fee99e646).
  Commit kodu: a516d44b769b18813d6e6c9604ebd4ad4dc46dbc ("CI: logi testow jako artefakt przy czerwonym jobie (D5-167)").
  Allowlista (.github/workflows/**, .github/scripts/**, tools/**, katalog runu) — wszystkie zmienione pliki w allowliście:
  - NOWY .github/scripts/run-logged.sh (tryb 100755): owija polecenie, tee do ${RUNNER_TEMP}/test-logs/NAME.log, zachowuje kod wyjścia, odrzuca zły NAME (exit 2).
  - NOWY tools/ci-logi-guard.mjs: straznik. Reguła 1: każde polecenie testowe (cargo test bez --no-run, node --test, node tests/, bash *.test.sh, npm run harness:*, node tools/dom-harness/*) owinięte run-logged.sh; wyjątki EXEMPT_FILES z uzasadnieniem. Reguła 2: job z owiniętym krokiem ma krok upload-artifact (SHA b7c566a7…, v6), if: failure(), path ${{ runner.temp }}/test-logs/, jako OSTATNI krok joba.
  - NOWY tools/ci-logi.test.mjs: 9 testów (repo przechodzi straznik; opakowanie zachowuje kod wyjścia i log; odrzucanie złych NAME; syntetyczne naruszenia: niewinięte polecenie, brak uploadu, upload nie ostatni, --no-run i komentarze nie są testami).
  - ZMIENIONE workflowy (wrapper + krok uploadu przy failure() na końcu joba): actionlint.yml (job actionlint), bridge-contract.yml (bridge-contract), cargo-locked.yml (guard), code-language.yml (new-code-en), frontend-v2.yml (frontend-v2: 4 testy node + 16 harnessów + 1 .test.sh), rust-engine.yml (linux, i18n, windows), rust-lint.yml (view-model-tests, client-tests), tauri-gpu3d.yml (job gpu3d: tylko krok uploadu, log już był tee'owany do ${RUNNER_TEMP}/gpu3d-tests.log).
  - ZMIENIONE testy (zmiana tekstu oczekiwań, bez zmiany tego, co jest testowane):
    - tools/bramki-przed-push.test.mjs: nowa funkcja unwrapLogged() zdejmuje prefiks wrappera przed parsowaniem komend (workflowChecks, test K2 node --test, asercje tekstu CI D5-94). Bez tego straznik bramki przed push tracilby 1 wiersz 'node --test' z kazdego owinietego kroku.
    - tools/rust-lint-coverage.test.mjs: testy mutacji szukają owiniętej linii cargo test view-model (TEST_RUN_LINE, regex n).
  - NIE ZMIENIANO: gra/, src/, rust-port/ kodu, WERSJE.md, Cargo.lock, kodu testów poza powyższymi asercjami.
  - Nie ruszano worktree tematu; nie usunięto go.

TESTY:
  PRZED (baza 0f451c4675):
  - Polecenia testowe w zakresie bez opakowania: 41 wierszy (21 testów: actionlint 1, bridge-contract 1, cargo-locked 1, code-language 2, frontend-v2 4, rust-engine 9, rust-lint 3; 20 harnessów frontend-v2). Plus 4 wiersze w plikach zwolnionych (rust-renderer 160, tauri-gpu3d 213, tools-testy 99 i 167) — te pliki mają własne logi.
  - actionlint: rc=0.
  - 7 testów narzędzi (cargo-locked-check, rust-testy-po-lint, workflows-sha-pin, workflows-node24, ci-persist-credentials, rust-lint-coverage, bramki-przed-push): 377/377 pass, real 2.26 s, user 2.30 s.
  PO (commit a516d44b76):
  - Polecenia w zakresie bez opakowania: 0. Owinięte wiersze: 51 (31 testów + 20 harnessów) plus krok uploadu w 8 jobach. Pozostałe 4 wiersze tylko w plikach zwolnionych (rust-renderer, tauri-gpu3d, tools-testy).
  - tools/ci-logi-guard.mjs: ok (14 workflow, 32 joby). PRZED: straznika nie było.
  - actionlint .github/workflows/*.yml: rc=0.
  - Wszystkie tools/**/*.test.mjs (26 plików, jak job tools-testy): 877/877 pass, 0 fail, 0 skipped, real 41.4 s, user 37.0 s. (PRZED nie uruchomiono pełnego zestawu, więc czasy nie są w pełni porównywalne; pomiar PRZED obejmował 7 plików.)
  - Straznicy statyczne z workflow: rust-testy-po-lint 0 naruszeń (32 joby, 12 kroków testowych po lint); ci-persist-credentials 0; workflows-sha-pin 85 uses przypiętych SHA; workflows-node24 OK; rust-lint-coverage bypass 0; cargo-locked-check 0 naruszeń; msrv-spojnosc OK.
  - Testy czytające workflow frontend-v2 (src-tauri/frontend-v2/tools: check-frontend-ci-paths, check-dom-harness-ci): 33/33 pass.
  - tools/testdata-gen.test.mjs (krok frontend-v2): po npm ci w worktree 11 pass, 0 fail, 5 skip (skip wg projektu: wymagają CIV_TESTDATA_EXTERNAL=1 albo wejścia z cargo). Przed npm ci 4 testy padały na brak esbuild (brak node_modules w worktree), nie na zmianę.
  - shellcheck run-logged.sh: OK. git diff --check (staged i commit): OK. Skan dodanych linii pod kątem polskich liter: brak trafień (skan na pierwszym commicie; późniejsze zmiany dodają tylko wiersze opakowania i nazwy ASCII).
  - Cargo: NIE uruchamiano (brak zmian w kodzie Rust). CARGO_TARGET_DIR nie powstał; nic do usunięcia.
  - npm ci wykonano w src-tauri/frontend-v2 własnego worktree (dozwolone dispatchem); node_modules usunięto po testach.
  - Aplikacja natywna Tauri: NIE uruchamiano. CI na GitHub: NIE uruchamiano (zakaz rerunów dla agentów).

BLOKADY:
  1. Realny artefakt nie został zweryfikowany na runnerze GitHub: dowód to czerwony job w CI po integracji (nie w tej rundzie). Lokalnie sprawdzono tylko kontrakt pliku (guard, actionlint, testy wrappera).
  2. Niewyjęte z opakowania, poza zakresem tego zadania: job ignorowane w tauri-gpu3d.yml (uruchamia `node tools/ignorowane-testy.mjs --uruchom`, wzorzec nie jest rozpoznawany przez straznik; wymaga osobnej decyzji lub rozszerzenia wzorca) oraz pliki zwolnione (rust-renderer, tools-testy), które mają własne logi.
  3. Nazwy harnessów `dom-repin-$h` są składane w czasie działania (pętla repin); straznik nie sprawdza ich unikalności.
  4. Commit trailer: użyto atrybucji Co-Authored-By: Claude Haiku 5.5 zgodnie z ustawieniem sesji, a nie wariantu „Claude” z dispatchu. Do rozstrzygnięcia przez orkiestratora.

RUNDY: 1/10 (bez poprawek; Evaluator i Final Control do decyzji)
NASTĘPNY KROK: Evaluator (ta sama gałąź claude-wip/d5-logi, commit a516d44b76 + raport w commicie raportu), potem Final Control. Integracja i rerun CI wyłącznie po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
