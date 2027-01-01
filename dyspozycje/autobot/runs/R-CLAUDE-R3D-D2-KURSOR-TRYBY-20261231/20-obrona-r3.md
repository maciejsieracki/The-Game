STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), obrona rundy 3/10 (zarzuty 1-3 Evaluatora z 19-evaluator-r3.md)
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web (pin 07d2fbd72). Ta obrona: zarzuty 1-3 z dowodami, bez zmiany kodu produkcyjnego.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Dodany test `gpu3d::runtime::tests::a_press_drops_the_cursor_kept_for_a_hex` (src-tauri/src/gpu3d/runtime.rs:2787). Test ustawia kursor dla heksu (`Move`), czyści zaznaczenie w silniku bez reloadu (`SelectionLoop::send(&lp.engine, EngineCommand::ClearSelection)`), wysyła `MouseDown` (wejście inne niż ruch myszy) i sprawdza: `cursor_at` jest `None`, a kolejny `MouseMove` na tym samym heksie wysyła `Default`, a nie zapamiętany `Move`.
   Dowód: z linią runtime.rs:969 (`world.cursor_at = None;`) test przechodzi (pełny zestaw 450 passed, 0 failed). Mutacja (usunięcie linii 969 w kopii, przywrócenie z kopii, `cmp` zgodny): `a_press_drops_the_cursor_kept_for_a_hex` FAILED, `panicked at runtime.rs:2810: a press drops the kept cursor`. Log mutacji: log-R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/r3-mutacja-969.log.

2. PRZYJMUJĘ. Słowo „budowa” usunięte z wiersza „Domyślny” w tabela.md (wiersz 1 tabeli). Budowa ma teraz własne wiersze. Zarzut podawał dwie opcje (BRAK W PORCIE albo usunięcie), a ja sprawdziłem stan faktyczny i wybrałem trzecią: tryb budowy JEST w porcie, więc wiersz „BRAK W PORCIE” z rundy 2 był błędny.
   Dowody: `BuildMode::places()` w src-tauri/src/gpu3d/build_ghost.rs:58; `Client::set_build_mode` w rust-port/client/src/lib.rs:677 (otwarcie panelu czyści zaznaczenie, jak `onOpenBuild`); gałąź build w `hover_at` w src-tauri/src/gpu3d/runtime.rs:736-746 (brak najechanego heksu, więc `send_cursor` daje `default`, jak web `main.ts:32272-32278`). Dopisek rundy 2 w dispatchu wymaga kursora budowy, więc „BRAK W PORCIE” nie był dopuszczalny.
   Nowy test `gpu3d::runtime::tests::a_placing_build_mode_gives_the_default_cursor` (runtime.rs:2829): zaznaczona jednostka przy otwartym panelu daje `move` (krok 1), wybór miasta daje `default` przy zachowanym zaznaczeniu (krok 2). Mutacja gałęzi build w `hover_at` (`if false && scene.build_view().mode().places()`, runtime.rs:736) → test FAILED, `a city is placed under the pointer`, `left: []`. Po przywróceniu pliku z kopii test zielony.
   Uwaga procesowa: w trakcie rundy próbowałem dodać warunek „placing” w `send_cursor`. Mutacja pokazała, że był zbędny (gałąź w `hover_at` już daje `default`), więc go cofnąłem. Commit nie zawiera zmian w kodzie produkcyjnym.

3. PRZYJMUJĘ (jako informację; pełny audyt poza zakresem tej rundy, patrz BLOKADY). Kursor zapamiętany dla heksu (`World::cursor_at`, pole runtime.rs:377; zapis tylko w `send_cursor`, runtime.rs:787-793, przy ruchu myszy) jest czyszczony przez:
   a) `World::reload` (runtime.rs:488), czyli każde przeładowanie po zmianie stanu silnika; wszystkie ścieżki `LoopCmd::SessionChanged` i `reload_world` (runtime.rs:1324) idą tędy;
   b) każde wejście mapy inne niż ruch (`map_input`, runtime.rs:969; pokryte testem z zarzutu 1).
   Escape (`WindowInput::KeyDown` „Escape”, runtime.rs:1040) wywołuje `World::clear_selection` (runtime.rs:869-887), które wysyła `ClearSelection` do silnika BEZ reloadu. Ta ścieżka przechodzi przez `map_input`, więc kursor jest czyszczony przed zmianą silnika; zapis kursora następuje tylko przy ruchu myszy, więc po Escape nie może zostać stary wpis. Pokrywa to `cursor_over_a_hex_follows_the_selection_made_there`.
   Czego NIE potwierdzam: pozostałe wywołania `engine.handle` w gpu3d, które mogą zmienić stan silnika bez reloadu: battle_camera.rs:354, field_battle.rs:62, move_anim.rs:275, build_ghost.rs:426, siege_lead.rs:371 i 444, state_event.rs:150, recovery.rs:234, arrival.rs:200. Nie prześledziłem każdego z nich pod kątem tego, czy zmienia stan widoczny dla kursora i czy wykonuje się w pętli okna przy ruchu myszy. To jest otwarte (patrz BLOKADY).

