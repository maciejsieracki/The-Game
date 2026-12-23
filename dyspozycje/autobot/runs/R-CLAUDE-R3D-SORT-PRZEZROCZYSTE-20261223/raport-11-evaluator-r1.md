STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SORT-PRZEZROCZYSTE-20261223
GOAL: sort_center przezroczystych (rzeki, tabliczki, sprite'y, instancje) zgodny z three r169; renderOrder zachowany.
ZMIANY/COMMIT: oceniany 7ecb8c18f (baza 00ff06a76). Diff: renderer/src/gpu{.rs,/draw,plates,rivers,terrain,territory}.rs, tests/gpu_rivers.rs, tests/gpu_sprites.rs, runs/<ID>/ — w allowliscie; SCENES, src-tauri, .github, run.sh, entry.ts nietknięte. Cały diff przeczytany.
  Merytorycznie: sphere_expand/sphere_union 1:1 z three Sphere; InstancedMesh = unia sfer geometrii po macierzach instancji (promień × max skala osi); Sprite bez zmian (origin = matrixWorld position, zgodne). Tabliczki w webie to THREE.Mesh (unitStatPlate.ts:659-805, w tym geoQuadLeft z przesuniętą geometrią) — więc środek geometrii słuszny.
TESTY (własny świeży worktree): cargo test --features gpu 912 passed/0 failed; bez gpu 802/0; clippy -D warnings gpu i bez rc=0; fmt --check rc=0; git diff --check rc=0 — zgodne z raportem Operatora. run.sh all NIE powtórzony (koszt); przyjęte z logów Operatora (before/after, tabela 13 scen, 0 pogorszeń, metryki identyczne).
BLOKADY: brak.
UWAGI: (1) zmiana nie zmienia pikseli w 13 scenach — korzyść tylko w przypadkach granicznych; (2) port liczy sferę instancji co klatkę, three raz — różnica akceptowalna, opisana; (3) baza nie kompilowała się (territory.rs bez sort_center) — do sprawdzenia przez orkiestratora przy integracji.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
