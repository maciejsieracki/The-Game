STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d, który nie dostał adaptera, kończy się błędem; bez tej zmiennej pomija się jak dziś.
ZMIANY/COMMIT: gałąź claude-wip/d2-adapter-r6.
- Scalenie `git merge --no-ff 2aed559019d387c7da471b33bf96645451952c7e` (partia 9, z D2-94), bez konfliktów i bez rebase.
- aa2e7281c11bb515b65ec8405f578663aa8babc6: `siege_label_tests.rs`, dwa miejsca pomijania (przy liniach 359 i 439) wywołują `test_gpu::no_adapter`. Gałąź `Err(other) => panic!` i asercje bez zmian.
- Commit raportu: `tabela.md` (dwa nowe wiersze i sekcja „Runda 6”) oraz ten plik.
Innych nowych miejsc pomijania z wip w src-tauri/src/gpu3d nie ma.
siege_tests.rs: zmiana D6 53+54 (253fc75b49) nie jest w 2aed559019, więc nazwany wyjątek `UNMIGRATED_SITE` zostaje, a plik jest identyczny z bazą.
Zakres kodu względem 2aed559019: 13 plików w src-tauri/src/gpu3d (w tym nowy test_gpu.rs). Web nie dotyczy (kod testów).
TESTY (toolchain 1.100.1, na stanie aa2e7281c1, cargo pod wspólną blokadą):
Wymuszenie braku adaptera: `WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`.
- `gpu3d::`, brak adaptera, `REQUIRE_GPU=1`: 314 zdanych, 47 niezdanych, 14 ignorowanych. Wszystkie 47 to `GPU adapter required [...]`, 0 linii `SKIPPED` (oczekiwana czerwień).
- `gpu3d::`, brak adaptera, bez `REQUIRE_GPU`: 361 zdanych, 0 niezdanych, 14 ignorowanych; 47 linii `SKIPPED [...]: no GPU adapter`.
- Normalnie, w dwóch częściach: bez `siege_tests` 308 zdanych (10 ignorowanych), `siege_tests` 53 zdane (4 ignorowane); razem 361, 0 niezdanych.
- `--lib` poza `gpu3d::`: 92 zdane, 0 niezdanych.
- clippy `-D warnings` z cechą gpu3d i bez niej: rc 0. `cargo fmt --check`: rc 0.
- Mutacja: przywrócony `eprintln!` w siege_label_tests.rs daje czerwień `skips_go_through_the_one_helper` i `every_adapter_request_is_a_skip_site_or_fails_loudly`; plik przywrócony z kopii.
- `git diff --check 2aed559019 HEAD`: rc 0. `check-new-code-en --base 2aed559019… --head HEAD`: 0 trafień.
- `tools/bramki-przed-push.mjs --base 2aed559019…`: rc 0; zielone git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy.
- NIE URUCHOMIONO: długie bramki z tego narzędzia (gpu3d-lokalnie na lavapipe, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy w jego wersji) i bramki tylko-CI. gpu3d i clippy zastąpione przebiegami powyżej; temat nie zmienia frontendu, lib.rs ani testdata.
BLOKADY: brak.
Uwagi dla integratora:
1. Na bieżącym origin/rust-port-wip/civ3-claude-20261220 (22d98831fd) D6 53+54 jest już scalone. Nie scalałem go, bo dispatch wskazuje 2aed559019. Miejsce pomijania w siege_tests.rs ma tam tę samą treść (linia 526), więc wyjątek nadal pasuje. Przełączenie tych 5 testów siege na `no_adapter` i usunięcie wyjątku można zrobić jako następny krok; do tego czasu przy REQUIRE_GPU=1 pomijają się po cichu (GOAL dla nich niespełniony).
2. Próbne scalenie (`git merge-tree`) gałęzi z 22d98831fd: bez konfliktów. Testów na scalonym drzewie nie uruchamiałem.
3. Tymczasowy symlink node_modules i katalog .target usunięte; worktree tematu zostaje.
RUNDY: 6/10
NASTĘPNY KROK: Evaluator, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
