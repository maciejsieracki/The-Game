STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO-20261223
GOAL: ruch jednostki w oknie 3D animowany 1:1 jak web (krok po kroku po ścieżce, czas z weba, w pętli klatek okna; koniec = pozycja z silnika; czas jako parametr klatki).

ROZPOZNANIE
- Web (pin 07d2fbd72, gra/src/main.ts): ANIM_SEG_DUR = 0.14 s/heks (:31001); startAnimatedMove (:31373-31424): punkty = getTokenPlacement(start) + heksy movePath, cały playerStackAt; renderLoop: dt = min(now-prev, 0.1) (:44060), t += dt/0.14, przeskok pełnych segmentów, koniec gdy seg>=len-2 && t>=1, inaczej p0+(p1-p0)*clamp(t) — liniowo, bez easingu, bez obrotu, bez podążania kamery (:44073-44225). Wysokość = placement heksu (y interpolowane między placementami). AI bez animacji.
- Port: renderer map_units/move_anim.rs (MoveAnimation, frame_dt) istniał, ale okno map3d go nie używało: okno nie ma rozkazu ruchu — silnik wykonuje MoveUnit natychmiast i okno widzi tylko odświeżoną klatkę; brak ścieżki ruchu w DTO.

ZMIANY/COMMIT: 36baa06796aab81a72d91b6c481be42b8122e5b5 (gałąź claude-wip/r3d-animruch)
- src-tauri/src/gpu3d/move_anim.rs (nowy): capture (wybrana jednostka, heks, trasa overlays.pathRoute, stos) przed odświeżeniem; detect po odświeżeniu (jednostka na nowym heksie → movePath = trasa ucięta na heksie docelowym, albo [dest] dla 1 kroku; bez pasującej trasy — przeskok, nic nie wymyślane); ActiveMove (start ustawia stos na punkcie startu, tick(now) z frame_dt, koniec = placement celu).
- runtime.rs: World.move_anim; reload(…, now) wykrywa ruch (nie przy otwartej bitwie), każdy reload kasuje trwający ślizg; tick_move w pętli klatek (redraw póki trwa, nic przy bitwie); helpery testowe.
- scene.rs: last_frame(), units(), units_mut().
- mod.rs: pub mod move_anim. rust-port/renderer bez zmian.

TESTY
PRZED: src-tauri `cargo test --features gpu3d --lib gpu3d` = 69 passed, 0 failed, 1 ignored. Renderer `--lib move_anim` (bez/gpu) = 0 testów (brak testów modułu), kompiluje się.
PO: src-tauri gpu3d = 74 passed, 0 failed, 1 ignored (+5 nowych), w tym window_loop_glides_a_player_move_along_the_route (sesja 168x120 silnika: SelectUnit, hover → trasa, MoveUnit, reload: punkty = placementy; t0 = start (272.798, 0.75, 94.88); t_mid +0.07 s = (272.365, 0.61, 93.94) = środek segmentu 0 wg formuły; 2 segmenty, koniec po 0.32 s klatkami 0.05 s (≥0.28 s) na placement heksu docelowego silnika; potem brak redraw), brak animacji przy odświeżeniu bez ruchu; test formuły i limitu dt 0.1 s.
- clippy --features gpu3d --lib --tests -D warnings: pada TYLKO na znanym, wcześniejszym incompatible_msrv w rust-port/engine/src/bridge.rs:34 (zadanie CLIPPY-MSRV-BRIDGE, poza allowlistą); z -A clippy::incompatible_msrv rc=0, 0 ostrzeżeń.
- cargo fmt --check OK; git diff --check OK.
- run.sh all medium (web_compare): NIE_ZMIERZONO — renderer i sceny statyczne nietknięte (zero diffu w rust-port), metryki nie mogą się zmienić; pełne testy renderera gpu/bez nieuruchomione z tego samego powodu.

BLOKADY: brak. Uwagi: (1) ścieżka brana z podglądu trasy poprzedniej klatki — ruch wielokrokowy bez podglądu trasy (np. rozkaz z frontu bez hovera w oknie) skacze bez animacji; pełna zgodność wymagałaby movePath w DTO/odpowiedzi silnika (poza allowlistą). (2) Elementy startAnimatedMove poza pozycjami (selection na cel, clearPathRoute, SFX, forceVisibleUnitId) nieobjęte — allowlista „tylko pozycje jednostek”. (3) Przebudowa object_batches co klatkę ślizgu (ok. 0.14 s × kroki).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
