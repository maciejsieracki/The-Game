# 10-operator-r1 — R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230
GOAL: Żaden test renderera nie biegnie w CI dwa razy bez potrzeby, a żaden test nie przestaje biec.
ZMIANY/COMMIT: brak zmian w pliku workflow ani w mapie bramek. Commit zawiera tylko ten raport (katalog runu). Baza: e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-renderer-dwa (gałąź claude-wip/d5-renderer-dwa).

## Pomiar PRZED (lokalnie, cargo test -- --list, profil test, CARGO_BUILD_JOBS=2)

- Krok CPU (`cargo test --locked --all-targets`): 856 testów (binarka + nazwa), 0 benchmarków.
- Krok GPU (`cargo test --locked --all-targets --features gpu`): 1001 testów.
- Część wspólna: 856. Tylko w CPU: 0. Tylko w GPU: 145.
- Każdy test kroku CPU występuje w kroku GPU w tej samej binarce i pod tą samą nazwą. Kroki CPU nie zawierają żadnego testu, którego nie ma w GPU.
- Testy w kroku GPU, których nie ma w kroku CPU, to w większości testy `gpu_*` (oraz `gpu::` w unittests src/lib.rs i kilka plików `view_*`/`token_signs_web`/`label_zoom_web`). Pełna lista per binarka: pliki kluczy w scratchpadzie (`cpu-keys.txt`, `gpu-keys.txt` w katalogu /tmp/claude-0/s/978716030049/scratchpad).
- Liczba różnych testów wykonywanych przez oba kroki razem: 1001 (taka sama przed i po, bo zmian nie wprowadzono). Liczba wykonań: 856 + 1001 = 1857; każdy z 856 testów CPU jest wykonywany dwa razy.
- Brak `cfg(not(feature = "gpu"))` w src/ i tests/. Jedyna różnica runtime między konfiguracjami to `gpu_feature_enabled()` (src/lib.rs:59) i test tests/cpu_sanity.rs, który sprawdza ją względem `cfg!` (w każdej konfiguracji przechodzi). Kod bez cechy gpu jest sprawdzany kompilacją przez `cargo clippy --locked --all-targets -- -D warnings` w kroku CPU, więc usunięcie uruchamiania nie zdejmuje kontroli kompilacji bez cechy.

## Pomiar czasów z CI (gh api, odczyt; job 'Format, clippy and tests (no GPU)')

| run | krok CPU (start-koniec) | CPU łącznie | krok GPU | GPU łącznie |
|---|---|---|---|---|
| 51670077299 | 21:29:52-21:33:52 | 240 s | 21:34:01-21:42:22 | 501 s |
| 51675582025 | 22:09:48-22:14:59 | 311 s | 22:15:09-22:25:45 | 636 s |
| 51677271171 | 22:21:37-22:25:23 | 226 s | 22:25:44-22:33:30 | 466 s |

Z logu zadania 159720016924 (run 51670077299): krok CPU to kompilacja 45 s (`Finished test profile` 21:30:37) i wykonanie testów ok. 195 s. Krok GPU to kompilacja 1 min 48 s i wykonanie ok. 392 s (lavapipe, `--test-threads=1`).

Czasy CI były mierzone bez obciążenia lokalnego; wszystkie trzy runy zielone.

## Ocena kryteriów

- S1: spełnione (lista z `cargo test -- --list`, czasy z 3 przebiegów CI).
- S2: warunek treściowy spełniony. Krok GPU uruchamia każdy test kroku CPU w tej samej binarce i pod tą samą nazwą, a kompilację bez cechy gpu sprawdza clippy. Usunięcie kroku CPU wymaga jednak zmian poza allowlistą (patrz BLOKADY), więc nie wykonano go w tej rundzie.
- S3: liczba różnych testów przed i po jest taka sama (1001). Dla wariantu A (usunięcie kroku CPU) liczba wykonań spada z 1857 do 1001.
- S4: wykonane bez zmian w kodzie (wyniki poniżej).

## Wykonane bramki (wszystkie na stanie bez zmian)

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 683 testy, 683 zielone, 0 błędów.
- `actionlint .github/workflows/rust-renderer.yml`: kod 0.
- `node tools/rust-testy-po-lint.mjs`: jobs=29, test-steps-after-lint=11, violations=0.
- `node tools/check-web-compare-high.mjs`: kod 0.
- `node tools/i18n/check-new-code-en.mjs --base e7d9bbd9812ec774e1815b9cfd4a47081cc3d0dd`: 0 trafień, 0 ostrzeżeń, kod 0.
- `git diff --check e7d9bbd981 HEAD`: kod 0.
- Katalog .target w worktree usunięty po bramkach. Worktree tematu nie został usunięty.

## Opcje (do decyzji właściciela)

- Wariant A (rekomendowany): usunąć krok `Tests (CPU only)` (rust-renderer.yml:118-120) i w kroku GPU zmienić warunek `steps.lavapipe.outcome == 'success'` na `steps.rust.outcome == 'success'`. Dzięki temu, gdy instalacja lavapipe padnie, testy nadal się uruchamiają (SKIPPED kończy krok na czerwono), a nie znikają. Oszczędność: około 240 s na każdy przebieg CI (ok. 45 s kompilacji i 195 s wykonania), czyli około 37-50% czasu kroku CPU+GPU.
  Wariant A wymaga zmian w pliku spoza allowlisty: tools/rust-testy-po-lint.test.mjs. Test na linii 85 przypina warunek `steps.lavapipe.outcome == 'success'`, test na linii 97 przypina krok `Tests (CPU only)` i jego `run:`, a test na linii 106 wymaga nazwy `^Tests \(CPU only\)`.
- Wariant B: zostawić krok CPU, ale zmienić jego polecenie na `cargo test --locked --all-targets --no-run` (tylko kompilacja). Oszczędza około 195 s bez zmiany allowlisty i bez ruszania testu guardu, ale nazwa kroku "Tests (CPU only)" przestaje być prawdziwa, a test na linii 106 wymaga tej nazwy. Wymaga więc decyzji co do nazwy.
- Wariant C: zostawić powtórkę bez zmian (stan obecny), jeśli właściciel uzna, że przebieg bez cechy gpu ma wartość runtime, której nie daje krok GPU.

## Uwagi

- Rundy: 1/5. Nie pushowano, nie merge'owano, nie tworzono PR, nie zmieniano gra/, nie uruchamiano aplikacji Tauri, nie uruchamiano rerunów CI.
- Decyzja wymagana: wybór wariantu A, B lub C oraz zgoda na zmianę tools/rust-testy-po-lint.test.mjs (poza allowlistą tematu) dla wariantu A.

BLOKADY: zmiana pliku workflow wymaga zmiany tools/rust-testy-po-lint.test.mjs, który jest poza allowlistą tematu (rust-renderer.yml, tools/bramki-przed-push.map.json, katalog runu). Bez tej zgody nie wykonano wariantu A.

TESTY: node --test 683/683; actionlint 0; rust-testy-po-lint 0 naruszeń; check-web-compare-high 0; KOD-EN 0 trafień; git diff --check 0; pomiar `cargo test -- --list` (CPU 856, GPU 1001, wspólne 856, tylko GPU 145, tylko CPU 0).

RUNDY: 1/5, ostatni werdykt: brak (pierwsza runda).

NASTĘPNY KROK: decyzja właściciela (wariant A, B lub C). Po decyzji: runda 2 wdraża wybrany wariant w worktree tematu, z aktualizacją testu guardu dla wariantu A.

DEPLOY/PUSH: NIE WYKONANO
