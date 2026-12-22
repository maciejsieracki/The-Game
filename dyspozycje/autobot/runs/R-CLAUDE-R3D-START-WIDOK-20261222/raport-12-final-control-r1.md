STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-START-WIDOK-20261222
GOAL: diagnoza i naprawa widoku startowego okna 3D vs web (pin 07d2fbd72): odkryty obszar, jednostki startowe, kamera startowa + kółko.
ZMIANY/COMMIT: 88c4a63a0; fc850ae97 jest przodkiem (zweryfikowano). Diff: src-tauri/src/gpu3d/{camera,runtime,scene}.rs + runs/<ID>/ (raport, 3 PNG), zgodny z allowlistą; engine/renderer bez zmian. Kamera: focus_on_hex(start, 22) == web main.ts:16419-16422 camCtrl.focusAt(axialToWorld(start),22) (sprawdzone git show).
TESTY (świeży worktree, prywatny CARGO_TARGET_DIR, usunięty):
- src-tauri cargo test --features gpu3d --lib: 77 passed, 0 failed, 1 ignored.
- window_start_view: start=(126,63) visible=217 explored=217 want=217; zielone px 3821 -> 669811 -> 236214 (zgodne z raportami).
- clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: czysto; fmt --check OK; diff --check OK.
- engine/bridge_contract, renderer: nie uruchomiono (brak zmian w tych crate'ach).
UWAGI: okno natywne NIE_ZMIERZONO (zakaz dispatchu); brak testu, że odświeżenie tej samej sesji nie resetuje kamery (zapewnia early-return set_map_focus).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
