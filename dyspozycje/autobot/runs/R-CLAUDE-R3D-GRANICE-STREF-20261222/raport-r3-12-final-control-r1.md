STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw na mapie 3D jak web; r3: merge --no-ff f668ff23a z zachowaniem granic + zaznaczenia + picku; CI run.sh all łapie borders z --require-roi.
ZMIANY/COMMIT: 95388d11a (merge; rodzice aaa021ab8 + f668ff23a, oba przodkami). Diff vs f668ff23a: 13 plików (+467/-10), wszystkie w allowliście (renderer src/tests/tools/web_compare, src-tauri/src/gpu3d/scene.rs, runs/<ID>/). scene.rs bez znaczników konfliktu; zachowane map_scene_territory_batches w object_batches, pick_hex, SiegeBatchCache, test granic. run.sh: ROI_SCENES="cities units borders".
TESTY (świeży worktree detach 95388d11a, usunięty): diff --check aaa021ab8..HEAD OK; src-tauri --features gpu3d --lib 81 passed/0 failed/1 ignored; clippy src-tauri -D warnings -A incompatible_msrv OK; fmt OK; renderer --features gpu 905/0; run.sh --list-roi-scenes = cities units borders. run.sh all (pełne web_compare) NIE powtórzone przez FC — przyjęte z dwóch niezależnych pomiarów (Operator, Evaluator: rc=0, borders frame/roi PASS).
BLOKADY: brak. Tezy raportów Operatora i Evaluatora potwierdzone.
RUNDY: 1/5 (workflow; r3 wg dispatchu)
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
