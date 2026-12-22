# DISPATCH R-CLAUDE-SESJA-MAPA-A-20261222 (generator map pod 3D: OPUS low wszystkie etapy)
GOAL: przełączyć sesję (PlayableGame::new / create_session) z uproszczonego generate_map_opts na wierny generator mapgen (M18-B ad51e8244: pełny pipeline jak generator.ts) wg ROZPOZNANIE.md §6 (runs/R-CLAUDE-MAPGEN-PARYTET-ROZP*). Mapowanie wyniku na PlayableMap/PlayableTile (tereny, rzeki/złoża/wioski tylko tam, gdzie stan sesji już je ma; braki opisz jako D2/E1), seed/genOpts z StartGameParams, zachowanie sejwów (migracja/wersja jeśli trzeba).
ALLOWLISTA: rust-port/engine/src/** (sesja, playable, mapgen wpięcie), rust-port/engine/tests/**, runs/<ID>/. NIE renderer, NIE moduły AI.
ZROBIONE: M07E2-A/B, M08-B/C, M13-B, M18-A/B.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web, odstępstwa tylko udokumentowane.
BRAMKI: cargo test engine pełny (oczekiwane zmiany wektorów sesji udokumentowane: PRZED/PO), clippy -D warnings, fmt, diff --check.

## RUNDA 2 (orkiestrator, decyzja techniczna — REJESTR-RUST)
BAZA: d325ff1613a6901e07dd7021697fcce349a38457 (claude-wip/sesja-mapa-a).
Decyzja: wariant rekomendowany przez Operatora. Allowlista ROZSZERZONA o rust-port/engine/Cargo.toml (tylko sekcje [profile.dev]/[profile.test]: opt-level dla pakietu silnika, np. `[profile.dev.package."*"] opt-level=2` + `[profile.dev] opt-level=1`, i analogicznie dla src-tauri jeśli konieczne) — bez zmian zależności. Cel: lib < ~120 s, pełny cargo test silnika zmierzony do końca (liczby pass/fail; bridge_contract jako stan zastany porównany z bazą e84ec2d56). Nie zmieniać rozmiarów map w testach ani algorytmu generatora (parytet). Sprawdź, że CI (rust-engine.yml) nie wydłuży się kompilacją ponad dzisiejszy limit — zmierz czas kompilacji.
