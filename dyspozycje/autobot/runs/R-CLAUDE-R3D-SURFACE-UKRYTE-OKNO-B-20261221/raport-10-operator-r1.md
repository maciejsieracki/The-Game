STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-B-20261221
GOAL: gpu3d na Linux/GTK tworzy powierzchnie okna map3d (odroczone tworzenie, fallback do 2D).
ZMIANY/COMMIT: 7222a8cfab64a3f51429dd1b98e1ec476f91cbea (galaz claude-wip/r3d-surface-b, baza 843edf000)
- nowy src-tauri/src/gpu3d/surface.rs: SurfacePhase {Pending{attempts}, Ready, Failed}, AttemptOutcome {Created, Retry, GiveUp}, MAX_ATTEMPTS=12, deferred(separate, linux); 4 testy.
- src-tauri/src/gpu3d/mod.rs: usuniete show()/hide() przed create_surface i needs_realize_before_surface (naprawa A).
  Linux + osobne okno: setup tworzy okno, instancje, sprawdza adapter (request_adapter bez powierzchni; brak = 3D wylaczone jak dotad),
  zapisuje PendingStart (instance, rx, engine, autopilot, on_done) w Gpu3dHandle.surface. attempt_surface() (watek glowny):
  tylko gdy Pending i okno widoczne -> create_surface + runtime::spawn; blad -> Retry (start wraca do slotu) albo po 12 -> Failed,
  ukrycie okna, zapis 2D, emit map-view://changed "2d". Wyzwalacze: apply_view(3D) przez window.run_on_main_thread (po zadaniu show
  w petli) oraz WindowEvent Resized/Moved/Focused(true)/ScaleFactorChanged. is_available = handle && okno && faza != Failed
  (Pending liczy sie jako dostepne - adapter wystarczy). Komendy sprzed startu watku czekaja w kanale mpsc.
  Windows/macOS/CIV_GPU3D_TARGET=main: powierzchnia nadal w setup (create_and_spawn), blad = 3D wylaczone (bez regresji).
- lib.rs / commands bez zmian.
TESTY:
- PRZED (843edf000): cargo test --features gpu3d --lib: 56 passed, 0 failed.
- PO: cargo test --features gpu3d --lib: 59 passed, 0 failed (+4 surface, -1 usuniety test needs_realize).
- cargo clippy --all-targets (z i bez --features gpu3d) -- -D warnings -A clippy::incompatible_msrv: czysto. cargo fmt --check: OK. git diff --check: OK.
- Natywne uruchomienie: NIE (zakaz). CARGO_TARGET_DIR (.target w worktree) usuniety.
WERYFIKACJA W PROBIE #3: pod Xvfb, CIV_GPU3D_AUTOPILOT=1, stderr NIE zawiera "gpu3d: disabled"; log "surface of map3d created" (RUST_LOG=info),
gpu3d-report.json z framesPresented>0 i niepustym surface. Przy porazce: "3D view disabled, back to 2D: surface not created after 12 attempts".
Ryzyko: jesli GTK nie wysle zadnego z wyzwalajacych zdarzen po realizacji, a run_on_main_thread wykona sie przed Visible - powierzchnia pozostanie Pending (bez falszywego Failed); proba #3 to rozstrzygnie.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
