STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-D-20261222
GOAL: domknięcie sceny bitwy 3D wg uwag FC BITWA-C: BattleCamera, playback walki (kolejność/czasy jak web), cienie, komentarz decor.rs:32; emisja RenderLayersDto.battle tylko w render DTO (inaczej E).
ZMIANY/COMMIT: oceniany 520316ac5 (baza dispatchu e84ec2d56), 15 plików, wszystkie w allowliście (renderer/src/battle/{clock,mod,playback}.rs, renderer/src/gpu*, renderer/tests, src-tauri/src/gpu3d/{battle,runtime}.rs). Diff r2 (6c96dd28e..520316ac5) przeczytany w całości.
TESTY (świeży worktree eval-...-r2 na 520316ac5, usunięty po bramkach):
 - renderer bez gpu: 787/0; --features gpu: 860/0 (zgodne z raportem Obrony).
 - clippy renderer --all-targets --features gpu -D warnings: czysto.
 - src-tauri --features gpu3d --lib: 65/0 (nowy frames_advance_the_playback_clock).
 - cargo fmt --check renderer i src-tauri: OK; git diff --check e84ec2d56..HEAD: OK.
 - Parytet zegara z web (pin 07d2fbd72, battleScene.ts:2551-2553, 9499-9523): SPEED_STEPS, 16/100 ms, _advanceVClock (vLastWall==0 = start, pauza, dw<0), _scaledWallDelta, _setSpeedIdx (clamp/wrap) — 1:1.
F1 (r1): NAPRAWIONE. BattleOverlay::tick → play_until(&mut a.scene, vNow, vLastWall) mutuje tę samą scenę, którą rysuje render_battle_field (battle.rs:228/246); runtime.rs woła tick_battle co klatkę i wymusza przerysowanie. Test renderera odtwarza krok fixture web zegarem z wektorami bit w bit.
UWAGI (nie blokują):
 E (akceptowalne): akcje/klatki silnika nie płyną jeszcze do okna (BattleViewDto tylko setup; sesja/playable poza allowlistą) — wejście push_actions/push_frame gotowe; podłączenie = temat silnika.
 N1: światła bitwy web_roblox zamiast ambient/hemi/sun/fill (battleScene.ts:3439-3466) i brak ACES — osobny temat.
 N2: clippy src-tauri ma istniejący błąd MSRV engine/src/bridge.rs:34 (poza tematem, nie mierzony ponownie).
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
