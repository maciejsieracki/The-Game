STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11), Operator, runda 4/10 (poprawka dokumentacyjna po ustaleniach Final Control rundy 3/4, 25-final-control-r4.md; stan wejściowy b12731c3297286f5b2624d3a2a492d2f97847605)
GOAL: Usunąć z dokumentacji tematu błędne liczby i zdania (pkt 1-2), poprawić odniesienia plik:linia do stanu b12731c (pkt 3), wyjaśnić kolejność rund w katalogu runs (pkt 4) i zapewnić poprawną atrybucję kolejnego commita (pkt 5). Bez zmiany kodu.
ZMIANY/COMMIT: commit na gałęzi claude-wip/d2-kursor, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-11 (SHA w polu commit wyniku). Allowlista: tylko `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/{20-obrona-r3.md, tabela.md, 22-operator-r4.md}`. Pliki `19-evaluator-r3.md` i `21-final-control-r3.md` są zmodyfikowane w worktree jeszcze przed tą rundą; NIE zostały dodane do commita i nie zostały zmienione. Kodu (src-tauri, frontend-v2, rust-port, gra/) nie dotykano.

Ustalenia Final Control i wynik:

1. NAPRAWIONE. Fałszywe zdanie w 20-obrona-r3.md („`git diff 042b459c79 HEAD -- src-tauri/src` = 0 linii”) wycofane. Zmierzone w worktree:
   - `git diff --stat 042b459c79 HEAD -- src-tauri/src` = 5 plików, 553+/4- (map_click.rs, mod.rs, runtime.rs, siege_lead.rs, siege_window_tests.rs).
   - `git diff --stat 042b459c79 b12731c329 -- src-tauri` = 7 plików, 676+/5- (dochodzi input.js i map3dCursor.test.mjs).
   - `git diff 042b459c79 HEAD -- src-tauri/src/lib.rs` = 0 linii.
   - Uwaga do samego ustalenia: zapis „`git diff --stat 56e51a30cd 619baf2d19 -- src-tauri` = 0” jest NIEDOKŁADNY. Wynik to 7 plików, 198+/31- (wszystkie poza src-tauri/src, w src-tauri/frontend-v2/tools, np. dom-harness). Poprawna bramka: `git diff --shortstat 56e51a30cd 619baf2d19 -- src-tauri/src` = pusto (0). Ten poprawny zapis jest w 20-obrona-r3.md.
   - Liczba „21 plików” w 20-obrona-r3.md (wip 6567348a75..042b459c79) też była błędna: `git diff --name-only 6567348a75 042b459c79` = 94 pliki (`--shortstat` 3870+/77-), w src-tauri/src i src-tauri/src/gpu3d: 0.

2. NAPRAWIONE. W 20-obrona-r3.md usunięto „lib.rs 8+/1-” z listy zmian wip w zakresie 6567348a75..HEAD. Sprawdzone: `git diff 6567348a75 b12731c329 -- src-tauri/src/lib.rs` = pusto. Zmianę lib.rs z wip opisano osobno: `git diff 6b5824998797 6567348a75 -- src-tauri/src/lib.rs` = 8 dodanych, 1 usunięta (wniesiona przez parent 2 merge e144ab8604).

3. NAPRAWIONE. Odniesienia plik:linia w tabela.md i 20-obrona-r3.md przeliczone na stan b12731c (każde zweryfikowane `git show HEAD:<plik> | sed -n`):
   - reset kursora w map_input: runtime.rs:1049 (było 969); test a_press_drops_the_cursor_kept_for_a_hex: runtime.rs:3081 (było 2787); test a_placing_build_mode_gives_the_default_cursor: runtime.rs:3123 (było 2829).
   - pozostałe zmienione: reload runtime.rs:522 (czyszczenie 531; było 488/490), end_failed_battle 503 (było 462), tick_frame 1700-1702 (było 1600-1602), hover_at build 795 (było 736), Escape clear_selection 928/942 (było 869/883), run_click caller 889 → World::click 868 → map_input 1061 (było 830), siege_lead send 389/391 (było 382/384), give_up 457/460/463 (było 444/450), close 482-497 (było 463-478), mod.rs create_autopilot_session 646/653 (było 603), SessionChanged autopilot mod.rs:1014 (było 943), lib.rs engine_command 215-237, window_keys.rs:637 (było 627), mod tests w runtime.rs od 2048 (było 1914), state_event.rs mod tests 130 / handle 154, battle_camera.rs:355, build_ghost.rs:427, helpery testowe runtime.rs:1248-1257.
   - Odniesienia do e714cfb8 (`runtime.rs:727` w bazie) i do pinu web 07d2fbd72 zostawiono bez zmian, bo wskazują inny commit.
   - Wynik wyłącznie dokumentacyjny: mutacja linii 1049 NIE została wykonana w tej poprawce. Evaluator rundy 3 (19-evaluator-r3.md) zmierzył, że usunięcie tej linii przed dodaniem testu a_press_drops… nie czerwieni żadnego testu. Tabela.md zapisuje teraz to jako NIE_ZMIERZONO, a nie jako „test czerwony”. Mutacja runtime.rs:795 (build) jest potwierdzona przez FC rundy 4 (25-final-control-r4.md).

