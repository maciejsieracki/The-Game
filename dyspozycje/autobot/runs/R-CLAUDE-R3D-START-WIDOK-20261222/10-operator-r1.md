STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-START-WIDOK-20261222
GOAL: diagnoza i naprawa widoku startowego okna 3D vs web (pin 07d2fbd72): odkryty obszar, jednostki startowe, kamera startowa + kółko.

DIAGNOZA (pomiar PRZED, test sesji ścieżką CreateSession jak IPC create_session, mapa 168x120):
(1) Odkryty obszar: port = 217 heksów visible/explored = krąg computeVisibleAt(playerStartHex, startRevealRadius=8)
    (web: main.ts:13035-13038 currentVisible() fallback; startScoring.ts:17-23 normal=8; 3*8*9+1=217). ZGODNE z webem —
    silnik bez zmian.
(2) Jednostki startowe: przed założeniem pierwszego miasta gracz NIE ma jednostek ani w webie (onboarding
    beginOnboardingFoundCity, main.ts:16405-16428: tryb „Załóż miasto”, jednostki dopiero z miastem), ani w porcie
    (frame.units gracza = 0). Brak jednostki w próbie #4 = zgodny z webem, nie błąd rysowania.
(3) Kamera: BŁĄD. Web na nowej grze robi camCtrl.focusAt(axialToWorld(playerStartHexFor(ME())), 22) (main.ts:16419-16422).
    Okno map3d startowało z CameraController::for_world_map (środek mapy, dist = max(W,H)·R·1,65) — krąg startu
    (np. q≈126) był małą plamą z boku kadru → „1 heks na ciemnej mgle”; kółko oddalało wokół środka mapy.
    Kółko samo (camera.ts:154-161, 215-220) skaluje tylko dist wokół celu — port 1:1, więc po naprawie celu
    cel zostaje w kadrze.

ZMIANY/COMMIT (allowlista: src-tauri/src/gpu3d/** minimalnie, runs/<ID>/):
- src-tauri/src/gpu3d/camera.rs: START_FOCUS_DIST=22, CameraRig::set_map_focus(w,h,gen,start_focus) — przy budowie kamery
  startowej nowej sesji focus_on_hex(start, 22); set_map = set_map_focus(..., None) (zachowanie KAMERA-C bez zmian).
- src-tauri/src/gpu3d/scene.rs: session_start_focus() (fog_session.player_start_hex_by_owner[active_seat], tylko gdy
  is_awaiting_first_city), pole/getter SessionScene::start_focus; test window_start_view_focuses_the_start_circle_like_the_web.
- src-tauri/src/gpu3d/runtime.rs: przeładowanie sesji woła rig.set_map_focus(..., scene.start_focus()).
- engine/renderer: bez zmian (parytet (1)(2) potwierdzony, renderer ma już focus_on_hex).
- Zrzuty offscreen 1280x800: start-przed-kamera-srodek-mapy.png, start-po-kamera-na-starcie.png, start-po-kolko-5.png.

TESTY (CARGO_TARGET_DIR prywatny, usunięty):
- PRZED/PO w jednym teście (ta sama sesja, start (126,63)): visible=217=dysk r=8; jednostki gracza 0; zielone px:
  kamera środka mapy (stara) 3821 → kamera na starcie 669811 → po 5 ząbkach kółka 236214; cel po kółku niezmieniony,
  heks startu w kadrze (NDC |x|,|y|<0,9) przed i po.
- src-tauri cargo test --features gpu3d --lib: 77 passed, 0 failed, 1 ignored.
- clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: czysto. cargo fmt --check OK, git diff --check OK.
- engine/bridge_contract i renderer: NIE URUCHOMIONO — brak zmian w tych crate'ach (tylko src-tauri/gpu3d).
BLOKADY: brak. Natywnie nie uruchamiano (zgodnie z dispatchem) — efekt w oknie natywnym NIE_ZMIERZONO.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
