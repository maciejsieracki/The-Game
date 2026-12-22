STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-AA-PRESETY-20261222
GOAL: pomiar PRZED po integracji; antialias z QualityEffects wpiety do okna (set_antialias przy load/set_quality bez restartu, CIV_GPU3D_MSAA = nadpisanie); scena obiektowa bez roi = jawny FAIL.
ZMIANY/COMMIT: c403b5d91 (claude-wip/r3d-aap); baza 30b5c4022 jest przodkiem (merge-base OK). Kod: quality.rs, web_compare/{compare.mjs,run.sh,README.md}, src-tauri/src/gpu3d/runtime.rs + runs/<ID>/ = allowlista. diff --check czysto.
TESTY (swiezy worktree FC, usuniety; .target usuniety):
- renderer: cargo test --features gpu --lib quality 7 passed 0 failed; fmt OK.
- src-tauri: cargo test --features gpu3d --lib gpu3d 54 passed 0 failed (w tym msaa_follows_preset_unless_overridden); fmt OK.
- Przeczytany diff: sync_antialias wolany po kazdym udanym FramePlan::Reload; refresh() -> set_quality (scene.rs:317-324) idzie ta sciezka -> przelaczenie bez restartu. Override 1/true/on / 0/false/off / inne=preset. compare.mjs --require-roi: brak/pusta roi -> roiMissing -> exit 1; run.sh dodaje flage tylko cities|units.
- compare.mjs nie uruchomiony ponownie przez FC (pngjs nie rozwiazal sie w tym srodowisku); oparte na logach runs/<ID> (po-run.log: 6 scen, rc=0; negatyw-brak-roi.log) i pomiarze Evaluatora.
- clippy i pelny run.sh nie powtorzone przez FC (low effort; Operator+Evaluator czysto).
UWAGI: pixel_ratio policzone, nie wpiete do okna (poza allowlista - osobny temat); przed-run.log konczy sie bledem skladni (edycja run.sh w trakcie biegu), wyniki 6 scen PASS sa; natywne okno NIE_ZMIERZONO; spam ostrzezenia przy adapterze bez MSAA 4x.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
