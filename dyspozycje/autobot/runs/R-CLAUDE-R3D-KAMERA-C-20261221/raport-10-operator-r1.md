STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-C-20261221
GOAL: mysz i klawiatura docierają do kamery okna map3d (nadawca JS, capability, filtr okna, reset kamery przy nowej sesji)
ZMIANY/COMMIT: de915ca1ae95e78f8172dbab9d4aa8e3f53ddbd7 (gałąź claude-wip/r3d-kamera-c, na 8f203913c)
  - src-tauri/frontend-v2/public/map3d/index.html, input.js (nowe): przezroczysta strona na cały obszar okna; listenery pointerdown/move/up/cancel, pointerleave, wheel (passive:false), keydown (bez repeat)/keyup, blur -> __TAURI__.event.emitTo({kind:'WebviewWindow',label:'map3d'}, 'gpu3d://input', WindowInput); x,y = CSS * devicePixelRatio (fizyczne, jak camera.rs). Vite kopiuje public/ do dist (sprawdzone: dist/map3d/{index.html,input.js}).
  - src-tauri/capabilities/map3d.json (nowy): windows ["map3d"], tylko core:event:allow-emit-to.
  - gpu3d/mod.rs: okno map3d = WebviewUrl::App("map3d/index.html") zamiast about:blank (nadal transparent); nasłuch przez window.listen na oknie map3d (cel WebviewWindow map3d) zamiast app.listen_any; tylko w trybie SeparateWindow; input_target()/listens_as_input().
  - gpu3d/camera.rs: CameraRig::set_map(w,h,generation) — nowa generacja sesji = kamera startowa weba także przy tym samym rozmiarze; runtime.rs przekazuje generację z FramePlan::Reload.
  - testdata/gen-map3d-input.cjs + map3d-input.json: fixture generowany ze skryptu strony (node, vm).
  tauri.conf.json bez zmian (URL okna ustawiany w Rust).
TESTY:
  PRZED (8f203913c): cargo test bez cechy 18 passed / z gpu3d 48 passed, 0 failed.
  PO: bez cechy 18 passed, z gpu3d 51 passed (+3: new_session_with_the_same_map_size_resets_the_view, page_script_events_parse_as_window_input, input_is_taken_only_from_the_map3d_window), 0 failed.
  clippy --all-targets -D warnings -A clippy::incompatible_msrv: z cechą i bez — czysto. cargo fmt --check OK. git diff --check OK.
  Konfiguracja Tauri: tauri_build (build.rs) skompilował się z nową capability (walidacja ACL przy budowie) dla obu wariantów; natywnego okna nie uruchamiano. vite build z public/ OK (wynik w scratchpadzie, usunięty).
BLOKADY: brak. Uwagi:
  1. Filtr jest po CELU zdarzenia, nie po źródle: zdarzenia Tauri nie niosą nadawcy, a globalne `emit` z innego okna z uprawnieniem emit (main ma core:default) nadal dotrze do listenera okna. Pełne filtrowanie po źródle wymaga komendy z parametrem Webview (rejestracja w lib.rs — poza allowlistą).
  2. Przyjmowanie wejścia przez przezroczysty webview nie zweryfikowane natywnie (zakaz startu okna) — strona pokrywa 100% obszaru, body focusowane.
  3. Wspólny CARGO_TARGET_DIR civ3-target był uszkodzony (brak rlib, prawdopodobnie równoległe czyszczenie) — użyto prywatnego camc-target, usunięty po bramce. Dysk chwilowo 0 MB (inne procesy), po usunięciu 19 GB wolne.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
