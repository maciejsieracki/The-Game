STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CLIENT-TESTY-DUBEL-20261230
GOAL: Każdy z 35 testów bridge (engine/src/bridge.rs, włączanych przez #[path] w sześciu binarkach klienta) biegnie w jobie klienta raz; żaden test nie znika.
ZMIANY/COMMIT: Runda 2 wykonuje „DOPISEK 2026-12-30, RUNDA 2”. Commity na gałęzi claude-wip/d5-client-dubel (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-client-dubel), baza 66617d9a764288f73b15d9e12358200277aa8ea4:
  - 27047333e1 (runda 1): .github/workflows/rust-lint.yml, job client-tests (bez zmian w tej rundzie).
  - 15df6a6ff8 (runda 2): tools/bramki-przed-push.map.json, wyłącznie dwa wpisy „rozbieznosci” dodane do wpisu "rust-lint.yml" (11 wstawień, 1 usunięcie przecinka w linii "lokalne"). Plik nie był przeformatowany. Zmiana wykonana ręcznie, nie przez JSON.stringify. Wzorce: "cargo test --locked --all-targets --no-fail-fast -- --skip" oraz "cargo test --locked --test engine_bridge_renderer". Każdy z uzasadnieniem w polu "powod".
  - Commit raportu rundy 2 jest kolejnym commitem (SHA w polu commit odpowiedzi strukturalnej).
  Allowlista rundy 2: tools/bramki-przed-push.map.json (dopisek), katalog runu. Bez zmian w kodzie produkcyjnym, testach klienta, Cargo.toml, gra/. Brak git add -A. Brak push, merge, PR, deployu.

TESTY:
- K1 (pomiar przed/po, bez zmian w tej rundzie): PRZED 293 wykonań w 8 binarkach, 118 unikalnych nazw, 35 nazw bridge w 6 binarkach każda (210 wykonań). PO krok 1 = 83 wykonania bez bridge, krok 2 = 35 wykonań bridge w engine_bridge_renderer. Razem 118 wykonań, 118 unikalnych nazw, dubli bridge 0. Zbiory nazw bez braków i bez nowych. Pliki: /tmp/claude-0/s/978716030049/scratchpad/d5/ (pre-pairs.tsv, post-names.txt). Czas jednorazowy: PRZED 11 min 17 s, PO 6 min 9 s + 1 min 37 s.
- K2 (granice): spełnione; w rundzie 2 zmieniony wyłącznie plik mapy bramek.
- K3 (mutacja z rundy 1, kod testów i workflow nie zmienione w tej rundzie): wstrzyknięty panic! w bridge test → cargo test --test engine_bridge_renderer "bridge::" exit 101, job czerwony. Strażniki ponownie w tej rundzie: tools/rust-lint-coverage.mjs rc=0; tools/rust-testy-po-lint.mjs rc=0; tools/cargo-locked-check.mjs rc=0.
- K4 (runda 2, w całości):
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 728 testów, 728 pass, 0 fail (rc=0). W rundzie 1 był 1 FAIL (K2 w tools/bramki-przed-push.test.mjs), teraz zielony. Osobno node --test tools/bramki-przed-push.test.mjs: 66 pass, 0 fail.
  - cargo +1.100.1 test --locked --all-targets --no-fail-fast -- --skip "bridge::": rc=0, 83 passed, 0 failed (9 binarek).
  - cargo +1.100.1 test --locked --test engine_bridge_renderer "bridge::": rc=0, 35 passed, 0 failed.
  - cargo +1.100.1 fmt --all -- --check: rc=0.
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: rc=0.
  - actionlint -no-color .github/workflows/rust-lint.yml: rc=0.
  - tools/i18n/check-new-code-en.mjs --mode error --base 66617d9a764288f73b15d9e12358200277aa8ea4 --push: 0 hit, 0 warning, 13 linii dodanych w 1 pliku, rc=0.
  - git diff --check 66617d9a764288f73b15d9e12358200277aa8ea4: czysto.
  - Sprzątanie: prywatny CARGO_TARGET_DIR (.target w worktree) usunięty po bramkach. Worktree nie usunięto.
  - Logi: /tmp/claude-0/s/978716030049/scratchpad/d5r2/ (test1.log, test2.log, fmt.log, clippy.log, k4.out).

BLOKADY:
1. Brak blokad technicznych dla K1–K4.
2. Odstępstwo od atrybucji: dispatch wymaga wiersza „Co-Authored-By: Claude <noreply@anthropic.com>”, a obowiązująca reguła systemowa każe „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”. W commicie 15df6a6ff8 użyto wiersza z reguły systemowej (Haiku 5.5) i wiersza Claude-Session z dispatchu. Decyzja dla Evaluatora / Final Control, czy wymagany jest wiersz z dispatchu.
3. Pozostała nieścisła treść w mapie (poza allowlistą rundy 2, nie zmieniano): wpis bramki "client-testy" ma opis „bridge.rs przez #[path] w szesciu binarkach” oraz polecenie bez filtra; jest to opis historyczny, nie wpływa na testy K2.

NASTĘPNY KROK: Evaluator (runda 2/10), następnie Final Control, następnie integracja orkiestratora. Bramka gotowości nie jest spełniona do czasu werdyktów Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 2/10
