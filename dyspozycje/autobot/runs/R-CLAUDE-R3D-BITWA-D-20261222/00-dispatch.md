# DISPATCH R-CLAUDE-R3D-BITWA-D-20261222 (3D: OPUS low wszystkie etapy)
GOAL: domknięcie sceny bitwy 3D wg uwag FC BITWA-C (runs/R-CLAUDE-R3D-BITWA-C-20261222): BattleCamera jak web zamiast kamery overview, playback walki (kolejność/czasy jak web), cienie sceny bitwy wg ustawień jakości, nieaktualny komentarz gpu/decor.rs:32. Emisja RenderLayersDto.battle po stronie silnika TYLKO jeśli mieści się w render DTO bez dotykania sesji/playable (inaczej opisz jako E).
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/**, rust-port/engine/src/render*/** (tylko DTO warstwy battle), runs/<ID>/.
ZROBIONE: BITWA-A/B/C.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web, odstępstwa tylko udokumentowane.
BRAMKI: cargo test renderer z gpu i bez, src-tauri --features gpu3d --lib, clippy, fmt, diff --check. Bez natywnego uruchomienia.
