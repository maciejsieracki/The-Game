# DISPATCH R-CLAUDE-SESJA-MAPA-A-20261222 (generator map pod 3D: OPUS low wszystkie etapy)
GOAL: przełączyć sesję (PlayableGame::new / create_session) z uproszczonego generate_map_opts na wierny generator mapgen (M18-B ad51e8244: pełny pipeline jak generator.ts) wg ROZPOZNANIE.md §6 (runs/R-CLAUDE-MAPGEN-PARYTET-ROZP*). Mapowanie wyniku na PlayableMap/PlayableTile (tereny, rzeki/złoża/wioski tylko tam, gdzie stan sesji już je ma; braki opisz jako D2/E1), seed/genOpts z StartGameParams, zachowanie sejwów (migracja/wersja jeśli trzeba).
ALLOWLISTA: rust-port/engine/src/** (sesja, playable, mapgen wpięcie), rust-port/engine/tests/**, runs/<ID>/. NIE renderer, NIE moduły AI.
ZROBIONE: M07E2-A/B, M08-B/C, M13-B, M18-A/B.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web, odstępstwa tylko udokumentowane.
BRAMKI: cargo test engine pełny (oczekiwane zmiany wektorów sesji udokumentowane: PRZED/PO), clippy -D warnings, fmt, diff --check.