4. WYJAŚNIONE (nie rozstrzygnięte kodowo, wymaga decyzji integratora). Fakty z `git log --reverse -- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231`:
   - c940a328ef „obrona rundy 3 (zarzuty 1-3)”, 618fddeed8 „poprawka tabeli po rundzie 3 (ustalenia FC)”, 60b66eab77 „obrona rundy 4”, 6b58249987 „dopisek rundy 3 i raporty rundy 2”, 56e51a30cd „dopisek i raport Operatora rundy 3”, b12731c329 „obrona rundy 3 (zarzuty 1-4): scalenie z tipem wip”.
   - Artefakty 22-25 *-r4.md i sekcja „Runda 4 (obrona)” w tabela.md trafiły na gałąź wcześniej niż domknięcie rundy 3 (b12731c). Same pliki mają niespójny licznik: 23-evaluator-r4.md podaje „RUNDY: 3/10 (ocena rundy 3 na 56e51a30cd)”, a 25-final-control-r4.md „RUNDY: 4/10”.
   - Rekomendacja dla orkiestratora przed integracją: ustalić, czy 22-25 to rekord rundy 4 tego samego ID (wtedy licznik w 23 jest błędny), czy rekord rundy 3 (wtedy 24-25 są w złej rundzie). Nie zmieniano ich w tej poprawce; to decyzja integratora, nie Operatora.

5. ZAADRESOWANE W KOLEJNYM COMMICIE (bez przepisywania historii). Merge 619baf2d19 ma stopkę `Co-Authored-By: Claude <noreply@anthropic.com>`. Nie przepisywano go (historia nie jest wypchnięta, ale rewrite nie był autoryzowany). Ten commit używa atrybucji sesji: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKF583cberr2XoJAVvf`. Uwaga: dispatch podawał wiersz `Co-Authored-By: Claude <noreply@anthropic.com>`; wybrano wariant Haiku 5.5, bo reguła atrybucji sesji (instrukcja systemowa) ma pierwszeństwo przed treścią dispatchu, a ustalenie 5 FC też go wskazuje.

TESTY:
- Bez bramek kodowych: zmiana wyłącznie dokumentacyjna (dispatch: poprawka dokumentacyjna, bez zmian kodu). Nie uruchamiano cargo ani npm; katalog .target nie powstał, nic do usuwania.
- `git diff --check` na trzech plikach allowlisty: exit 0.
- Weryfikacja liczb i odniesień: polecenia `git diff --shortstat`, `--name-only`, `git show HEAD:<plik> | sed -n <l>p` i `grep` opisane w pkt 1-4.
- NIE_ZMIERZONO: mutacja linii 1049 (czerwoność testu a_press_drops…), okno natywne i Windows (dispatch: bez natywnego uruchamiania).

BLOKADY: brak blokad po stronie Operatora. Otwarte dla integratora: kolejność rund w runs/ (pkt 4) oraz decyzja, czy dołączyć 17/19/21 (niezacommitowane) do zbioru wersjonowanego.
RUNDY: 4/10 (ta runda to poprawka dokumentacyjna po FC rundy 4; kod tematu bez zmian względem 60b66eab77 i b12731c329).
NASTĘPNY KROK: Evaluator (ponowna ocena dokumentacji i odniesień na nowym commicie) → Final Control → integracja przez orkiestratora. Bez integracji, bez push, bez PR.
DEPLOY/PUSH: NIE WYKONANO
