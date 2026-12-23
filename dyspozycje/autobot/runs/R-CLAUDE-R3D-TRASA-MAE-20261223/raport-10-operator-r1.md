STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TRASA-MAE-20261223
GOAL: przyczyna i naprawa największego MAE ROI trasy w scenie selection web_compare
ZMIANY/COMMIT: d1912c1924799e9bd48d45ae00c28916564780d5 (gałąź claude-wip/r3d-trasa)
  - web (pin 07d2fbd72, units.ts:6608-6684 + const :418-426): rura TubeGeometry (r=0.05, 64 seg., 8 radial) w światowych wsp., mesh w (0,0,0); kropki, torus; MeshBasic opacity 0.9 depthWrite false; etykiety sprite depthTest false renderOrder 12. Rust (map_units/overlays.rs) zgodny geometrycznie.
  - PRZYCZYNA: kolejność rysowania przezroczystych. three r169 WebGLRenderer.projectObject (node_modules/three 0.169.0, WebGLRenderer.js:1374-1390) sortuje Mesh po geometry.boundingSphere.center×matrixWorld; Rust gpu/draw.rs view_depth brał początek obiektu. Rura (początek = (0,0,0), daleko) była w Rust rysowana PRZED niebieskimi dyskami setHighlight → dyski bladziły ją; w webie środek rury bliżej → rura nad dyskami. Nie rasteryzer.
  - NAPRAWA: MeshBatch::sort_center (Option, lokalny punkt sortowania), geometry_bounds_center (środek AABB pozycji = Sphere.setFromBufferAttribute); ustawiane w gpu/objects.rs (drzewa scen = THREE.Mesh/Line), None w sprites/plates/terrain/rivers (zachowanie bez zmian) i literałach testów. Test jednostkowy transparent_mesh_sorts_by_geometry_bounds_centre.
TESTY:
  - web_compare selection PRZED: ROI route MAE 1.80 SSIM 0.9890; selection 1.10/0.9939; highlight 0.54/0.9920; ramka MASKED 0.45/0.9785
  - PO: route MAE 0.30 SSIM 0.9907; selection 0.43/0.9949; highlight 0.25/0.9924; ramka 0.42/0.9785
  - run.sh all (16 scen) przed i po rc=0; diff podsumowań: zmiana tylko w scenie selection (pozostałe identyczne co do cyfry). Progi bez zmian.
  - cargo test --features gpu: 908 pass 0 fail; bez gpu: 802 pass 0 fail; clippy -D warnings (z gpu i bez) OK; fmt --check OK; git diff --check OK.
  - Dowody: runs/R-CLAUDE-R3D-TRASA-MAE-20261223/{roi-przed.png, roi-po.png (web|rust|diff×4), przed-sum.txt, po-sum.txt, web_compare-przed/selection, web_compare-po/selection}
BLOKADY: brak. Uwaga: rivers.rs/plates.rs nadal sortują po początku (w scenach bez zmian); ewentualne ujednolicenie jako osobny temat.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
