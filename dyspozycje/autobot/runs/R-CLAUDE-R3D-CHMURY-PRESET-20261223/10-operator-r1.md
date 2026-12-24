STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-CHMURY-PRESET-20261223
GOAL: chmury na mapie 3D w presetach low/medium/high jak w webie (pin 07d2fbd72).
ZMIANY/COMMIT: rust-port/renderer/src/gpu/quality.rs (test K1), tests/gpu_web_compare.rs (sceny clouds_low, clouds_medium na końcu SCENES; negatyw WEB_COMPARE_WRONG_CLOUDS), tools/web_compare/{run.sh (ROI_SCENES na końcu), entry.ts (scene.json opts → buildScene), README.md}; web_compare/ (png/metrics scen chmur).
WEB (pin): robloxCity.ts:270-293 (addRobloxSkyDecor: lite?14:36, 5 puffów, Lambert flat, opacity 0.9, wysokość 2.5+rnd*4+span*0.08); scene.ts:3071-3075 (wywołanie tylko w stylu roblox, parametr robloxLite); mapRenderStyle.ts:50,52,113-127 (robloxLite zależy WYŁĄCZNIE od mapDetailQuality: low→lite, medium→lite >3000 heksów, każdy >8000). renderQuality nie zmienia chmur (fogFarMul :1665 dotyczy gałęzi nie-roblox).
RUST PRZED: port chmur już zgodny 1:1 (models/misc/sky.rs, gpu/sky.rs, quality.rs sky_batches z preset.roblox_lite) — brak różnic kodu renderera; brakowało weryfikacji per preset (web_compare tylko mapDetail high).
TESTY: PRZED: web_compare clouds (medium) PASS, 87 ROI. PO: K1 cloud_parameters_per_preset_follow_the_web OK (7 przypadków). K2: clouds_low PASS (34 ROI = 14 chmur), clouds_medium PASS (87), clouds PASS (87), clouds high PASS; negatyw WRONG_CLOUDS: clouds_low FAIL (frame+roi), clouds_medium FAIL (roi), clouds FAIL (roi). K3: all medium 27/27 PASS; all high 26/27 (FAIL tylko animals, znane). K4: cargo test bez gpu 817/0 fail, z gpu 932/0 fail; fmt, clippy -D warnings (z/bez gpu), git diff --check czyste.
BLOKADY: brak. Uwaga: medium na małej mapie testowej = 36 chmur (jak web, ≤3000 heksów); lite medium pokryte testem K1 (60x60).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
