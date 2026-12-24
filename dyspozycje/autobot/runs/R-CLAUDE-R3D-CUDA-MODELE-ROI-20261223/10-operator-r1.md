STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223
GOAL: Wszystkie modele cudów stawiane na mapie przez web (pin 07d2fbd72) rysowane w Rust tak samo; dowód: sceny web_compare z ROI na każdym cudzie, medium i high.
ZMIANY/COMMIT: (SHA w strukturze zwrotnej) — rust-port/renderer/tests/gpu_web_compare.rs (sceny wonders, wonders_b, wonders_c, wonders_d; WONDERS, wonder_hexes, WONDER_ZOOM, wonder_scene_batches, ROI per cud, test negatywny), tools/web_compare/entry.ts (sc.wonders → WonderRenderer.sync), tools/web_compare/run.sh (ROI_SCENES), tools/web_compare/README.md (inwentarz + pomiar), dyspozycje/autobot/runs/<ID>/web_compare/{medium,high}/wonders* (png + metrics + scene.json). Brak zmian w src/ renderera — pomiar nie wykazał różnic.
INWENTARZ (kryterium 1): pin wonders.json `cuda` = 19 aktywnych cudów; każdy ma model w buildWonderModel (gra/src/render/wonderModels.ts:449-470, WONDER_MODEL_IDS :487-492), stawiany przez WonderRenderer.sync (wonderRenderer.ts:71-112) z syncWonderRender (main.ts:4315-4318; placedWonderSnapshot :4205-4210, ruiny przez wonderIsRuin). Gałąź default osiągana tylko przez 5 nieaktywnych `parkowane_epoka4plus` (nigdy nie stawianych). Rust: models::wonders 19 kształtów + Default (bitowo zgodne grafy w tests/wonders_web_parity.rs), gpu::wonder_batches. Brakujące: 0. Różne: 0 (wg pomiaru pikselowego niżej).
TESTY:
- PRZED (stan renderera bez zmian, nowe sceny): medium 4/4 PASS, high 4/4 PASS; najgorsze ROI: medium wonder@12,5 (wonders_d) SSIM 0.9684; high wonder@10,10 (wonders, roquepertuse) SSIM 0.9348 MAE 3.64. Logi: scratchpad/cu/przed-medium.log, przed-high.log.
- Negatyw (WEB_COMPARE_DROP_OBJECT=1, medium): wszystkie 4 sceny FAIL na ROI pierwszego cudu (SSIM 0.58 / 0.42 / 0.63 / 0.64), rc 1 — ROI wykrywa brak cudu.
- PO = PRZED (brak zmian w rendererze; liczby w README i w runs/<ID>/web_compare).
- run.sh all medium: 21/21 PASS (rc 0). run.sh all high: 20/21 PASS, FAIL tylko animals (znane, animal@10,8 SSIM 0.8597 — poza tematem wg dispatchu).
- cargo test --features gpu: 922 passed, 0 failed, 2 ignored. cargo test (bez gpu): 811 passed, 0 failed, 1 ignored.
- cargo clippy --all-targets (z gpu i bez) -D warnings: czysto. cargo fmt --check: OK. git diff --check: OK.
- Progi compare.mjs i innych scen bez zmian.
BLOKADY: brak.
UWAGI: (1) Zamiast jednej sceny `wonders` są 4 (po 5 cudów), bo przy 20 obiektach na 24x16 i kamerze OBJECT_ZOOM modele miały ~30 px i część wypadała poza kadr. (2) Kolor banera = domyślne OWNER_COLORS (gra podaje civColorFn; geometria identyczna). (3) Decor na heksach cudów nie jest ukrywany w scenie po obu stronach (hideDecorAtHex to osobna ścieżka main.ts, temat HIDE-DECOR) — porównanie modelu/pozycji, nie ukrywania dekoru. (4) Brak kroku CI z jawną listą scen w gałęzi — `all` podchwytuje nowe sceny automatycznie z const SCENES.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
