# 11-evaluator-r1 — R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223
GOAL: modele miast w 3D zależne od populacji i ery jak web (pin 07d2fbd72); scena web_compare `cities-size` z ROI per miasto.
ZMIANY/COMMIT: oceniany 722dcd0f81c3d9adfb4c4c4272f0c7c029d90d14 (rodzic 2257fd294 = baza dispatchu). Diff 4 pliki, wszystkie w allowliście `rust-port/renderer/**` (renderer.rs, tests/gpu_web_compare.rs, tools/web_compare/entry.ts, run.sh). Brak gra/, src-tauri/, engine. Przeczytany cały diff.

## Weryfikacja webu (git show 07d2fbd72)
- cities.ts:229-250 era>=2 → buildMiastoBraz, inaczej Kamien — zgodne z portem (build_settlement_model_for_style, renderer.rs:292-321).
- cities.ts:517-518 era=getEra(owner)??1, level=getLevel??max(1,min(10,pop)) — zgodne z city_level_for_population.
- miasto-braz.ts:866-873 rzym → Rzym, reszta → Grecja — zgodne.

## TESTY (własny świeży worktree eval--MIASTA-ROZMIAR-20261223-r1, usunięty)
- K1: `city_variant_follows_web_population_era_table` ok (1 passed). PASS.
- K2: cities-size medium rc=0 (FULL SSIM 0.9934, 6/6 ROI PASS), high rc=0 (FULL 0.9819, 6/6 ROI); negatyw DROP_OBJECT=1 medium rc=1 (ROI city@10,8 SSIM 0.1446), high rc=1 (SSIM 0.1625). Liczby identyczne z raportem Operatora. PASS.
- K3: pełnego zestawu nie powtórzyłem (koszt); odczyt logów Operatora: medium 18/18 PASS, high 17/18 (1 FAIL — wg raportu animals, jak dziś). Zgodne z oczekiwaniem; częściowo NIE_ZMIERZONO samodzielnie.
- K4: cargo test bez gpu 812 passed / 0 failed (własny); fmt --check OK; clippy --all-targets --features gpu -D warnings OK; git diff --check OK. `cargo test --features gpu` — z logów Operatora (923/0), samodzielnie częściowo (web_compare gpu przechodzi).

## Uwagi (nie blokują)
1. `city_variant` (renderer.rs) jest równoległym opisem reguły, NIEużywanym przez ścieżkę produkcyjną (`build_settlement_model_for_style` / view/cities.rs). K1 nie pilnuje więc bezpośrednio kodu rysującego — dryf jest możliwy. Lepiej, by builder korzystał z `city_variant` (lub test porównywał oba). Nit dla FC/kolejnego tematu.
2. Scena `cities-size` re-syncuje `objects.cities` z wstrzykniętymi getEra/getLevel, bo `SessionObjects::sync` (objects.rs:244) używa domyślnej ery 1 — scena nie testuje ścieżki okna z DTO. Uzasadnione (ścieżka okna bierze era z OwnerViewDto), ale warte odnotowania.
3. CI high (.github/workflows/rust-renderer.yml) ma jawną listę scen — `cities-size` tam nie trafi bez edycji poza allowlistą (zgłoszone przez Operatora).

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
