STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11), Evaluator, runda 3/10
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72).
ZMIANY/COMMIT: oceniany commit 56e51a30cd (claude-wip/d2-kursor). Struktura: 6b58249987 (dokumenty rundy 2-4), e144ab8604 (merge --no-ff; parent 1 = 6b58249987, parent 2 = 6567348a75 = wip), 56e51a30cd (dokumenty rundy 3).
  Zakres kodu tematu (względem merge-base z wip, e714cfb8 → 60b66eab77): 7 plików w allowliście: src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs, src-tauri/src/gpu3d/{map_click.rs, mod.rs, runtime.rs, siege_lead.rs, siege_window_tests.rs}, plus runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/**. Poza allowlistą: brak.
  Merge e144ab8604 wnosi 610 plików z wip (w tym tools/, rust-port/, .github/, locales/, src-tauri/src/lib.rs, render_payload.rs). To nie są zmiany tematu, ale diff względem bazy z dispatchu (e714cfb8) ma 628 plików, więc literalne sprawdzenie allowlisty względem bazy nie przechodzi; poprawne sprawdzenie to względem 60b66eab77 lub 6567348a75.
TESTY (Evaluator, świeży worktree @56e51a30cd, usunięty po pomiarze; cargo z RUSTUP_TOOLCHAIN=1.100.1, flock, timeout 900, target usunięty):
  - cargo test --features gpu3d --lib gpu3d: 398 passed, 0 failed, 14 ignored, exit 0. Zielone m.in.: a_placing_build_mode_gives_the_default_cursor, a_press_drops_the_cursor_kept_for_a_hex, a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex, window_cursor_is_sent_once_per_change, cursor_script_names_each_kind_for_set_cursor, map_cursor_* (4 testy).
  - Mutacja runtime.rs:795 (`if false && scene.build_view().mode().places()`): a_placing_build_mode_gives_the_default_cursor CZERWONY (panicked runtime.rs:3167, exit 101); plik przywrócony z kopii (cmp identyczny).
  - node --test src/map3d/map3dCursor.test.mjs src/map3d/map3dInput.test.mjs src/lang.test.mjs: 17/17 pass.
  - cargo fmt --check: exit 0.
  - git diff --check (ścieżki tematu względem 6567348a75 i względem 1ffb780d1a): exit 0.
  - node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head 56e51a30cd: 0 trafień, exit 0.
  - Kod pokryty tym przebiegiem: wszystkie 7 plików tematu. Wyniki FC r4 (clippy z cechą i bez, tsc, harness:i18n, typecheck:harness, 997 testów node) dotyczą 60b66eab77, czyli PRZED merge wip. Nie obejmują drzewa po scaleniu, więc nie są dowodem dla 56e51a30cd.
  - NIE_ZMIERZONO w tej rundzie (Evaluator): clippy, cargo test --test bridge_contract, node tools/bramki-przed-push.mjs, tsc / npm run check, harness:i18n(:mutate), pełny node-suite, próbne scalenia z D2-81 i D2-17, okno natywne i Windows (zgodnie z dispatchem).
  - Mutacja resetu cursor_at w map_input (runtime.rs:1049) nie była wykonywana przez Evaluatora. Test a_press_drops_the_cursor_kept_for_a_hex sprawdza ten reset bezpośrednio (asercja cursor_at.is_none() po MouseDown), więc poprzednie ustalenie (runda 3, 451e4a9) wygląda na rozwiązane testem.
BLOKADY: brak blokad po stronie kodu tematu. Blokują integrację punkty 1-3 poniżej.
RUNDY: 3/10 (ocena rundy 3 na 56e51a30cd).
NASTĘPNY KROK: Operator: poprawki 1-3 poniżej, potem ponowna ocena Evaluatora i Final Control na nowym commicie (ten sam ID).
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (do poprawy przed FC):
1. Scalenie nie z bieżącym tipem wip. Dispatch (runda 3): „Scal bieżący origin/rust-port-wip/civ3-claude-20261220”. Drugi parent merge e144ab8604 to 6567348a75 (commit ZADANIA-DZIALOW), a origin/rust-port-wip/civ3-claude-20261220 wskazuje 042b459c79, czyli 78 commitów dalej (94 pliki, 3870+ / 77-). Różnice dotyczą m.in. src-tauri/frontend-v2/tools/dom-harness/*, .github/workflows/frontend-v2.yml, tools/i18n/check-new-code-en.mjs. Żadna z tych zmian nie dotyka gpu3d/, map3d/ ani lib.rs (diff pusty dla tych ścieżek). Oczekiwana poprawka: scalić 042b459c79 (merge --no-ff, bez rebase), rozwiązać ewentualne konflikty, powtórzyć bramki z punktów 2-3; albo udokumentować w raporcie, że 042b459c79 pojawił się po scaleniu, z dowodem (czas fetch / reflog).
2. Bramka tools/bramki-przed-push.mjs nie została uruchomiona (dispatch, sekcja BRAMKI i zasada D5-50: bramka przed zakończeniem rundy, kod wyjścia w raporcie). Raport FC r4 odsunął ją na integratora, co jest sprzeczne z dispatchem. Oczekiwana poprawka: uruchomić `node tools/bramki-przed-push.mjs` z katalogu głównego worktree po poprawce 1 (limit czasu co najmniej 10 min, bo zmiana dotyka frontend-v2) i wpisać kod wyjścia do raportu rundy.
3. Bramka bridge_contract nie została uruchomiona. Gałąź zmienia src-tauri/src/lib.rs (e144ab8604 wnosi 9 linii względem 6b58249987), a dispatch wymaga przy zmianie lib.rs: cargo test --test bridge_contract w rust-port/engine (RUSTUP_TOOLCHAIN=1.100.1). FC r4 napisał „lib.rs nie zmieniono”, ale mierzył względem e714cfb8, nie względem gałęzi. Oczekiwana poprawka: uruchomić bridge_contract po poprawce 1 i zapisać wynik; w raporcie podać, że zmiana lib.rs pochodzi z wip.
4. (nit, raport) Zakres „16 plików, 1149+ / 5-” w 25-final-control-r4.md nie zgadza się z żadnym przedziałem użytym w przeglądzie (e714cfb8..60b66eab77 ma ok. 600 plików; zakres tematu to 7 plików kodu). Oczekiwana poprawka: w następnym raporcie podać zakres względem merge-base z wip (6567348a75) i zaznaczyć, że merge wnosi zmiany wip.

OCENA SCALENIA (sprawdzenie przez Evaluatora, bez poprawki):
  - Linie dodane przez temat w 7 plikach kodu są obecne w e144ab8604 (sprawdzone grep-em; jedyny „brak” to artefakt odczytu `read` bez -r przy ukośniku w regexie testu map3dCursor).
  - Względem wip (6567348a75) merge usuwa tylko: import map_click w runtime.rs (rozszerzony o map_cursor_at i MapCursor), `if let Err(e) = badge` w gałęzi bitwy (runtime.rs ok. 1095-1115, zastąpione przez `badge.err().or(cursor)`; błąd badge i błąd kursora są raportowane, zachowanie zgodne), import w siege_window_tests.rs (rozszerzony), linia `var api = …` w input.js i argumenty w teście źródłowym mod.rs (rozszerzone o cursor_to_window). Żaden test wip nie został usunięty ani osłabiony.
  - Względem własnego parenta (6b58249987) usunięte linie wip w gpu3d zostały zastąpione zmianami tematu (mod.rs, runtime.rs, siege_lead.rs); nie znaleziono utraconego testu tematu.
  - Fix rundy 4 (engine_touched w SiegeLead, take_engine_touched w tick_frame runtime.rs ok. 1700, end_failed_battle) jest w drzewie i ma test z czerwoną mutacją (wykonane przez FC, nie powtarzane).
