STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-SCENY-20261222
GOAL: mgła sceny mapy świata (roblox) 1:1 z pinem 07d2fbd72, mgła w web_compare, FULL/MASKED nie gorsze niż MAE 0.98 / SSIM 0.9517.
ZMIANY/COMMIT: oceniany ce9a5ee628af34e9a27fbbb48f3b29e874179d77 vs baza 964544cfd: 6 plików, wszystkie w allowliście (renderer/src/gpu.rs, gpu/draw.rs, gpu/effects.rs, gpu/terrain.wgsl, tests/gpu_web_compare.rs, tools/web_compare/README.md). Cały diff przeczytany.
- Pin zweryfikowany (git show 07d2fbd72:gra/src/render/scene.ts): :1661-1667 mgła palety, :3070-3074 dla roblox nadpisuje Fog(fogColor, mapSpan*0.28, max(mapSpan*2.6, maxZoomDist*5.5)); mapSpanForCam = maxDim*R*1.85, maxZoomDist = max(320, mapSpan*1.2) (:3001-3003) — zgodne z sky_map_span i max_zoom_dist w Rust. Ocean (:3029) i ramka (:3043) fog:false — zgodne z NO_FOG_LABELS ["backdrop:"] + FLAG_NO_FOG w shaderze. Typ liniowy bez zmian. Bitwa nietknięta.
- Brak innych wywołań SceneFog::web_roblox poza effects.rs (zmiana sygnatury bezpieczna).
TESTY (własny worktree eval, llvmpipe):
- run.sh web_compare: FULL MAE 0.96 RMSE 7.10 BAD% 0.81 SSIM 0.9517; MASKED MAE 0.85 RMSE 6.54 SSIM 0.9573 → PASS; zgodne z raportem Operatora, nie gorsze niż przed (0.98/0.9517).
- cargo test --features gpu: 869 passed / 0 failed; cargo test: 787 passed / 0 failed.
- clippy --all-targets --features gpu -D warnings: OK; fmt --check: OK; git diff --check: OK.
- .target, katalog pracy web i worktree eval usunięte.
BLOKADY: brak. Uwaga (poza zakresem, zgłoszona przez Operatora): rzeki/delty fog:false do dopisania przy ich porcie GPU.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
