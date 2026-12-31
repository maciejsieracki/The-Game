STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231 (dział D2 OKNO, pozycja D2-15), obrona, runda 2/10
GOAL: Okno map3d przy minimalizacji nie rysuje klatek, przy samym braku fokusu zachowuje się jak widoczna karta web, a po powrocie nie ma skoku kamery ani animacji ponad to, co robi web. Marsz jednostki w zminimalizowanym oknie idzie dalej jak dziś (decyzja właściciela, odpowiedź A); GOAL „bez skoku animacji” nie obejmuje marszu.

ZMIANY/COMMIT:
- Commit obrony: 245eac8372 (baza f2b1fbe18ec12e5e84218fed67b475c581ce3012, gałąź claude-wip/d2-utrata-okna, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-15).
- Allowlista: src-tauri/src/gpu3d/runtime.rs (tick_frame: wall_ms = 0 przy !state.drawable(); komentarz tick_battle doprecyzowany), src-tauri/src/gpu3d/siege_lead.rs (SiegeLead::frame: krok tylko przy wall_ms > 0), src-tauri/src/gpu3d/mod.rs (rejestracja modułu testowego), src-tauri/src/gpu3d/siege_window_tests.rs (NOWY, test pętli okna dla oblężenia), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/tabela.md (wiersz 3 rozdzielony, nowy wiersz 3b, wniosek).
- Nie dotknięto: gra/, rust-port/, .github/, src-tauri/frontend-v2, scene.rs, siege_tests.rs, testdata/city-attack.json, lib.rs. Nie wykonano git add -A; nie wykonano push, merge ani PR.
- Plik 15-evaluator-r2.md pozostaje nieśledzony w worktree (nie jest mój).

ODPOWIEDZI:
1. PRZYJMUJĘ — poprawka. Dowód: runtime.rs (tick_frame, ok. linia 1460-1465): `let wall_ms = if state.drawable() { dt * 1000.0 } else { 0.0 }; siege.frame(state, &mut world.battle, wall_ms, report);`. siege_lead.rs (SiegeLead::frame, ok. linia 267-272): `if led.wall_acc >= BATTLE_FRAME_WALL_MS && wall_ms > 0.0 {` (krok nie wykonuje się bez czasu, także z odłożonym akumulatorem po nieudanej komendzie). Ending.frame dostaje 0, więc też stoi. take_saved, take_events i take_panels działają bez zmian. Test: src-tauri/src/gpu3d/siege_window_tests.rs, `a_minimised_window_does_not_step_the_siege_battle`: 20 klatek w oknie widocznym → 20 odpowiedzi silnika, battle w stanie Running; okno 0×0 i 60 klatek, każda Idle → bez zmian; powrót do 1280×800 i 20 klatek → kolejne odpowiedzi. Mutacja (tylko `let wall_ms = dt * 1000.0;` w runtime.rs, plik przywrócony z kopii): test CZERWONY, `no siege step while minimised`, left 80, right 20 (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-FOCUS-UTRATA-OKNA-20261231/r2-mutant-siege-gate-off.log). Z poprawką: ZIELONY (r2-fix-minimised.log). Pozostałe dwa testy minimised zielone w obu wersjach.
2. PRZYJMUJĘ — tabela.md: wiersz 3 przemianowany na „zegar zwykłej bitwy (`BattleOverlay`)”, nowy wiersz 3b „odtwarzanie bitwy oblężenia (kroki silnika `StepSiegeBattle`, koniec przez `Ending`)” z pomiarem PRZED (20 → 80 odpowiedzi w 60 klatkach przy oknie 0×0) i PO (zielony test), status RÓŻNICA → ZROBIONE. Dowód: commit 245eac8372, tabela.md wiersze 11-12.

TESTY:
- cargo test --features gpu3d --lib minimised (z poprawką): 3 passed (siege_window_tests, battle_camera, map_click), EXIT 0 (r2-fix-minimised.log).
- Mutacja bramki w runtime.rs: 2 passed, 1 FAILED (siege_window_tests), EXIT 101, potem plik przywrócony (r2-mutant-siege-gate-off.log).
- cargo test --features gpu3d --lib (pełny, z poprawką): 402 passed, 0 failed, 14 ignored, EXIT 0 (r2-test-full.log). Poprzednio 401 + nowy test.
- cargo clippy --features gpu3d --lib -- -D warnings: EXIT 0 (r2-clippy-gpu3d.log).
- cargo clippy --features gpu3d --lib --tests -- -D warnings: EXIT 0 (r2-clippy-gpu3d-tests.log).
- cargo clippy --lib -- -D warnings (bez cechy): EXIT 0 (r2-clippy-nofeat.log).
- cargo fmt --check: EXIT 0 (po rustfmt na nowym pliku; pierwszy przebieg dał 2 różnice w siege_window_tests.rs, poprawione).
- git diff --check (HEAD i staged przed commitem): EXIT 0.
- node tools/i18n/check-new-code-en.mjs --base f2b1fbe18e --head HEAD: 0 trafień, EXIT 0. Dane gry w nowym teście oznaczone `i18n-allow: game unit types`.
- node tools/bramki-przed-push.mjs: EXIT 0; zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy (r2-bramki.log). Nie uruchomiono (wymagają --pelne lub tylko CI): gpu3d-lokalnie, src-tauri-clippy (pokryte przez powyższe clippy), bridge-contract-cjs (lib.rs nie zmieniono), frontend-v2-testy-node, frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Zestaw pełny NIE jest zielony lokalnie, tylko szybki.
- Worktree .target usunięty po bramkach (rm -rf). git status: tylko nieśledzony 15-evaluator-r2.md.

BLOKADY:
- Natywne okno, zdarzenia systemowe i Windows: NIE_ZMIERZONO (zgodnie z regułą przeciw samooszukiwaniu). Testy są pętlą `tick_frame` bez okna natywnego.
- Gate CI gpu3d-lokalnie (Mesa lavapipe) i msrv nie uruchomione lokalnie; zostaną wykonane przez CI.

RUNDY: 2/10 (obrona na tym samym ID i gałęzi, po zarzutach rundy 2 Evaluatora).

NASTĘPNY KROK: Evaluator (runda 3) i Final Control na tym samym ID i commicie 245eac8372; po ich PASS integracja przez orkiestratora. Decyzja właściciela o marszu (wiersz 6 tabeli) bez zmian.

UWAGA (do decyzji orkiestratora, nie blokuje oceny): dispatch prosi o stopkę `Co-Authored-By: Claude <noreply@anthropic.com>`, a obowiązująca w sesji zasada atrybucji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commit 245eac8372 ma stopkę zgodną z zasadą atrybucji sesji (Haiku 5.5) oraz linię Claude-Session. Jeśli orkiestrator wymaga wersji z dispatchu, trzeba przepisać wiadomość commita.

DEPLOY/PUSH: NIE WYKONANO
