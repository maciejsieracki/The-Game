# 10-operator-r1 — R-CLAUDE-D5-CI-GPU3D-E2E-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-E2E-20261223
GOAL: Test new_game_move_end_turn_frames działa w CI na programowym Vulkanie, a brak adaptera w CI jest błędem, nie cichym pominięciem.
ZMIANY/COMMIT: commit b9bbba6e4505e4fab5714ae2f1344ce15e8147b6 na gałęzi claude-wip/d5-ci-gpu3d-e2e (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-gpu3d-e2e). Allowlista zachowana:
- .github/workflows/tauri-gpu3d.yml (nowy, 111 linii),
- src-tauri/src/gpu3d/e2e_tests.rs (32 linie: import GpuError, funkcja report, początek testu).
Brak innych zmian. gra/ nietknięte. Ten raport jest untracked (nie wszedł do commita). Worktree nie usunięty; .target usunięty (zwolnione 2.9 GB).

TESTY:

PRZED zmianą
1. Workflowy: żaden nie uruchamia cargo test w src-tauri. rust-engine.yml testuje rust-port/engine i rust-port/i18n, rust-renderer.yml rust-port/renderer, tauri-windows.yml robi tylko `cargo tauri build`, cargo-locked.yml tylko strażnik --locked. Test e2e w CI nie działał nigdzie.
2. `cargo test --locked --features gpu3d -- --list`: 122 testy (98 w gpu3d::, 24 bez cechy: bridge 6, render_payload 3, settings 10, tests 5). Bez cechy: 24. Test e2e istnieje tylko z cechą.
3. e2e na lavapipe (llvmpipe, Mesa 25.2.8, adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan), 5 biegów pod rząd, wszystkie zielone:
   - bieg 1: real 42.1 s, user 38.7 s (finished in 41.78 s)
   - bieg 2: real 39.6 s, user 38.7 s (39.28 s)
   - bieg 3: real 42.3 s, user 41.6 s (41.94 s)
   - bieg 4: real 39.7 s, user 39.3 s (39.36 s)
   - bieg 5: real 40.1 s, user 38.4 s (39.80 s)
   Średnio real 40.8 s, user 39.4 s.
