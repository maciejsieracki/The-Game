STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Zarzuty Evaluatora rundy 5 (27-evaluator-r5.md, FAIL) naprawione w tej samej gałęzi i na tym samym ID: kolejność okien i fokus przy planszy `main` (wariant V1) są testowane przez wywołania okien, nie tylko przez czystą funkcję `stacking_order`.

ZMIANY/COMMIT: commit b1acb1bf914accf529030361e6250500758f5a27 (gałąź lokalna claude-wip/d2-ladowanie, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-17), baza 7b1a51f9290c83d67c471df7c513efdffd8d11ba (operator r5). Allowlista: src-tauri/src/gpu3d/board_order.rs, src-tauri/src/gpu3d/mod.rs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md. Razem +197 / -28. lib.rs, gra/, rust-port/, locales/ bez zmian. Poza commitem (nieśledzone, nie dodawane): 26-operator-r5.md, 27-evaluator-r5.md, 28-obrona-r5.md.

Zmiana kodu:
- board_order.rs: nowa czysta funkcja `plan(Event, board_up, map3d_visible) -> Plan { board_up, order }` i jedno wejście `apply(app, Event)`, które czyta stan okna 3D, stosuje plan, zapisuje stan planszy i wywołuje show_and_focus. Zdarzenia: Board(bool), FirstFrame, View3d, View2d, Raise3d. Usunięte publiczne `front`, `clear`, `set_board_up`.
- mod.rs: wszystkie miejsca okien idą przez `apply`: apply_view ThreeD (View3d, mod.rs ok. 728), apply_view TwoD (View2d po hide), switch_to_2d (View2d po hide), notify_first_frame (FirstFrame na głównym wątku), raise dla okna 3D (Raise3d), accept_input dla BoardUp (Board(up)).
- mod.rs: nowy test kontraktu `window_events_go_through_the_board_order` (przed blokiem testów, mod.rs ok. 1126): liczy w kodzie wywołania `board_order::apply(app, Event::View3d)` (1), `Event::View2d` (2), `Event::Raise3d` (1), `Event::Board(up)` (1), `apply(&front_app, Event::FirstFrame)` (1), oraz zero starych wywołań `front(`, `clear(`, `set_board_up(`.
- board_order.rs: 7 nowych testów: `a_board_going_up_puts_main_last_over_the_3d_window`, `a_board_going_down_puts_the_3d_window_last`, `showing_the_3d_view_or_a_focus_request_keeps_main_on_top_with_the_board`, `showing_the_3d_view_without_the_board_puts_it_on_top`, `the_first_frame_takes_the_board_down_and_the_3d_window_gets_the_focus`, `the_2d_view_drops_the_board_and_focuses_only_main`, `the_session_keeps_main_on_top_until_the_first_frame` (sekwencja zdarzeń sesji, stan przechodzi przez plan).
- tabela.md: wiersze „Kolejność okien przy planszy”, „Powrót 3D po pierwszej klatce”, „Przejście na 2D i awaria”, „Fokus klawiatury” wskazują nowe funkcje i testy; dodana sekcja „Testy obrony rundy 5”.

ODPOWIEDZI NA ZARZUTY (numer = numer zarzutu z 27-evaluator-r5.md):
1. PRZYJMUJĘ. Naprawa: plan + apply + test kontraktu wywołań (opis wyżej). Dowody: `cargo test --features gpu3d --lib` = 415 passed, 0 failed, 14 ignored (log log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/test-r6.log, rc=0). Mutacja A: usunięte `board_order::apply(app, board_order::Event::View3d)` z apply_view → `gpu3d::tests::window_events_go_through_the_board_order` FAILED (panicked mod.rs:1147), plik przywrócony, cmp OK (mut1-view3d.log). Mutacja B: usunięte `board_order::apply(&front_app, Event::FirstFrame)` z notify_first_frame → test FAILED (mod.rs:1148), przywrócony, cmp OK (mut2-firstframe.log). Mutacja C: w `plan` dla FirstFrame plansza zostaje podniesiona → `the_first_frame_takes_the_board_down_and_the_3d_window_gets_the_focus` i `the_session_keeps_main_on_top_until_the_first_frame` FAILED (11 pass / 2 fail), przywrócony, cmp OK (mut3-plan.log). Uwaga o metodzie: pierwsza próba mutacji A/B była wadliwa (sed zmienił też literały w samym teście, więc test „przeszedł”); odrzucona i powtórzona z zawężeniem do kodu przed `mod tests`. Dotyczy to tylko logów, nie kodu. Natywny z-order i fokus: NIE_ZMIERZONO.

