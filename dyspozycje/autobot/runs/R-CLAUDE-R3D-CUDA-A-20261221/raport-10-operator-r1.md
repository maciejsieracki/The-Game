STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CUDA-A-20261221
GOAL: cuda świata i budynki miast widoczne na mapie GPU jak web (pin 07d2fbd72)
ZMIANY/COMMIT: 62b01bee4de485261ee11707d3188f8d7c36bfe2 (claude-wip/r3d-wonder-a)
- rust-port/renderer/src/gpu/wonders.rs (nowy): placed_wonder_scene (root.position/scale = group.position/WONDER_SCALE, wonderRenderer.ts:84-102), wonder_batches (scene_batches per cud, kolejność sceny, ukryte/mgła pomijane)
- rust-port/renderer/src/gpu.rs: mod + re-eksport + doc
- rust-port/renderer/tests/gpu_wonders.rs (nowy)
- dyspozycje/autobot/runs/R-CLAUDE-R3D-CUDA-A-20261221/wonders_fixture.png (z cieniami+mgłą Medium), wonders_plain.png
- Moduły CPU bez zmian (eksport przez istniejące Scene::export_gpu, WonderRenderer pub).
WEB (odczyt): wonderRenderer.ts:45-49 terrainTopY, :71-112 sync (pozycja hex+WONDER_LIFT, scale 1.15, visualKey, baner właściciela), :114-123 applyFogVisibility; wonderModels.ts castShadow:38-59. Budynki miast: pin NIE rysuje osobnych modeli budynków na mapie (cities.ts — jeden model osady, już w city_batches; dane budynków tylko do plakietki/panelu); dzielnic brak w pinie; cityOkolicaOverlay.ts to nakładka przy otwartym panelu (poza zakresem).
TESTY:
- PRZED: brak tests/gpu_wonders.rs i ścieżki cudów w gpu/ (0 batchy cudów).
- PO: cargo test --features gpu --test gpu_wonders: 4/4 ok (llvmpipe Vulkan); 4 cuda → 254 batche = eksport CPU; footprinty 414/354/825/611 px cudów, 513 px miasta — 100% zmienionych; z efektami 2717 px różnicy vs sam teren; kolory 254 batchy (4409 px) zgodne z referencją CPU ±3; determinizm bajt w bajt (z efektami i bez).
- Pełne cargo test renderera: bez gpu 237 passed / 11 failed; z gpu 246 passed / 11 failed — wszystkie 11 w tests/cities_sync_stat_chips.rs (panic :34 deserializacja fixture JSON), PRZEDISTNIEJĄCE: identyczny panic na HEAD bez moich zmian (git stash).
- clippy --all-targets -D warnings: OK bez gpu i z gpu; cargo fmt --check OK; git diff --check OK.
- CARGO_TARGET_DIR prywatny r3d-wonder-target usunięty po bramce.
BLOKADY: brak. Uwaga: 11 przedistniejących FAIL cities_sync_stat_chips (fixture vs DTO view-model) — osobny temat.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
