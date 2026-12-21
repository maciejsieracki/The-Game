STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SPIKE-FIX-20261221
GOAL: spike tworzy powierzchnie wgpu w oknie Tauri na Linux/X11 bez MismatchingDisplayHandle i bez psucia Windows; tryb SPIKE_AUTOPILOT.
ZMIANY/COMMIT: rust-port/spike-gpu-embed/{src/app/mod.rs, ui/spike.js, Cargo.toml, Cargo.lock (+1 linia x11-dl), tests/x11_surface.rs}. SHA: patrz git log gałęzi claude-wip/spike-fix.
WYBOR: wariant (a). Na Linux instancja bez uchwytu display (gpu::headless_instance), uchwyt bierze create_surface z okna (wgpu-core instance.rs: (None, Some(hnd)) => hnd, brak porownania). Inne platformy bez zmian (cfg). (b) odpada: tao nie daje stabilnego uchwytu; (c) niepotrzebne. Ograniczenie: GLES/Wayland wymagaja uchwytu na instancji (spike ich nie uzywa).
TESTY:
 PRZED (dowod): tests/x11_surface.rs::instance_with_display_handle_mismatches - instancja z uchwytem + okno X11 z uchwytem zmiennym jak tao => create_surface zwraca "display handle ... does not match" (blad odtworzony, test przechodzi).
 PO: headless_instance_creates_surface => create_surface: OK pod Xvfb (bez okna Tauri).
 cargo build --release --locked: exit 0; cargo test --all-features pod xvfb-run: 42 + 2 ok; clippy --all-targets --all-features -D warnings (oraz --no-default-features): czyste; fmt --check ok; node --check ui/spike.js ok.
 NIE_ZMIERZONO: faktyczne okno Tauri (zakaz uruchomienia), Windows/macOS (kod nietkniety, cfg), renderowanie na realnym GPU.
AUTOPILOT: SPIKE_AUTOPILOT=1 -> status.autopilot, kreator odpowiada "AUTOPILOT" (nigdy "TAK"), pomija klikniecia/klawisze, przechodzi M1/M2 (apply), IPC, fullscreen, pamiec; raport env.autopilot=true. Nieprzetestowane w dzialajacej aplikacji (zakaz).
BLOKADY: brak (w trakcie chwilowy brak miejsca na dysku, rozwiazany; target spike usuniety).
RUNDY: 1/5
NASTEPNY KROK: Evaluator; nastepnie ewentualny przebieg natywny po zgodzie wlasciciela.
DEPLOY/PUSH: NIE WYKONANO