4. Brak adaptera (VK_ICD_FILENAMES=/nonexistent/icd.json VK_DRIVER_FILES=/nonexistent/icd.json WGPU_BACKEND=vulkan): exit 101, panic src/gpu3d/e2e_tests.rs:401:42 (expect na GpuContext::new_headless), 0.29 s.
5. Pełny zestaw `cargo test --locked --features gpu3d -- --test-threads=1`: 121 passed, 1 ignored (perf_large_map_frame_times, "measurement (llvmpipe), run on demand"), finished in 263.42 s; real 4 min 35 s, user 3 min 50 s.
6. `cargo fmt --check` (src-tauri): exit 0.
7. `cargo clippy --locked --features gpu3d --all-targets`: 1 ostrzeżenie, spoza tematu i istniejące przed zmianą: rust-port/engine/src/bridge.rs:34:10 (incompatible_msrv: MSRV 1.77.2, element stabilny od 1.95.0). Czas 3 min 59 s.
8. actionlint 1.7.12 na .github/workflows/*.yml: exit 0. tools/cargo-locked-check.mjs: exit 0 (workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0).

PO zmianie
9. K1a, brak adaptera, bez REQUIRE_GPU: exit 0. Linia: `test gpu3d::e2e_tests::new_game_move_end_turn_frames ... SKIPPED [new_game_move_end_turn_frames]: no GPU adapter (No suitable graphics adapter found; ...)`, potem `test result: ok. 1 passed`.
10. K1b, brak adaptera, REQUIRE_GPU=1: exit 101. `panicked at src/gpu3d/e2e_tests.rs:420:21: GPU adapter required, NoAdapter("...")): install Mesa lavapipe (mesa-vulkan-drivers) or unset REQUIRE_GPU`, `test result: FAILED. 0 passed; 1 failed`.
11. K2a, lavapipe, REQUIRE_GPU=1: exit 0, 40.89 s. Wiersz `test ... e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan ...`, w następnym wierszu `ok`, `test result: ok. 1 passed`.
12. K2b, lavapipe, bez REQUIRE_GPU: exit 0, 39.37 s, ten sam adapter, asercje bez zmian.
13. Mutacja (kopia wersji zatwierdzonej w scratchpad/ci-gpu3d-logs/e2e_tests.rs.good): asercja `assert_eq!(win.dto().turn, turn)` → `turn + 1`. Wynik: exit 101, panic e2e_tests.rs:472:5, `test result: FAILED`. Plik przywrócony z kopii, `cmp` bez różnic.
14. Krok CI odtworzony lokalnie (REQUIRE_GPU=1, --test-threads=1, tee do pliku, set -eo pipefail): exit 0. 121 passed, 1 ignored, finished in 337.58 s; real 5 min 48 s, user 4 min 20 s (wyższe obciążenie niż w pkt 5).
15. Strażnik kroku na logu z pkt 14: exit 0. Wypisał `e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8-..."` i `test result: ok. 121 passed; 0 failed; 1 ignored`. Strażnik na logu z pkt 9 (SKIPPED): exit 1, `::error::gpu3d tests skipped: no wgpu adapter`. Strażnik na logu z pkt 10: exit 1, `e2e test printed no adapter name`.
16. PO: cargo fmt --check exit 0. clippy: to samo 1 ostrzeżenie co w pkt 7, brak nowych. actionlint na wszystkich workflowach: exit 0. cargo-locked-check po git add: exit 0 (workflow=7 komend-cargo=28 naruszeń=0). `git diff --check` i `git diff --cached --check`: czysto.

ODPOWIEDZI NA PYTANIA Z DISPATCHU
- Które testy potrzebują GPU: e2e_tests.rs (e2e), scene.rs, runtime.rs, present.rs, plate_pick.rs (grep na new_headless / GpuContext::). Nie liczyłem ich pojedynczo, bo bramka tego nie wymaga. Wszystkie przeszły na lavapipe (pkt 5, 14).
- Czy crate wymaga dist frontendu: NIE dla testów. `cargo test --features gpu3d` buduje się i przechodzi bez src-tauri/frontend-v2/dist. Testy czytają pliki źródłowe: frontend-v2/public/map3d/input.js (camera.rs:723) i frontend-v2/src/rendering/fixtures (render_payload.rs:584). Dlatego workflow nie robi npm ci ani npm run build.
- Wzór rust-renderer.yml: mesa-vulkan-drivers + libvulkan1, --test-threads=1 (SIGSEGV przy równoległych testach na lavapipe), strażnik w logu. Różnica: brak --all-targets i --no-fail-fast (cel: lib + bin; doctests 0).

ODCHYLENIA OD DISPATCHU (do decyzji orkiestratora)
a) Co-Authored-By w commicie to `Claude Haiku 5.5 <noreply@anthropic.com>` (wytyczne atrybucji sesji), a nie `Claude <noreply@anthropic.com>` z dispatchu. Claude-Session jest dosłownie z dispatchu. Zmiana wymaga amend.
b) Wyzwalacze: src-tauri/** obejmuje src-tauri/frontend-v2, bo testy czytają jego pliki (nie wykluczony). Dodane rust-port/client/** i rust-port/i18n/**, bo są path-depsami src-tauri (src-tauri/Cargo.toml), a dispatch ich nie wymienił.
c) Pakiety systemowe: jak tools/cloud-setup.sh, bez xvfb, xauth i webkit2gtk-driver (tylko dla natywnego harnessu). Dodano libwebkit2gtk-4.1-0 i -dev, mesa-vulkan-drivers, libvulkan1.
d) Zakres: cały crate z cechą (121 zielonych + 1 ignored). Na BAZIE wszystko było zielone, więc filtr nie został zawężony. perf_large_map_frame_times (#[ignore], pomiar on demand) nie jest uruchamiany.

UWAGI / NIEZAMKNIĘTE
1. Poza allowlistą (scene.rs, runtime.rs, present.rs, plate_pick.rs) nadal jest wzorzec `eprintln!("SKIPPED ...")` + return przy braku adaptera. Dla testu zakończonego sukcesem libtest przechwytuje eprintln, więc taki skip nie trafia do logu i strażnik go nie złapie. Krok jest jednak czerwony, bo e2e w tym samym przebiegu z REQUIRE_GPU=1 pada bez adaptera (pkt 10). To wynika z kodu i z zachowania e2e; pełnego przebiegu bez adaptera nie powtarzałem (target usunięty). Rekomendacja: osobny temat, który przerobi te cztery pliki na regułę REQUIRE_GPU + report.
2. CI nie była uruchomiona (K6 NIE WYKONANO, push poza zakresem). Nie wiadomo, czy apt na ubuntu-latest da lavapipe w tej samej wersji co lokalnie (25.2.8). rust-renderer.yml działa na tym samym mechanizmie, więc ryzyko jest umiarkowane.
3. Timeout 30 min. Cold build bez cache: 12 min 52 s lokalnie przy -j 2 i obciążeniu. Testy 4.5–5.8 min. Apt ok. 1–2 min. Razem ok. 19–20 min. Cache cargo to D5-5 (poza tematem); jeśli runner będzie wolniejszy, dźwignią jest cache albo limit.
4. Strażnik nie szuka jednego wiersza „nazwa ... ok”: libtest wstawia wiersz adaptera między nazwę testu a `ok`. Sprawdza więc: nazwę testu, `e2e: name=`, `test result: ok.` oraz kod wyjścia cargo (pipefail) i brak SKIPPED.
5. Podczas poleceń agent-proxy zgłosił 403 dla cdn.playwright.dev i www.google.com. Nie dotyczy testów, nie obchodziłem tego.

NASTĘPNY KROK: Evaluator — przegląd commita b9bbba6e4 (2 pliki + workflow) i powtórzenie bramek pkt 9–16 na tym SHA. Potem Final Control. Push i przebieg CI (K6) tylko po osobnej autoryzacji właściciela. Decyzja o pozostałych czterech plikach gpu3d (uwaga 1) to nowy temat.

RUNDY: 1/5 (werdykt tej rundy: PASS-WITH-NOTES, bez decyzji właściciela).
DEPLOY/PUSH: NIE WYKONANO
