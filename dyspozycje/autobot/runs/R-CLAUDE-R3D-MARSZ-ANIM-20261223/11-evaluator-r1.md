STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MARSZ-ANIM-20261223
GOAL: Ruchy końca tury animują się w oknie map3d tak jak w webie, o ile web je animuje.
ZMIANY/COMMIT: oceniany 2c1b5084f; diff od bazy 5f44dc5ba: 00-dispatch.md, 10-operator-r1.md, rust-port/engine/tests/p4_1h_move_q6.rs (+21), src-tauri/src/gpu3d/move_anim.rs (+49, tylko mod tests). Wszystko w allowliście; brak zmian w kodzie produkcyjnym, moście JSON i sejwie.
WERYFIKACJA WEBU (git show 07d2fbd72:gra/src/main.ts): potwierdzone :31684-31700 (runPlannedMarchesAtPlayerEndTurn, komentarz R-WEB-PLAYER-MOVES-BEFORE-AI-TURN-Q1: segmenty przez applyMarchSegmentInstant, nie startAnimatedMove) oraz :43649-43651 (anim ustawiane tylko w startAnimatedMove). Wniosek operatora (web nie animuje ruchów końca tury) poprawny -> kryterium 1 i 3 (wariant „bez animacji”) spełnione; kryterium 2 bezprzedmiotowe.
TESTY (własny worktree, log scratchpad/ma/gates-eval-r1.log): engine fmt OK; --lib 241/241; bridge_contract 34/34; p4_1h_move_q6 25/25; src-tauri fmt OK; --features gpu3d --lib 96 ok/1 ignored/0 failed; clippy tylko znane incompatible_msrv; git diff --check OK. Zgodne z raportem operatora.
UWAGI (nieblokujące): (1) Potwierdzam lukę silnika: w engine/src brak odpowiednika runPlannedMarchesAtPlayerEndTurn — marsze nie są kontynuowane w advance_turn, więc część (b) testu okna sprawdza żeton bez faktycznego przesunięcia końca tury; ruch bez rekordu jest pokryty częścią (a) (detect=None). Rekomendacja: osobny temat silnikowy (poza zakresem 3D). (2) Brak.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
