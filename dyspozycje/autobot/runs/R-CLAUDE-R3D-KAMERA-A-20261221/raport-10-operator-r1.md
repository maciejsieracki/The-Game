STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-A-20261221
GOAL: kontroler kamery mapy 1:1 z web jako czysta logika CPU renderera: zdarzenia wejścia → stan → macierze view/proj zgodne z camera_view_proj_wgpu.

ROZPOZNANIE WEB (pin 07d2fbd72):
- gra/src/render/camera.ts:1-8 — „Brak OrbitControls — implementacja własna”: pan (drag LPM, WASD/strzałki, edge-pan), zoom kółkiem; yaw=0 stały (:123), elewacja 52° (:131).
- Parametry: minDist 5/maxDist 200/keyPanSpeed 0.25/mousePanFactor 0.002/zoomFactor 0.12/edgePanZonePx 32 (:107-118); mapa świata main.ts:2193-2221: minDist 8/3, maxDist max(320, max(W,H)*R*1.85*1.2), keyPanSpeed 0.3, edgePanActive.
- Zoom: clamp(dist*(1+dir*0.12)) (:154-161, :215-220); drag z martwą strefą 6 px (:25, :175-206); klawisze per klatka speed*dist/30 (:275-289); focusAt clampuje tylko podany dist (:292-298).
- Pozycja startowa: scene.ts:3082-3089 (FOV 50, near 0.5, (cx, d*0.9, cz+d*0.7), d=max(W,H)*R*1.65); resize scene.ts:3105-3110 (aspect=w/h). Fokus startowy: main.ts:16419-16422 (heks startowy, dist 22), playtesty :45467-45483, :45978-45981.
- W WEBIE NIE MA: dampingu, limitów polar/azimuth, obrotu, ograniczenia do granic mapy, zoomu do kursora, dodatkowych skrótów — zgodnie z zasadą 11 nie wymyślono; testy przypinają ten brak.

POMIAR PRZED: kontroler już istniał (P4-11, src/camera.rs, parytet bit w bit tests/camera_web_parity.rs: 5/5 ok). Braki względem GOAL: brak abstrakcyjnego zdarzenia wejścia, brak macierzy view/proj/wgpu w module kamery, brak tests/camera_controller.rs (nie istniał).

ZMIANY/COMMIT: 30888d2d59b8b099d93e63f45d4a9fa6a8e067b3 (gałąź claude-wip/r3d-cam-a)
- rust-port/renderer/src/camera.rs: enum CameraInput (MouseDown/Move/Up, Blur, MouseLeave, Wheel, KeyDown/Up, Resize, Frame{dt}, FocusAt) + CameraController::apply; focus_on_hex(q,r,dist); view_matrix, projection_matrix, view_proj_wgpu (lokalna kopia stałej GL→wgpu, bez cechy gpu).
- rust-port/renderer/tests/camera_controller.rs (nowy, 11 testów; 1 tylko z gpu): wartości wyprowadzone ręcznie z linii camera.ts/main.ts/scene.ts (opis w nagłówku pliku), clamp zoomu min/max, martwa strefa drag, dt (1/60, cap 0.1, 0), determinizm, apply == wywołania bezpośrednie, rzutowanie celu na środek ekranu, aspect, view_proj_wgpu == gpu::camera_view_proj_wgpu bit w bit (4 viewporty).
- lib.rs bez zmian; gpu/**, src-tauri, engine, front, gra/ nietknięte.

TESTY (CARGO_TARGET_DIR prywatny /tmp/claude-0/s/652261097068/r3d-cam-target, usunięty po bramce):
- cargo test --test camera_controller: 10/10 ok; --features gpu: 11/11 ok (w tym bit_for_bit).
- cargo test --no-fail-fast (bez gpu): 92 binarek ok, 1 FAILED: cities_sync_stat_chips (11/11, „cities[]: missing field `name`”) — PRZEDISTNIEJĄCE: potwierdzone na HEAD bez moich zmian (git stash) — ten sam wynik.
- cargo test --no-fail-fast --features gpu: 92 ok, ta sama 1 przedistniejąca porażka.
- cargo clippy --all-targets -D warnings: OK (bez gpu i z gpu). cargo fmt --check: OK. git diff --check: OK.

BLOKADY: brak. Uwaga: przedistniejący czerwony test tests/cities_sync_stat_chips.rs (fixture bez pola `name`) poza allowlistą — do osobnego tematu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET); wpięcie CameraInput w pętlę okna w R3D-OKNO-B.
DEPLOY/PUSH: NIE WYKONANO
