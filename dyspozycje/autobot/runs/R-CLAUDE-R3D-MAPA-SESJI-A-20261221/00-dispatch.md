# 00-dispatch — R-CLAUDE-R3D-MAPA-SESJI-A-20261221 (część A)

DOMAIN: GAME · 3D wg zasady 2026-12-21: KAŻDY etap OPUS 5.5, effort LOW · BAZA: wip HEAD (po STATCHIPS)

## GOAL
Renderer rysuje CAŁĄ mapę sesji z danych render_session (kompaktowe DTO z RENDER-PAYLOAD-A: mapa kolumnowa, rzadki hexState, RLE mgły) — także 168×120 —
w 3D jak web (pin 07d2fbd72: render/terrain*, scene.ts — przeczytaj jak web dzieli/instancjonuje teren dużej mapy). A = adapter DTO→scena terenu + podział na chunki/instancing jak web + test wydajności offscreen.

## ZROBIONE (nie powtarzać)
gpu/terrain, lighting, draw, objects, sprites, plates, pick, decor, effects (cienie/mgła), wonders; camera.rs CameraInput (KAMERA-A). OKNO-A (src-tauri gpu3d). OKNO-B r2 TRWA (gpu/draw.rs, lib.rs API tekstury) — NIE zmieniaj gpu/draw.rs.

## Kryteria końca
Test: mapa 168×120 z deterministycznego DTO (fixture/generator testowy) → render offscreen llvmpipe bez błędu, liczba batchy/instancji raportowana, czas klatki zmierzony (PRZED/PO; NIE_ZMIERZONO na realnym GPU); test zgodności typu terenu na wybranych heksach z DTO; pełny cargo test renderera z gpu i bez 0 failed; clippy -D warnings, fmt, diff --check.

## Allowlista
rust-port/renderer/src/gpu/session_map.rs (nowy) lub rust-port/renderer/src/session_map/** (nowe), rust-port/renderer/src/lib.rs i gpu/mod.rs (wyłącznie deklaracje modułów/eksport), rust-port/renderer/tests/gpu_session_map*.rs, rust-port/renderer/tests/fixtures/session_map/**, rust-port/renderer/Cargo.toml (tylko dev-dep jeśli konieczne), runs/<ID>/**.
Jeśli potrzebny engine (typ DTO) — tylko jako zależność odczytu; zmiana engine → BLOCK z opisem.
Zakazy: gra/, gpu/draw.rs, src-tauri; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce.
