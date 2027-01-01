STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d, który nie dostał adaptera, kończy się błędem; bez tej zmiennej pomija się jak dziś.

## Odpowiedź na zarzuty
1. PRZYJMUJĘ — D6 53+54 jest na wip (`git merge-base --is-ancestor 253fc75b49` dla origin wip: tak), więc wyjątek z dopisku rundy 2 i 6 nie obowiązuje. Scalono `3406c5b98d` przez `git merge --no-ff` (bez konfliktów, commit `f058a2de74`). W `src-tauri/src/gpu3d/siege_tests.rs` (`Screen::new`, linia 526) jest teraz `crate::gpu3d::test_gpu::no_adapter("siege battle picture", &err);`. Z `test_gpu.rs` usunięto `UNMIGRATED_SITE`, `is_unmigrated_site` i `unmigrated_site_occurs_once`. `tabela.md`: 5 wierszy BRAK zmienionych na błąd, liczby i nowa baza w sekcji „Runda 6, Obrona”. Przy wymuszonym braku adaptera z `REQUIRE_GPU=1` wszystkie 5 testów siege kończy się błędem, 0 linii `SKIPPED`.

## ZMIANY/COMMIT
- Gałąź claude-wip/d2-adapter-r6.
- `f058a2de74`: scalenie z wip `3406c5b98de983cde91e56c3348deadf94f8b7ef`.
- `0f48cabde0`: `siege_tests.rs` (jedna linia) i `test_gpu.rs` (usunięty wyjątek).
- Commit raportu: `tabela.md`, ten plik i `31-evaluator-r6.md`.
- Nowa baza zakresu dla KOD-EN i przeglądu: `3406c5b98de983cde91e56c3348deadf94f8b7ef`.

## TESTY (toolchain 1.100.1, kod z `0f48cabde0`, cargo pod wspólną blokadą)
Brak adaptera wymuszony: `WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json`.
- `gpu3d::`, brak adaptera, `REQUIRE_GPU=1`: 319 zdanych, 52 niezdane, 14 ignorowanych; 52 razy `GPU adapter required [`, 0 linii `SKIPPED` (oczekiwana czerwień; wszystkie 52 nazwy są w `tabela.md`).
- `gpu3d::`, brak adaptera, bez `REQUIRE_GPU`: 371 / 0 / 14; 52 linie `SKIPPED`.
- Normalnie: bez `siege_tests` 408 / 0 / 10 (316 z gpu3d i 92 spoza); `siege_tests` 55 / 0 / 4.
- clippy `-D warnings` z cechą gpu3d i bez: rc 0. `cargo fmt --check`: rc 0.
- Mutacja: przywrócony `eprintln!` w `siege_tests.rs` daje 4 zdane, 2 czerwone (`skips_go_through_the_one_helper`, `every_adapter_request_is_a_skip_site_or_fails_loudly`); plik przywrócony z kopii.
- `git diff --check 3406c5b98d HEAD`: rc 0. `check-new-code-en --base 3406c5b98d… --head HEAD`: 0 trafień.
- `tools/bramki-przed-push.mjs --base 3406c5b98d…`: kod 1, CZERWONA. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Czerwona: frontend-v2-testy-node (1007 zdanych, 1 niezdany, 7 pominiętych).
  - Niezdany: „PL: header, pl-PL date and build stamp” (`src/i18n/perf-report-pl-en.test.mjs:68`). Oczekuje `\d{2}\.\d{2}\.\d{4}`, dostaje `Data: 1.01.2027` (data uruchomienia). `git diff 3406c5b98d HEAD -- src-tauri/frontend-v2` jest pusty, więc to błąd bazy zależny od daty, poza allowlistą. Nie poprawiałem. Propozycja osobnego zadania została wysłana, ale aplikacja nie potwierdziła jej przyjęcia, więc integrator powinien ją odnotować.
- NIE URUCHOMIONO: długie bramki tego narzędzia (gpu3d-lokalnie, bridge-contract-cjs, src-tauri-clippy w jego wersji) i bramki tylko-CI. gpu3d i clippy zastąpione przebiegami powyżej; temat nie zmienia frontendu, lib.rs ani testdata.

## Uwagi dla integratora
- W trakcie bramek origin wip przesunął się o 91 commitów (`88f2424bc3`). Próbne scalenie (`git merge-tree`) bez konfliktów; `git diff 3406c5b98d 88f2424bc3` nie dodaje w `src-tauri/src/gpu3d` żadnych linii z `SKIPPED`, `new_headless`, `request_adapter` ani `REQUIRE_GPU`. Testów na scalonym drzewie nie uruchamiałem.
- Symlink node_modules i katalog .target usunięte; worktree tematu zostaje.

BLOKADY: brak dla tematu; czerwona bramka frontend-v2-testy-node pochodzi z bazy (data 2027-01-01).
RUNDY: 6/10
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
