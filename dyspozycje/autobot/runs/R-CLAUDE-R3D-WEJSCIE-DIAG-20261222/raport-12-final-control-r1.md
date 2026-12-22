STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEJSCIE-DIAG-20261222
GOAL: przyczyna P2 próby #3 (gpu3d_input 0 wywołań) + jedna, testowana, liczona ścieżka wejścia DOM -> CameraInput.
ZMIANY/COMMIT: c8d6d39070acd7e976281b4407d281f90d667443; merge-base z bazą 71292e2dc = baza (1 commit). 6 plików: public/map3d/input.js (jedyny nadawca 3D; formalnie poza src/**, akceptowalne wg dispatchu), src/map3d/map3dInput.test.mjs, src-tauri/src/gpu3d/{mod.rs,runtime.rs}, runs/<ID>/{10-operator-r1.md,przed-frozen.cjs}. Renderer i gra/ nietknięte.
WERYFIKACJA TEZ: harness run-gpu3d-proba.mjs:68 (przy bazie) przypisuje c.invoke=... na window.__TAURI__.core; tauri-2.11.5 scripts/bundle.global.js zawiera Object.freeze — teza o błędzie pomiaru potwierdzona. Testy page_payloads_reach_camera_input i input_calls_are_counted_and_traced istnieją (gpu3d/mod.rs:692,707); fixture testdata/map3d-input.json wspólny.
TESTY (świeży worktree fc-...-r1, usunięty): cargo test --features gpu3d --lib 69 passed/0 failed; clippy --lib --tests -D warnings -A clippy::incompatible_msrv czysto; fmt --check OK; tsc --noEmit OK; node --test map3dInput.test.mjs 3/3; git diff --check OK. Renderer: brak diffu, nie powtarzano. Natywnej aplikacji nie uruchamiano. .target usunięty.
UWAGI (nit): komentarz map3dInput.test.mjs:5 wskazuje gpu3d::camera::tests::..., faktycznie gpu3d::tests:: (mod.rs:692). Harness :68 (poza allowlistą) do poprawy osobnym tematem przed próbą #4.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
