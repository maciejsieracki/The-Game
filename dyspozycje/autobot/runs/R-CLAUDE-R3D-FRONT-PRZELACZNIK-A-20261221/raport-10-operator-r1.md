STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221
GOAL: przełącznik widoku mapy 2D SVG ↔ 3D (okno map3d) z frontu main, domyślnie 3D gdy build ma gpu3d; wejście kamery tylko z okna map3d (filtr po nadawcy).
RUNDY: 1/5

ZMIANY/COMMIT (gałąź claude-wip/r3d-front-a, baza b0809636b):
- src-tauri/src/settings.rs: `MapView` ("2d"/"3d"), `MapView::effective` (3D domyślnie gdy dostępne, bez 3D → 2D), `read_map_view`/`write_map_view` (klucz `mapView` w settings.json, zapis atomowy wspólny z językiem `write_key`), `config_dir_of`; 2 testy.
- src-tauri/src/lib.rs: komendy `get_map_view`, `set_map_view(view)` (zapis + open=show/unminimize/focus albo close=hide okna map3d), `focus_map3d`, `gpu3d_input(webview: Webview, input)` (filtr po faktycznym nadawcy); `MapViewStatus {available, stored, view}`; bez cechy gpu3d available=false, wybór zapisany, widok 2D; zamknięcie (Destroyed) okna main kończy aplikację (ukryte map3d jej nie trzyma); 1 test.
- src-tauri/src/gpu3d/mod.rs: `accept_input`/`parse_input` (odrzuca nadawcę ≠ "map3d", zły payload), `is_available`, `apply_view`; okno map3d tworzone ukryte i pokazywane wg zapisanego wyboru (autopilot zawsze 3D); zamknięcie okna map3d przez gracza = hide + zapis "2d" + zdarzenie `map-view://changed` do main (okno i pętla renderu żyją, można wrócić do 3D); usunięty listener `gpu3d://input` (globalny emit bez nadawcy); 1 test.
- src-tauri/capabilities/map3d.json: zdjęte `core:event:allow-emit-to` (permissions: []); wejście idzie komendą aplikacji.
- src-tauri/frontend-v2/public/map3d/input.js: `emitTo` → `core.invoke('gpu3d_input', {input})`; camera.rs test + testdata/gen-map3d-input.cjs zaktualizowane (wygenerowany JSON identyczny z map3d-input.json).
- frontend-v2/src/controller/mapView.ts (klient komend, walidacja odpowiedzi, fallback 2D), src/ui/mapViewToggle.ts (przycisk), src/main.ts (wpięcie nad „Nowa gra” + nasłuch `map-view://changed`), src/controller/mapView.test.mjs (8 testów).
- locales/pl|en/common.ftl: klucze map-view-switch-to-2d/3d, map-view-3d-unavailable.

TESTY (PRZED → PO):
- cargo test (src-tauri, bez cechy): 18 → 21 passed.
- cargo test --features gpu3d: 51 → 55 passed.
- clippy --all-targets -D warnings -A clippy::incompatible_msrv: bez cechy i z gpu3d — czysto. cargo fmt --check OK. git diff --check OK.
- frontend: tsc --noEmit 0 błędów (przed i po); test:i18n 6/6; npm run check exit 0; node --test wszystkie *.test.mjs (bez i18n) 121/121 (w tym nowe 8).
- rust-port/i18n cargo test 6/6 (nowe klucze pl/en).
- Natywnego okna NIE uruchamiano (zgodnie z dispatchem) — show/hide/focus i odrzucenie nadawcy w żywym Tauri: NIE_ZMIERZONO.

UWAGI / BLOKADY:
- Web pin 07d2fbd72 nie ma przełącznika 2D/3D (tylko 3D) → minimalny przycisk zgodnie z dispatchem.
- Poza dosłowną allowlistą, ale wymagane przez GOAL: src-tauri/src/settings.rs (zapis „jak I18N-SETTINGS”), frontend-v2/public/map3d/input.js + gpu3d testdata (dispatch wskazywał „src-tauri/map3d/**”, który nie istnieje — strona wejścia leży w public/map3d), src/main.ts (wpięcie przycisku).
- „Close” okna 3D = ukrycie, nie zniszczenie (zniszczenie kończy pętlę wgpu i powierzchnię; ponowne otwarcie wymagałoby odtworzenia — temat B, jeśli potrzebne).
- Capability map3d z pustą listą permissions: build tauri przyjął (cargo build OK); czy komenda aplikacji `gpu3d_input` jest wywoływalna z okna map3d w natywnym runie — NIE_ZMIERZONO (do próby natywnej w B).
- Przycisk jest na ekranie startowym shell (main.ts), panel ustawień we froncie jeszcze nie istnieje.

NASTĘPNY KROK: Evaluator (runda 1).
DEPLOY/PUSH: NIE WYKONANO
