STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-A-20261221
GOAL: gpu3d nie wyłącza się na Linux/GTK przez create_surface na ukrytym oknie map3d.
ZMIANY/COMMIT: df06fe2835220c34df1b3d1d7292f1e0e80fe5d6 (claude-wip/r3d-surface)
- src-tauri/src/gpu3d/mod.rs: needs_realize_before_surface(target, linux); w try_setup na Linuksie okno map3d jest show() przed create_surface (okno GTK zrealizowane -> uchwyt dostępny); przy błędzie powierzchni hide(); docelową widoczność ustawia istniejące apply_view (2D -> hide). Windows/macOS: ścieżka bez zmian (cfg!(target_os="linux") = false). available:true wynika z is_available (pętla+okno) - po udanym setup bez zmian kodu.
- run-gpu3d-proba.mjs: koperta create_session z contractVersion: 1.
TESTY:
- PRZED: cargo test --features gpu3d --lib gpu3d: 35 passed. node --check: OK.
- PO: 36 passed (nowy test only_the_hidden_linux_window_is_realized_before_the_surface); node --check OK; git diff --check czysto.
- clippy -D warnings: pada na istniejącym błędzie POZA allowlistą (rust-port/engine/src/bridge.rs:32 clippy::incompatible_msrv, try_update). Z -A clippy::incompatible_msrv: 0 ostrzeżeń w gpu3d/.
BLOKADY: brak. Uwaga: skuteczność na żywym GTK NIE_ZMIERZONO (zakaz natywnego uruchomienia); krótki błysk okna przy starcie w trybie 2D na Linuksie możliwy.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; ewentualnie osobny temat na incompatible_msrv w engine/bridge.rs; druga próba natywna wymaga ABC.
DEPLOY/PUSH: NIE WYKONANO
