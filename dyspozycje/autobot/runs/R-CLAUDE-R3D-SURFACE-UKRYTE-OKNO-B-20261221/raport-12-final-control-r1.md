STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SURFACE-UKRYTE-OKNO-B-20261221
GOAL: gpu3d na Linux/GTK tworzy powierzchnie okna map3d (odroczone tworzenie, fallback do 2D).
ZMIANY/COMMIT: 7222a8cfa (1 commit nad 843edf000 = merge-base z origin/rust-port-wip/civ3-claude-20261220; galaz WIP poszla dalej do 18b737db6 - integracja przez merge). Diff: gpu3d/mod.rs +276/-67, nowy gpu3d/surface.rs +152. Zakres = allowlista; lib.rs/commands bez zmian.
Weryfikacja tez: naprawa A usunieta (brak show/hide przed create_surface, brak needs_realize); show() pozostaje tylko w apply_view(3D) z run_on_main_thread(attempt_surface) (mod.rs:396-405); wyzwalacze WindowEvent Resized/Moved/Focused(true)/ScaleFactorChanged (mod.rs:510-513); deferred tylko Linux+osobne okno (mod.rs:466, surface.rs:96); MAX_ATTEMPTS=12 -> Failed + switch_to_2d; is_available bez zaleznosci od powierzchni (faza != Failed). Zgodne z raportami.
TESTY (swiezy worktree FC, prywatny CARGO_TARGET_DIR usuniety):
- cargo test --features gpu3d --lib: 59 passed, 0 failed.
- cargo clippy --all-targets --features gpu3d -- -D warnings -A clippy::incompatible_msrv: czysto.
- cargo fmt --check: OK; git diff --check 843edf000..7222a8cfa: OK.
- Natywne uruchomienie: nie (zakaz).
UWAGI: skutecznosc na realnym GTK (czy wyzwalacze przyjda po realizacji okna; ryzyko trwalego Pending) rozstrzyga dopiero proba #3 (nowe ABC).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora (merge do rust-port-wip/civ3-claude-20261220), potem ABC na probe natywna #3.
DEPLOY/PUSH: NIE WYKONANO
