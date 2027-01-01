STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17, runda 5/10)
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi planszę ładowania jak w web („Tworzenie świata” / „Wczytywanie zapisu”, pasek, licznik) i plansza jest WIDOCZNA: okno map3d nie zasłania jej do pierwszej klatki sesji. Decyzja właściciela (runda 3, A) i wariant V1 (dopisek rundy 5): po pierwszej klatce (albo limicie 90 s, przejściu na 2D, awarii) okno 3D wraca na wierzch i odzyskuje fokus klawiatury.
ZMIANY/COMMIT: 7b1a51f929 (gałąź claude-wip/d2-ladowanie, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-17, baza commitu poprzedniego: 85c50a4678). Pliki commitu (allowlista zachowana):
- src-tauri/src/gpu3d/board_order.rs (nowy, +126): FromMain::BoardUp, stacking_order (czysta funkcja), set_board_up, clear, front, 5 testów.
- src-tauri/src/gpu3d/mod.rs (+55/-15): raise() → board_order::front dla okna 3D, show_and_focus (dawne ciało raise), apply_view(ThreeD) ustawia kolejność po show, apply_view(TwoD) i switch_to_2d czyszczą stan i dają fokus main, accept_input przechwytuje {kind:"boardUp"} od main, notify_first_frame zdejmuje stan na głównym wątku.
- src-tauri/frontend-v2/src/main.ts (+10/-2): reportMap3dBoard(up) przez istniejącą komendę gpu3d_input; hideMap3dBoard wysyła up=false tylko, gdy plansza była pokazana; showMap3dBoard wysyła up=true.
- src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (+30/-1): fałszywy rejestr boardUp, 2 testy raportu stanu planszy.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md: sekcja „Runda 5”.
Nie zmieniano: lib.rs, rust-port/ (w tym bridge_contract.rs, który zamyka listę komend Tauri, więc nowa komenda była niedozwolona), gra/, .github/. Raport 26-operator-r5.md jest untracked (jak raporty rund 1-4).
Uwaga do commitu: stopka Co-Authored-By to „Claude Haiku 5.5 <noreply@anthropic.com>” (atrybucja sesji z promptu systemowego, jak w rundzie 4), a nie „Claude <noreply@anthropic.com>” z dispatchu.

TESTY:
- cargo test --features gpu3d --lib (CARGO_TARGET_DIR tematu, flock, timeout 900 s): 407 passed, 0 failed, 14 ignored, rc=0 (402 + 5 nowych board_order::tests). Log: .../log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/test-r5.log.
- Mutacja Rust: stacking_order(true,true) zamienione na [main, 3D] → while_the_board_is_up_main_is_raised_last FAILED (4 pass / 1 fail). Plik przywrócony z kopii (cmp OK). Log: test-r5-mut.log.
- Mutacja JS: usunięte reportMap3dBoard(false) w hideMap3dBoard → „the board is reported to the window order…” i „the board is taken down in the window order…” not ok (pass 8 / fail 2). Plik przywrócony (cmp OK). Log: node-r5-mut.log.
- node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs (jawna lista): 18/18 pass, rc=0. Log: node-r5.log.
- cargo clippy --features gpu3d --lib -- -D warnings: rc=0, 0 ostrzeżeń (clippy-feat-r5.log). cargo clippy --lib -- -D warnings (bez cechy): rc=0 (clippy-nofeat-r5.log).
- cargo fmt --check: rc=0 (po rustfmt na board_order.rs i mod.rs).
- git diff --check HEAD~1..HEAD: rc=0. Brak polskich znaków w dodanych liniach.
- frontend-v2: npm run typecheck rc=0; npm run check rc=0; npm run harness:i18n rc=0; npm run typecheck:harness rc=0; npm run test:i18n rc=0; npm run harness:i18n:mutate rc=0 (mutacje M31/M32 czerwone zgodnie z oczekiwaniem). Logi: npm-*-r5.log.
- node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD: 0 trafień, rc=0.
- node tools/bramki-przed-push.mjs (flock, timeout 1500 s): rc=0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Nie uruchomione przez skrypt (długie / tylko CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy. Lib.rs nie zmieniono, więc bridge_contract nie był wymagany; clippy i gpu3d testy uruchomiono ręcznie jak wyżej.
- Sprzątanie: CARGO_TARGET_DIR tematu usunięty po bramkach (worktree czysty, git status puste). Worktree tematu NIE usunięto. node_modules to symlink do fe/node_modules (zostawiony).

BLOKADY:
- Natywny z-order i fokus NIE_ZMIERZONO (zakaz uruchamiania Tauri). Statycznie: plansza jest pod oknem 3D wyłącznie wtedy, gdy main nie jest podnoszone; po zmianie main jest podnoszone (show + unminimize + set_focus) przy każdym pokazaniu okna 3D i raise, dopóki plansza jest w górze. Czy WM honoruje set_focus na Windows (foreground lock) i Linux, nie da się ustalić bez natywnego uruchomienia.
- Kryterium 2 z dispatchu („test przez prawdziwą pętlę okna”) nadal nie jest spełnione dosłownie: pętla renderu wymaga GPU. Pokrycie: testy main.ts (jsdom) dla raportu stanu planszy, testy czystej funkcji kolejności okien (board_order) i kontrakt tekstowy runtime.rs. Obsługa set_focus na prawdziwym oknie nie jest w teście.
- Minimalizacja okna 3D w fazie planszy: NIE_ZMIERZONO (ochroną jest limit 90 s, przetestowany po stronie JS).
- Stan błędu GPU (poz. 18/86) poza zakresem tematu.

RUNDY: 5/10 (limit 10 na ID, bez eskalacji)
NASTĘPNY KROK: Evaluator, a potem Final Control na ID R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231, commit 7b1a51f929. Do sprawdzenia: (1) kolejność okien w kodzie (board_order.rs, mod.rs: apply_view, raise, notify_first_frame, switch_to_2d); (2) raport stanu planszy w main.ts i testy; (3) tabela.md „Runda 5” zgodna z kodem (nazwy funkcji i testów poprawione po przeglądzie operatora). Natywna weryfikacja V3 pozostaje poza procesem.
DEPLOY/PUSH: NIE WYKONANO
