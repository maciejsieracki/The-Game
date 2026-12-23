STATUS: PASS-WITH-NOTES
DOMAIN: GAME (narzędzie pomiaru 3D)
TEMAT: R-CLAUDE-R3D-ROI-SSIM-OKNA-20261223
GOAL: naprawić metodę (maska chmur / okna SSIM ROI) bez zmiany progów; borders do kroku high, jeśli przechodzi.
ZMIANY/COMMIT: bece2021edf4d80858b888b47e3dff2b42aa29d3 (gałąź claude-wip/r3d-roissim, na cf47ff181)
- rust-port/renderer/tools/web_compare/compare.mjs: piksel maski chmur wymaga dodatkowo >= 6 z 8 jasnych sąsiadów w klatce web (CLOUD_MIN_NEIGHBOURS; chmury to plamy, jednopikselowe jasne linie krawędzi nie); okno 8x8 z <= 16 zamaskowanymi pikselami (SSIM_MAX_MASKED, 25%) liczone na niezamaskowanych; wydruk partial= i "no SSIM window" (0 okien = FAIL jak dotąd, jawnie).
- README.md: sekcja "Cloud mask and SSIM windows" (przyczyna, metoda, reguła 0 okien, pomiar).
- .github/workflows/rust-renderer.yml: borders dopisane do kroku high (13 scen), komentarz.
- runs/<ID>/tabela-przed-po.md: pełna tabela 13 scen x (medium, high) + negatywy, przed/po.
Przyczyna (zmierzona): w ROI border1@12,6>11,7 (high) maskowane były jednopikselowe linie jasnego piasku krawędzi pasa (np. web 188,187,170 vs Rust 188,187,169 — próg 170), po jednym w każdym z 4 okien.
TESTY:
- PRZED (stary compare, run.sh all): medium rc=0 (13/13 PASS); high rc=1 — tylko borders FAIL (ROI border1@12,6>11,7 MAE 2.45, BAD% 0, SSIM NaN, windows=0).
- PO (run.sh all, nowy compare): medium rc=0, high rc=0 (13/13 PASS); ROI border1@12,6>11,7 high MAE 2.66, BAD% 0, SSIM 0.9723, 4 okna.
- Te same klatki stary vs nowy compare: jedyna zmiana werdyktu scen = borders/high FAIL->PASS. Maska 0.01–0.22% -> 0.00–0.03%; FRAME zmiany <= 0.06 MAE, <= 0.007 SSIM (large/high 0.9653->0.9587).
- Negatywy DROP_OBJECT (9 scen ROI x medium/high): wszystkie dalej FAIL, ROI upuszczonego obiektu FAIL w każdej scenie. Chmura upuszczona w clouds dalej maskowana (0.26%), ROI FAIL. Jedna zmiana poboczna: neg high selection ROI route (nie upuszczony obiekt) 0.8837->0.9018 (54->69 okien) — stary FAIL wynikał z pominiętych okien na jasnej krawędzi trasy.
- actionlint rust-renderer.yml: rc=0. git diff --check: czysto. Progi liczbowe bez zmian.
BLOKADY / UWAGI:
- Baza cf47ff181 NIE KOMPILUJE się z --features gpu: src/gpu/territory.rs:51 brak pola sort_center w MeshBatch (kolizja GRANICE-STREF 9eb9207db z TRASA-MAE). Do pomiaru użyta tymczasowa łatka (sort_center: geometry_bounds_center(&g.positions), jak objects.rs), cofnięta, NIE w commicie (poza allowlistą). Łatka: /tmp/claude-0/s/652261097068/scratchpad/rx/temp-territory.patch. CI renderera na main będzie czerwone do osobnej poprawki — wymaga osobnego tematu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; orkiestrator: osobny temat naprawy kompilacji territory.rs (sort_center).
DEPLOY/PUSH: NIE WYKONANO
Logi: /tmp/claude-0/s/652261097068/scratchpad/rx/{before,after,neg}-*.log, tabela.md
