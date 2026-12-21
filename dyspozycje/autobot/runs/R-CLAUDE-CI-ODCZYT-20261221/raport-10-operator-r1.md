STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-CI-ODCZYT-20261221
GOAL: odczyt wyników GitHub Actions dla rust-port-wip/civ3-claude-20261220 po CI-CLIPPY-A (b502de5c6), przyczyny porażek, propozycje tematów naprawczych A/B (tylko odczyt REST)
ZMIANY/COMMIT: brak zmian w kodzie (rozpoznanie). Worktree op-ci-wt na 217ef5475, czysty. Brak commita.
TESTY: tylko `gh api` REST (runs, jobs, jobs/<id>/logs, check-runs/<id>/annotations). Bez re-runów i zapisów.

## Wyniki (run_id / SHA)
| run_id | workflow | SHA | wynik |
|---|---|---|---|
| 50697350095 | Rust engine | b502de5c6 (CLIPPY-A) | FAILURE (completed 00:02Z) |
| 50696910263 | Frontend v2 | 5db3bacde | success |
| 50694487138 | Rust engine | e238d6840 | failure |
| 50693125159 | Rust engine | 84a0e4e09 | failure |
| 50672818338 | Rust engine | 277ee41a2 | failure |
(wszystkie wcześniejsze Rust engine na liście 20 runów — failure; Frontend v2 — success; Tauri Windows x64 659faae09 — success)
Frontend v2 dla b502de5c6: NIE_ZMIERZONO (brak przebiegu; najnowszy 5db3bacde zielony, b502de5c6 zmienia tylko rust-port/engine + dokumenty).

## Run 50697350095 (b502de5c6), kroki
Windows (job 156438121503): kroki 1-4 OK; **5 Format check FAILURE**; 6-10 skipped.
Linux (job 156438121271): Checkout, Install Rust, Format check, Public parity and golden vectors = OK (SUKCES rustfmt i parity_suite); **6 All engine targets nie ukończony — job padł** (completed/failure 00:02Z, ~8 min); Clippy, Benchmark compile, Benchmark smoke nigdy nie uruchomione. CLIPPY-A nadal NIE zweryfikowany w CI.

## Przyczyny
1. Windows, Format check: log kroku (linia 462): `The filename or extension is too long. (os error 206)` przy `cargo fmt --all -- --check` (rust-engine.yml:95). Przyczyna: `rust-port/engine/tests/` ma 595 plików .rs, każdy to osobny target (autotests); cargo fmt przekazuje rustfmt-owi ścieżkę każdego targetu (~597 ścieżek, same ścieżki z tests/ = 27 066 znaków względnych; z prefiksem D:\a\The-Game\The-Game\rust-port\engine\ ponad 80 000) → przekroczony limit linii poleceń Windows (32 767). Problem strukturalny, nie formatowania; występuje w KAŻDYM runie Windows (np. 277ee41a2, log job 156360558515: ten sam błąd).
2. Linux, All engine targets: annotation joba: `System.IO.IOException: No space left on device : '/home/runner/actions-runner/extracted/_diag/Worker_*.log'` — runner ubuntu-latest zapełnia dysk (595 osobnych binarek testowych z debuginfo + CARGO_INCREMENTAL=0 nie pomaga). Ten sam objaw w runach 156429039523, 156424719993, 156360558191. Pełny log kroku niedostępny (BlobNotFound 404) — przyczyna wnioskowana z annotation (dysk), nie z logu kroku; plik:linia nie dotyczy (infrastruktura/układ testów).
Brak błędów clippy/testów jako takich: te kroki ani razu nie dobiegły w tych przebiegach — NIE_ZMIERZONO.

## Propozycje tematów naprawczych
A. R-CLAUDE-CI-DYSK-A (Linux; allowlista: .github/workflows/rust-engine.yml, ewent. rust-port/engine/Cargo.toml):
 - env `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0` (jak lokalna praktyka z CLAUDE.md pkt 7) lub `[profile.dev] debug=0 / [profile.test] debug=0` w Cargo.toml;
 - krok zwalniający dysk przed buildem (usunięcie /usr/share/dotnet, /opt/ghc, /usr/local/lib/android) lub podział `All engine targets`;
 - kryterium: Linux job dociera do Clippy i Benchmark smoke, `df -h` zalogowane przed/po.
B. R-CLAUDE-CI-FMT-WIN-B (Windows; allowlista: .github/workflows/rust-engine.yml): zamiana `cargo fmt --all -- --check` na Windows na krok pwsh wołający `rustfmt --check --edition 2021` partiami (np. po 100 plików z Get-ChildItem src,tests,benches -Recurse -Filter *.rs) albo pominięcie fmt na Windows (Linux już go sprawdza; formatowanie niezależne od platformy — decyzja procesowa do orkiestratora). Kryterium: krok Format check Windows zielony.
C. (opcjonalnie, większy, po A/B) R-CLAUDE-TESTY-KONSOLIDACJA-C: skonsolidować 595 plików tests/*.rs w kilka targetów (tests/main.rs z mod) — usuwa przyczynę obu problemów i skraca czas; dotyka rust-port/engine/tests, wymaga osobnej oceny ryzyka. Kolejność: A → B → ponowny odczyt CI; po A Windows prawdopodobnie napotka ten sam problem dysku/czasu (limit 20 min) — NIE_ZMIERZONO.

BLOKADY: brak dostępu do pełnego logu kroku Linux (404) — przyczyna z annotation. Dispatch przewidywał raport 10-rozpoznanie.md w runDir; zgodnie z poleceniem zapisano do scratchpadu (orkiestrator przenosi).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem orkiestrator pisze dispatch A (i B) i uruchamia Workflow.
DEPLOY/PUSH: NIE WYKONANO
