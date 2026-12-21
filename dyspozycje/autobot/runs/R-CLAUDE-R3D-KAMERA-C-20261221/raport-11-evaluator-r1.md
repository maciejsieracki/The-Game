STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-C-20261221
GOAL: mysz i klawiatura docierają do kamery okna map3d (nadawca JS, capability, filtr okna, reset kamery przy nowej sesji)
ZMIANY/COMMIT: oceniany de915ca1a (baza 8f203913c), 9 plików, +310/-30. Zakres = allowlista: capabilities/map3d.json (tylko core:event:allow-emit-to, windows [map3d]), frontend-v2/public/map3d/{index.html,input.js}, gpu3d/{camera,mod,runtime,scene}.rs, gpu3d/testdata/*. tauri.conf.json, gra/, rust-port/, front main — bez zmian. Cały diff przeczytany.
TESTY (własny świeży worktree, prywatny target, usunięte):
  cargo test bez cechy: 18 passed, 0 failed (>=18 OK); --features gpu3d: 51 passed, 0 failed (>=48 OK).
  clippy --all-targets -D warnings -A clippy::incompatible_msrv: bez cechy i z gpu3d — czysto.
  cargo fmt --check OK; git diff --check 8f203913..de915ca1 OK.
  node gen-map3d-input.cjs: regeneracja fixture daje identyczny plik (git status czysty) — fixture faktycznie pochodzi ze skryptu.
  Konfiguracja: tauri_build w build.rs przeszedł z nową capability (walidacja ACL) w obu wariantach; withGlobalTauri=true potwierdzone (window.__TAURI__ dostępne). Natywnego okna nie uruchamiano.
  Kryteria: serializacja (page_script_events_parse_as_window_input), filtr okna (input_is_taken_only_from_the_map3d_window), reset przy nowej sesji (new_session_with_the_same_map_size_resets_the_view) — obecne i zielone.
BLOKADY: brak. Uwagi (nie blokują, zgodne z raportem Operatora):
  1. Filtr po celu zdarzenia (emitTo -> WebviewWindow map3d + window.listen), nie po źródle; globalne emit z main (core:default) nadal dociera. Pełny filtr po źródle wymaga komendy w lib.rs (poza allowlistą) — do ewentualnego osobnego tematu.
  2. Przyjmowanie wejścia przez przezroczysty webview NIE_ZMIERZONO natywnie (zakaz startu okna).
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
