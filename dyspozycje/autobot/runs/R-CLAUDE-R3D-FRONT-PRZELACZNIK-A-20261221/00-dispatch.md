# 00-dispatch — R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221 (część A)

DOMAIN: GAME · 3D: KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD (po KAMERA-C)

## GOAL
Gracz może z frontu (okno main) przełączyć widok mapy 2D SVG ↔ 3D (okno map3d, cecha gpu3d), domyślnie 3D gdy build ma gpu3d (zadanie #131).
A = komendy Tauri open/close/focus okna map3d i zapytanie o dostępność gpu3d (lib.rs), przełącznik w UI frontu (frontend-v2: pasek mapy/ustawienia — poszukaj odpowiednika w web pin 07d2fbd72; jeśli web nie ma przełącznika, minimalny przycisk + zapis wyboru w ustawieniach Tauri jak I18N-SETTINGS), mapa 2D pozostaje działająca.
Dodatkowo (uwaga FC KAMERA-C): komenda wejścia z parametrem Webview w lib.rs, by kamerę sterowało wyłącznie okno map3d (filtr po nadawcy), zamiast globalnego emit.

## ZROBIONE (nie powtarzać)
OKNO-A/B, KAMERA-A/B/C (map3d/index.html + input.js, capability map3d.json), MAPA-SESJI-A, MGLA-WOJNY-A (trwa, renderer).

## Kryteria końca
Testy: komendy (bez natywnego okna — logika wyboru/fallback gdy brak gpu3d), front: test jednostkowy przełącznika i zapisu ustawienia; npm test/tsc frontu zielone; src-tauri cargo test bez cechy ≥18, z gpu3d ≥51; clippy -D warnings (-A clippy::incompatible_msrv) z cechą i bez; fmt; diff --check. Brak natywnego startu okna.

## Allowlista
src-tauri/src/lib.rs, src-tauri/src/gpu3d/**, src-tauri/capabilities/**, src-tauri/map3d/** (jeśli trzeba), frontend-v2/src/** (tylko pliki przełącznika i ustawień widoku + testy), locales/** (nowe klucze pl/en), runs/<ID>/**.
Zakazy: gra/, rust-port/**; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, usunąć po bramce.
