STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231 (dział D2 OKNO, pozycja D2-42)
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d, który nie dostał adaptera, kończy się błędem; bez tej zmiennej pomija się jak dziś.
ZMIANY/COMMIT: commit 97b6ad3e7ff7d60aa9f975af75b5a0642898b0e9 na gałęzi claude-wip/d2-testy-adapter (baza 5173292df87aea28f6a1c71d8fb8baa749488ed2). Allowlista zachowana: tylko src-tauri/src/gpu3d/** (testy) oraz dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/. Pliki (14): battle_camera.rs, build_ghost.rs, e2e_tests.rs, map_ui_tests.rs, mod.rs (wpis `#[cfg(test)] mod test_gpu;`), plate_pick.rs, present.rs, recovery.rs, resize_leak_tests.rs, runtime.rs, scene.rs, siege_tests.rs, nowy test_gpu.rs, tabela.md. Nie zmieniono gra/, rust-port/, .github/, src-tauri/frontend-v2, siege_tests.rs w zakresie danych (testdata/city-attack.json bez zmian). Dodano jedynie dowiązanie symboliczne src-tauri/frontend-v2/node_modules -> fe/node_modules (ignorowane przez git, poza commitem). Nie usunięto worktree tematu. Raport (ten plik) nie jest w commicie.

PRZED (pomiar, baza 5173292df, wymuszony brak adaptera: WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json, REQUIRE_GPU=1):
- uruchomione: 328 testów gpu3d; 304 zdane, 10 niezdanych (e2e 1, recovery 4, resize_leak 5 - już błędy przez panikę), 14 ignorowanych.
- 39 testów przechodzi CICHO: linia `SKIPPED [...]` przez eprintln! (libtest ją ukrywa dla testu zdanego), wynik `ok`.
- Dispatch podawał 18 miejsc; to liczba nieaktualna. Zmierzone: 39 cichych miejsc pomijania w testach (scene 15, runtime 6, present 4, battle_camera 3, plate_pick 1, map_ui 1, build_ghost 4 przez helper headless, siege 5 przez helper Screen::new), plus 1 ignorowany test perf (runtime.rs:3252).
- Rust-port: żaden plik .rs w rust-port/ nie czyta REQUIRE_GPU. rust-port/renderer/tests/gpu_probe.rs pomija tylko przy NotFound, inne błędy kończą się niepowodzeniem. Konwencja REQUIRE_GPU istnieje tylko w src-tauri/src/gpu3d (e2e, recovery, resize_leak) i w tauri-gpu3d.yml.

ZMIANA:
- test_gpu.rs: `no_adapter(what, err)`. Bez REQUIRE_GPU=1 zapisuje `SKIPPED [what]: no GPU adapter (err)` na prawdziwym stderr. Z REQUIRE_GPU=1 panikuje `GPU adapter required [what]`. Reguła w czystej funkcji `no_adapter_line(..., require)`, więc testy nie zmieniają zmiennych środowiskowych.
- Wszystkie 39 miejsc cichego pominięcia i pomocniki (Gpu::new, headless, Screen::new, open_headless, Gpu::new resize) wołają helper. Istniejące asercje nie usunięte ani nie osłabione. Komunikaty dla e2e/recovery/resize ujednolicone.
- Uwaga zachowania: linie SKIPPED idą na prawdziwy stderr (tak jak w e2e), więc są widoczne w logu CI także dla testów zdanych. Strażnik CI `grep 'SKIPPED.*no GPU adapter'` dostaje teraz wszystkie linie (wcześniej część z eprintln była niewidoczna lub brakowało słów "no GPU adapter").
- Testy: 3 nowe w gpu3d::test_gpu: require_gpu_turns_a_missing_adapter_into_a_failure (should_panic), without_require_gpu_a_missing_adapter_is_a_skip_line, skips_go_through_the_one_helper (strażnik: żaden plik gpu3d poza test_gpu.rs nie zawiera `SKIPPED [` ani `var("REQUIRE_GPU")`).

PO (ten sam tryb wymuszonego braku adaptera, REQUIRE_GPU=1):
- 331 uruchomionych: 268 zdanych, 49 niezdanych, 14 ignorowanych.
- Nowe niezdane: dokładnie 39 testów z grupy cichych pominięć (lista w tabela.md). 10 niezdanych z PRZED pozostaje bez zmian. Liczba cichych pominięć: 39 -> 0.
- Bez REQUIRE_GPU=1 (wymuszony brak adaptera): próbka 6 testów zdana, linie SKIPPED widoczne na stderr bez --nocapture.

MUTACJE (tryb sprawdzający, pliki przywrócone z kopii, nie git checkout):
1. `if false && require` w no_adapter_line: require_gpu_turns_a_missing_adapter_into_a_failure pada.
2. present.rs:826 wróciło do eprintln!("SKIPPED ..."): skips_go_through_the_one_helper pada z lokalizacją present.rs:826.

TESTY (wynik):
- Wymuszony brak adaptera, REQUIRE_GPU=1, po zmianie: 49 niezdanych (39 nowych + 10 starych), jak wyżej.
- cargo test --locked --features gpu3d --lib z REQUIRE_GPU=1 na prawdziwym adapterze (llvmpipe/lavapipe): 402 zdane, 0 niezdanych, 14 ignorowanych, 0 linii SKIPPED, 357 s.
- cargo fmt --check: rc 0.
- cargo clippy --locked --features gpu3d --all-targets -- -D warnings: rc 0.
- cargo clippy --locked --all-targets -- -D warnings (bez cechy): rc 0.
- git diff --check: czysto.
- node tools/i18n/check-new-code-en.mjs --base 5173292df87aea28f6a1c71d8fb8baa749488ed2 --head HEAD: 0 trafień, 110 linii dodanych w 13 plikach.
- node tools/bramki-przed-push.mjs (po dowiązaniu node_modules): szybkie bramki ZIELONE (git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy); rc 0. Długie i tylko-CI NIE URUCHOMIONO: gpu3d-lokalnie (zastąpione pełnym przebiegiem gpu3d z REQUIRE_GPU=1 powyżej), src-tauri-clippy (uruchomiono ręcznie, powyżej), bridge-contract (lib.rs nie zmieniono, więc nie wymagany), frontend-v2.yml, tauri-gpu3d.yml, msrv.yml, tauri-windows*.yml (tylko CI).
- Bramka cargo: flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock, timeout -k 10 900, RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0. Katalog .target usunięty po każdej bramce (także po ostatniej).

BLOKADY:
- Nic nie blokuje rundy. Brak pinów do bramek frontowych sprawdzono na szybkiej ścieżce; pełne piny wymagałyby git fetch origin <sha>, którego nie wykonano (zakaz).
- Test perf_large_map_frame_times (ignorowany, runtime.rs:3252) przy REQUIRE_GPU=1 bez adaptera teraz pada zamiast pominąć. Nie uruchamiano go z --ignored (pomiar, bez wartości dowodowej w tym temacie).

RUNDY: 1/10 (limit 10 rund na ID).
NASTĘPNY KROK: Evaluator (weryfikacja tabela.md względem commita 97b6ad3e7 i uruchomienie tych samych bramek), potem Final Control. Osobno do rozstrzygnięcia przez orkiestratora: czy zostawić tabela.md w commicie (jest w allowliście, dołączona).
DEPLOY/PUSH: NIE WYKONANO

Pliki: tabela (commit): /tmp/claude-0/s/463370339795/scratchpad/d2-42/dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/tabela.md. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/ (before-forced-require.log, after-forced-require.log, gates-summary.txt, gate-*.log, bramki-przed-push-2.log).