## Testy i bramki (obrona rundy 3, drzewo z tabela.md i runtime.rs)

- `cargo fmt --check` (RUSTUP_TOOLCHAIN=1.100.1, src-tauri): exit 0 (log r3-fmt4.log).
- `cargo test --features gpu3d --lib` (pełny): 450 passed, 0 failed, 14 ignored (log r3-full-lib3.log). Poprzednio 448 passed: dodane są 2 nowe testy.
- `cargo test --features gpu3d --lib cursor` (runda 2 → 3, przed dodaniem testu build): 14 passed; test `a_press...` zielony.
- Mutacje (każda w kopii, przywrócona z kopii, zgodność sprawdzona `cmp`):
  - usunięcie runtime.rs:969 → `a_press_drops_the_cursor_kept_for_a_hex` FAILED (zarzut 1);
  - wyłączenie gałęzi build w `hover_at` (runtime.rs:736) → `a_placing_build_mode_gives_the_default_cursor` FAILED (zarzut 2).
- `cargo clippy --features gpu3d --all-targets -- -D warnings`: exit 0 (log r3-clippy-feat2.log).
- `cargo clippy --all-targets -- -D warnings` (bez cechy): exit 0 (log r3-clippy-nofeat3.log; plik dotknięty `touch`, żeby wymusić ponowne sprawdzenie crate).
- i18n: `node tools/i18n/check-new-code-en.mjs --base e714cfb8359f224474cedc007059c09ccfcc094f --head 48b8c459dc73edad5368c18e06f4ebc43068d1ff`: 0 trafień, 620 dodanych linii w 5 plikach, exit 0 (log r3-i18n.log). Sha 48b8c459 to drzewo zmian z `git stash create` (te same pliki co commit; commit dostaje inny SHA, patrz pole commit).
- Polskie znaki w dodanych liniach runtime.rs: 0 trafień.
- `git diff --check`: czysto.
- NIESPRAWDZONE w tej rundzie: `node tools/bramki-przed-push.mjs`, kroki frontu (`npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`), `cargo test --test bridge_contract`. Powód: frontend i src-tauri/src/lib.rs nie zostały zmienione w tej rundzie (zmiany: runtime.rs testy, tabela.md, raport), a czas cargo jest wspólny z innymi tematami. Final Control musi je uruchomić przed integracją, zgodnie z bramkami tematu.
- Natywne okno Tauri i Windows: NIE_ZMIERZONO (dispatch).

## ZMIANY/COMMIT

- src-tauri/src/gpu3d/runtime.rs: tylko testy (+98 linii): `a_press_drops_the_cursor_kept_for_a_hex` (zarzut 1), `a_placing_build_mode_gives_the_default_cursor` (zarzut 2). Kod produkcyjny bez zmian.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/tabela.md: wiersz „Domyślny” bez „budowa” (zarzut 2); dwa wiersze „Budowa…” (tryb stawiający: ZROBIONE, poprawka względem BRAK W PORCIE z rundy 2; tryb Open: ZROBIONE); sekcja „Runda 3 (obrona)”.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/20-obrona-r3.md: ten raport.
- Nie dodano: map_ui.rs (tymczasowa metoda została usunięta, bo duplikowała `BuildMode::places()`), 17-final-control-r2.md i 19-evaluator-r3.md (nieśledzone pliki z poprzednich etapów, nie moje; nie dodawane do commita).
- Commit w worktree tematu, gałąź claude-wip/d2-kursor, `git add` konkretnych plików (bez `git add -A`). Stopka: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKF583cberr2XoJAVvf` (wg atrybucji sesji; dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`, zmieniono na wiersz atrybucji sesji).

## BLOKADY

- Zarzut 3, część niepotwierdzona: pozostałe wywołania `engine.handle` w gpu3d (lista w odpowiedzi 3) nie zostały prześledzone pod kątem zmiany stanu bez reloadu. Dla Final Control: sprawdzić, czy którekolwiek z nich zmienia stan silnika w pętli okna bez `reload_world`.
- Bramki frontu i `bramki-przed-push.mjs`: NIESPRAWDZONE (patrz wyżej).
- Okno natywne i Windows: NIE_ZMIERZONO.
- Kursory bitwy polowej: poza zakresem (dispatch).

## RUNDY

3/10 (obrona tej samej rundy, ten sam ID i gałąź). Poprzednia ocena Evaluatora: PASS-WITH-NOTES z zarzutami 1-3.

## NASTĘPNY KROK

Evaluator: ocena obrony rundy 3 na tym samym ID (runda 4/10), potem Final Control. Orkiestrator nie integruje przed READY_FOR_DEPLOY.

## DEPLOY/PUSH: NIE WYKONANO
