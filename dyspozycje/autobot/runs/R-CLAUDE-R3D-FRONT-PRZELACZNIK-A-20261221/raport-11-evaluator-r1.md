STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221
GOAL: przełącznik widoku 2D SVG <-> 3D (okno map3d) z frontu main, domyślnie 3D przy gpu3d; wejście kamery tylko z okna map3d (filtr po nadawcy).
ZMIANY/COMMIT: oceniany 38d3a0fce (baza b0809636b), 14 plików, +723/-48; diff przeczytany w całości. Brak gra/ i rust-port/**.
  Poza dosłowną allowlistą (uzasadnione GOAL-em, akceptuję): src-tauri/src/settings.rs (zapis "jak I18N-SETTINGS"), frontend-v2/public/map3d/input.js + gpu3d/testdata (dispatchowe src-tauri/map3d/** nie istnieje), src/main.ts (wpięcie przycisku).
TESTY (własny świeży worktree, zmierzone):
  cargo fmt --check OK; git diff --check OK
  cargo test bez cechy: 21 passed (kryterium >=18); --features gpu3d: 55 passed (>=51)
  clippy --all-targets -D warnings -A clippy::incompatible_msrv: bez cechy i z gpu3d - exit 0, czysto
  frontend: tsc --noEmit OK; mapView.test.mjs 8/8; wszystkie *.test.mjs (bez i18n) 121/121; test:i18n OK
  Zgodne z raportem Operatora.
OCENA: sender-check przez argument Webview (Tauri ustawia nadawcę) zastąpił globalny emit; capability map3d bez permissions (komendy aplikacji dozwolone domyślnie, brak AppManifest w build.rs); main ma core:default (listen). Fallback 2D przy braku gpu3d/błędzie invoke testowany w Rust i TS. Zamknięcie map3d = hide + zapis 2d + event do main; zniszczenie main -> app.exit.
BLOKADY / UWAGI (bez wpływu na werdykt): zachowanie natywne (show/hide/focus, wywoływalność gpu3d_input z map3d z pustą capability) NIE_ZMIERZONO - do części B; focus_map3d nieużywane przez front; przycisk na ekranie startowym (brak panelu ustawień).
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
