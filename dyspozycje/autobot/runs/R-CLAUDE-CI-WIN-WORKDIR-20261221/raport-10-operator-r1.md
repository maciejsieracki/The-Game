STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-WIN-WORKDIR-20261221
GOAL: krok "Disable autocrlf" w jobie windows nie pada przed Checkout
ZMIANY/COMMIT: .github/workflows/rust-engine.yml (+1 linia: working-directory: . w kroku Disable autocrlf); cb55f704fe5ef2b2ed5639da1acf214509460162 (claude-wip/ci-win-workdir). Job linux już miał working-directory: . w kroku przed Checkout (Free disk space) - bez zmian.
TESTY: PRZED: krok bez working-directory (dziedziczy rust-port/engine, nieistniejący przed checkoutem). PO: python yaml parsuje, krok ma working-directory '.', git diff --check OK; actionlint niedostępny (NIE_ZMIERZONO). Realny CI: odczyt orkiestratora po pushu.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
