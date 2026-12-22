STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-SCENY-20261222
GOAL: mgła sceny mapy świata (styl roblox) 1:1 z pinem 07d2fbd72, mgła w teście web_compare, FULL/MASKED przed/po nie gorsze niż MAE 0.98 / SSIM 0.9517.
ZMIANY/COMMIT: ce9a5ee628af34e9a27fbbb48f3b29e874179d77 (gałąź claude-wip/r3d-mgla, baza 964544cfd)
- Ustalenie na pinie: scene.ts:1661-1667 ustawia mgłę palety (near 60, far 680*fogFarMul), ale dla renderStyle==='roblox' scene.ts:3070-3074 ją NADPISUJE: Fog(0xc8d6e0, mapSpan*0.28, max(mapSpan*2.6, maxZoomDist*5.5)), mapSpan=mapSpanForCam (scene.ts:3001-3003). Aktywna dla mapy gry jest więc :3074; preset jakości (fogFarMul) na nią nie wpływa. Typ: liniowy THREE.Fog (bez zmian).
- src/gpu/effects.rs: SceneFog::web_roblox(cols, rows) wg :3074 (sky_map_span + max_zoom_dist); FrameEffects::web_roblox przekazuje cols/rows; nowe receives_fog + NO_FOG_LABELS ["backdrop:"] (ocean scene.ts:3029 i ramka :3043 mają fog:false w webie); testy: presets_match_web zaktualizowany, nowy roblox_fog_matches_scene_ts_3074 (168x120, wszystkie tiery).
- src/gpu/draw.rs + terrain.wgsl: FLAG_NO_FOG=16, fragment pomija apply_fog dla takich batchy.
- src/gpu.rs: eksport receives_fog.
- tests/gpu_web_compare.rs: render przez render_batches_with z FrameEffects::web_roblox(Medium, 24, 16) (jak web renderQuality medium: bez cieni, z mgłą); asercje: 5 batchy backdrop bez mgły, pryzmy z mgłą.
- tools/web_compare/README.md: tabela pomiaru po temacie.
- Bitwa (battle.rs, Exp2) nie ruszana.
TESTY:
- web_compare PRZED (964544cfd): FULL MAE 0.9798 RMSE 7.11 BAD% 0.81 SSIM 0.95172; MASKED MAE 0.8725 SSIM 0.95724 (mask 0.27%) PASS.
- Wariant pośredni (mgła na wszystkim, także ocean/ramka): FULL MAE 1.11 — gorszy, stąd fog:false dla backdrop.
- web_compare PO (ce9a5ee6): FULL MAE 0.9589 RMSE 7.10 BAD% 0.81 SSIM 0.95173; MASKED MAE 0.8516 RMSE 6.54 SSIM 0.95725 PASS (lepsze/równe przed).
- cargo test --features gpu: 869 passed, 0 failed, 1 ignored (adapter llvmpipe, 0 SKIPPED); cargo test (bez gpu): 787 passed, 0 failed.
- cargo clippy --all-targets --features gpu -D warnings: OK; cargo fmt --check: OK; git diff --check: OK.
- .target i katalog pinu (webwork) usunięte po bramkach.
BLOKADY: brak. Uwaga: rzeki/delty (fog:false w scene.ts:2016/2028) nie są jeszcze rysowane przez GPU — przy ich porcie dopisać prefiks do NO_FOG_LABELS. scene.fog=null przy ukrytym oceanie (scene.ts:3652) dotyczy ścieżki mgły wojny (session_map_fogged) — poza zakresem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
