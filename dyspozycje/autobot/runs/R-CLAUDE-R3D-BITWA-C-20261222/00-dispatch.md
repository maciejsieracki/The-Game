# DISPATCH R-CLAUDE-R3D-BITWA-C-20261222 (3D: OPUS low wszystkie etapy)
GOAL: B2 z raportu BITWA-B (runs/R-CLAUDE-R3D-BITWA-B-20261221): rysowanie BattleScene3 na GPU (nowa ścieżka battle w rust-port/renderer/src/gpu, dziś gpu/decor.rs:32 „battle: separate topics”) oraz wpięcie OpenBattleScenes w pętlę okna map3d w src-tauri (atak na mapie → otwarcie sceny, bramka camCtrl.update jak web). Wszystko wyłącznie wg webu.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/** (bez surface.rs poza wpięciem), runs/<ID>/.
ZROBIONE: BITWA-A (move_anim), BITWA-B (model BattleScene3 + rozstawienie, ffb638c6f), SURFACE-B (odroczona powierzchnia).
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web (git show/grep), odstępstwa tylko udokumentowane.
BRAMKI: cargo test renderer z gpu i bez; cargo test src-tauri --features gpu3d --lib; clippy -D warnings; fmt; diff --check. Bez natywnego uruchomienia.
