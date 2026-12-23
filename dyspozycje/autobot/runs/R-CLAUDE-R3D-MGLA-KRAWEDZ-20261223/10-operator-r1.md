STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223
GOAL: przejście mgła wojny ↔ odkryte heksy na mapie 3D jak w webie (pin 07d2fbd72)
ZMIANY/COMMIT: a5a639c9f7ac36d25af1546d4d1fa6a653e95069 (gałąź claude-wip/r3d-mgla, worktree /tmp/claude-0/s/652261097068/op-mk-wt)
- rust-port/renderer/tests/fog_edge_params.rs (NOWY, K1, bez GPU): stałe 0.175 (visibility.ts:31) i 0x0b0d12 (scene.ts:165), 3 poziomy fogBrightnessForHex (fogDim.ts:16-26), setFog na pryzmach fixture 24x16: każdy heks na krawędzi ma kolor wyłącznie swojego stanu (szerokość krawędzi 0), nieznany = ZERO_MATRIX.
- rust-port/renderer/tests/gpu_web_compare.rs: scena `fog_edge` dopisana NA KOŃCU SCENES; zbliżenie (OBJECT_ZOOM) na narożnik (8,8); 3 ROI (vis|expl 7,6|8,6; expl|unk 9,7|9,8; vis|unk 7,9|8,9); negatyw WEB_COMPARE_DROP_OBJECT=1 = odkryte bez przyciemnienia w klatce Rust.
- tools/web_compare/run.sh: fog_edge na końcu ROI_SCENES. README: sekcja „Fog edge scene” z pomiarami.
- Poprawka odnośnika scene.ts:164 → :165 (src/terrain/mod.rs, tests/gpu_fog_of_war.rs; komentarze).
- dyspozycje/autobot/runs/R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223/web_compare/ (metryki PRZED/PO, scene.json, PNG medium, lista wszystkich scen).

Web (krok 1): krawędź mgły w pinie to twardy skok per heks, bez wtapiania/przezroczystości/siatki krawędzi:
setFog scene.ts:3576-3601 (sig 0 base, 1 base×0.175, 2 FOG_HIDDEN_COLOR+ZERO_MATRIX), mikrodekor w diffie :3603-3613,
applyTerrainFog/applyLasFog scene.ts:3283-3325 (setScalar(bri)), tło FOG_HIDDEN_COLOR + scene.fog=null scene.ts:3647-3652.
Rust (krok 2): TerrainScene::set_fog (terrain/mod.rs:770-830) i gpu/fog_of_war.rs już 1:1. Krok 3: brak różnic do usunięcia
— pomiar potwierdza (ROI vis|expl MAE 0.35), więc logika mgły bez zmian.

TESTY:
PRZED (istniejąca scena `fog`, start kamery): medium MASKED MAE 0.26 BAD% 0.14 SSIM 0.9954 PASS; high MAE 0.73 BAD% 0.12 SSIM 0.9875 PASS. Scena fog_edge nie istniała.
PO fog_edge:
| jakość | MASKED MAE/BAD%/SSIM | ROI vis|expl | ROI expl|unk | ROI vis|unk | wynik |
| medium | 0.30/0.44/0.9917 | 0.35/0.39/0.9753 | 0.02/0.01/0.9985 | 0.02/0.01/0.9994 | PASS rc0 |
| high | 0.62/0.42/0.9843 | 0.73/0.39/0.9742 | 0.27/0.00/0.9918 | 0.09/0.00/0.9972 | PASS rc0 |
| medium negatyw | 20.97/30.05/0.8560 | 44.09/46.35/0.7771 FAIL | 32.87/42.33/0.7749 FAIL | PASS | FAIL rc1 |
| high negatyw | 21.03/29.99/0.8516 | 43.83/46.63/0.7712 FAIL | 32.52/42.54/0.7742 FAIL | PASS | FAIL rc1 |
K3: WEB_COMPARE_SCENES=all medium: wszystkie 25 scen PASS (rc0); high: wszystkie poza znanym `animals` (ROI animal@10,8 SSIM 0.8597, ta sama wartość co w znanym zgłoszeniu).
K4: cargo test (bez features) i cargo test --features gpu: 240 linii „test result: ok”, 0 failed; cargo clippy --all-targets -D warnings z/bez --features gpu: czyste; cargo fmt --check: OK (po cargo fmt); git diff --check: OK.
BLOKADY: brak
UWAGI: (1) ROI vis|unk z założenia nie wykrywa negatywu przyciemnienia (nie dotyczy dim) — pilnuje strony ukrytej; negatyw łapią 2 z 3 ROI. (2) Brak zmiany logiki renderera — port był już zgodny; temat dostarcza pomiar i test.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
