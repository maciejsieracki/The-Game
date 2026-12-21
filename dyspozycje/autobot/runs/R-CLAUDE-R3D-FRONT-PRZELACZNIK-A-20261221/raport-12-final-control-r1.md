STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221
GOAL: przełącznik widoku mapy 2D SVG <-> 3D (okno map3d) z frontu main, domyślnie 3D przy gpu3d; wejście kamery tylko z okna map3d (filtr po nadawcy).
ZMIANY/COMMIT: 38d3a0fce (1 commit nad bazą b0809636b; merge-base == baza). 14 plików +723/-48, brak gra/ i rust-port/**.
  Poza dosłowną allowlistą: src-tauri/src/settings.rs, frontend-v2/public/map3d/input.js, gpu3d/testdata/gen-map3d-input.cjs, src/main.ts — uzasadnione GOAL-em (dispatchowe src-tauri/map3d/** nie istnieje; zapis "jak I18N-SETTINGS"); akceptuję.
TESTY (FC, świeży worktree detach na 38d3a0fce):
  cargo fmt --check OK; git diff --check OK
  cargo test bez cechy 21 passed (>=18); --features gpu3d 55 passed (>=51)
  clippy --all-targets -D warnings -A clippy::incompatible_msrv: bez cechy i z gpu3d exit 0
  frontend: tsc --noEmit OK; mapView.test.mjs 8/8
  Kod: gpu3d_input(webview: Webview) -> accept_input(label) — filtr po faktycznym nadawcy, zarejestrowane w invoke_handler; build.rs bez AppManifest (komendy aplikacji dozwolone przy pustej capability map3d).
  Tezy Operatora i Evaluatora potwierdzone.
BLOKADY / UWAGI: natywne show/hide/focus i wywoływalność gpu3d_input z map3d NIE_ZMIERZONO (część B); focus_map3d nieużywane przez front; przycisk na ekranie startowym.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
