# DISPATCH R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-A-20261221 (3D: OPUS low wszystkie etapy)
GOAL: gpu3d nie może się wyłączać na Linux/GTK przez create_surface na ukrytym oknie map3d ("the underlying handle is not available", próba natywna 019877b23, runs/R-CLAUDE-R3D-NATYWNA-PROBA-20261221/proba/).
Przyczyna: src-tauri/src/gpu3d/mod.rs window_for() ~l.204 .visible(false), try_setup() ~l.333 create_surface od razu.
ZAKRES: powierzchnia tworzona na zrealizowanym oknie (np. leniwie przy pierwszym show/przełączeniu na 3D, albo show→create_surface→hide), available:true w get_map_view gdy adapter jest; zachowanie Windows/macOS bez regresji; test jednostkowy logiki stanu (bez natywnego uruchomienia). Poprawka harnessu: koperta create_session z contractVersion (src-tauri/frontend-v2/tools/native-harness/run-gpu3d-proba.mjs).
ALLOWLISTA: src-tauri/src/gpu3d/**, src-tauri/src/lib.rs (tylko wpięcie), src-tauri/frontend-v2/tools/native-harness/**, runs/<ID>/.
ZROBIONE (nie powtarzać): OKNO-A/B, KAMERA-A/B/C, FRONT-PRZELACZNIK-A, próba natywna (wynik negatywny).
ZAKAZ: natywne uruchomienie aplikacji (druga próba wymaga nowego ABC). Nowy kod po angielsku. CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce.
BRAMKI: cargo test -p src-tauri --features gpu3d (lib), cargo clippy -D warnings dla zmienionych plików, node --check harnessu.
