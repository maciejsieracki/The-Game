STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), obrona, runda 4/10
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72).
ZMIANY/COMMIT: baza 618fddeed88961db7b7a4b8feca840d8971f46a5 (gałąź claude-wip/d2-kursor, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-11). Commit rundy 4: SHA w polu commit odpowiedzi StructuredOutput (`git rev-parse HEAD` po commicie). Allowlista: src-tauri/src/gpu3d/runtime.rs, src-tauri/src/gpu3d/siege_lead.rs, src-tauri/src/gpu3d/siege_window_tests.rs, runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/tabela.md, runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/24-obrona-r4.md. Nie dodano plików untracked 17, 19, 21, 22, 23 (patrz zarzut 3). gra/, rust-port/, .github/, scene.rs, siege_tests.rs nietknięte.
Kod rundy 4 (diff: 3 pliki, +56/-1):
- siege_lead.rs: pole `engine_touched` (l. ok. 216-218), ustawiane przed `engine.handle` w `send` (l. 382) i w `give_up` (l. 450); `take_engine_touched` (l. 239).
- runtime.rs:1600: w `tick_frame`, po `siege.frame`: `if siege.take_engine_touched() { world.cursor_at = None; }`.
- runtime.rs:462: `end_failed_battle` czyści `cursor_at` przed `end_siege`.
- runtime.rs ok. l. 1158-1167: helpery `test_keep_cursor` / `test_kept_cursor` (`#[cfg(test)]`).
- siege_window_tests.rs:215: nowy test `a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex`.

TESTY:
- cargo test --features gpu3d --lib -- cursor siege_window (RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900): 17 passed, 0 failed (w tym nowy test). Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/r4-cargo-cursor-siege.log
- Mutacja: usunięte 3 linie bloku `take_engine_touched` (runtime.rs:1600-1602) → test `a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex` CZERWONY (`panicked at src/gpu3d/siege_window_tests.rs:225:5`, 0 passed 1 failed). Plik przywrócony z kopii; `take_engine_touched` znów 1 trafienie w runtime.rs. Log: r4-mutant-siege.log
- cargo test --features gpu3d --lib (pełny, flock, timeout 900): 451 passed, 0 failed, 14 ignored. Log: r4-cargo-full.log
- cargo clippy --features gpu3d --lib -- -D warnings: exit 0 (r4-clippy-gpu3d.log)
- cargo clippy --lib -- -D warnings (bez cechy): exit 0 (r4-clippy-nofeat.log)
- cargo fmt --check: exit 0 (r4-fmt.log)
- git diff --check: exit 0
- tools/i18n/check-new-code-en.mjs: uruchomione po commicie (patrz niżej, wynik w polu TESTY poniżej po commicie)
- Katalog CARGO_TARGET_DIR (.target) usunięty po bramkach.

BLOKADY:
- NIESPRAWDZONE w tej rundzie: node tools/bramki-przed-push.mjs (nie uruchomiono w tej rundzie; zmiana nie dotyka frontend-v2 ani locales, więc kroki frontu nie są wyzwalane tą rundą); cargo test --test bridge_contract (lib.rs nie zmieniany w tej rundzie). Do wykonania przez Final Control przed READY_FOR_DEPLOY.
- NIE_ZMIERZONO: natywne okno Tauri i Windows (dispatch: bez natywnego uruchamiania aplikacji). Dotyczy też zarzutu 2 (body vs canvas cursor).

RUNDY: 4/10 (ta sama gałąź i ID).
NASTĘPNY KROK: Evaluator (runda 4 po obronie) na commicie rundy 4, potem Final Control; FC uruchamia niesprawdzone bramki z BLOKAD i decyduje o wersjonowaniu raportów untracked.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (23-evaluator-r4.md)

1. PRZYJMUJĘ — zarzut trafny w części dotyczącej produkcji. Prześledzono wszystkie dziewięć wskazanych wywołań oraz pozostałe `engine.handle` w gpu3d (tabela w tabela.md, sekcja „Runda 4”). Sześć z dziewięciu (battle_camera.rs:354, field_battle.rs:62, move_anim.rs:275, build_ghost.rs:426, state_event.rs:150, arrival.rs:200) leży w blokach `#[cfg(test)]`, więc nie są ścieżką produkcyjną. Realne ścieżki bez reloadu i bez wejścia mapy to bitwa oblężenia w `SiegeLead` (`send` i `give_up`, siege_lead.rs l. 382 i 450) wywoływana z `tick_frame`, oraz awaria wątku (recovery.rs:235 przez `end_failed_battle`). Dowód poprawki: runtime.rs:1600 (`take_engine_touched` → `cursor_at = None`), runtime.rs:462 (czyszczenie w `end_failed_battle`), test siege_window_tests.rs:215 czerwony po usunięciu poprawki (mutacja opisana w TESTY). Pozostałe produkcyjne wywołania (siege_lead.rs:176 to odczyt `GetState`; runtime.rs:883 i map_click.rs:232/269/290 idą przez `map_input`, który czyści `cursor_at` przed wejściem; mod.rs:603 i lib.rs:233-237 kończą się `SessionChanged` → reload) nie wymagają zmiany.

2. DO DECYZJI CZŁOWIEKA — nit. Ustalenie wizualne (body vs canvas) zależy od tego, czy kursor dziedziczony z `body` pojawia się na płótnie w prawdziwym oknie, a tego nie zmierzono (NIE_ZMIERZONO). Kod nie został zmieniony, zgodnie z zaleceniem Evaluatora. Decyzja o akceptacji NIE_ZMIERZONO dla FC/właściciela, nie dla tej rundy.
   Dowód statyczny: input.js:218 `root.document.body.style.cursor = css;`; web main.ts:14733 ustawia `canvas.style.cursor`.

3. DO DECYZJI CZŁOWIEKA — fakty potwierdzone: `git status` w worktree pokazuje nieśledzone 17-final-control-r2.md, 19-evaluator-r3.md, 21-final-control-r3.md, 22-operator-r4.md, 23-evaluator-r4.md; 22-operator-r4.md nie jest w commicie 618fddeed8. Ta runda ich nie dodaje do commita (nie są kodem ani częścią allowlisty tej obrony). Czy raporty mają trafić do wersjonowanego zestawu, decyduje Final Control lub właściciel.
