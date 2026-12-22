STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw w oknie 3D jak web; runda 2 — poprawki ustaleń Evaluatora
ZMIANY/COMMIT: aaa021ab8621469e9cd5482c26286b73f9f17011 (baza 9eb9207db), gałąź claude-wip/r3d-granice
- rust-port/renderer/tests/gpu_web_compare.rs: (1) doc-komentarz „Objects of the cities/units scenes…” z powrotem nad object_scene; (2) border_rois: 36 ROI (po jednym na krawędź granicy, od 3/4 promienia do środka krawędzi, min 16 px) w scene.json sceny borders; negatywny test WEB_COMPARE_DROP_OBJECT=1 usuwa pasy granic z klatki Rust; doc modułu.
- rust-port/renderer/tools/web_compare/run.sh: borders z --require-roi.
- src-tauri/src/gpu3d/scene.rs: (3) usunięta słaba asercja hidden_foreign == hidden_without_border; zostaje sprawdzenie, że każdy heks obcej granicy jest explored.
TESTY:
- web_compare borders: frame PASS, ROI 36/36 PASS, rc=0 (log scratchpad/gr/wc-r2.log).
- negatywny (bez pasów w Rust): frame=PASS (potwierdza ustalenie 2), ROI 26/36 FAIL → rc=1 (wc-r2-neg.log). 10 ROI przechodzi też bez pasów (krawędzie zasłonięte/niewidoczne w kadrze — w ROI bez różnicy).
- renderer cargo test --features gpu: 901 passed / 0 failed; clippy --features gpu --tests -D warnings rc=0; fmt OK.
- src-tauri cargo test --features gpu3d --lib: 78 passed / 0 failed (window_draws_territory_borders_of_the_live_session ok); clippy (-A incompatible_msrv) rc=0; git diff --check OK.
BLOKADY: brak. Uwaga dla orkiestratora: scena borders nadal poza .github/workflows/rust-renderer.yml (poza allowlistą).
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
