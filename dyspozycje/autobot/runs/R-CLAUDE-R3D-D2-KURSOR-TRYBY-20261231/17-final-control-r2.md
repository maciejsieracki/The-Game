STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (D2-11, runda 2/10)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (miecz, domek, spinacz, ruch; wg mapUnitCursor.ts i main.ts:32276-32344 @07d2fbd72).
ZMIANY/COMMIT: stan 8314501aed889596561808282970d40cd7ff9243 (gałąź claude-wip/d2-kursor). Zmiana względem bazy e714cfb8359f224474cedc007059c09ccfcc094f: 11 plików, +813/-4. Wszystkie w allowliście: src-tauri/src/gpu3d/{map_click.rs,mod.rs,runtime.rs}, src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs, runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/ (dispatch, operator r1/r2, evaluator r2, obrona r2, tabela). Brak zmian w gra/, rust-port/, .github/, scene.rs, siege_tests.rs, lib.rs. Worktree FC (detached, 8314501aed) usunięty, symlink node_modules odłączony, katalog .target tematu usunięty.

TESTY (wykonane przez FC, na świeżym worktree):
- cargo test --features gpu3d --lib cursor (toolchain 1.100.1, flock, timeout 900): 13 passed, 0 failed (log: scratchpad/log-fc-r2/cargo-cursor.log).
- Mutacja FC: map_click.rs:441 `return MapCursor::Sword;` zastąpione `return MapCursor::Default;` -> map_cursor_is_a_sword_on_a_visible_foe_and_a_foreign_city_next_to_the_unit FAILED (panicked map_click.rs:1819), 12 passed, 1 failed. Plik przywrócony z kopii, cmp OK (log: scratchpad/log-fc-r2/mut-sword.log).
- node --test na 103 plikach *.test.mjs z src/** i tools/** (git ls-files, 68 + 35): tests 997, pass 989, skipped 7, fail 1. Jedyna porażka: "PL: header, pl-PL date and build stamp" (src/i18n/perf-report-pl-en.test.mjs:68). Regex /Data: \d{2}\.\d{2}\.\d{4}/ nie przyjmuje dnia bez zera ("Data: 1.01.2027"), a data dzisiejsza to 1 stycznia 2027 UTC. Plik nie jest zmieniony w tym temacie; wada jest sprzed tematu i zależy od dnia miesiąca (dni 1-9). Zgłoszenie do osobnego tematu: nie udało się go zapisać jako task w tej sesji (brak połączenia z aplikacją desktop).
- map3dCursor.test.mjs: 6 testów ok (cursor sword/enterCity/merge/move równe CURSOR_MAP_*, default, setCursor).
- npm run typecheck (tsc --noEmit): rc 0. npm run check: rc 0. npm run harness:i18n: WYNIK PASS, rc 0. npm run typecheck:harness: rc 0.
- node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head HEAD: 0 trafień, 522 linii dodanych w 5 plikach, rc 0.
- cargo fmt --check: rc 0. git diff --check e714cfb8..HEAD: rc 0.
- NIE ZMIERZONO przez FC: pełny cargo test --features gpu3d --lib (tylko filtr cursor), clippy z cechą i bez, node tools/bramki-przed-push.mjs (kolejka blokady cargo między tematami; poza zakresem tej rundy).

BLOKADY: brak blokad tematu. Poza tematem: test pl-PL date (pkt wyżej) czerwieni bramkę node w dniach 1-9 miesiąca.

ZARZUTY (numer = numer zarzutu):
1. NAPRAW. Testy istnieją i są zielone: map_click.rs:1814 map_cursor_is_a_sword_on_a_visible_foe_and_a_foreign_city_next_to_the_unit (1814-1838), map_click.rs:1840 map_cursor_enters_an_own_city_in_reach; runtime.rs:2686 window_cursor_is_sent_once_per_change, :2725 cursor_over_a_hex_follows_the_selection_made_there, :2752 cursor_over_a_hex_follows_a_reload_of_the_engine; mod.rs cursor_script_names_each_kind_for_set_cursor; JS map3dCursor.test.mjs. Czerwienienie zmierzone przez FC dla gałęzi Sword. Gałęzi EnterCity, testu okna i reload FC nie mutował (deklaracja obrony, nie powtórzona).
2. NAPRAW. runtime.rs:763-767 to tylko opis send_cursor; runtime.rs:804-808 to cztery (faktycznie pięć) linie dokumentacji fn click, bezpośrednio nad fn click (runtime.rs:809). Liczba linii w odpowiedzi obrony jest niedokładna, lecz układ jest poprawny.
3. NAPRAW. input.js:172 wskazuje src/map3d/map3dCursor.test.mjs (in frontend-v2); plik istnieje w src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs.
4. NAPRAW (korekta identyfikatorów w obronie, bez zmiany kodu). Scalenia są bezkonfliktowe, zweryfikowane przez FC w obu kolejnościach argumentów: git merge-tree --write-tree 8314501aed <gałąź> -> rc 0 dla claude-wip/d2-ladowanie (D2-17) oraz origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc (D2-81). Wyniki drzew: da6d37f546360a12f726dd4f5f3e6c4200ca9ea2 (D2-17) i 4c57b78465065233eaf4d813f5269f9065bcf3ec (D2-81). Identyfikatory cb97d3b694b65712393336d75a391d49e6551413 i 43962a2d455db7cf312a89aa0b707e58185a1b75 są obiektami typu tree, ale nie są wynikiem tych scaleń. Obrona powinna je poprawić. Zawartość 14-operator-r2.md nie była czytana przez FC (zakaz katalogu raportów).
5. NAPRAW. Cache per heks jest w kodzie: runtime.rs:377 (pole cursor_at), runtime.rs:787-793 (przeliczenie tylko przy zmianie heksu), runtime.rs:488 (czyszczenie w World::reload), runtime.rs:969 (czyszczenie przy każdym wejściu mapy innym niż MouseMove/CursorLeft). Koszt nie jest zmierzony (ani przez obronę, ani przez FC). Założenie: każda zmiana stanu silnika idzie przez LoopCmd::SessionChanged (reload) albo przez wejście mapy. Doc LoopCmd::SessionChanged mówi "new session or new state", więc jest spójne z kodem. Do weryfikacji przez Evaluatora, nie blokuje integracji.
6. ODDAL (liczby 65 plików / 577 testów nie odtwarzają się: zestaw z git ls-files dla src/** i tools/** to 103 pliki, 68 + 35, 997 testów). Obrona ma rację co do zestawu. Stwierdzenie "fail 0" z obrony nie odtwarza się w dniu 1 stycznia 2027 z powodu testu pl-PL date (pkt wyżej, sprzed tematu).

KRYTERIA KOŃCA (K1) - pomiar na stanie 8314501aed889596561808282970d40cd7ff9243:
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| 1. tabela.md: stan -> web plik:linia -> port przed/po -> ZROBIONE/RÓŻNICA/BRAK | Nie mierzone: plik w katalogu raportów; FC nie czyta katalogu raportów wg polecenia zadania | NIE ZMIERZONO (powód: zakaz odczytu katalogu raportów) |
| 2. Test przez prawdziwą pętlę okna lub input.js, czerwieniejący po cofnięciu | cargo test --features gpu3d --lib cursor: 13 passed; mutacja gałęzi Sword (map_click.rs:441): FAILED map_cursor_is_a_sword..., przywrócono z kopii | spełnione dla gałęzi Sword; pozostałe testy okna i reload nie mutowane przez FC |
| 3. Istniejące testy nie usunięte ani nie osłabione; bramki zielone (node --test na *.test.mjs) | git diff e714cfb8..HEAD -- src-tauri/: usunięte są tylko 4 linie nie-testowe (var api, destrukturyzacja ThreadArgs, use super::map_click, if let Err(e) = badge); node --test 103 pliki: 997 tests, 989 pass, 7 skipped, 1 fail (pl-PL date, sprzed tematu) | testy nie osłabione: spełnione; bramka node zielona: NIESPEŁNIONE dziś przez wadę sprzed tematu |
| 4. Wynik = wdrożenie (commit na gałęzi, kod w allowliście) | git diff --name-only e714cfb8..HEAD: 11 plików, wszystkie w allowliście; brak gra/, rust-port/, .github/ | spełnione |
| Dopisek r2: kursory miecz, domek, spinacz, ruch wg mapUnitCursor.ts (CURSOR_MAP_*) | node --test src/map3d/map3dCursor.test.mjs: 6 ok (równość z CURSOR_MAP_SWORD/ENTER_CITY/MERGE/MOVE, default, setCursor) | spełnione (zakres JS) |
| Dopisek r2: akcja pod kursorem liczona w src-tauri z danych sesji | cargo test cursor 13 passed; test mapowania map_cursor_* | spełnione |
| Bramka: cargo fmt --check | rc 0 | spełnione |
| Bramka: git diff --check | rc 0 | spełnione |
| Bramka: npm run typecheck / check / harness:i18n / typecheck:harness | rc 0 / rc 0 / WYNIK PASS / rc 0 | spełnione |
| Bramka: i18n check-new-code-en (kod 0) | 0 trafień, rc 0 | spełnione |
| Bramka: clippy z cechą i bez | nie uruchomiono | NIE ZMIERZONO (kolejka blokady cargo, poza zakresem rundy FC) |
| Bramka: pełny cargo test --features gpu3d --lib | nie uruchomiono w całości (tylko filtr cursor) | NIE ZMIERZONO |
| Bramka: node tools/bramki-przed-push.mjs | nie uruchomiono | NIE ZMIERZONO |
| Bramka: bridge_contract | nie dotyczy: lib.rs nie jest zmieniony | nie dotyczy |

RUNDY: 2/10 (FC runda 2). Brak limitu.
NASTĘPNY KROK: obrona poprawia identyfikatory scaleń w zarzucie 4 (tekst, bez zmiany kodu) i zgłasza pl-PL date test jako osobny temat. Evaluator weryfikuje założenie cache z zarzutu 5 (wszystkie zmiany stanu silnika przechodzą przez reload lub wejście mapy) i koszt map_cursor_at. Po tym Final Control nie jest potrzebny ponownie, jeśli obrona ogranicza się do tekstu. Integracja orkiestratora po decyzji o bramce node.
DEPLOY/PUSH: NIE WYKONANO
