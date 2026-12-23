STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223
GOAL: Modele cudów stawiane na mapie przez web (pin 07d2fbd72) rysowane w Rust tak samo; dowód: sceny web_compare z ROI per cud, medium i high.
ZMIANY/COMMIT: oceniany 148d117be (jeden commit na bazie dispatchu 20d43dc10). Diff: rust-port/renderer/tests/gpu_web_compare.rs, rust-port/renderer/tools/web_compare/{entry.ts,run.sh,README.md}, dyspozycje/autobot/runs/<ID>/** — w allowliście. (Diff względem bieżącego tipu origin wip pokazuje obce zmiany tylko dlatego, że tip poszedł naprzód; merge-base = 20d43dc10.)
TESTY (własny świeży worktree, CARGO_TARGET_DIR w worktree, usunięty):
- Inwentarz: pin wonderModels.ts:449-470 — 19 case + default; WONDER_MODEL_IDS 19; WONDERS w teście = 19 + ruina koloseum. entry.ts woła WonderRenderer(scene,map).sync(placed) zgodnie z sygnaturą pinu (wonderRenderer.ts:66-71).
- run.sh wonders/_b/_c/_d medium: 4/4 PASS, każda ROI 5 prostokątów; high (MSAA 4): 4/4 PASS, najgorsze ROI SSIM 0.9348 (zgodne z raportem operatora). Diff high obejrzany: różnice tylko krawędziowe.
- cargo test --features gpu: 922 passed / 0 failed / 2 ignored; bez gpu: 811 / 0 / 1.
- clippy --all-targets -D warnings (gpu i bez): czysto; fmt --check OK; git diff --check OK.
- Nie powtarzałem run.sh all medium/high ani negatywu DROP_OBJECT — przyjęte z logów operatora (all-medium/all-high/neg-medium.log); kod innych scen niezmieniony.
UWAGI: (1) 4 sceny zamiast jednej `wonders` — uzasadnione rozmiarem obiektów, akceptowalne. (2) Kryterium 3 „różnice naprawione”: pomiar nie wykazał różnic, src/ renderera bez zmian; przed=po. (3) Kolor banera domyślny OWNER_COLORS po obu stronach.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
