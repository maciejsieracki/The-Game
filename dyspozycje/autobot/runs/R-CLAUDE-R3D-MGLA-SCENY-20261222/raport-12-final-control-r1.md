STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-SCENY-20261222
GOAL: mgła sceny mapy świata (roblox) 1:1 z pinem 07d2fbd72 (scene.ts:3074), mgła w web_compare, FULL/MASKED nie gorsze niż MAE 0.98 / SSIM 0.9517.
ZMIANY/COMMIT: weryfikowany ce9a5ee628af34e9a27fbbb48f3b29e874179d77; 964544cfd jest przodkiem (merge-base OK); 6 plików, wszystkie w allowliście (renderer/src/gpu.rs, gpu/draw.rs, gpu/effects.rs, gpu/terrain.wgsl, tests/gpu_web_compare.rs, tools/web_compare/README.md); git diff --check OK. FC nic nie zmieniał.
- Pin sprawdzony (git show 07d2fbd72:gra/src/render/scene.ts): :3001-3003 mapSpanForCam=maxDim*R*1.85, maxZoomDist=max(320, span*1.2); :3070-3074 roblox nadpisuje Fog(fogColor, span*0.28, max(span*2.6, maxZoomDist*5.5)); ocean :3029 i ramka :3043 fog:false. Kod Rust (effects.rs) odpowiada 1:1; typ liniowy.
TESTY (świeży worktree FC, llvmpipe):
- run.sh web_compare: FULL MAE 0.96 RMSE 7.10 BAD% 0.81 SSIM 0.9517; MASKED MAE 0.85 RMSE 6.54 SSIM 0.9573 → PASS (log: scratchpad/mgla/fc-wc.log). Zgodne z Operatorem/Evaluatorem, nie gorsze niż przed (0.98/0.9517).
- cargo test --features gpu: 869 passed / 0 failed; cargo test: 787 passed / 0 failed.
- clippy --all-targets --features gpu -D warnings: OK; fmt --check: OK.
- .target, katalog web i worktree FC usunięte.
BLOKADY: brak. Uwaga poza zakresem: rzeki/delty fog:false do NO_FOG_LABELS przy ich porcie GPU.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
