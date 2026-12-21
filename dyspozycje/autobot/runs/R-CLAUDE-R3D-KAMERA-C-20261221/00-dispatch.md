# 00-dispatch — R-CLAUDE-R3D-KAMERA-C-20261221 (domknięcie kamery w oknie map3d)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po KAMERA-B)

## GOAL
Mysz i klawiatura faktycznie docierają do kamery okna map3d:
1. Nadawca w webview okna map3d (dziś about:blank, przezroczysty): minimalna strona/skrypt z listenerami DOM (pointer down/move/up, wheel, keydown/keyup, blur) → emit `gpu3d://input` z JSON WindowInput (format z src-tauri/src/gpu3d/camera.rs). Webview musi przyjmować wejście mimo przezroczystości.
2. Capability Tauri dla okna map3d (tylko emit tego zdarzenia, minimalne uprawnienia).
3. mod.rs: odbiór `gpu3d://input` wyłącznie z okna map3d (dziś listen_any z każdego okna).
4. camera.rs set_map: nowa sesja (inna generacja sesji) resetuje kamerę do startowej weba także przy tym samym rozmiarze mapy.

## ZROBIONE (nie powtarzać)
KAMERA-A/B (CameraInput, WindowInput, to_camera_inputs, CameraRig, pacing Input), OKNO-A/B.

## Kryteria końca
Testy: serializacja zdarzeń ze skryptu zgodna z WindowInput (test JS/node lub test Rust na fixture JSON wygenerowanym przez skrypt); filtr okna (test); reset kamery przy nowej sesji (test). src-tauri cargo test bez cechy ≥18, z gpu3d ≥48, 0 failed; clippy -D warnings (-A clippy::incompatible_msrv) z cechą i bez; fmt; diff --check; tauri build config waliduje (bez natywnego startu okna).

## Allowlista
src-tauri/src/gpu3d/**, src-tauri/capabilities/** (nowy plik map3d), src-tauri/tauri.conf.json (tylko okno map3d/url), src-tauri/map3d/** lub frontend-v2/public/map3d/** (nowa strona okna — wybierz zgodnie z konfiguracją buildu), runs/<ID>/**.
Zakazy: gra/, rust-port/**, istniejący front okna main; push/merge/PR; git add -A; natywny start okna. CARGO_TARGET_DIR prywatny, usunąć po bramce.
