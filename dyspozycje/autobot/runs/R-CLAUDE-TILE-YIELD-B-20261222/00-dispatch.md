# DISPATCH R-CLAUDE-TILE-YIELD-B-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: panel/tooltip kafla we froncie frontend-v2 jak web (hexContextTooltip/panel kafla w pinie) zasilany GetTileYield (TILE-YIELD-A2 bad446095); wartości z mostu, nie ze stałych web RIVER_BONUS/FOREST_BONUS (R-WEB #133). Testy .mjs + harness Chromium, jeśli wykonalne.
ALLOWLISTA: src-tauri/frontend-v2/src/** (UI kafla), testy frontu, locales (klucze), runs/<ID>/. NIE Rust.
ZROBIONE: TILE-YIELD-DTO, A2, MAPA-KLIK-A/B.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web, odstępstwa tylko udokumentowane.
BRAMKI: npm run typecheck, testy .mjs/test:i18n, diff --check.
