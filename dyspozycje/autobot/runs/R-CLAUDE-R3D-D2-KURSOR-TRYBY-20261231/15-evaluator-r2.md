STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), runda 2/10, ocena commita f6ef4e8e774b685c40c12dfb12787fb6c75fe3e0 (gałąź claude-wip/d2-kursor)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72, ui/mapUnitCursor.ts, main.ts:14733, main.ts:32272-32344). Ocena: kryteria końca 1-4 z dispatchu oraz dopisek rundy 2 (ruch, spinacz, domek, miecz).

ZMIANY/COMMIT (przegląd, bez commitów przez Evaluatora):
- Diff względem bazy e714cfb8359f224474cedc007059c09ccfcc094f: 9 plików, +480 / -4. Wszystkie w allowliście: src-tauri/src/gpu3d/map_click.rs, runtime.rs, mod.rs; src-tauri/frontend-v2/public/map3d/input.js; src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs (nowy); dyspozycje/.../runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/ (00-dispatch, 10-operator-r1, 14-operator-r2, tabela). Poza allowlistą: brak. Nie tknięto gra/, rust-port/, .github/, lib.rs.
- git diff --check (baza..f6ef4e8e77): czysto.
- Przeczytany cały diff kodu. Odnotowane ustalenia poniżej (1-5).

TESTY (własny świeży worktree, usunięty po badaniu):
- node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head HEAD: 0 hit, 0 warning, kod 0.
- node --test src/map3d/map3dCursor.test.mjs: 5/5 pass (4 kursory = stałe web, default).
- node --test (65 plików *.test.mjs z src/ i tools/ przez git ls-files): 577 tests, 0 fail. Operator podaje 103 pliki i 996 testów; tej liczby nie odtworzyłem (patrz ustalenie 6).
- tsc --noEmit (frontend-v2): kod 0. npm run check (frontend-v2): kod 0 (verify-port-completeness: wyjątków=1, bez_wpisu=0).
- RUSTUP_TOOLCHAIN=1.100.1 cargo fmt --check: kod 0.
- CARGO_TARGET_DIR wewnątrz flock, timeout 900: cargo test --features gpu3d --lib map_cursor: 2 passed, 0 failed (map_cursor_is_a_move_on_a_reachable_hex_and_default_otherwise, map_cursor_joins_an_own_army_on_a_reachable_hex).
- Nie uruchamiałem pełnego cargo test --lib, clippy ani bridge_contract (lib.rs nietknięty; operator podaje zielone; nie weryfikowane przeze mnie).
- Natywna aplikacja Tauri: nie uruchamiana (zgodnie z dispatchem).

USTALENIA:
1. Kryterium końca 2 dispatchu NIE JEST SPEŁNIONE dla dwóch z czterech wdrożonych kursorów i dla ścieżki do okna. Test czerwieniejący po cofnięciu wymaga testu przez prawdziwą pętlę okna albo prawdziwy input.js. Testy Rust (map_click.rs:1792, :1803) nie mają przeciwnika-wroga ani obcego miasta, więc usunięcie gałęzi Sword (`unit.ruch_left > 0.0 && ((enemy_unit && visible(hover)) || (foreign_city && dist <= 1))`) albo gałęzi EnterCity (`city.owner_id == board.me` po `reachable`) nie wywołuje żadnej porażki. Operator sam to przyznał w tabela.md i BLOKADY. Ścieżka `send_cursor` (runtime.rs:769-791) → `cursor_to_window` (mod.rs:437-449) → `window.eval(setCursor)` nie ma testu. Test JS map3dCursor.test.mjs sprawdza tylko stałe, nie `setCursor` ani przepływ zdarzeń.
   Oczekiwana poprawka: (a) w map_click.rs dodać test z obcą armią widoczną w zasięgu ataku (oczekiwane MapCursor::Sword) i test z własnym miastem w zasięgu (EnterCity), oba czerwieniejące po cofnięciu odpowiedniej gałęzi; (b) test `send_cursor`/`map_input` z atrapą `cursor_to_window` (Box zapisujący wywołania), sprawdzający wywołanie przy MouseMove, brak powtórzenia tej samej wartości i `default` przy CursorLeft i w bitwie; (c) albo jawnie udokumentować w raporcie, że kryterium 2 nie jest spełnione dla sword/enterCity i ścieżki eval, i zgłosić to właścicielowi (nie zamykać jako ZROBIONE w tabeli.md).

