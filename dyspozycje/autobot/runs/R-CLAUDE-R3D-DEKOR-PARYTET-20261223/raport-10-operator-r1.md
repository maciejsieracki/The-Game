STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-DEKOR-PARYTET-20261223
GOAL: inwentarz dekoracji mapy web (pin 07d2fbd72) vs renderer Rust; port 1:1 brakujących elementów WŁĄCZONYCH w pinie, z deterministycznym rozmieszczeniem jak web.
ZMIANY/COMMIT: 8d91e048552ed44ea9ab0c5f9b1f04375e13937f (worktree /tmp/claude-0/s/652261097068/op-dk-wt, gałąź claude-wip/r3d-dekor, baza 34d04afe2).
  - rust-port/renderer/src/decor/placement/desert.rs (NOWY): SceneLcg (scene.ts:2041-2045), place_desert (scene.ts:2568-2607: wydma buildStyleDune, oaza buildOaza + rotacjaOazy, LCG dla każdego heksa Pustynia, 2×palmCount losowań), hideDecorAtHex, mgła (applyZoomLodDecor :3507-3513), macierze instancji + szablony.
  - src/decor/placement/mod.rs (pub mod desert), src/session_map/objects.rs (pole `desert`, budowa raz w new(), ukrycie na heksach miast/cudów), src/gpu/decor.rs (desert_batches — instancjonowane: 1 partia na mesh szablonu), src/gpu/session_map.rs (rysowanie przy styledDecor razem z lasem), src/gpu.rs (eksport).
  - tests/decor_desert_placement.rs + tests/decor_desert_gen.mjs + tests/decor_desert_vectors/vectors.json (NOWE): wektory z wykonania kodu pinu (esbuild), 3 seedy (12345, -987654, 0), siatka 16×12.
  - tests/gpu_web_compare.rs: dodanie partii pustyni do klatki Rust (lista SCENES bez zmian; WEB_COMPARE_NO_DESERT=1 = pomiar przed).
  - tests/gpu_session_objects.rs: w teście pikseli ukrytych obiektów wyłączona pustynia (`o.desert = Default::default()`) — test izoluje jednostki/miasta/cuda względem klatki samego terenu; wydma na sąsiednim heksie odkrytym (rysowana przyciemniona, jak web) zmieniała 2 px obok ukrytego miasta (142,4).
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-DEKOR-PARYTET-20261223/10-inwentarz-dekoru.md (tabela element | web | Rust | dowód), 11-web-compare-przed-po.md (pomiar).
  Inwentarz: las, dżungla, góry, wzgórza, tarasy, brzeg — już były; WYDMY i OAZY — włączone w pinie, brak rozmieszczenia w Rust → port; mikrodekor łąk/równin i pustyni — DEKOR_ENABLED=false w pinie → nie portowane; krzewy/stożki/śnieg/plaża — tylko styl civ; skały/bagno/kry/trzciny — brak w pinie.
TESTY:
  - PRZED (czysty worktree bazowy 34d04afe2): run.sh all medium EXIT 0 (17/17); high EXIT 1 — wyłącznie animals (ROI animal@10,8 SSIM 0.8597, istniejące wcześniej).
  - PO: medium EXIT 0 (17/17); high EXIT 1 — wyłącznie animals, ROI identyczne (1.330/1.330). Żadna scena gorsza; MAE klatki niższe we wszystkich 17 scenach w obu jakościach (np. medium terrain 0.330→0.281, borders 0.470→0.106; high camps 1.150→0.749, large 2.578→2.574); ROI bez zmian. Progi compare.mjs bez zmian.
  - decor_desert_placement: 4/4 ok (wektory web bit w bit: lista nakładek, kolejność, macierze świata; LCG; ukrycie/mgła; zgodność wierzchołków partii instancjonowanych z grupą weba ≤1e-4).
  - cargo test (bez gpu): EXIT 0, 118 binarek ok, 809 testów; cargo test --features gpu: EXIT 0, 118 ok, 920 testów, 0 FAILED.
  - clippy --all-targets -D warnings (z gpu i bez): czysto; cargo fmt --check: OK; git diff --cached --check: OK.
  - Target cargo usunięty po bramkach; worktree bazowy pomiaru PRZED usunięty.
BLOKADY: brak. Uwaga: animals w high FAIL istniał przed tematem (zadanie R3D-WEB-COMPARE-ANIMALS-HIGH), poza zakresem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja inwentarza i wektorów, ponowny run.sh all medium+high).
DEPLOY/PUSH: NIE WYKONANO
