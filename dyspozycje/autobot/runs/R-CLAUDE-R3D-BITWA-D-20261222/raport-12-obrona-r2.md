STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-D-20261222
GOAL: domknięcie sceny bitwy 3D (BattleCamera, playback walki z kolejnością i czasami jak w webie, cienie, komentarz decor.rs)
ZMIANY/COMMIT: 520316ac5fb5e1a679ab5e585015659143388853 (baza 6c96dd28e), gałąź claude-wip/r3d-bitwa-d
- F1 naprawione:
  - rust-port/renderer/src/battle/clock.rs (nowy): BattleClock = vNow/vLastWall/speedIdx/speedMul/paused,
    advance() = _advanceVClock (battleScene.ts:9500-9509), scaled_wall_delta() (:9512-9515, clamp 100 ms),
    set_speed_idx() (:9518-9523), frame_ms() = FF_STEP_MS 16*speedMul (:9419).
  - playback.rs: BattlePlayback::animating() (czy jest animacja w locie).
  - src-tauri/src/gpu3d/battle.rs: ActiveBattle ma playback + zegar; BattleOverlay::tick(wall_ms) przesuwa zegar
    i woła play_until(vNow, vLastWall), co ustawia pozycję/obrót/widoczność węzłów FieldScene i paski HP
    (wywołania sceny playbacku); push_actions/push_frame/set_speed_idx. Nieaktualny komentarz „playback is not drawn” zastąpiony.
  - src-tauri/src/gpu3d/runtime.rs: tick_battle() co klatkę pętli okna map3d (zegar ścienny od startu pętli),
    przy zmianie sceny camera_changed() → przerysowanie; błąd playbacku logowany, pętla działa dalej.
TESTY:
- nowe: renderer tests/battle_clock_playback.rs: clock_driven_move_matches_web_positions (krok atk0 t0=1000 z fixture
  dynamics.json odtwarzany wyłącznie przez zegar klatkami ≤100 ms; pozycja grupy i paska = wektory web bit w bit
  w 7 próbkach, koniec ruchu jak w webie), clock_follows_web_advance_rules; src-tauri gpu3d::battle::tests::
  frames_advance_the_playback_clock (kolejne klatki przesuwają vNow, clamp 100 ms, 4x → frame_ms 64, akcja odtwarzana
  dopiero gdy vNow ją osiągnie).
- renderer cargo test bez gpu: 787/0 (było 785); --features gpu: 860/0 (było 858).
- src-tauri cargo test --features gpu3d --lib: 65/0 (było 64).
- clippy renderer (gpu i bez, --all-targets, -D warnings): czysto. clippy src-tauri: tylko istniejący przed tematem
  błąd MSRV rust-port/engine/src/bridge.rs:34 (poza allowlistą, jak w r1).
- cargo fmt --check oba: OK; git diff --check: OK. Natywna aplikacja nie uruchamiana. .target usunięty.
BLOKADY / UWAGI:
- Źródło akcji: BattleViewDto (view-model/src/battle.rs:143) niesie tylko setup; akcje/klatki silnika nie płyną jeszcze
  do okna (sesja/playable poza allowlistą) — wejście gotowe (push_actions/push_frame), podłączenie = temat silnika (E).
- N1 (poza dispatchem) nie ruszane w tej rundzie: światła bitwy z web_roblox zamiast ambient/hemi/sun/fill
  (battleScene.ts:3439-3466) i brak ACES (:3419-3420) — proponuję osobny temat.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
