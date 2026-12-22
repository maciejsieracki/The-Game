STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw na mapie 3D jak web (pin 07d2fbd72), wpięte w WorldDrawList okna.
ZMIANY/COMMIT: aaa021ab8 (claude-wip/r3d-granice); merge-base z origin/rust-port-wip/civ3-claude-20261220 = f2f812f75 (baza dispatchu). 13 plików, +470/-13, wszystkie w allowliście (renderer/src, tests, tools/web_compare, src-tauri/src/gpu3d/scene.rs, runs/<ID>). Brak zmian engine/gra. FC nie commitował.
TESTY (świeży worktree fc-...-r2, usunięty wraz z .target):
- renderer cargo test --features gpu: 901 passed / 0 failed (zgodne z tezą Obrony).
- src-tauri cargo test --features gpu3d --lib: 78 passed / 0 failed / 1 ignored; window_draws_territory_borders_of_the_live_session ok.
- src-tauri clippy --features gpu3d --lib -D warnings -A clippy::incompatible_msrv: rc=0.
- git diff --check: OK.
- run.sh 7 scen i negatyw ROI: NIE_ZMIERZONO ponownie przez FC (przyjęte z Evaluatora r2: rc=0, borders PASS, negatyw rc=1).
BLOKADY: brak. Uwaga dla orkiestratora: scena borders nie jest w .github/workflows/rust-renderer.yml (poza allowlistą).
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
