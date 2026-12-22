STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-C-20261222
GOAL: rysowanie BattleScene3 na GPU + wpięcie OpenBattleScenes w pętlę okna map3d (bramka camCtrl.update jak web)
ZMIANY/COMMIT: oceniany 89bb89099 vs baza 201bef8b5: 7 plików +414/-11, wszystkie w allowliście (renderer/src/gpu*, renderer/tests, src-tauri/src/gpu3d/{battle,mod,runtime,scene}.rs; surface.rs nietknięty). Brak zmian w gra/.
TESTY (własny worktree eval-...-r1, CARGO_TARGET_DIR prywatny, usunięty):
  renderer --features gpu --test gpu_battle: 3 passed (w tym texture_path_matches_the_readback_frame)
  renderer bez gpu: 785 passed, 0 failed (zgodne z raportem)
  renderer clippy --all-targets --features gpu -D warnings: czysto; fmt: OK
  src-tauri --features gpu3d --lib: 63 passed, 0 failed (zgodne)
  src-tauri clippy --features gpu3d --all-targets -D warnings -A clippy::incompatible_msrv: czysto (MSRV w engine/bridge.rs poza allowlistą, istniejące); fmt OK
  git diff --check: OK
  Pełny renderer --features gpu (854) NIE_ZMIERZONO przeze mnie (czas); gpu_battle zmierzone.
  Web: main.ts:6742 `if (isBattleSceneOpen()) return false;`, :44285 `if (!isBattleSceneOpen()) camCtrl.update();` — odwzorowanie poprawne.
BLOKADY: brak.
UWAGI (nieblokujące): (1) błędny setup bitwy w World.reload propaguje Err (`?`) -> cały reload liczony jako nieudany (reload_failed, pominięte rig.set_map/statystyki), choć mapa świata ma zostać — lepiej logować błąd bitwy bez psucia reloadu; (2) kamera overview zamiast BattleCamera, brak playbacku animacji/cieni/fog — udokumentowane jako odstępstwa/kolejny etap; (3) silnik jeszcze nie produkuje RenderLayersDto.battle — „atak na mapie -> scena” zależy od tematu silnika poza allowlistą.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (uwaga 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
