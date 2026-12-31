STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CLIENT-TESTY-DUBEL-20261230
GOAL: Każdy z 35 testów bridge (engine/src/bridge.rs, włączanych przez #[path] w sześciu binarkach klienta) biegnie w jobie klienta raz; żaden test nie znika.
ZMIANY/COMMIT: commit 27047333e1 na gałęzi claude-wip/d5-client-dubel (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-client-dubel), baza 66617d9a764288f73b15d9e12358200277aa8ea4. Allowlista: tylko .github/workflows/rust-lint.yml (job client-tests). Bez zmian w kodzie produkcyjnym, plikach testów klienta, Cargo.toml ani gra/. Niezacommitowany plik: ten raport (untracked). Poza allowlistą NIE zmieniono tools/bramki-przed-push.map.json (patrz BLOKADY).
  Zmiana: krok "Tests (all targets, without engine bridge tests)" uruchamia `cargo test --locked --all-targets --no-fail-fast -- --skip "bridge::"`, nowy krok "Engine bridge tests (once, in engine_bridge_renderer)" uruchamia `cargo test --locked --test engine_bridge_renderer "bridge::"`. Komentarz nad jobem zaktualizowany.

TESTY:
- K1 (pomiar przed/po, lista nazw z cargo test -- --list):
  PRZED: 293 wykonań w 8 binarkach, 118 unikalnych nazw, 35 nazw bridge każda w 6 binarkach (210 wykonań), dubli bridge 6 na nazwę.
  PO: krok 1 = 83 wykonania (bez bridge), krok 2 = 35 wykonań (bridge, tylko engine_bridge_renderer). Razem 118 wykonań, 118 unikalnych nazw, dubli bridge 0.
  Porównanie zbiorów nazw: brak brakujących (0), brak nowych (0). Pliki: pre-pairs.tsv / post-names.txt w /tmp/claude-0/s/978716030049/scratchpad/d5/.
  Czas (cold build, 4 rdzenie, ten sam host): PRZED cały `cargo test --all-targets` 11 min 17 s real; PO krok 1 6 min 9 s + krok 2 1 min 37 s = 7 min 46 s (ok. -3 min 31 s). Uwaga: pomiar jednorazowy, nie uśredniony.
- K2 (tylko pliki testów/CI, bez kodu produkcyjnego): spełnione, zmieniony tylko rust-lint.yml. Nie trzeba było zmieniać bridge.rs ani testów.
- K3 (mutacja): w engine/src/bridge.rs wstrzyknięto panic! do testu get_new_game_catalog_returns_rust_sources_without_mutating_or_emitting; `cargo test --test engine_bridge_renderer "bridge::"` → exit 101, 1 FAILED, job czerwony. Plik przywrócony (git checkout), git status czysty poza rust-lint.yml.
  Strażniki pokrycia: tools/rust-lint-coverage.mjs OK (covered=6, exceptions=1, missing=0, bypass 0, exit 0); tools/rust-testy-po-lint.mjs OK (violations=0, exit 0); tools/cargo-locked-check.mjs OK (naruszeń=0, exit 0).
- K4:
  - cargo +1.100.1 test --locked (oba kroki): exit 0 (krok 1: 34 passed w siege_battle_client, pozostałe OK; krok 2: 35 passed).
  - cargo +1.100.1 fmt --all -- --check: exit 0.
  - cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0.
  - actionlint .github/workflows/rust-lint.yml: exit 0 (po poprawce cudzysłowu przy `bridge::`; pierwsza wersja nie parsowała się jako YAML).
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: 728 testów, 727 pass, 1 FAIL. FAIL: tools/bramki-przed-push.test.mjs, test "K2: every cargo, node and actionlint check ... documented difference": rust-lint.yml job client-tests uruchamia polecenie bez lokalnej bramki i bez udokumentowanej różnicy.
  - tools/i18n/check-new-code-en.mjs --base 66617d9a76...: exit 0 (0 hit, 0 in-scope added lines).
  - git diff --check (HEAD~1..HEAD i zakres od bazy): czysto.
- Eksperyment (NIE zacommitowany, cofnięty git checkout): dopisanie do wpisu "rust-lint.yml" w tools/bramki-przed-push.map.json dwóch rozbieżności (wzorzec "cargo test --locked --all-targets --no-fail-fast -- --skip" i "cargo test --locked --test engine_bridge_renderer") przechodzi cały zestaw node: 728/728 pass. Potwierdza, że jedyną przeszkodą jest allowlista.
- Sprzątanie: prywatny CARGO_TARGET_DIR (.target w worktree) usunięty po bramkach. Nie usuwano worktree.

BLOKADY:
1. K4 nie jest zielone: test K2 w tools/bramki-przed-push.test.mjs (guard map-bramek) czerwieni się, bo nowe polecenia client-tests nie mają wpisu w tools/bramki-przed-push.map.json. Plik map jest poza allowlistą tematu (allowlista: pliki testów klienta, Cargo.toml [[test]], rust-lint.yml, katalog runu). Nie zmieniono go bez zgody.
   Propozycja (wymaga decyzji właściciela / rozszerzenia allowlisty o tools/bramki-przed-push.map.json): w wpisie "rust-lint.yml" dodać "rozbieznosci" z dwoma wpisami: wzorzec "cargo test --locked --all-targets --no-fail-fast -- --skip" oraz wzorzec "cargo test --locked --test engine_bridge_renderer", każdy z uzasadnieniem (testy bridge biegną raz w kroku engine_bridge_renderer; lokalnie pokrywa client-testy). Zweryfikowane eksperymentalnie: 728/728 node pass. Uwaga: edycja tą drogą przeformatowała cały JSON (plik ma ręczne formatowanie), więc przy wdrożeniu trzeba dodać tylko te wpisy ręcznie, bez JSON.stringify.
2. Odstępstwo od atrybucji: dispatch każe Co-Authored-By: Claude <noreply@anthropic.com>, reguła systemowa każe Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>. W commicie użyto wiersza z reguły systemowej (Claude Haiku 5.5); drugi wiersz Claude-Session zgodny z dispatchem.

NASTĘPNY KROK: Decyzja właściciela: (a) rozszerzyć allowlistę o tools/bramki-przed-push.map.json i zastosować propozycję z BLOKADY 1 w rundzie 2, albo (b) zostawić stan po commicie 27047333e1 z czerwonym K2 do osobnej decyzji. Po decyzji Evaluator, potem Final Control, potem integracja. Bramka gotowości nie jest spełniona.
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/10
