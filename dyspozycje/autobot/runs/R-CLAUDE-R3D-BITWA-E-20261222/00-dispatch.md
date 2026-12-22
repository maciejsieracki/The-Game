# DISPATCH R-CLAUDE-R3D-BITWA-E-20261222 (3D: OPUS low wszystkie etapy)
GOAL: uwaga N1 z BITWA-D: oświetlenie sceny bitwy jak web (battleScene.ts:3439-3466 pin 07d2fbd72: ambient/hemi/sun/fill) zamiast świateł mapy świata web_roblox, oraz tone mapping ACES dla bitwy (:3419-3420). Mapa świata bez zmian (regresja = FAIL). Test pikselowy/wartości świateł vs web.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, src-tauri/src/gpu3d/battle.rs (tylko wybór zestawu świateł), runs/<ID>/.
ZROBIONE: BITWA-A..D (kamera, cienie, mgła, zegar playbacku 520316ac5). NIE robić: emisja akcji z silnika (osobny temat E).
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: renderer z gpu i bez, src-tauri gpu3d --lib, clippy, fmt, diff --check. Bez natywnego uruchomienia.
