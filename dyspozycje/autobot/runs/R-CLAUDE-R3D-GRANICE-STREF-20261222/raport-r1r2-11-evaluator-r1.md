STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw na mapie 3D jak web (pin 07d2fbd72), wpięte w WorldDrawList okna.
ZMIANY/COMMIT: oceniany 9eb9207db (baza f2f812f75). Diff 13 plików, wszystkie w allowliście (renderer/src/gpu{,/territory.rs}, renderer/tests/gpu_web_compare.rs, tools/web_compare/{entry.ts,run.sh}, src-tauri/src/gpu3d/scene.rs, runs/<ID>/). Engine/DTO bez zmian (territory.by_owner z filtrem mgły już istniał). Brak commitów Evaluatora.
TESTY (własny worktree eval-D-GRANICE-STREF-20261222-r1, usunięty):
- src-tauri --features gpu3d --lib territory: 1/1 ok; 4 właścicieli, 142 krawędzie (14/30, 52/56, 11/24, 14/32), 31 obcych miast w mgle bez granic, 62 369 px różnicy — zgodne z raportem Operatora.
- web_compare run.sh 7 scen rc=0; borders FULL MAE 0,47 BAD% 0,83 SSIM 0,9754 PASS — zgodne.
- renderer fmt OK, clippy --all-targets --features gpu -D warnings rc=0; src-tauri fmt scene.rs OK; git diff --check OK.
- NIE_ZMIERZONO samodzielnie: pełny renderer cargo test (z/bez gpu), pełne src-tauri --lib, clippy src-tauri (przyjęte z logów Operatora).
UWAGI (nie blokują):
1. Scena borders bez ROI: przy BAD% 0,83 i MAE 0,47 brak pasów granic prawdopodobnie też dałby PASS pełnej klatki — dowód parytetu wizualnego słaby (dispatch wymagał tylko pełnej klatki). Sugestia dla FC/kolejnego tematu: ROI na pasach granic.
2. gpu_web_compare.rs: border_scene wstawione między doc-komentarz „Objects of the cities/units scenes” a fn object_scene — komentarz przykleił się do BORDER_OWN_COLOR (nit).
3. Test mgły: hidden_foreign == hidden_without_border jest słaby (miasto w mgle z innym heksem tego właściciela widocznym przeszłoby); realny dowód to asercja „każdy obcy heks granicy zbadany”.
4. Scena borders poza .github/workflows/rust-renderer.yml (poza allowlistą) — do orkiestratora.
BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control (opcjonalnie Obrona na nit 2)
DEPLOY/PUSH: NIE WYKONANO
