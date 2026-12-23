STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RUCH-SCIEZKA-20261223
GOAL: pełna ścieżka ruchu z silnika w animacji okna map3d; reload w trakcie ślizgu jak web; w klatkach ślizgu przebudowa tylko batchy jednostek.
ZMIANY/COMMIT: c634a196fe31aae30c8a59b8b730d320f490bd79; merge-base: e484a86a6 jest przodkiem (zweryfikowano). 7 plików (engine bridge.rs, playable.rs, playable_movement.rs, tests/p4_1h_move_q6.rs; src-tauri gpu3d move_anim.rs, runtime.rs, scene.rs), +444/-187 — w allowliście; brak territory.rs/cache granic, dekoru, web_compare, .github, frontend-v2, gra/.
TESTY (świeży worktree fc-...-r1, własny target, usunięty):
- engine bridge_contract 34/34 ok; p4_1h_move_q6 24/24 ok; fmt rc=0.
- src-tauri --features gpu3d --lib gpu3d: 72 passed, 0 failed, 1 ignored; fmt rc=0.
- clippy src-tauri --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: 0 ostrzeżeń/błędów (znany incompatible_msrv bridge.rs:34 = CLIPPY-MSRV-BRIDGE, poza allowlistą).
- git diff --check e484a86a6..HEAD rc=0.
- Web pin 07d2fbd72 main.ts:31373 startAnimatedMove(u, movePath,...) — potwierdzono sygnaturę; teza raportu o źródle movePath z silnika spójna.
- Przegląd runtime.rs tick_move: zakres move_units aktualizowany po splice (new_range), fallback na pełną przebudowę przy niezgodnym zakresie; reset przy reload — OK.
- Natywna aplikacja: nieuruchamiana (zakaz); obraz okna NIE_ZMIERZONO pikselowo (równoważność list MeshBatch w teście).
BLOKADY: brak. Uwagi: ruchy marszów z AdvanceTurn bez rekordu (osobny temat); rekord poza JSON mostu; clippy src-tauri bez -A blokowany przez CLIPPY-MSRV-BRIDGE.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
