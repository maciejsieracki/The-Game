# 00-dispatch — R-CLAUDE-D5-CI-GPU3D-E2E-20261223

TEMAT: R-CLAUDE-D5-CI-GPU3D-E2E-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 19b3bf882a9d58641219337e585c9813596f4412
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-gpu3d-e2e, gałąź claude-wip/d5-ci-gpu3d-e2e

## WYZWALACZ
Rejestr D5 poz. 35 (orkiestrator, po D2-20). Test src-tauri/src/gpu3d/e2e_tests.rs:399 `new_game_move_end_turn_frames` (cecha gpu3d) nie jest uruchamiany przez żaden workflow. Dziś przy braku adaptera kończy się `expect` (e2e_tests.rs:400–401).

## NAJPIERW — stan PRZED
1. Potwierdź, że żaden workflow nie uruchamia testów src-tauri z cechą gpu3d ani bez niej. Wypisz liczbę testów w obu wariantach (`cargo test --locked --features gpu3d -- --list` i bez cechy) i które z nich potrzebują GPU.
2. Uruchom test lokalnie na lavapipe: czas ścienny i CPU, nazwa adaptera. 5 biegów pod rząd: wszystkie zielone?
3. Przeczytaj, jak robi to rust-renderer.yml na wip po ENV-VULKAN: instalacja mesa-vulkan-drivers, `--test-threads=1`, strażnik pominięć.

## GOAL
Test new_game_move_end_turn_frames działa w CI na programowym Vulkanie, a brak adaptera w CI jest błędem, nie cichym pominięciem.

## KRYTERIA KOŃCA (binarne)
- K1: brak adaptera i brak REQUIRE_GPU=1 → test kończy się powodzeniem z czytelnym komunikatem na stderr, np. `SKIPPED [new_game_move_end_turn_frames]: no GPU adapter`. Brak adaptera i REQUIRE_GPU=1 → test pada z komunikatem, co doinstalować. Oba przypadki pokaż uruchomieniem ze wskazaniem pustej listy sterowników (np. VK_ICD_FILENAMES / VK_DRIVER_FILES na nieistniejący plik oraz wyłączenie GL), z kodami wyjścia.
- K2: z adapterem zachowanie i asercje testu bez zmian.
- K3: nowy workflow .github/workflows/tauri-gpu3d.yml (ubuntu-latest): biblioteki systemowe Tauri jak w tools/cloud-setup.sh, mesa-vulkan-drivers, `cargo test --locked --features gpu3d` z REQUIRE_GPU=1 na poziomie kroku i `--test-threads=1`. Zakres: wszystkie testy gpu3d w src-tauri, jeśli przechodzą; jeśli któryś jest czerwony już na BAZIE, wypisz go i ogranicz filtr jawnie, z powodem. Osobno rozstrzygnij, czy crate wymaga zbudowanego frontendu (dist) i jak to zapewnić bez uruchamiania `npm run build` w gra/.
- K4: strażnik w kroku: log musi zawierać nazwę testu z wynikiem ok i nazwę adaptera, a „SKIPPED” z powodu braku GPU daje czerwony krok (uważaj, żeby grep nie trafiał na treść samego skryptu).
- K5: wyzwalacze push i pull_request obejmują src-tauri/** (bez frontend-v2, jeśli test go nie używa), rust-port/engine/**, rust-port/renderer/**, rust-port/view-model/** i sam workflow; permissions contents: read; concurrency; timeout z uzasadnieniem z pomiaru.
- K6: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania kroku za działający na podstawie samego „exit 0”: pokaż linię z nazwą testu, wynikiem i adapterem. Pokaż też mutację: zepsuta asercja w kopii daje czerwony wynik.

## ALLOWLISTA
.github/workflows/tauri-gpu3d.yml (nowy), src-tauri/src/gpu3d/e2e_tests.rs (WYŁĄCZNIE obsługa braku adaptera na początku testu; plik należy do działu D2, więc zmiana minimalna), raporty w runs/<ID>/. Bez zmian w pozostałym kodzie src-tauri, renderer i engine oraz w innych workflow.

## BRAMKI
cargo fmt --check i clippy --features gpu3d dla src-tauri (tylko brak NOWYCH ostrzeżeń względem BAZY), test w trzech wariantach z K1/K2, actionlint (/usr/local/bin), git diff --check. Jeśli na gałęzi istnieje tools/cargo-locked-check.mjs, uruchom go (exit 0).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
