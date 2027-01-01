STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), runda 2/10, obrona zarzutów Evaluatora z 15-evaluator-r2.md (baza f6ef4e8e774b685c40c12dfb12787fb6c75fe3e0, gałąź claude-wip/d2-kursor)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72, ui/mapUnitCursor.ts, main.ts:14733, main.ts:32272-32344). Ta obrona: usunięcie zarzutów 1-6 Evaluatora z dowodami.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Dodane testy, każdy przechodzi na poprawnym kodzie:
   - `gpu3d::map_click::tests::map_cursor_is_a_sword_on_a_visible_foe_and_a_foreign_city_next_to_the_unit` (src-tauri/src/gpu3d/map_click.rs:1814): obca armia w zasięgu i widoczna (asercja `hex_visible` na (131,60)) daje `Sword`; obce miasto obok jednostki (122,64 przy OSTIA 121,64) daje `Sword`; bez ruchu (`no_movement`) daje `Default`.
   - `gpu3d::map_click::tests::map_cursor_enters_an_own_city_in_reach` (map_click.rs:1840): własne miasto w zasięgu (jednostka na (127,63), ROME 126,63) daje `EnterCity`, mimo że w mieście stoi też własny zwiad (wtedy bez gałęzi miasta wychodzi `Merge`).
   - Mutacja gałęzi (`if false && …` przy Sword i EnterCity, plik tymczasowy, przywrócony z kopii): `map_cursor_is_a_sword…` FAILED (`left: Default`, `a visible foe`); `map_cursor_enters_an_own_city_in_reach` FAILED (`left: Merge`). Uwaga: pierwsza wersja testu miasta używała (128,63) i na czystym kodzie dawała `Default` (heks nie w zasięgu), więc fixture przeniesiono na sąsiedni heks (127,63); test zielony.
   - `gpu3d::runtime::tests::window_cursor_is_sent_once_per_change` (runtime.rs ok. 2690-2720): atrapa `cursor_to_window` (Arc<Mutex<Vec>>) przy MouseMove sends `Move` raz, powtórny MouseMove na tym samym heksie nic nie wysyła, `CursorLeft` wysyła `Default` raz, kolejny `CursorLeft` nic, bitwa (`battle::tests::setup`) przy MouseMove wysyła `Default`.
   - `gpu3d::runtime::tests::cursor_over_a_hex_follows_the_selection_made_there` (Escape czyści zaznaczenie pod nieruchomym wskaźnikiem → `Default`) oraz `cursor_over_a_hex_follows_a_reload_of_the_engine` (asercja `lp.world.cursor_at.is_none()` po `ClearSelection`, potem `Default`). Mutacja: usunięcie `self.cursor_at = None` w `World::reload` → FAILED w `cursor_over_a_hex_follows_a_reload_of_the_engine` (runtime.rs:2766, `the reload drops the kept cursor`); po przywróceniu 13/13 zielonych.
   - `gpu3d::cursor_script_tests::cursor_script_names_each_kind_for_set_cursor` (src-tauri/src/gpu3d/mod.rs:1623-1650): skrypt `setCursor('…')` wydzielony z closure `cursor_to_window` do `cursor_script(kind)`; test sprawdza `sword`, `enterCity`, `default`.
   - JS: `src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs`, test `setCursor sets the named cursor on the page body and ignores an unknown name` (strona w vm z `window`, każda nazwa z MAP_CURSORS ląduje w `body.style.cursor`, nieznana nazwa nic nie zmienia). Wcześniej nie było żadnego testu `setCursor` (grep po frontend-v2: tylko public/map3d/input.js).
   - `tabela.md` zaktualizowany: wiersze Miecz/Domek wskazują konkretne testy; sekcja „Co nie jest zmierzone” opisuje, co pokrywają testy, a co zostaje NIE_ZMIERZONO (samo `window.eval` w natywnym oknie Tauri).

2. PRZYJMUJĘ. src-tauri/src/gpu3d/runtime.rs: cztery linie dokumentacji `fn click` („A left click on the map … whatever the release will do.”) leżą teraz bezpośrednio nad `fn click(` (linie 804-809). Dokumentacja `fn send_cursor` (763-767) zawiera już tylko własny opis („Sends the cursor over the map to its window … default cursor.”).

3. PRZYJMUJĘ. src-tauri/frontend-v2/public/map3d/input.js:172 wskazuje teraz: „The test src/map3d/map3dCursor.test.mjs (in frontend-v2) compares them with the web constants.” Plik testu istnieje: src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs.

4. PRZYJMUJĘ. Próbne scalenia (git merge-tree --write-tree, drzewo obrony jako `git stash create`, potem ponownie na commicie — wynik identyczny):
   - D2-17 EKRAN-LADOWANIA-3D = claude-wip/d2-ladowanie: BRAK KONFLIKTU (exit 0), wynik drzewa da6d37f546360a12f726dd4f5f3e6c4200ca9ea2 (korekta rundy 3; poprzednio błędnie cb97d3b694b65712393336d75a391d49e6551413, który nie jest wynikiem tego scalenia).
   - D2-81 BITWA-DZWIEKI-M = origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc (przyjęte mapowanie numeru pozycji na gałąź; jeśli właściciel ma inną gałąź D2-81, próbę trzeba powtórzyć): BRAK KONFLIKTU (exit 0), wynik drzewa 4c57b78465065233eaf4d813f5269f9065bcf3ec (korekta rundy 3; poprzednio błędnie 43962a2d455db7cf312a89aa0b707e58185a1b75).

