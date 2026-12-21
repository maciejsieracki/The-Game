STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-KAMERA-C-20261221
GOAL: mysz i klawiatura docierają do kamery okna map3d (nadawca JS, capability, filtr okna, reset kamery przy nowej sesji)
ZMIANY/COMMIT: zweryfikowany de915ca1a; merge-base: 8f203913c jest przodkiem (OK). 9 plików +310/-30, wszystkie w allowliście (capabilities/map3d.json, frontend-v2/public/map3d/*, gpu3d/{camera,mod,runtime,scene}.rs, gpu3d/testdata/*); tauri.conf.json, gra/, rust-port/, front main bez zmian. Capability map3d: windows [map3d], tylko core:event:allow-emit-to; capability main pozostaje windows [main].
TESTY (świeży worktree FC, prywatny target, oba usunięte):
  cargo test bez cechy: 18 passed, 0 failed; --features gpu3d: 51 passed, 0 failed.
  clippy --all-targets -D warnings -A clippy::incompatible_msrv: bez cechy i z gpu3d czysto.
  cargo fmt --check OK; git diff --check 8f203913c..de915ca1a OK.
  node gen-map3d-input.cjs: regeneracja fixture bez różnic (git status czysty).
  build.rs/tauri_build przeszedł z nową capability (oba warianty). Natywnego okna nie uruchamiano.
BLOKADY: brak. Uwagi (potwierdzone, nie blokują):
  1. Filtr po celu zdarzenia (emitTo WebviewWindow map3d + window.listen), nie po źródle; globalny emit z main nadal dociera — pełny filtr po źródle wymaga komendy w lib.rs (poza allowlistą), ewentualny osobny temat.
  2. Przyjmowanie wejścia przez przezroczysty webview: NIE_ZMIERZONO natywnie (zakaz startu okna).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
