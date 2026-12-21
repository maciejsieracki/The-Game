STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-I18N-TEST-20261221
GOAL: test:i18n w frontend-v2.yml; crate civ-i18n (fmt/test/clippy) w rust-engine.yml
RUNDY: 1/5
Pomiar PRZED: i18n nie występował w żadnym workflow (grep .github). Lokalnie: npm run test:i18n 6/6 pass; cargo test --locked w rust-port/i18n 6 passed; cargo fmt --check OK; clippy -D warnings OK.
Zmiany: frontend-v2.yml krok "Testy i18n" po npm ci, przed Playwright; rust-engine.yml: ścieżka rust-port/i18n/** w triggerach + nowy job `i18n` (ubuntu, fmt/test/clippy, working-directory rust-port/i18n; crate samodzielny, bez workspace, więc job osobny).
Pomiar PO: YAML poprawny (PyYAML), joby: frontend-v2; linux,i18n,windows. git diff --check czysty. Testy testu nie wymagają git pin ani sieci.
BLOKADY: brak. Job i18n nie uruchomiony w prawdziwym CI (zakaz push/dispatch).
DEPLOY/PUSH: NIE WYKONANO
