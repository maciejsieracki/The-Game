STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ETYKIETY-B-20261221
GOAL: paski HP/ruchu jednostek jak web; pick(screen_xy, camera) na obrazie GPU spojny z rendererem i odwrotna projekcja CPU; center sprite'ow z eksportu.
ZMIANY/COMMIT: oceniony 5af29d56c (baza bd45a6b24). Diff = 6 plikow, wszystkie w allowliscie (gpu.rs, gpu/pick.rs, gpu/plates.rs, gpu/sprites.rs [tylko dokumentacja], tests/gpu_pick.rs, tests/gpu_sprites.rs). Brak zmian w gra/, engine, src-tauri, moduly CPU bez zmian.
WERYFIKACJA WEB (pin 07d2fbd72): progi 0.30/0.60 i kolory 0xd44b3c/0xd9a133/0x50b070 (unitVitalsPalette.ts:55-61), hpBandFor, makeFillMesh (zakotwiczone przy lewej krawedzi, scale.x), buildPlateGroup, pickMapTarget main.ts:2175-2192 (jednostka > heks) - zgodne z raportem Operatora. Brak paska HP miasta w cities.ts/cityMapStatChip.ts. sprite.center ustawia tylko cityOkolicaOverlay/unitOwnerEmblem (0.5,0.5), nie sprite'y eksportu - brak zmian wlasciwy.
TESTY (wlasny swiezy worktree, wspolny CARGO_TARGET_DIR civ3-target):
 - gpu_sprites 7 passed (HP 10/5/2: pasma Full/Mid/Low, x 121..199/121..160/121..137 vs oczekiwane 120.93..199.07/..160.00/..136.56); gpu_pick 2 passed; adapter llvmpipe, 0 SKIPPED.
 - pelne cargo test --features gpu: 793 passed 0 failed; bez gpu: 758 passed 0 failed (zgodnie z raportem).
 - clippy --all-targets -D warnings z gpu i bez: czysto; fmt --check OK; git diff --check OK.
UWAGI (nie blokuja): (1) pick::pick klasyfikuje Background przez top_y_at<=0 przy PlaneCoarse - heks istniejacy z top_y==0 bylby falszywie tlem; na mapie ksztaltu prostokata pryzmaty maja top>0, wiec praktycznie bez skutku. (2) Medalion wlasciciela pomijany (brak resolvera assetow) - jawnie opisane. (3) Klasy City/Background to rozszerzenie portu ponad web - opisane w kodzie. (4) Pick = raycast CPU mapowany na piksele ramki GPU (zgodnie z dispatchem: spojnosc z projekcja, bez okna/IPC).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Final Control (SONNET)
DEPLOY/PUSH: NIE WYKONANO
