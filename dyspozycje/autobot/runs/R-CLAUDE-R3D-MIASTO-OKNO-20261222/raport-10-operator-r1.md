STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MIASTO-OKNO-20261222
GOAL: modele miast żywej sesji w oknie 3D jak web (pin 07d2fbd72) + ikony buntu i oblężenia nad miastem.
ZMIANY/COMMIT: src-tauri/src/gpu3d/scene.rs (SessionScene::city_alert_batches + 2 testy), src-tauri/src/gpu3d/runtime.rs (alerty doklejane per klatka po plakietkach), runs/<ID>/ (okno-miasto.png, okno-bez-modelu.png, okno-bunt-oblezenie.png). Renderer bez zmian.
DIAGNOZA (1): model miasta JEST rysowany. PRZED (nowy test window_draws_city_models_of_the_live_session na 168x120 po FoundFirstCity): 4 widoczne miasta, każde 16 batchy / 176 tri = dokładnie P1 z miasto-kamien.ts:15 (ognisko + tipi, r<=0.42), root na heksie, box ~0.54x0.32 j.; w kadrze dist 12 model zmienia 394 px (174 w promieniu 150 px stolicy). Na okno-po.png był niewidoczny, bo P1 jest mały i zasłania go jednostka-garnizon przesunięta o CITY_UNIT_OFFSET=0.38 (units.ts:263) — tak samo jak w webie. Brak defektu do naprawy; test pilnuje obecności batchy (176 tri) i pikseli.
ZMIANA (2): ikony buntu (`!` sprite, cities.ts:812-831, ukryty razem z grupą miasta we mgle) i markery oblężenia (refreshSiegeMarkers, main.ts:17521-17527: dysk, pierścień, obóz, sprite) — stan był już w MapScene (revolt()/sieges()), okno go nie rysowało. PRZED: 0 batchy alertów. PO: test window_draws_revolt_and_siege_icons_over_the_city — bez buntu/oblężenia 0 batchy; z revolt=true + SiegeViewDto stolicy: ["revolt:1/sprite#1","siege:1#1","siege:1#2","siege:1/sprite#3"], 16 647 px różnicy w zrzucie offscreen.
TESTY: cargo test --features gpu3d --lib (src-tauri): 72 passed, 0 failed; clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: 0 ostrzeżeń; cargo fmt --check OK; git diff --check OK. Renderer (z/bez gpu): NIE URUCHOMIONO — rust-port/renderer nie zmieniony. CARGO_TARGET_DIR prywatny, usunięty.
BLOKADY: brak. Uwaga: siege/bunt w teście wstrzyknięte do DTO (silnik w świeżej sesji nie ma buntu/oblężenia); ścieżka DTO→FrameInputs→MapScene→okno jest ta sama co w grze.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