2. ODRZUCAM (nit, bez zmiany runtime.rs). Test `first_frame_hook_is_called_from_the_render_loop` (src-tauri/src/gpu3d/runtime.rs:1942) pilnuje wywołania `after_present` w pętli renderu, bo samej pętli nie da się uruchomić w teście bez surface GPU. Zachowanie hooka jest sprawdzane przez prawdziwe wywołanie w `first_frame_hook_fires_only_on_a_presented_session_frame` (runtime.rs:1867) i `first_frame_hook_runs_once_when_called` (runtime.rs:1960). Zachowanie okien nie zależy już od tego testu: kolejność liczy `board_order::plan`, a wywołanie z pierwszej klatki jest w kontrakcie mod.rs (punkt 1, mutacja B).

3. PRZYJMUJĘ. Błędny SHA `7b1a51f9298c4b3b2b1a0c9e5b0c4e0d2f7a0000` jest w tekście zadania, nie w pliku dispatchu: `git show 85c50a4678:dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/00-dispatch.md | grep -c 7b1a51f9298` daje 0. Poprawny commit bazy: 7b1a51f9290c83d67c471df7c513efdffd8d11ba (`git rev-parse --verify` zwraca ten SHA). Ten raport i commit używają poprawnego SHA. Plik dispatchu nie został zmieniony.

TESTY:
- `cargo test --features gpu3d --lib` (RUSTUP_TOOLCHAIN=1.100.1, flock cargo.lock, timeout 900): 415 passed, 0 failed, 14 ignored, rc=0 (404 s). Przed zmianą 407 passed.
- `cargo clippy --lib --features gpu3d -- -D warnings`: rc=0 (clippy-gpu3d.log).
- `cargo clippy --lib -- -D warnings`: rc=0 (clippy-nofeat.log).
- `cargo fmt -- --check` w src-tauri: rc=0.
- `git diff --check` (worktree i commit): rc=0.
- `node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD`: 0 trafień, rc=0 (sprawdzono także nowy commit, po amendzie).
- Frontend nie był zmieniany w tej obronie: node --test i tsc pozostają z rundy 5 (18/18, rc=0).
- Worktree `.target` (CARGO_TARGET_DIR) usunięty po bramkach.
- Nie uruchamiano natywnej aplikacji Tauri, nie robiono push/merge/PR, gra/ nietknięte.

BLOKADY: brak blokad środowiska. Ograniczenie: widoczność planszy, z-order i fokus okien na Windows/Linux są NIE_ZMIERZONO. Test kontraktu sprawdza wywołania w źródle, nie efekt natywny (zgodnie z istniejącym wzorcem `failures_are_not_reported_as_a_choice_of_the_player` w mod.rs).

Zgłoszenie do orkiestratora: System attribution wskazuje trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a zadanie wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`. W commicie użyto trailera z systemu (Haiku 5.5). Drugi wiersz `Claude-Session:` jest taki jak w zadaniu.

RUNDY: 5/10 (ta obrona = odpowiedź na FAIL rundy 5; ID i gałąź bez zmian).
NASTĘPNY KROK: Evaluator r5 (ponowna ocena commitu b1acb1bf914accf529030361e6250500758f5a27), potem Final Control. Brak integracji w tej roli.
DEPLOY/PUSH: NIE WYKONANO
