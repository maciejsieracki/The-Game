# 14-operator-r2 — R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230
GOAL: Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-renderer-dwa, gałąź claude-wip/d5-renderer-dwa. Commit: patrz pole `commit` w wyniku (pełny SHA). Allowlista użyta w tej rundzie:
- `.github/workflows/rust-renderer.yml`: usunięty krok `Tests (CPU only)` (job linux); krok `Tests (feature gpu, on lavapipe, serial; ...)` ma warunek `(success() || failure()) && steps.rust.outcome == 'success'` zamiast `steps.lavapipe.outcome == 'success'`; krok `Install Mesa lavapipe` bez zmian w poleceniu, zachowuje `id: lavapipe` i warunek `steps.rust.outcome`; komentarz nad krokami przepisany po angielsku.
- `tools/rust-testy-po-lint.test.mjs` (rozszerzenie allowlisty z dopisku działu): dwa mutacyjne testy przepisane na krok gpu (zamiast usuniętego kroku CPU i zamiast warunku lavapipe); nowy test „linux job runs the tests once” (dokładnie jedno `cargo test` w jobie linux, postać `--all-targets --features gpu`); dwie mutacje: usunięcie kroku gpu i usunięcie `--all-targets` z polecenia testów; próg `guarded` zmieniony z 11 na 10 (linux: 3 → 2).
- `tools/bramki-przed-push.map.json`: tylko opis bramki `renderer-testy` (polecenie bez zmian).
- katalog runu: ten raport.
- Nie zmieniano: `tools/rust-testy-po-lint.mjs` (straznik działa bez zmian), kodu Rust, `gra/`, workflow innych tematów.

TESTY:
- `node --test tools/rust-testy-po-lint.test.mjs`: 32 pass, 0 fail (przed zmianą: test repozytorium i 2 mutacje czerwone na nowej strukturze, po poprawce zielone).
- `node --test tools/bramki-przed-push.test.mjs`: 66 pass, 0 fail.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 686 pass, 0 fail, exit 0.
- `node tools/rust-testy-po-lint.mjs`: `razem: jobs=29 test-steps-after-lint=10 violations=0`.
- `actionlint` (wszystkie workflow): bez uwag.
- `git diff --check`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd`: 0 hit, 0 warning, exit 0 (sprawdzenie na zmianach niezacommitowanych; po commicie powtórzone, patrz niżej).
- `node tools/rust-lint-coverage.mjs`: exit 0. `node tools/cargo-locked-check.mjs`: exit 0.
- Cargo nie uruchamiano w tej rundzie (zmiany tylko w YAML, testach Node i JSON), więc nie było prywatnego CARGO_TARGET_DIR do usuwania.
- Pomiar S1/S3 z rundy 1 bez zmian: lista testów (`cargo test -- --list`) 856 w kroku CPU, 1001 w kroku GPU, wspólne 856, żaden test tylko w CPU; liczba różnych testów przed i po = 1001 (bez zmiany); liczba wykonań w jobie linux spada z 1857 do 1001. Czasy z 3 przebiegów CI (gh api, odczyt): krok CPU 226–311 s, krok GPU 466–636 s.

BLOKADY:
- Brak przebiegu CI dla tej zmiany. Zachowanie ścieżki „lavapipe nie zainstalowany” (gpu test step biegnie, testy raportują SKIPPED, grep kończy krok na czerwono) sprawdzone tylko przez reguły straznika i odczyt kodu testów (`report(... SKIPPED [...]: no GPU adapter ...)` we wszystkich plikach `rust-port/renderer/tests/gpu_*.rs` oraz `atlas_gpu.rs`), nie przez wymuszoną awarię apt w CI. Agenci nie uruchamiają reruns CI (granica tematu).
- Nie wykonano pushu ani PR (granica tematu).

UWAGI TECHNICZNE:
1. Testy bez cechy gpu nie są już uruchamiane w CI w tej postaci; są uruchamiane z cechą gpu (ta sama lista nazw, 856 z 1001). Kompilację bez cechy sprawdza krok `Clippy (CPU only)` (`cargo clippy --locked --all-targets -- -D warnings`). Dowód, że w kodzie nie ma gałęzi `cfg(not(feature = "gpu"))` w `rust-port/renderer` (grep w `rust-port/renderer`, wynik pusty), zebrany w rundzie 1 i potwierdzony.
2. Oszczędność: około 240 s na przebieg jobu linux (krok CPU 226–311 s w pomiarze). Limit jobu 30 min nie jest zagrożony; poprzedni pomiar całego jobu 784–1065 s.
3. Bramka `renderer-testy` w mapie wciąż uruchamia lokalnie wariant bez cechy gpu. Opis wskazuje, że w CI biegnie jako krok gpu. Polecenia nie zmieniano, bo lokalnie brak gwarancji adaptera (sekcja `rozbieznosci` mapy już to opisuje dla wariantu z cechą gpu).
4. Liczba straznika `guarded` spadła z 11 do 10 (usunięty krok CPU). Próg testu repo ustawiony na >= 10 z komentarzem.
5. Trailery commita: dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`. Systemowa reguła atrybucji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`; użyto wariantu z reguły systemowej. Drugi wiersz `Claude-Session` bez zmian.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator (przegląd diffu i wyników bramek lokalnych); po pozytywnym Evaluatorze i Final Control dopiero integracja orkiestratora. Zalecany pomiar: jeden przebieg CI po integracji, z odczytem czasu kroku GPU i sprawdzeniem, że krok gpu biegnie i że przy padniętym apt wynik jest czerwony z komunikatem o SKIPPED.
DEPLOY/PUSH: NIE WYKONANO