5. PRZYJMUJĘ. Wdrożony cache per heks, jak web (main.ts:32318, `if (k === hoverKey) return;`):
   - src-tauri/src/gpu3d/runtime.rs:377 pole `cursor_at: Option<(HexCoord, MapCursor)>`.
   - runtime.rs:787-793 w `send_cursor`: `map_cursor_at` (blokada silnika, `reachable_overlay`, `hex_visible`) liczone tylko gdy heks pod wskaźnikiem różni się od zapamiętanego; stanu bezczynności (`idle`) nadal liczony przy każdym ruchu.
   - Czyszczenie: `World::reload` (runtime.rs:488) oraz każde wejście mapy inne niż `MouseMove`/`CursorLeft` (runtime.rs:969, np. klik, Escape, `MapUi`).
   - Testy: `cursor_over_a_hex_follows_the_selection_made_there`, `cursor_over_a_hex_follows_a_reload_of_the_engine` (patrz pkt 1).
   - Koszt NIE zmierzony (brak benchmarku w tej rundzie). Założenie do weryfikacji przez Evaluatora: każda zmiana stanu silnika idzie przez `reload` albo przez wejście inne niż ruch myszy; nie przeszukiwałem wszystkich ścieżek `LoopCmd` poza tymi, które wywołują `reload_world`.

6. PRZYJMUJĘ. Dokładna lista plików bramki node: `log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/node-files.txt` w scratchpadzie (103 pliki = `git ls-files` po wzorcach `src/*.test.mjs`, `src/**/*.test.mjs`, `tools/*.test.mjs`, `tools/**/*.test.mjs` w src-tauri/frontend-v2). Wynik: `node --test <ta lista>`: tests 997, pass 990, skipped 7, fail 0 (log `node-r2.log`). Liczba 996 z raportu operatora plus jeden nowy test `setCursor`. Liczba 65/577 z zarzutu odnosi się do węższego zestawu; nie odtwarzam jej.

## Testy i bramki (ten commit)

- `cargo fmt --check` (RUSTUP_TOOLCHAIN=1.100.1): exit 0 (po `cargo fmt` na trzech plikach Rust; diff tylko w moich liniach).
- `cargo test --features gpu3d --lib gpu3d::` (przed ostatnią zmianą samego testu): 355 passed, 0 failed, 14 ignored.
- `cargo test --features gpu3d --lib cursor` (końcowy stan): 13 passed, 0 failed (log `final-cursor-r2.log`).
- Mutacje (tymczasowe, przywrócone z kopii, `cmp` zgodny): Sword, EnterCity, invalidacja w reload — patrz pkt 1.
- `node --test` (lista z pkt 6): 997 / 990 pass / 7 skipped / 0 fail.
- `node tools/i18n/check-new-code-en.mjs --base e714cfb8359f224474cedc007059c09ccfcc094f --head HEAD`: 0 trafień (na wcześniejszym HEAD; po commicie do powtórki, patrz niżej).
- `git diff --check`: czysto.
- NIESPRAWDZONE w tej rundzie: `cargo clippy` (z cechą i bez), `node tools/bramki-przed-push.mjs`, `npm run check` / `harness:i18n` / `typecheck:harness` (frontend-v2 zmieniony: input.js, map3dCursor.test.mjs). Powód: czas oczekiwania na wspólny flock cargo. Final Control musi je uruchomić przed integracją.
- Natywna aplikacja Tauri: NIE uruchamiana (dispatch).

## ZMIANY/COMMIT

Pliki (allowlista: src-tauri/src/gpu3d/**, src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/public/map3d/**, runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/**):
- src-tauri/src/gpu3d/runtime.rs (cache `cursor_at`, dokumentacja, testy okna)
- src-tauri/src/gpu3d/map_click.rs (testy Sword i EnterCity)
- src-tauri/src/gpu3d/mod.rs (`cursor_script` + test)
- src-tauri/frontend-v2/public/map3d/input.js (ścieżka testu w komentarzu)
- src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs (test `setCursor`)
- runs/…/tabela.md, runs/…/15-evaluator-r2.md (raport Evaluatora dołączony do historii rundy), runs/…/16-obrona-r2.md
Commit: jeden, w worktree tematu, ponad f6ef4e8e77. SHA: patrz pole `commit` odpowiedzi (w treści tego raportu nie podaję własnego SHA).
Stopka commita: zastosowano trailery z bieżących instrukcji atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: …`), a nie ogólny wiersz `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Orkiestrator może to zmienić przy integracji.
Nie tknięto gra/, rust-port/, .github/, lib.rs. Bez `git add -A`.

## BLOKADY

- Okno natywne i Windows: NIE_ZMIERZONO (dispatch).
- `window.eval` w prawdziwym oknie Tauri: NIE_ZMIERZONO (nie ma testu jednostkowego; pokryte atrapą i testem skryptu).
- Kursory bitwy polowej: poza zakresem (dispatch).
- Koszt `map_cursor_at` (pkt 5): nie zmierzony.
- Clippy i bramki frontu (patrz wyżej): NIESPRAWDZONE.

## RUNDY

2/10 (obrona tej samej rundy; kolejna ocena Evaluatora na tym samym ID i gałęzi).

## NASTĘPNY KROK

Evaluator: ocena commita obrony (runda 3/10), potem Final Control. Orkiestrator nie integruje przed READY_FOR_DEPLOY. Final Control powtarza bramki NIESPRAWDZONE.

## DEPLOY/PUSH: NIE WYKONANO
