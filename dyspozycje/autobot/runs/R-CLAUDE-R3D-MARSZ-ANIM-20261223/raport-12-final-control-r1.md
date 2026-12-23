STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MARSZ-ANIM-20261223
GOAL: Ruchy końca tury animują się w oknie map3d tak jak w webie, o ile web je animuje.
ZMIANY/COMMIT: 2c1b5084f (gałąź claude-wip/r3d-marszanim). merge-base z bazą = 5f44dc5ba (baza dispatchu). Zakres: 00-dispatch.md, 10-operator-r1.md, rust-port/engine/tests/p4_1h_move_q6.rs (+21), src-tauri/src/gpu3d/move_anim.rs (+49) — wszystko w allowliście, bez kodu produkcyjnego, mostu JSON i sejwu.
WERYFIKACJA WEBU (git show 07d2fbd72:gra/src/main.ts): potwierdzone :31684-31700 (runPlannedMarchesAtPlayerEndTurn — segmenty przez applyMarchSegmentInstant, nie startAnimatedMove) i :43646-43652 (anim ustawiane wyłącznie w startAnimatedMove). Teza: web nie animuje ruchów końca tury — prawdziwa. Kryt. 1 i 3 (wariant bez animacji) spełnione, kryt. 2 bezprzedmiotowe.
TEZA O LUCE SILNIKA: potwierdzona — execute_march_segment_for_unit wołane tylko z plan_march_to (playable_movement.rs:902), brak odpowiednika runPlannedMarchesAtPlayerEndTurn w advance_turn.
TESTY (świeży worktree, CARGO_TARGET_DIR usunięty po bramkach): engine fmt OK; p4_1h_move_q6 25/25; --lib 241/241; bridge_contract 34/34; src-tauri fmt OK; --features gpu3d --lib 96 ok/1 ignored/0 failed; git diff --check OK. Clippy nie powtórzony (zmiany tylko w testach; Op i Eval: wyłącznie znane incompatible_msrv).
UWAGI: luka gameplay (brak kontynuacji marszów w advance_turn) — osobny temat silnikowy, poza zakresem 3D; po jego wdrożeniu ruch bez rekordu dostanie snap (pokryte testem części (a)).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
