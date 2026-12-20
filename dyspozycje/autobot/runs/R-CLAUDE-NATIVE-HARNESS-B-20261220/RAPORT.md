STATUS: PASS (próba 2) · próba 1 = INFRA (nie doszło do żadnego wywołania gry)
DOMAIN: INFRA
TEMAT: R-CLAUDE-NATIVE-HARNESS-B-20261220
GOAL: jedna natywna próba „Nowa gra” harnessem z repo (`src-tauri/frontend-v2/tools/native-harness/run.sh`), zgoda właściciela ECHO-ABC-20261220-B pkt 3.
KOD: rust-port-wip/civ3-claude-20261220 @ 9ffe82df5 (parity-v2 c1038bf29 + porządki A/B, CI-WINDOWS-A, rozpoznanie ustawień, NATIVE-HARNESS-A, BRIDGE-NARROW-A, KOLORHEX-A/B, CIVMATRIX-GUARD-A). CIVMATRIX-GUARD-B scalony po próbie (tylko controller/*, tsc/testy niżej).
BUILD: `npx vite build` rc=0.
- Próba 1: `cargo build` (debug, bez custom-protocol) rc=0 → binarka ładuje `devUrl` http://127.0.0.1:1420 (dodany w porządkach A), serwera dev brak → strona „Could not connect to 127.0.0.1: Connection refused”, harness: „brak przycisku: Nowa gra”, rc=1. 0 wywołań create_session. Przyczyna: tryb budowania, nie produkt. README harnessu podaje „cargo build” — do poprawy (zadanie w kolejce).
- Próba 2: `cargo build --locked --features tauri/custom-protocol` (frontend wbudowany z frontendDist, jak `tauri build`) rc=0, 4m45s.
WYNIK próby 2 (run.log): create_session ×1 (status 200), render_session ×1 (200), wszystkie IPC 11; sessionId=rzymianie-959865; sessionGeneration=1 w odpowiedzi CreateSession, argumencie render_session i w mapie+ramce; mapa 8×5, ramka tura 1; SVG polygony=40 (=8×5), polyline=0, aria „Mapa 8 × 5, sessionGeneration 1”; h1 „Sesja utworzona przez Rust”. WERDYKT harnessu: PASS, rc=0. Po zakończeniu: brak procesów Xvfb/tauri-driver (civ-desktop zombie bez działania).
NIE_ZMIERZONO: zrzut ekranu pod Xvfb może być starą klatką (znane ograniczenie); mapa to nadal placeholder 8×5 (MAPGEN-A w toku); Windows/WebView2.
DEPLOY/PUSH: push gałęzi wip z dowodami — WYKONANO po zapisie.

## Bramka cargo test przed FF parity-v2 (stan 9ffe82df5)
- view-model: 119/0 (bez --locked — brak Cargo.lock w repo).
- engine: 286 passed / 1 failed: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (oczekuje `generate_handler![engine_command]`, a lib.rs ma `[engine_command, render_session]` od CIV3).
- client: 5/1 failed: `advance_turn_snapshot_matches_cpu_inputs_on_the_same_map` („get_render_map: sessionGeneration is required”).
- Obie porażki są ISTNIEJĄCE na parity-v2 c1038bf29 (wip różni się w rust-port/src-tauri/src tylko dodanym testem data_civilizations.rs) — nie regresje. Temat naprawy w kolejce.
- renderer: 758/0; src-tauri: rc=0 (cargo test --locked).
## FF parity-v2
c1038bf29 → 3c9696e87 (fast-forward, zgoda ECHO-ABC-20261220-B pkt 4 po PASS próby natywnej).

## KOREKTA (2026-12-20, po TESTY-KONTRAKT-A)
Wpis „Bramka cargo test” wyżej był NIEPEŁNY: `cargo test` bez `--no-fail-fast` zatrzymuje się na pierwszej czerwonej binarce testów, więc liczby engine (286/1) i client (5/1) obejmowały tylko część suit. Pomiar Operatora TESTY-KONTRAKT-A z `--no-fail-fast`: client 72 FAILED przed (70 po naprawie), engine — co najmniej 3 pliki czerwone (`p4_364_render_frame`, `p4_371_reselect`, `p4_save_load_bridge`), pełny przebieg engine niedokończony (943 pliki testów, `p6_k5loop_wiring_a_pin` > 10 min). Wspólna przyczyna: `sessionGeneration is required` od ebaae9e22 (CIV3-08) — testy nie zaktualizowane. Stan był taki sam na parity-v2 c1038bf29, więc FF nie pogorszył bramki, ale twierdzenie „poza 2 testami bramka zielona” było błędne. Naprawa: R-CLAUDE-TESTY-KONTRAKT-A2.
