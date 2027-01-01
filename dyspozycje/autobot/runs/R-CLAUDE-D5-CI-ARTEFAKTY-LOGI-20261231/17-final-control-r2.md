STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Przy czerwonym jobie zapisywać log testów jako artefakt (zamiast czytać cały log joba). Final Control, runda 2: rozstrzygnięcie zarzutów Evaluatora 1-2 i pomiar kryteriów K1-K3 na stanie d87a5115da03d328a91161498bc9bcc3e822a334.

ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan zmierzony: commit d87a5115da03d328a91161498bc9bcc3e822a334 (gałąź claude-wip/d5-logi), merge-base z 0f451c4675 = 0f451c4675977d88e9be85ba58289d827724afdd. Zakres diffu (0f451c4675...HEAD, 20 plików): .github/workflows/* (11 plików), .github/scripts/run-logged.sh (nowy), tools/bramki-przed-push.test.mjs, tools/ci-logi-guard.mjs (nowy), tools/ci-logi.test.mjs (nowy), tools/rust-lint-coverage.test.mjs, katalog runu R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231/. Poza allowlistą: brak (git diff --name-only | grep -v allowlista = pusto). gra/: brak zmian. Jedyny zapis FC: ten raport, w katalogu runu w /home/user/The-Game.

TESTY:
Środowisko: worktree świeży, detached na d87a5115da (utworzony i usunięty po pomiarach). Node v22.24.0. Cargo nie był uruchamiany (kryteria K3 nie wymagają cargo; CARGO_TARGET_DIR nie powstał).
- node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs: 300 testów, pass 300, fail 0, skipped 0, todo 0 (exit 0).
- Test "K2 wrapper (review r2, finding 1): ... rust-engine.yml keeps its 7 checks behind bash ../../run-logged.sh": ok 40.
- Test "K2 wrapper (review r2, finding 2): ... tools-testy.yml ... behind "$rl"": ok 41.
- node --test tools/ci-logi.test.mjs tools/rust-lint-coverage.test.mjs: pass 245, fail 0.
- actionlint .github/workflows/*.yml: rc 0, bez komunikatów.
- git diff --check 0f451c4675 HEAD: rc 0, bez komunikatów.
- Odczyt skryptu .github/scripts/run-logged.sh: set -uo pipefail; "$@" 2>&1 | tee -a LOG; exit "${PIPESTATUS[0]}" (kod wyjścia komendy zachowany; log przy sukcesie i porażce). Test runtime przy porażce komendy nie był wykonywany w tej rundzie.
- Pinowanie akcji: 19 wystąpień actions/upload-artifact, wszystkie @b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6 (jednolite).

BLOKADY: Brak blokad po stronie repo. Nie mierzono w tej rundzie: rust-testy-po-lint (wymaga runnera CI, patrz tabela) oraz pełnej liczby sprawdzeń workflowChecks przed/po (zob. zarzut 1 — zmierzono tylko job windows = 7 sprawdzeń).

RUNDY: 2/10. Werdykt Evaluatora r2: zarzuty 1-2 (workflowChecks: prefiks run-logged.sh). Werdykt FC: zarzuty nieaktualne na d87a5115 (patrz niżej).

### Tabela kryteriów K1 (dispatch 00-dispatch.md; plik dispatchu w gałęzi nie zawiera dopisków rund, więc kryteria = K1-K3)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: lista jobów z testami (cargo test, node --test, harnessy) | grep -n 'run-logged' .github/workflows/*.yml: wrapper obejmuje testy cargo (actionlint, bridge-contract, cargo-locked, code-language, frontend-v2, rust-engine (job linux i windows), rust-lint, rust-renderer, tauri-gpu3d, tools-testy), node --test oraz harnessy npm/node (frontend-v2, tauri-gpu3d). Lista jobów zapisana w grep z numerami linii. | spełnione |
| K2a: wyjście zapisywane do pliku (tee, pipefail, kod wyjścia zachowany) | Odczyt run-logged.sh: set -uo pipefail, "$@" 2>&1 \| tee -a, exit PIPESTATUS[0]. Testy ci-logi.test.mjs (w ramach 245 pass) | spełnione (odczyt kodu; runtime przy porażce nie powtórzony) |
| K2b: upload-artifact tylko przy failure() | grep -n -B2 -A6 'upload-artifact' .github/workflows/*.yml: każdy krok z logami ma if: failure(). Kroki z logami: actionlint:95, bridge-contract:118, cargo-locked:65, code-language:89, frontend-v2:399, rust-engine:136/184/292, rust-lint:166/213, rust-renderer:170, tauri-gpu3d:283/363, tools-testy:180. Kroki always()/success() (frontend-v2:371, rust-renderer:531/577) są sprzed zmiany (zrzuty PNG, nie logi testów). | spełnione |
| K2c: akcja przypięta jak inne (SHA) | 19 wystąpień upload-artifact, wszystkie @b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6 | spełnione |
| K3a: test/strażnik dla reguły | tools/ci-logi.test.mjs, tools/ci-logi-guard.mjs (nowe), bramki-przed-push.test.mjs (+ testy K2 wrapper 40-41): node --test ... 300 pass 0 fail | spełnione |
| K3b: actionlint | actionlint .github/workflows/*.yml: rc 0 | spełnione |
| K3c: tools/*.test.mjs | node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs: 300/300; node --test tools/ci-logi.test.mjs tools/rust-lint-coverage.test.mjs: 245/0 | spełnione |
| K3d: git diff --check | git diff --check 0f451c4675 HEAD: rc 0 | spełnione |
| K3e: "Bez zmian, co i jak jest testowane" | Częściowo: zakres plików zmierzony (git diff --name-only, tylko allowlista). Diff tools/bramki-przed-push.test.mjs (+38 linii w stat) i tools/rust-lint-coverage.test.mjs (+7) nie był przeczytany linia po linii w tej rundzie, więc nie zmierzono, czy nie usunięto istniejących asercji | niemierzalne w tej rundzie (wymienione osobno) |
| K3f: rust-testy-po-lint zielony | Wymaga runnera CI; nie da się zmierzyć lokalnie | niemierzalne (wymienione osobno) |

Kryteria niemierzalne lokalnie (wymienione osobno): rust-testy-po-lint zielony (wynik CI, nie lokalny). Kryterium "bez zmian, co i jak jest testowane" (K3e) zostało zmierzone częściowo (zakres plików i liczba wszystkich testów zielona), pełna weryfikacja asercji usuniętych/zmienionych nie była wykonana w tej rundzie; jest to uwaga do decyzji Operatora, nie wada znaleziona w tej rundzie.

### Rozstrzygnięcie zarzutów

1. (LOGGED_PREFIX / rust-engine.yml Windows: `bash ../../.github/scripts/run-logged.sh NAME`) — ODDAL.
   Teza nieprawdziwa na d87a5115: LOGGED_PREFIX w tools/bramki-przed-push.test.mjs (ok. linia 586) ma `(?:bash )?` oraz alternatywę `\.\.\/\.\.` i sprawdza ją test "K2 wrapper (review r2, finding 1)" (linia 711, ok 40): job windows zwraca dokładnie 7 sprawdzeń (parity_suite, all-targets, suite_slow, clippy x2, bench --no-run, bench engine_modules). Test przechodzi. Liczba 84→79 nie została przeliczona dla całego zbioru, tylko dla jobu windows (7/7).
   Uwaga (nie wada): w tools-testy.yml:171 występuje postać `"$GITHUB_WORKSPACE/.github/scripts/run-logged.sh" clean-test-binaries sudo env ...` — LOGGED_PREFIX jej nie zdejmuje, ale komenda zaczyna się od `sudo`, więc nie jest sprawdzeniem (checkOf zwraca null) i nic nie ginie.

2. (tools-testy.yml:104 `"$rl" "$name" node --test "$file"`) — ODDAL.
   Teza nieprawdziwa na d87a5115: alternatywa `"\$rl"` jest w LOGGED_PREFIX, a test "K2 wrapper (review r2, finding 2)" (linia 718, ok 41) potwierdza, że sprawdzenie node --test "$file" jest rozpoznawane w jobie tools-testy.

Werdykt ogólny: PASS-WITH-NOTES. defenseNeeded=false: obie wady zgłoszone przez Evaluatora są usunięte w d87a5115 i pokryte testami, które przechodzą; zakres = allowlista; K1, K2 i K3 (poza rust-testy-po-lint i pełnym przeglądem K3e) zmierzone i spełnione. Uwagi: (a) tools-testy.yml:171 — forma z "$GITHUB_WORKSPACE" nieobsłużona przez LOGGED_PREFIX, bez utraty sprawdzeń; (b) pełny przegląd K3e (czy zmiany w bramki-przed-push.test.mjs nie usuwają asercji) do potwierdzenia przez Operatora/integrację; (c) rust-testy-po-lint do zielonego przebiegu CI.

NASTĘPNY KROK: Orkiestrator decyduje o integracji zgodnie z obiegiem (Operator → Evaluator → Final Control → integracja). Ten FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO
