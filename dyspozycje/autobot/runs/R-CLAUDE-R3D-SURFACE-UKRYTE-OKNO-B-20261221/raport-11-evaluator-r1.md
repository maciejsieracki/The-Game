STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-B-20261221
GOAL: gpu3d na Linux/GTK tworzy powierzchnie okna map3d (odroczone tworzenie, fallback do 2D).
ZMIANY/COMMIT: oceniany 7222a8cfa (baza 843edf000). Diff: src-tauri/src/gpu3d/mod.rs (+276/-67), nowy src-tauri/src/gpu3d/surface.rs (+152). Zakres = allowlista (gpu3d/**); lib.rs/commands bez zmian.
Kryteria:
- Odroczone tworzenie: Linux+osobne okno -> PendingStart w slocie, attempt_surface na watku glownym po apply_view(3D) (run_on_main_thread) i na WindowEvent Resized/Moved/Focused(true)/ScaleFactorChanged; tylko gdy Pending i okno widoczne. OK.
- available nie zalezy od powierzchni z setup: is_available = handle && okno && faza != Failed; w setup tylko request_adapter. OK.
- Blad powierzchni -> Retry do 12 prob, potem Failed + switch_to_2d (hide, zapis 2D, emit map-view://changed) + czytelny komunikat stderr/log. Blad spawn watku -> natychmiast Failed. OK.
- Naprawa A (show/hide przed create_surface, needs_realize_before_surface) usunieta. OK.
- Windows/macOS/target main: create_and_spawn w setup jak dotad, blad = 3D wylaczone. Brak regresji logicznej.
- Testy maszyny stanow: 4 testy w surface.rs. Opis weryfikacji w probie #3 w raporcie Operatora. OK.
- Blokady/zakleszczenia: kolejnosc lockow surface->join tylko w attempt_surface; switch_to_2d po zwolnieniu locka. Brak problemu.
TESTY (wlasny worktree, CARGO_TARGET_DIR prywatny, usuniety):
- cargo test --features gpu3d --lib: 59 passed, 0 failed (zgodne z raportem).
- cargo clippy --all-targets [--features gpu3d] -- -D warnings -A clippy::incompatible_msrv: czysto (oba warianty).
- cargo fmt --check: OK. git diff --check 843edf000..7222a8cfa: OK.
- Natywne uruchomienie: nie (zakaz).
Uwagi (nieblokujace): skutecznosc na realnym GTK (czy wyzwalacze przyjda po realizacji) potwierdzi dopiero proba #3 - ryzyko trwalego Pending opisane uczciwie przez Operatora.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
