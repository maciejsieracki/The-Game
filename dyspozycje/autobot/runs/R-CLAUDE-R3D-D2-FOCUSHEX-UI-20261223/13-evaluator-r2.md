STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223
GOAL: te same wywołania fokusu kamery co web: frontend-v2 -> gpu3d FocusHex; nic ponad web.

WYNIK: U1 z rundy 1 naprawione, bramki zielone, brak wad do naprawy w zakresie tematu. Efekt w działającej grze nadal
żaden poza startem gry: frontend-v2/src/main.ts nie montuje paneli, które wołają te wyzwalacze.

SPRAWDZONE SAMODZIELNIE (świeży worktree na b713c8c60, usunięty)
- Zakres: cały diff 017eafde..b713c8c60 przeczytany, 7 plików, wszystkie w allowliście; move_anim.rs, runtime.rs,
  renderer, engine nietknięte.
- U1: world_input_allowed przepuszcza focusHex/saveFocus/restoreFocus przy otwartej bitwie, mysz i klawisze kamery nadal
  odrzuca. Mutacja (usunięte is_focus_request): test city_panel_focus_works_while_a_battle_is_open pada.
  Fokus rusza tylko kamerę mapy świata (CameraRig); map_input przy bitwie wraca od razu.
- Web @07d2fbd72: 21 wywołań camCtrl.focusAt, wszystkie w tabeli (12 w grze, 9 haków/presetów). Wywołujący, dystanse
  (bieżący / 22 / 14-42), kolejki jednostek, strażniki Spacji i zapis kamery raz zgodne z kodem web.

TESTY
- src-tauri cargo test --features gpu3d --lib: 97 passed / 0 failed / 1 ignored.
- frontend-v2 node --test (src + tools): 209/0; tsc 0; test:i18n 0; check-no-logic-imports 0 trafień.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check 0; git diff --check 0.
- Nie mierzono: stan PRZED (94 i 193 to liczby Operatora), natywna aplikacja (zakaz), harnessy DOM; mutacji frontu
  nie powtarzano (front bez zmian od rundy 1, wtedy 6/6 wykryte).

UWAGI (poza tym, co wolno było zmienić; nie dla Obrony)
- src-tauri/src/gpu3d/runtime.rs:631-633: "world-camera inputs are dropped" jest nieprecyzyjne (fokus z UI przechodzi).
- src-tauri/src/lib.rs przy gpu3d_input: "only the map3d window steers the camera" nieaktualne.
- .github/workflows/frontend-v2.yml nie uruchamia cameraFocus.test.mjs.
- 7 wyzwalaczy (10 wierszy tabeli z oznaczeniem "funkcja") test woła wprost, bo ich źródła nie ma jeszcze w porcie; przy montowaniu
  paneli trzeba sprawdzić samo podpięcie.

ZMIANY/COMMIT: brak zmian (oceniany b713c8c60ef5b36b8738aac48fe1031ab1278d83)
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
