STATUS: PASS (część B — jedna próba natywna; zgoda właściciela z formularza 2026-12-20, odp. A: próba + FF parity-v2)
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-MAPA-R4-B-20261220
KOD: 75bb726d6 (parity-v2 381c79674 + mapa R4-A po FC PASS-WITH-NOTES).
BUILD: `vite build` rc=0; `cargo build --locked` BEZ TAURI_CONFIG (frontendDist z tauri.conf.json) rc=0, 0 ostrzeżeń.
ŚRODOWISKO: Xvfb :99 1280×800, tauri-driver 2.2.0, WebKitWebDriver, WebKitGTK 4.1 2.52.6.
HARNESS: run-newgame4.mjs (klik po widocznym tekście; dodatkowo SVG mapy w natywnym DOM).
WYNIK:
- IPC: 11 wywołań = 9× get_new_game_catalog, 1× create_session (200, rzymianie-633626), 1× render_session (200).
- sessionGeneration = 1 w odpowiedzi CreateSession, argumencie i snapshot render_session (mapa 8×5, tura 1).
- svg.json: SVG aria „Mapa 8 × 5, sessionGeneration 1”, 40 polygonów (= 8×5), 0 polylinii, 830×383 px.
- Auto-werdykt harnessu: PASS.
NIE_ZMIERZONO: Windows/WebView2; scena 3D (podgląd SVG 2D); mapy > 8×5; screen.png pod Xvfb bez akceleracji nie jest dowodem.
