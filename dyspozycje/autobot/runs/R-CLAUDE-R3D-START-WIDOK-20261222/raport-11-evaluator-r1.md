STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-START-WIDOK-20261222
GOAL: diagnoza i naprawa widoku startowego okna 3D vs web (pin 07d2fbd72): odkryty obszar, jednostki startowe, kamera startowa + kółko.
ZMIANY/COMMIT: oceniany 88c4a63a0 (rodzic fc850ae97 = baza dispatchu, ancestor OK). Diff: src-tauri/src/gpu3d/{camera,runtime,scene}.rs (+176/-4), runs/<ID>/ (raport + 3 PNG). W allowliście; engine/renderer bez zmian. Przeczytany cały diff.
WERYFIKACJA WEB (git show/grep 07d2fbd72): main.ts:13035-13038 computeVisibleAt(start, startRevealRadius); map/startScoring.ts:17-23 normal=8 (uwaga: raport podaje ścieżkę startScoring.ts bez map/ — kosmetyka); main.ts:16405-16423 beginOnboardingFoundCity -> camCtrl.focusAt(axialToWorld(start),22). Naprawa kamery 1:1 z webem; (1)(2) zgodne z webem bez zmian w silniku — diagnoza potwierdzona.
TESTY (własny worktree eval-...-r1, prywatny CARGO_TARGET_DIR, usunięty):
- src-tauri cargo test --features gpu3d --lib: 77 passed, 0 failed, 1 ignored.
- window_start_view_...: start=(126,63) visible=217 explored=217 want=217; green px 3821 -> 669811 -> 236214 (identycznie jak raport Operatora). Cel po 5 ząbkach niezmieniony, heks w kadrze.
- clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: czysto. fmt --check OK. git diff --check OK.
- engine/bridge_contract i renderer: nie uruchomiono — brak zmian w tych crate'ach (uzasadnione).
UWAGI (nieblokujące): natywne okno NIE_ZMIERZONO (zakaz dispatchu); brak testu, że odświeżenie stanu tej samej sesji nie resetuje kamery na start (logika early-return set_map_focus to zapewnia po kodzie).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