2. Źle przypięty komentarz dokumentacyjny w src-tauri/src/gpu3d/runtime.rs:761-764. Dwa wiersze i akapit z dokumentacji `fn click` („/// A left click on the map (canvas mouseup, run_click)… / /// the choice "city or unit?"… / /// window and only cancels… / /// `main` to close its side lists…”) zostały wklejone PRZED dokumentację `send_cursor` (runtime.rs:765-770). `fn click` (runtime.rs:794) nie ma teraz dokumentacji, a `send_cursor` ma mieszany opis. Oczekiwana poprawka: przenieść linie 761-764 tuż nad `fn click(`, zostawić nad `fn send_cursor` tylko jego własny opis (runtime.rs:765-770).

3. Nieaktualna ścieżka w komentarzu src-tauri/frontend-v2/public/map3d/input.js:172: „The test frontend-v2/tests/map3d-cursor.test.mjs compares…”. Katalog frontend-v2/tests/ nie istnieje, a test jest w src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs. Oczekiwana poprawka: zmienić ścieżkę w komentarzu na `src/map3d/map3dCursor.test.mjs`.

4. Raport operatora (14-operator-r2.md) nie zawiera wymaganej przez dispatch listy prób scaleń z równoległymi D2-81 i D2-17 („zmiany małe, wypisz próbne scalenia”). Oczekiwana poprawka: dopisać w raporcie wynik próbnych scaleń (git merge-tree względem gałęzi D2-81 i D2-17 albo jawne NIE_ZMIERZONO z powodem).

5. Wydajność (nie zmierzone, do rozstrzygnięcia przy okazji poprawki 1): send_cursor wywoływany jest przy KAŻDYM MouseMove nad mapą (runtime.rs:1023) i liczy map_cursor_at (blokada silnika, reachable_overlay, hex_visible) bez pamięci per heks. Web ma cache per heks (main.ts:32330, „pomijamy pełny recompute … dopóki mysz nie zmieni heksa (#30)”). Oczekiwana poprawka: przeliczać tylko przy zmianie heksu (hover_hex), jak web, albo zmierzyć koszt i odnotować w raporcie.

6. Nit, zgodność raportu: liczby „103 pliki / 996 testów” z 14-operator-r2.md nie są odtwarzalne z git ls-files dla src/** i tools/** (65 plików, 577 testów, wszystkie zielone). Oczekiwana poprawka: podać dokładną listę użytą w bramce.

Zgodność z web (sprawdzona przeze mnie): kolejność wyboru (miecz > domek > spinacz > ruch > default), warunki miecza (ruchLeft > 0, widoczny wróg lub obce miasto dist <= 1), hot spoty i fallbacki (12 4 crosshair, 12 20 pointer, 6 20 pointer, 8 12 crosshair) i SVG zgodne z web. Build mode: hover_after_cancel(None) w runtime.rs:736 daje hover None, więc map_cursor_at zwraca default, zgodnie z web main.ts:32272-32278 (nie jest to ustalenie). Idle przy battle/city_pick/city panel/move_anim zgodne z web (isWorldMapUnitMode, isAnimating).

BLOKADY:
- Okno natywne i Windows: NIE_ZMIERZONO (zgodnie z dispatchem).
- Kursory bitwy polowej: poza zakresem (dispatch).
- Kryterium 2 dispatchu: patrz ustalenie 1.

RUNDY: 2/10 (kolejna runda na tym samym ID i gałęzi, Operator wraca z ustaleniami 1-6; po FAIL nie integrować).

NASTĘPNY KROK: Operator (runda 3/10) usuwa ustalenia 1-6 w gałęzi claude-wip/d2-kursor; następnie Evaluator i Final Control ponownie. Nie integrować, nie pushować.

DEPLOY/PUSH: NIE WYKONANO
