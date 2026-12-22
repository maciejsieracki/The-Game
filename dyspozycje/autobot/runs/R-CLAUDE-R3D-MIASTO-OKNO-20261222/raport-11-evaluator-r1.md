STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MIASTO-OKNO-20261222
GOAL: modele miast żywej sesji w oknie 3D jak web + ikony buntu/oblężenia.
ZMIANY/COMMIT: d25bf76ec (baza fba594aaa): src-tauri/src/gpu3d/{scene.rs,runtime.rs} + 3 PNG w runs/<ID>/ — w allowliście. Renderer bez zmian.
TESTY (świeży worktree, własny pomiar): cargo test --features gpu3d --lib: 72 passed, 0 failed, bez SKIPPED (GPU obecne, testy pikselowe wykonane); clippy --lib --tests -D warnings -A clippy::incompatible_msrv: czysto; fmt --check OK; git diff --check OK. Renderer z/bez gpu: nie uruchamiano (crate niezmieniony).
OCENA: diagnoza (model P1 176 tri rysowany, zasłaniany przez garnizon) poparta testem batchy+pikseli. Ikona buntu dziedziczy visible z grupy miasta (revolt/mod.rs:178-187) — mgła respektowana.
UWAGI (nie blokujące): bunt/oblężenie w teście wstrzyknięte przez DTO, nie z silnika; batch oblężenia (modele) budowane per klatka (koszt CPU).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
