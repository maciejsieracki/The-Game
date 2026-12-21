STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-A-20261221
GOAL: gpu3d nie wyłącza się na Linux/GTK przez create_surface na ukrytym oknie map3d.
ZMIANY/COMMIT: oceniany df06fe283 (baza ce7786e3e). Diff = 2 pliki: src-tauri/src/gpu3d/mod.rs (+30/-4), native-harness/run-gpu3d-proba.mjs (contractVersion:1). W allowliście. Przeczytany cały.
- Logika: na Linuksie i Target::SeparateWindow show() przed create_surface, hide() przy błędzie powierzchni, końcową widoczność ustala istniejące apply_view (2D -> hide). Windows/macOS: realize=false (cfg!), ścieżka identyczna jak przed.
TESTY (własny worktree eval-E-...-r1):
- cargo test --features gpu3d --lib gpu3d: 36 passed, 0 failed (nowy test logiki stanu OK).
- cargo clippy --features gpu3d --lib -- -D warnings -A clippy::incompatible_msrv: czysto (pierwsze uruchomienie E0463 - artefakt współdzielonego target, powtórka OK). Bez -A pada na engine/bridge.rs:32 poza allowlistą (potwierdzam raport Operatora).
- node --check harnessu: OK.
UWAGI (nie blokują):
1. Gdy błąd wystąpi PO udanym create_surface a przed apply_view (np. spawn wątku renderu), okno map3d zostaje widoczne na Linuksie - ścieżka awaryjna, niski wpływ.
2. Krótki błysk okna 3D przy starcie w trybie 2D na Linuksie.
3. Skuteczność na żywym GTK NIE_ZMIERZONO (zakaz natywnego uruchomienia).
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
