STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TRASA-MAE-20261223
GOAL: przyczyna i naprawa największego MAE ROI trasy w scenie selection web_compare
ZMIANY/COMMIT: oceniany d1912c1924799e9bd48d45ae00c28916564780d5 vs baza 1eda0d0dc. Diff (27 plików) w allowliście: renderer/src/gpu/{draw,objects,plates,rivers,sprites,terrain}.rs, renderer/tests/gpu_*.rs (tylko pole sort_center: None), runs/<ID>/ (dowody). Lista SCENES, src-tauri, .github, run.sh, entry.ts nietknięte.
  Merytorycznie: zweryfikowano w three r169 (node_modules gra, WebGLRenderer.js:1376-1390), że przezroczyste Mesh/Line sortowane są po geometry.boundingSphere.center×matrixWorld (środek AABB). Implementacja geometry_bounds_center + view_depth zgodna.
TESTY (własny świeży worktree):
  - web_compare selection na bazie (renderer z 1eda0d0dc): route MAE 1.80 SSIM 0.9890; selection 1.10; highlight 0.54; ramka 0.45 — zgodne z raportem.
  - run.sh all na d1912c192: rc=0, 12 scen PASS; podsumowanie identyczne co do cyfry z po-sum.txt Operatora; route MAE 0.30 SSIM 0.9907, selection 0.43, highlight 0.25, ramka 0.42. Pozostałe sceny bez zmian.
  - cargo test --features gpu: 908/0; bez gpu: 802/0; clippy -D warnings z gpu i bez: OK; fmt --check OK; git diff --check OK.
BLOKADY: brak.
UWAGI (nit, bez wpływu na werdykt): raport Operatora mówi „16 scen”, faktycznie run.sh all = 12 scen. InstancedMesh w three sortuje po object.boundingSphere (wszystkie instancje), Rust po pierwszej instancji — stan sprzed tematu; rivers/plates nadal po początku (zgłoszone przez Operatora jako osobny temat).
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
