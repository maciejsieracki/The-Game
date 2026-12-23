STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-SKOK-20261223
GOAL: skok kamery okna map3d na heks (q,r[,dist]) zgodny z web camCtrl.focusAt

WEB (pin 07d2fbd72): camera.ts:292-298 focusAt = target.set(x,0,z); dist clampowany do [minDist,maxDist] tylko gdy podany; _syncCamera (camera.ts:130-144) zachowuje elewację 52° i yaw. Skok NATYCHMIASTOWY (brak lerp/czasu animacji). Cel NIE jest clampowany do mapy (pan też bez clampa).
POMIAR PRZED: brak wejścia focus w oknie; tylko set_map_focus na start (dist 22). cargo test src-tauri --features gpu3d --lib: 80 passed/1 ignored.
ZMIANY/COMMIT: d0f04240ffbdbcf6edf5d57e670db82305254269 (tylko src-tauri/src/gpu3d/camera.rs). Nowy wariant WindowInput::FocusHex{q,r,dist?} (payload {"kind":"focusHex",q,r,dist?}) przez istniejącą komendę gpu3d_input — BEZ nowej komendy Tauri (kontrakt bez zmian); CameraRig::focus_hex -> controller.focus_on_hex; dist niefinitywny = zachowaj bieżący. W czasie otwartej bitwy blokowane przez istniejące world_input_allowed (battle.rs, bez zmian).
LISTA WYWOŁAŃ WEB -> PORT:
- main.ts:16422 / :45483 start (dist 22) — ZROBIONE wcześniej (set_map_focus).
- :7111 / :15000 focusCameraOnUnit, cyklowanie jednostek (dist bieżący) — mechanizm gotowy (focusHex bez dist); brak odpowiednika UI w oknie 3D (cykl jednostek/lista) — BRAK odpowiednika.
- :26981 klik minimapy (dist bieżący) — brak minimapy w oknie 3D — BRAK.
- :27043 karta zdarzenia (22), :27082 miasto z listy (22), :6598/:6602 panel miasta zapis/odtworzenie (dist z populacji 14..42), :5524 cud, :26552, :27371, :28110 (28), :32198 (8), :35115, :45467-45981 presety — BRAK odpowiednika UI w oknie 3D; wywoływalne payloadem focusHex.
- Uwaga: :32198 używa getTokenPlacement (offset żetonu), nie środka heksa — do ewentualnego tematu.
POMIAR PO / TESTY: src-tauri --features gpu3d --lib 84 passed/0 failed/1 ignored (+4: focus_hex_jumps_instantly..., without_dist_keeps..., respects_zoom_limits_on_168x120_edges, payload_and_no_map_noop); bridge_contract (engine) 34/34; clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv czysto; cargo fmt; git diff --check OK. CARGO_TARGET_DIR usunięty.
BLOKADY: brak. UWAGA: frontend nie wywołuje focusHex — w oknie 3D/porcie brak jeszcze UI (cykl jednostek, lista miast, minimapa); cross-window z okna głównego wymagałoby zmiany mod.rs (sender-check) — poza allowlistą.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
