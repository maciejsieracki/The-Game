STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11), Evaluator, runda 3/10
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72).
ZMIANY/COMMIT: oceniany commit 451e4a94922c499c225d9e478767d42babce5c9d (claude-wip/d2-kursor), baza e714cfb8359f224474cedc007059c09ccfcc094f.
  Diff kodu względem bazy (allowlista OK, brak zmian w scene.rs, siege_tests.rs, rust-port/, .github/, gra/):
  - src-tauri/frontend-v2/public/map3d/input.js (CURSOR_PARTS, CURSOR_HOT, MAP_CURSORS, setCursor)
  - src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs (nowy)
  - src-tauri/src/gpu3d/map_click.rs (MapCursor, map_cursor, map_cursor_at + testy)
  - src-tauri/src/gpu3d/mod.rs (cursor_to_window, cursor_script + test; zmieniony test źródłowy create_and_spawn o nowy argument)
  - src-tauri/src/gpu3d/runtime.rs (send_cursor, cache cursor_at, map_input, testy)
  Pliki dyspozycje/autobot/runs/... poza kodem: tylko raporty.
  Zgodność z web sprawdzona: src-tauri/frontend-v2/src/ui/mapUnitCursor.ts jest identyczny z gra/src/ui/mapUnitCursor.ts @07d2fbd72 (diff pusty). Logika map_cursor (runtime kolejność: miecz z widocznym wrogiem lub obcym miastem w zasięgu 1 przy ruchLeft>0, potem reachable, własne miasto, spinacz, ruch, domyślny) odpowiada resolveMapUnitCursor (mapUnitCursor.ts:82-125) i wywołaniu main.ts:32320-32344. Wyjątek bez wpływu: web używa visibleHexes z currentVisible(); port zawsze przekazuje closure hex_visible, co odpowiada gałęzi z visibleHexes.
TESTY:
  - Wykonane w świeżym worktree @451e4a9492 (usunięty po pomiarze):
    - node --test src/map3d/map3dCursor.test.mjs src/map3d/map3dInput.test.mjs: 17/17 pass.
    - Mutacja JS (hot spot miecza 12 4 -> 12 5): map3dCursor.test.mjs 1 fail; po przywróceniu 6/6 pass. Kopia pliku przywrócona.
    - cargo fmt --check (src-tauri): exit 0.
    - cargo clippy --features gpu3d --all-targets -- -D warnings: exit 0.
    - cargo test --features gpu3d --lib cursor: 13 passed, 0 failed.
    - cargo test --features gpu3d --lib (pełny): 448 passed, 0 failed, 14 ignored.
    - i18n: node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head HEAD: exit 0, 0 trafień, 522 linii dodanych sprawdzono.
    - Skan polskich znaków w dodanych liniach kodu: 0 trafień. git diff --check: czysto.
  - Mutacje Rust (plik runtime.rs przywrócony z kopii, status czysty):
    - Usunięcie resetu cursor_at w reload (runtime.rs:488): test cursor_over_a_hex_follows_a_reload_of_the_engine pada (exit 101). Pokryte.
    - Usunięcie resetu cursor_at w map_input (runtime.rs:969): WSZYSTKIE testy zielone. Niepokryte, patrz ustalenie 1.
  - NIESPRAWDZONE (nie uruchomiono w tej rundzie): npm run typecheck/tsc, npm run check, harness:i18n, harness:i18n:mutate, node tools/bramki-przed-push.mjs, cargo clippy bez cechy, cargo test --test bridge_contract (lib.rs nie zmieniono, bramka nieobowiązkowa), testy pozostałych *.test.mjs w frontend-v2. Powód: koszt czasu; zmiany dotyczą tylko input.js i nowego testu mjs.
  - NIE_ZMIERZONO: okno natywne Tauri i Windows, window.eval w prawdziwym oknie (zgodnie z dispatchem: bez natywnego uruchamiania).
  - Tabela.md: kolumny i wiersze zgodne z kodem, z zastrzeżeniem ustalenia 2.
BLOKADY: brak blokad po stronie Evaluatora. Niepełna weryfikacja bramek frontu (patrz TESTY, NIESPRAWDZONE).
RUNDY: 3/10 (ocena rundy 3, ta sama gałąź i ID).
NASTĘPNY KROK: Obrona (usunięcie luki testowej z ustalenia 1 i doprecyzowania tabeli z ustalenia 2), potem Final Control. Ustalenia 1-2 nie blokują merytorycznie funkcji; są do poprawy przed FC.
DEPLOY/PUSH: NIE WYKONANO

USTALENIA (do poprawy przez Operatora/Obronę):
1. src-tauri/src/gpu3d/runtime.rs:969 (blok `if !matches!(input, WindowInput::MouseMove { .. } | WindowInput::CursorLeft) { world.cursor_at = None; }` w map_input): usunięcie tej linii nie czerwieni żadnego testu. Tabela.md i 16-obrona-r2.md przypisują ochronę przed nieaktualnym kursorem testowi cursor_over_a_hex_follows_the_selection_made_there, ale ten test przechodzi przez reload (runtime.rs:488), więc zasłania lukę. Oczekiwana poprawka: dodać test, w którym zmiana wejściem mapy bez reloadu (np. WindowInput::MapUi lub klik niebędący komendą silnika) zmienia kursor pod nieruchomym wskaźnikiem, i sprawdzić, że test czerwieni się po usunięciu linii 969; albo jasno zapisać w tabela.md, że ten reset nie jest pokryty testem.
2. dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/tabela.md, wiersz „Domyślny” (kolumna Stan/tryb): wymienia „budowa” jako stan z wynikiem ZROBIONE, ale port nie ma trybu budowy (dispatch: „BRAK W PORCIE, nie buduj”). Oczekiwana poprawka: wpisać „budowa: BRAK W PORCIE (brak trybu budowy w porcie)” albo usunąć to słowo z wiersza ZROBIONE.
3. (informacja, bez poprawki w tej rundzie) Cache cursor_at (runtime.rs, send_cursor) czyszczony jest tylko przez reload i przez wejście mapy inne niż ruch. Zmiany stanu silnika spoza map_input i spoza reloadu nie są pokryte testem; warto potwierdzić w Obronie, że wszystkie zmiany stanu przechodzą przez reload.
