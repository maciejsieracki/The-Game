STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi planszę ładowania jak w web; w rundzie 5 plansza ma być widoczna ponad oknem 3D (wariant V1), a testy mają czerwienieć po cofnięciu kolejności i fokusu okien.

ZMIANY/COMMIT: ocenione 7b1a51f9290c83d67c471df7c513efdffd8d11ba (branch claude-wip/d2-ladowanie, HEAD worktree d2-17). Uwaga: pełny SHA z dispatchu 7b1a51f9298c4b3b2b1a0c9e5b0c4e0d2f7a0000 nie istnieje w repo; prefiks 7b1a51f929 zgadza się z realnym commitem 7b1a51f9290c83d67c471df7c513efdffd8d11ba. Baza aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 jest przodkiem oceny.
Diff względem bazy: 18 plików, +1307 / -14. Wszystkie w allowliście: src-tauri/src/gpu3d/{board_order.rs,mod.rs,runtime.rs}, src-tauri/frontend-v2/src/{main.ts,controller/mapView.ts,main.mapView.test.mjs,main.map3dBoard.test.mjs}, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/**. Poza allowlistą: 0 plików. lib.rs, gra/, rust-port/, locales/ bez zmian w diffie (klucze mlo-* już istnieją w bazie, locales/{pl,en}/ui-panels.ftl:96). Plik public/map3d/index.html nie zawiera nakładki (w bazie też nie było; martwa nakładka z rundy 2 nie wróciła).

TESTY (wykonane przeze mnie w świeżym worktree na 7b1a51f929, usunięty po ocenie):
- git diff --check bazy..commit: rc=0.
- node tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD: 0 trafień, 724 linie dodane sprawdzone, rc=0.
- npx tsc --noEmit (frontend-v2, node_modules podpięte symlinkiem do scratchpad/fe): rc=0.
- node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs: 18/18 pass, 0 fail.
- Logi operatora (nie odtwarzałem, zgodne z commitem): cargo test --features gpu3d --lib 407 passed / 0 failed / 14 ignored (w tym 5 testów board_order::tests i 3 runtime::tests z first_frame); mutacja stacking_order wykryta; mutacja reportMap3dBoard(false) wykryta (2 testy); clippy z cechą i bez rc=0; cargo fmt --check rc=0; npm check, harness:i18n, typecheck:harness, test:i18n rc=0.
- Nie uruchamiałem natywnej aplikacji Tauri (zakaz z dispatchu); widoczność i fokus na Windows/Linux: NIE_ZMIERZONO.

BLOKADY: brak blokad środowiska. Jedna wada w zakresie tematu (poniżej, punkt 1).

ZARZUTY / USTALENIA:
1. Kryterium rundy 5 („test przez prawdziwą obsługę okien, czerwieniejący po cofnięciu (kolejność i fokus)”) nie jest spełnione. Testy Rust dotyczą wyłącznie czystej funkcji `stacking_order` (src-tauri/src/gpu3d/board_order.rs, testy `board_order::tests::*`). Nic nie sprawdza wywołań, które faktycznie ustawiają kolejność i fokus:
   - src-tauri/src/gpu3d/mod.rs:726 `board_order::front(app)` w `apply_view(ThreeD)`,
   - src-tauri/src/gpu3d/mod.rs:733-734 `board_order::clear()` i `show_and_focus(app, UI_WINDOW_LABEL)` w `apply_view(TwoD)`,
   - src-tauri/src/gpu3d/mod.rs:762-763 `board_order::clear()` i `show_and_focus` w `switch_to_2d`,
   - src-tauri/src/gpu3d/mod.rs:376 `set_board_up(false)` w `notify_first_frame` (zdjęcie planszy i powrót 3D na wierzch),
   - src-tauri/src/gpu3d/mod.rs:569 gałąź `raise` dla WINDOW_LABEL.
   Usunięcie któregokolwiek z tych wywołań nie czerwieni żadnego testu (sprawdzone grepem: poza board_order.rs nikt nie odwołuje się do `board_order::front`, `clear`, `set_board_up`). Mutacje z logów operatora dotyczą tylko stacking_order i reportMap3dBoard(false). Test JS `the board is reported to the window order` sprawdza tylko wiadomość boardUp do Rust, nie kolejność okien.
   Oczekiwana poprawka: (a) wydzielić decyzję o oknach do czystej funkcji zwracającej listę akcji (np. `WindowAction` dla zdarzeń ApplyView(ThreeD), ApplyView(TwoD), FirstFrame, SwitchTo2d, Raise) i testować ją w board_order.rs tak, by usunięcie gałęzi wywołania czerwieniło test; albo (b) dodać test kontraktu tekstowego w stylu `first_frame_hook_is_called_from_the_render_loop`, który wymusza obecność każdego z pięciu wywołań w mod.rs (z wykonaniem mutacji i logiem czerwonym); plus (c) log mutacji usunięcia `board_order::front(app)` z apply_view(ThreeD) i `set_board_up(false)` z notify_first_frame, z przywróceniem pliku. Następnie uruchomić cargo test --features gpu3d --lib (flock + timeout 900) i zaktualizować tabelę wiersza „Kolejność okien” i „Fokus” (dziś „ZROBIONE (kod + test czystej funkcji)”).

2. (nit, bez blokady) Test `first_frame_hook_is_called_from_the_render_loop` (src-tauri/src/gpu3d/runtime.rs, test w mod tests) jest testem tekstowym źródła, a nie zachowania pętli. Operator to opisał uczciwie w tabeli; przy punkcie 1 warto wybrać wariant, który nie opiera się wyłącznie na tekście.

3. (nit) Dispatch podaje pełny SHA 7b1a51f9298c4b3b2b1a0c9e5b0c4e0d2f7a0000, którego nie ma w repo; prawidłowy to 7b1a51f9290c83d67c471df7c513efdffd8d11ba. Poprawić dispatch lub zapisy w raportach orkiestratora.

Kryteria z dispatchu (rundy 1-5), stan:
- Kryterium 1 (tabela element web -> port, ZROBIONE / RÓŻNICA / BRAK W PORCIE): tabela.md jest, sekcja „Stan po rundzie 3” i „Runda 5” spełniają format; historyczne sekcje oznaczone jako HISTORYCZNE. Spełnione.
- Kryterium 2 (test przez prawdziwy main.ts i pętlę okna, czerwieniejący po cofnięciu): JS spełnione (9 testów board, czerwieniejące po cofnięciu reportMap3dBoard); Rust dla kolejności i fokusu NIE spełnione (punkt 1).
- Kryterium 3 (istniejące testy nie usunięte ani nie osłabione, bramki zielone): diff testów istniejących to +2 linie w main.mapView.test.mjs (czyszczenie planszy po restarcie, nie osłabia). Bramki zielone wg logów; spełnione.
- Wymóg rundy 5 „po pierwszej klatce okno 3D wraca na wierzch i odzyskuje fokus”: kod jest (mod.rs:376 + front), test brakujący (punkt 1); efekt natywny NIE_ZMIERZONO.
- Reguła KOD-EN i polskie znaki w kodzie: spełniona (check rc=0).
- Limit 90 s, przejście na 2D, awaria: kod i testy JS obecne (`the 90 s limit takes the board down...`, `a failure that switches back to 2D...`); po stronie Rust zdjęcie planszy przy 2D idzie przez clear() bez testu (punkt 1).

DOPISEK ZE ŚRODOWISKA: Operator w logach odnotował, że czas testu cargo to 380 s. Ten przebieg nie został powtórzony przeze mnie, bo punkt 1 i tak wymaga nowego przebiegu po poprawce.

RUNDY: 5/10 (ta ocena = runda 5). Po FAIL do Operatora, z tym samym ID i gałęzią. Do limitu 10 rund zostaje 5.
NASTĘPNY KROK: Operator r6 usuwa lukę z punktu 1 (testowalna decyzja o oknach albo testy kontraktu wywołań + logi mutacji), uruchamia cargo test --features gpu3d --lib z flock i timeout 900, po czym Evaluator r6 ponownie ocenia commit.
DEPLOY/PUSH: NIE WYKONANO
