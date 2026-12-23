STATUS: PASS-WITH-NOTES
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223
GOAL: modele jednostek 3D wg typu/ery/cywilizacji jak web (pin 07d2fbd72); sceny web_compare units-era z ROI per jednostka.
ZMIANY/COMMIT: 05f67941452db15a83ea91224b26f13c9274b289. merge-base z origin/rust-port-wip/civ3-claude-20261220 = acda76db3 (przodek origin; origin poszedł dalej do 97f674600 — integracja przez merge). Diff: tylko rust-port/renderer/{tests/unit_era_variant.rs, tests/gpu_web_compare.rs, tools/web_compare/{run.sh,README.md}} + dyspozycje/autobot/runs/<ID>/** — allowlista OK. Usunięte linie w gpu_web_compare.rs to refaktor UNITS -> UnitSpec (scena units zachowana), sceny dopisane na końcu SCENES/ROI_SCENES.
TESTY (świeży worktree FC): git diff --check OK; cargo fmt --check OK; cargo test --test unit_era_variant 3/3; cargo test --features gpu --no-run kompiluje. Pełny cargo test, clippy, web_compare medium/negatyw — przyjęte z Evaluatora (zmierzone przez niego niezależnie); web_compare high i negatywy units_era/units_era_c — tylko logi Operatora (NIE_ZMIERZONO niezależnie).
BLOKADY: brak.
UWAGI: ROI ~15 px wykrywa brak jednostki, nie podmianę wariantu (wariant przypina K1). Brak kandydata D3-12 — web dobiera model po nazwie (units.ts:1094-1110), nie po erze.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
