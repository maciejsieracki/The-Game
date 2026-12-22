STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CIENIE-DACHY-20261222
GOAL: flagi cieni modeli miast/ulepszeń per część jak web (pin 07d2fbd72), tabela WEB_SHADOW_FLAGS, test flag + regresja pikselowa.
ZMIANY/COMMIT: 821202815a6 (claude-wip/r3d-dachy); merge-base: 01037f617 jest przodkiem; diff 4 pliki w rust-port/renderer/src|tests (allowlista OK), diff --check 0.
WEB (git show 07d2fbd72): GAME_MAP_RENDER_STYLE='roblox' (mapRenderStyle.ts:40); miasto-kamien.ts:106,120,133 i miasto-braz.ts:116,130,143 tylko castShadow — teza Operatora o cast-only dla miast potwierdzona.
TESTY (świeży worktree FC): fmt --check OK; clippy --features gpu --all-targets -D warnings 0; gpu_shadow_flags 3/0, gpu_units 6/0 (w tym city_shadow_flags_per_mesh_as_web); bez gpu 787/0. Pełny --features gpu (865) nie powtórzony przez FC — przyjęty z Op/Eval. Realne GPU NIE_ZMIERZONO (llvmpipe).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
