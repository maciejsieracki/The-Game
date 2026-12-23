STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SHELL-KONTRAKT-20261222
GOAL: test kontraktu powłoki Tauri sprawdza pełny, jawny zbiór komend i zdarzeń (nie liczbę), bez luzowania zasady „komendy silnika przez jeden dispatch”.
ZMIANY/COMMIT: rust-port/engine/tests/bridge_contract.rs (tylko ten plik); commit cc20afa962de8dfae9e8eef5c7a14633b919baeb na claude-wip/r3d-shell (baza 8013dc59c).
  - zamiast `count()==2`: lista nazw fn po każdym #[tauri::command] == [engine_command, render_session, get_map_view, set_map_view, focus_map3d, gpu3d_input]; każda bez `pub fn`;
  - tylko engine_command woła `.handle(` silnika; komendy widoku mapy/okna 3D nie budują `EngineCommand::`;
  - generate_handler! rozszerzony o 4 komendy okna/widoku (po settings::*);
  - dokładnie jedno `.emit(`: `app.emit(event.channel(), event)`.
  Klasyfikacja: kontrakt silnika = engine_command (dispatch + zdarzenia), render_session (pierwsza klatka); powłoka = settings::*_language_setting, get_map_view/set_map_view/focus_map3d (frontend-v2/src/controller/mapView.ts), gpu3d_input (frontend-v2/public/map3d/input.js). Martwych komend brak — wszystkie mają wywołania we froncie.
TESTY: PRZED (kod bazy): bridge_contract 32/33, FAIL tauri_shell_wires... (left 6, right 2, :1522). PO: 33/33 ok. Negatyw (niecommitowany, cofnięty): dodana `fn fake_cmd` z #[tauri::command] w lib.rs → test pada (:1540). clippy --test bridge_contract -D warnings: czysto. cargo fmt --check: OK. git diff --check: OK. CARGO_TARGET_DIR usunięty.
BLOKADY: brak. Uwaga: dispatch podaje 34/34, faktycznie plik ma 33 testy (27 #[test] + generowane) — wynik 33/33.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
