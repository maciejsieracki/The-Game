# 00-dispatch — R-CLAUDE-R3D-KAMERA-B-20261221 (część B tematu R3D-KAMERA)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po OKNO-B)

## GOAL
Okno map3d (src-tauri/src/gpu3d/*, cecha gpu3d) reaguje na mysz i klawiaturę jak web: zdarzenia okna (przeciąganie lewym, kółko, WASD/strzałki, krawędź ekranu, resize)
→ rust-port/renderer camera.rs CameraInput → CameraController::apply → view_proj w renderze klatki. Parametry 1:1 z camera.ts/main.ts @07d2fbd72 (już w camera.rs).

## ZROBIONE (nie powtarzać)
KAMERA-A: CameraInput, apply, focus_on_hex, view/proj (camera.rs, 11 testów). OKNO-A/B: okno, wątek renderu, pacing, GpuCopy/Readback.
R3D-MAPA-SESJI-A TRWA w rust-port/renderer (nowe pliki session_map) — NIE zmieniaj renderera poza ewentualnym publicznym re-eksportem w lib.rs (wtedy BLOCK z opisem).

## Kryteria końca
Mapowanie zdarzeń okna → CameraInput w czystej funkcji z testami (bez natywnego okna); pętla renderu stosuje kamerę (test: sekwencja wejść → oczekiwana view_proj, i klatka różni się po panie); redraw po zmianie kamery w pacingu;
src-tauri cargo test bez cechy ≥18, z gpu3d ≥37, 0 failed; clippy -D warnings (-A clippy::incompatible_msrv) z cechą i bez; fmt; diff --check. Brak natywnego startu okna.

## Allowlista
src-tauri/src/gpu3d/**, src-tauri/Cargo.toml/Cargo.lock (tylko jeśli konieczne), runs/<ID>/**.
Zakazy: gra/, rust-port/** (poza odczytem), push/merge/PR, git add -A. CARGO_TARGET_DIR prywatny, usunąć po bramce.
