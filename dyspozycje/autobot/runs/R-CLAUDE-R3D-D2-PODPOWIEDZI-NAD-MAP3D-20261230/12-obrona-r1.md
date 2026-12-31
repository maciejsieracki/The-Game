STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 1/10, rola: Obrona
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — domknięcie `show_hint` w `create_and_spawn` nie miało testu. Obie drogi do okien buduje teraz `ways_to_windows(over, emit)` (`src-tauri/src/gpu3d/mod.rs:368`): komunikat i panele bitwy idą przez jeden `hint::Overlay` do wstrzykiwanego odbiorcy stanu. `create_and_spawn` podaje mu `panel_window::update` i `emit_to(main)`. Trzy nowe testy:
   - `a_message_and_the_panels_reach_the_window_over_the_map` (`mod.rs:1139`): komunikat i ścieżka `BattlePanels` na wspólnym stanie; inne zdarzenia idą do `main`;
   - `a_refused_click_reaches_the_window_over_the_map` (`map_click.rs:3122`): odrzucony klik, prawdziwa pętla i silnik, produkcyjna `ways_to_windows`, stan dla strony z `key`, `args` i `ms` komunikatu;
   - `the_render_thread_gets_the_ways_to_both_windows` (`mod.rs:1194`): asercja na treść `create_and_spawn` (odbiorca woła `panel_window::update`, obie drogi trafiają do `ThreadArgs`).

   Mutacja Evaluatora (domknięcie nic nie robi): pełne `cargo test --features gpu3d --lib` daje **390 passed, 2 failed** (było 389 passed, 0 failed). Pozostałe mutacje w tabeli niżej. Istniejące testy bez zmian.

## ZMIANY/COMMIT

Commit kodu: `96bef1b2462bd5c514f709f7fc20468f39922db3` (baza rundy `fb9c5491916563a6729b4b8cec7d53d9e0f153a6`). Dwa pliki z allowlisty: `src-tauri/src/gpu3d/mod.rs`, `src-tauri/src/gpu3d/map_click.rs` (test i import). Zachowanie gry bez zmian. Strona, teksty, `runtime.rs`, `panel_window.rs`, `battle_panels.rs` i `lib.rs` nietknięte.

Raport Evaluatora (`11-evaluator-r1.md`) leżał w worktree niezatwierdzony; dołączam go bez zmian do commita z tym raportem.

## TESTY (`RUSTUP_TOOLCHAIN=1.100.1`, pod wspólną blokadą)

- `cargo test --features gpu3d --lib`: 392 passed, 0 failed, 11 ignored (389 + 3 nowe).
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check`, `git diff --check`: kod 0.
- `check-new-code-en.mjs --base 84bef022… --head HEAD`: 0 trafień, 10 ostrzeżeń, kod 0.
- `node tools/bramki-przed-push.mjs --base 84bef022…`: kod 0 (zielone: `git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`). Długich i tylko-CI nie uruchamia.
- W tej rundzie nie powtarzałem `node --test` frontu ani testów `rust-port/i18n` (ich pliki bez zmian; wyniki w `10-operator-r1.md` i `11-evaluator-r1.md`). `bridge_contract` NIE URUCHOMIONO (`lib.rs` bez zmian).

Czerwienienie (mutacje `mod.rs`, cofnięte przez kopię pliku):

| Mutacja | Czerwony test |
|---|---|
| domknięcie `show_hint` nic nie robi (zarzut 1) | `a_message_and_the_panels_…`, `a_refused_click_reaches_…` |
| odbiorca w `create_and_spawn` nie woła `panel_window::update` | `the_render_thread_gets_the_ways_…` |
| `ThreadArgs` dostaje `show_hint: Box::new(drop)` | `the_render_thread_gets_the_ways_…` |
| panele bitwy na osobnym `Overlay` | `a_message_and_the_panels_…` |
| ścieżka `BattlePanels` nie woła odbiorcy | `a_message_and_the_panels_…` |

Próbne scalenia (`git merge-tree`): `origin/rust-port-wip/claude-d2-warstwa-c-fc` (`a9618b9a04`) i `origin/rust-port-wip/civ3-claude-20261220` (`7fe290dc01`): konflikt tylko w `battlePanels/page.ts`, jak w ocenie Evaluatora. Lokalnych gałęzi `d2-pixelratio`, `d2-esc-nakladki` i `d2-warstwa-c` już nie ma.

## Uwagi i ograniczenia

1. Trzy linie łączące z działającą aplikacją (`panel_window::update`, `emit_to`, przekazanie do `ThreadArgs`) sprawdza asercja na tekst źródła, nie wykonanie. Test wykonawczy wymagałby cechy `test` crate'a `tauri`, czyli zmiany `Cargo.toml` spoza allowlisty.
2. Uwaga nieblokująca Evaluatora, uzupełnia uwagę 5 Operatora: przy zimnej pamięci podręcznej mapy pierwszy klik poza kręgiem może zatrzymać okno (u Evaluatora generowanie mapy „Standardowy” w release trwało 13,0 s). Nie mierzyłem tego i nie zmieniałem.
3. Natywne okno, Windows, brak fokusu i przepuszczanie myszy: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO.
