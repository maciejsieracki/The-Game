STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223
GOAL: te same wywołania fokusu kamery co web: frontend-v2 -> gpu3d FocusHex; nic ponad web.

WYNIK: tezy Obrony i Evaluatora potwierdzone, brak wad do naprawy. Zastrzeżenie: w działającej grze temat na razie
nic nie zmienia (poza startem gry, który działał wcześniej), bo frontend-v2/src/main.ts nie montuje paneli ani
createCameraFocusTriggers.

SPRAWDZONE SAMODZIELNIE (świeży worktree na b713c8c60, usunięty)
- merge-base z bazą = 017eafde; 2 commity, 7 plików, wszystkie w allowliście. Próbne scalenie z aktualnym
  origin/rust-port-wip/civ3-claude-20261220 (2d238817): bez konfliktów; bramek na scalonym drzewie nie mierzono.
- Web @07d2fbd72: 21 wywołań camCtrl.focusAt, 12 w grze i 9 haków/presetów, wszystkie w tabeli. Wywołujący, dystanse,
  kolejki jednostek (all/active/moves) i strażniki Spacji zgodne z kodem web.
- U1: focusHex/saveFocus/restoreFocus przechodzą przy otwartej bitwie; bez is_focus_request() test
  city_panel_focus_works_while_a_battle_is_open pada.
- Test Rust: payloady UI z okna main ustawiają cel kamery na heks q,r; mysz z main odrzucana.

TESTY
- src-tauri cargo test --features gpu3d --lib: 97 passed / 0 failed / 1 ignored.
- frontend-v2 node --test (src + tools): 209/0; tsc 0; test:i18n 0; check-no-logic-imports 0 trafień.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check 0; git diff --check 0.
- Nie mierzono: stan PRZED, natywna aplikacja (zakaz), harnessy DOM, mutacje frontu.

INCYDENT FINAL CONTROL (moja pomyłka, posprzątane)
- Zła ścieżka katalogu frontu: ok. 10 minut `node --test` bez listy plików szło w głównym checkoucie /home/user/The-Game
  i uruchamiało testy z gra/tools. Powstał tam symlink node_modules i 101 ignorowanych plików w gra/tools (.*-entry.ts,
  .*-bundle.cjs, pyc); testy zapisały też 5 śledzonych plików w gra/ i gra-robocza/ (m.in. gra/src/main.ts).
- Proces zatrzymany, symlink i te pliki usunięte. git status i git diff HEAD są puste, więc treść śledzonych plików
  jest bez zmian (zmieniły się tylko daty modyfikacji). Wyniki powyżej pochodzą z poprawnego katalogu.

UWAGI (poza allowlistą albo poza tym, co wolno było ruszać; nie dla Obrony)
- src-tauri/src/gpu3d/runtime.rs, opis route_cmd: "world-camera inputs are dropped" nieprecyzyjne.
- src-tauri/src/lib.rs przy gpu3d_input: "only the map3d window steers the camera" nieaktualne (wg raportów; nie sprawdzałem).
- .github/workflows/frontend-v2.yml nie uruchamia cameraFocus.test.mjs (wg raportów; nie sprawdzałem).
- 7 wyzwalaczy test woła wprost, bo ich źródła nie ma w porcie; przy montowaniu paneli trzeba sprawdzić samo podpięcie.

ZMIANY/COMMIT: brak zmian (oceniany b713c8c60ef5b36b8738aac48fe1031ab1278d83)
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora (powtórzyć bramki po scaleniu z 2d238817)
DEPLOY/PUSH: NIE WYKONANO
