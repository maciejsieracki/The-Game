STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-D-20261222
GOAL: domknięcie sceny bitwy 3D wg uwag FC BITWA-C: BattleCamera, playback walki (kolejność/czasy jak web), cienie bitwy, komentarz decor.rs:32; emisja RenderLayersDto.battle tylko w render DTO (inaczej E).
ZMIANY/COMMIT: oceniany 6c96dd28e (baza e84ec2d56), 10 plików, wszystkie w allowliście (renderer/src/gpu*, renderer/tests, src-tauri/src/gpu3d/battle.rs). Diff przeczytany w całości.
TESTY (zmierzone samodzielnie w świeżym worktree na 6c96dd28e):
 - renderer bez gpu: 785/0; z --features gpu (llvmpipe): 858/0 — zgodne z raportem.
 - clippy renderer --all-targets -D warnings (gpu i bez): 0 błędów. (gates.log operatora zawiera stary wpis z błędem clone/Copy i diffem fmt — na commicie nieaktualne.)
 - src-tauri --features gpu3d --lib: 64/0; clippy src-tauri: tylko istniejący błąd MSRV engine/src/bridge.rs:34 (poza tematem).
 - cargo fmt --check (renderer, src-tauri): OK; git diff --check: OK.
 - Parytet web (pin 07d2fbd72, battleScene.ts:3413-3468) potwierdzony: shadowMap.enabled=true bez ustawienia jakości, słońce cx+20,70,cz-30, 2048², near 1, far 220, ±0.6W/±0.7H, końcowa FogExp2(0x05070b,0.005), PerspectiveCamera(48,…,0.1,4000). Kamera, cienie, mgła, komentarz decor.rs — OK.
BLOKADY / USTALENIA:
 F1 (wada zakresu, blokuje PASS): GOAL wymienia wprost „playback walki (kolejność/czasy jak web)”. Operator odłożył go jako E1 bez zgody dispatchu (furtka E dotyczyła wyłącznie emisji RenderLayersDto.battle w silniku). renderer/src/battle/playback.rs ma gotowy BattlePlayback (play_until, calls() -> SceneCall, set_frame_ms); src-tauri/src/gpu3d/battle.rs:25 nadal mówi „playback is not drawn”. Oczekiwane: zastosowanie SceneCall do węzłów FieldScene (pozycje/obroty/widoczność/hp) + zegar klatek w pętli okna map3d, kolejność i czasy jak web (battleScene.ts play/animate), test renderer: po play_until(t) pozycja jednostki w scenie = wynik webowy; test src-tauri: kolejne klatki przesuwają zegar playbacku. Jeśli realnie niewykonalne w allowliście — konkretny powód techniczny (plik:linia), nie ogólnik.
 E2 (akceptowalne): engine/src/render* nie istnieje (jest domain/render_frame.rs; RenderLayersDto w view-model) — odłożenie zgodne z dispatchem.
 N1 (uwaga, poza dispatchem): światła bitwy nadal web_roblox zamiast ambient/hemi/sun/fill z :3439-3466 i brak ACES (:3419-3420) — do kolejnego tematu; zauważ, że battle_shadow czyta słońce z field.lights, a oświetlenie kolorem nie.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (F1), potem Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
