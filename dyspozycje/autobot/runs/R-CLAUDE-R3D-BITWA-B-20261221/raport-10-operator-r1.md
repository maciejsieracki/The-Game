STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-B-20261221
GOAL: scena bitwy 3D jak web (pin 07d2fbd72) — część B1
ZMIANY/COMMIT: 2718d1771d2ea4d8873b44a16b437a3965f473d2 (gałąź claude-wip/r3d-bitwa-b)
  - nowy rust-port/renderer/src/battle/open.rs: OpenBattleScenes = port 1:1 battle/battleSceneOpen.ts
    (mark_open / mark_closed idempotentne / is_open) + world_camera_update_allowed (main.ts:44285; :6742)
  - rust-port/renderer/src/battle/mod.rs: `pub mod open;` + wiersz w tabeli mapowania web→Rust
ROZPOZNANIE (mapa web→Rust): scena bitwy z battleScene.ts (20 771 LOC) jest JUŻ w większości przeniesiona
  w renderer/src/battle (~11,5 tys. LOC): field.rs (pole, światła, mgła, kamera konstruktora), units.rs
  (rozstawienie), dynamics.rs/playback.rs (animacje walki, pociski), view.rs (kamera: dolly zoom, pan, clamp,
  brak orbity), picking.rs, orders.rs, siege_*.rs. Brakowało: battleSceneOpen.ts (rejestr nakładki,
  od którego zależy blokada kamery mapy świata przy otwartej bitwie) — dostarczone w B1.
B2 (opis, poza allowlistą tej rundy / do decyzji orkiestratora): rysowanie BattleScene3 na GPU
  (renderer/src/gpu nie ma ścieżki battle — gpu/decor.rs:32 „battle: separate topics”) oraz wpięcie
  OpenBattleScenes w pętlę okna map3d w src-tauri (atak na mapie → otwarcie sceny, bramka camCtrl.update);
  src-tauri wyłączone z allowlisty (trwa SURFACE-B).
TESTY:
  PRZED: cargo test --lib battle → 24 passed
  PO: cargo test --lib battle → 27 passed; --features gpu --lib battle → 27 passed
  cargo clippy --all-targets -D warnings (bez i z gpu) → czysto; cargo fmt --check → OK; git diff --check → OK
  NIE_ZMIERZONO: pełny cargo test renderera (wszystkie testy integracyjne) — zmiana addytywna, nowy moduł bez
  zależności od istniejącego kodu. Wektory z kodu web: nie dotyczy (logika zbioru, 3 linie web).
BLOKADY: brak (B2 wymaga src-tauri / ścieżki GPU)
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
