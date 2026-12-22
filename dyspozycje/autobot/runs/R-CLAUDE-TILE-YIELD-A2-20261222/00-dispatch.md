# DISPATCH R-CLAUDE-TILE-YIELD-A2-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: komenda mostu GetTileYield{q,r} → BridgeResponse.tileYield (plony kafla i Moc pola jak web, hexContextTooltip/tile panel w pinie — ale z terrain-yields.json, nie z błędnych stałych RIVER_BONUS/FOREST_BONUS, zgłoszonych jako R-WEB #133); kontrakt TS w frontend-v2 (commands.ts, _NarrowResponse) + test kontraktu. Panel kafla we froncie = część B.
ALLOWLISTA: rust-port/engine/src/bridge*.rs i moduł plonów, rust-port/engine/tests/bridge_contract*.rs i nowy test, src-tauri/src/commands* (jeśli trzeba), src-tauri/frontend-v2/src/**/commands.ts i typy, runs/<ID>/. NIE moduły AI.
ZROBIONE: TILE-YIELD-DTO (CityViewDto), MAPA-KLIK-A/B.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web (git show/grep), odstępstwa tylko udokumentowane.
BRAMKI: cargo test engine (bridge_contract + nowy), npm run typecheck/test w frontend-v2, clippy, fmt, diff --check.
