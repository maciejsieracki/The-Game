# Tabela: kursor mapy web vs port map3d (D2-11, R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231)

Źródło web: pin 07d2fbd72 (wyłącznie `git show` / `git grep`). Port: runda 2, commit z gałęzi claude-wip/d2-kursor (po 5a5308b13e).

Runda 1: pomiar PRZED = PO (brak zmian w kodzie). Runda 2: kolumna „Port po” opisuje wdrożenie.

| Stan / tryb (web) | Web plik:linia @07d2fbd72 | Kursor web | Port przed (map3d) | Port po | Wynik |
|---|---|---|---|---|---|
| Domyślny: brak zaznaczonej jednostki gracza, animacja, poza trybem świata, opuszczenie płótna | main.ts:14733-14734 (`applyMapCanvasCursor`), main.ts:32272-32344 | `default` (`CURSOR_MAP_DEFAULT`, ui/mapUnitCursor.ts:52) | `body { cursor: default }` (public/map3d/index.html:10) | `MapCursor::Default` (map_click.rs), `send_cursor` w runtime.rs wysyła `default` przy zmianie; `setCursor('default')` w input.js | ZROBIONE |
| Budowa, tryb stawiający (miasto / ulepszenie / cud; `BuildMode::City`, `Improvement`, `Wonder`): kursor domyślny, także przy zaznaczonej jednostce | main.ts:32272-32278 (`handleBuildModeHover`, `hoverKey = null`, `applyMapCanvasCursor(CURSOR_MAP_DEFAULT)` przed logiką jednostki) | `default` | kursor okna nie był wysyłany (domyślny kursor z `body`, public/map3d/index.html:10); gałąź build już istniała w e714cfb8359f:src-tauri/src/gpu3d/runtime.rs:727 (`if scene.build_view().mode().places()`) | ZROBIONE w rundzie 2 (gałąź build w `hover_at`, runtime.rs:736-746: brak najechanego heksu, więc `send_cursor` daje `default`; tryb z `MapUi`, build_ghost.rs:58 `places()`); runda 3 bez zmian w kodzie, dodaje test pinujący zachowanie: `a_placing_build_mode_gives_the_default_cursor` (mutacja gałęzi w `hover_at` → test czerwony) | ZROBIONE (poprawka wiersza: w rundzie 2 błędnie oznaczony BRAK W PORCIE) |
| Budowa, panel otwarty bez wyboru (`BuildMode::Open`): kursor jednostki jak w trybie domyślnym | main.ts:32274-32344 (brak wczesnego wyjścia, bo nic nie wybrano) | jak w wierszu „Domyślny” | jak w wierszu „Domyślny” (`places()` zwraca false dla `Open`) | krok 2 testu `a_placing_build_mode_gives_the_default_cursor`: zaznaczona jednostka przy otwartym panelu daje `move` | ZROBIONE |
| Miecz: atak na widoczną wrogą jednostkę (ruchLeft > 0) lub obce miasto w zasięgu 1 heksu | ui/mapUnitCursor.ts:7-16, :89-95; main.ts:32320 | `url(miecz) 12 4, crosshair` | BRAK (brak `resolveMapUnitCursor`) | `MapCursor::Sword` w `map_cursor` (map_click.rs), CSS w input.js `MAP_CURSORS.sword` | ZROBIONE (test: `map_cursor_is_a_sword_on_a_visible_foe_and_a_foreign_city_next_to_the_unit`, `window_cursor_is_sent_once_per_change`) |
| Domek: wejście na heks własnego miasta w zasięgu | ui/mapUnitCursor.ts:29-38, :103 | `url(domek) 12 20, pointer` | BRAK | `MapCursor::EnterCity`, `MAP_CURSORS.enterCity` | ZROBIONE (test: `map_cursor_enters_an_own_city_in_reach`) |
| Spinacz: scalenie z własną armią na heksie w zasięgu | ui/mapUnitCursor.ts:18-27, :111 | `url(spinacz) 6 20, pointer` | BRAK | `MapCursor::Merge`, `MAP_CURSORS.merge`; test `map_cursor_joins_an_own_army_on_a_reachable_hex` | ZROBIONE |
| Ruch: pusty heks w zasięgu | ui/mapUnitCursor.ts:40-50, :112 | `url(idący żołnierz) 8 12, crosshair` | BRAK | `MapCursor::Move`, `MAP_CURSORS.move`; test `map_cursor_is_a_move_on_a_reachable_hex_and_default_otherwise` | ZROBIONE |
| Kursory bitwy polowej (łuk / miecz / krzyż, miejsce walki) | battle/battleScene.ts:696-709, :11551-11574, :12134, :12164 | `CURSOR_BOW`, `CURSOR_SWORD`, `crosshair`, `default` | nie dotyczy okna map3d | w bitwie `send_cursor` daje `default` | POZA ZAKRESEM D2-11 (dispatch: „Kursory bitwy polowej poza zakresem”) |

## Zgodność stałych (test)

`src/map3d/map3dCursor.test.mjs` składa każdą wartość z `src/ui/mapUnitCursor.ts` (literały SVG, `encodeURIComponent`, punkt zaczepienia, fallback) i porównuje z `MAP_CURSORS` z `public/map3d/input.js`. Sprawdzono też mutację (punkt zaczepienia `12 4` → `12 5`): test czerwienieje, po przywróceniu zielony.

## Co nie jest zmierzone

- Okno natywne i Windows: NIE_ZMIERZONO (dispatch: bez natywnego uruchamiania aplikacji).
- Ścieżka okna: `send_cursor` → `cursor_to_window` jest testowana atrapą (`window_cursor_is_sent_once_per_change`, `cursor_over_a_hex_follows_the_selection_made_there`); skrypt `cursor_script` ma test (`cursor_script_names_each_kind_for_set_cursor`); `setCursor` strony ma test w węźle (`setCursor sets the named cursor…` w `map3dCursor.test.mjs`). NIE_ZMIERZONO: samo `window.eval` w prawdziwym oknie Tauri (natywne uruchamianie poza zakresem).

## Runda 2 (obrona)

Zarzuty 1-6 Evaluatora: odpowiedzi w `16-obrona-r2.md`. Pamięć kursora na heks (`World::cursor_at`) czyszczona przy zmianie stanu silnika (`reload`, każde wejście mapy inne niż ruch myszy); test `cursor_over_a_hex_follows_the_selection_made_there` chroni przed nieaktualnym kursorem.

## Runda 3 (obrona)

- Reset `World::cursor_at` przy każdym wejściu mapy innym niż ruch (`map_input`, runtime.rs:1049): pokryty testem `a_press_drops_the_cursor_kept_for_a_hex` (runtime.rs:3081). Czerwoność tego testu po usunięciu linii 1049 NIE_ZMIERZONO w tej poprawce dokumentacyjnej (Evaluator rundy 3, 19-evaluator-r3.md: bez tej linii wszystkie testy były zielone, przed dodaniem tego testu).
- Tryb budowy stawiający (miasto / ulepszenie / cud) daje kursor `default` także przy zaznaczonej jednostce: test `a_placing_build_mode_gives_the_default_cursor` (wyłączenie gałęzi build w `hover_at`, runtime.rs:795 → test czerwony, zmierzone w 25-final-control-r4.md; test: runtime.rs:3123). Kod produkcyjny tej rundy bez zmian; zmienione są tylko testy i ten plik.
- Zmiany stanu silnika w oknie: reload (`World::reload`, runtime.rs:522, czyszczenie cursor_at l. 531) oraz Escape (`clear_selection`, runtime.rs:928, wywołanie z `map_input` w gałęzi Escape, runtime.rs:1132), który trafia przez `map_input` i czyści kursor przed zmianą. Pozostałe wywołania `engine.handle` w gpu3d nie zostały prześledzone pod kątem zmiany stanu bez reloadu (patrz 20-obrona-r3.md, zarzut 3). Ścieżki nieprześledzone wprost (co najmniej): `siege_lead.rs:463` (`engine.handle` w `give_up`, po `clear_old_battle` l. 460) oraz w `siege_lead.rs` `close()` (l. 482-497): gałąź `led None` i gałąź `replaced` kończą się bez `LoopCmd::SessionChanged` (tylko `camera_changed`, albo nic). Dla tych ścieżek nie ma dowodu „zmiana przez reload”; nie zostały prześledzone.

## Runda 4 (obrona): audyt wywołań `engine.handle` względem `World::cursor_at`

Zarzut 1 Evaluatora (23-evaluator-r4.md). Każde wywołanie z listy prześledzone w kodzie (numery linii w stanie po rundzie 4):

| Miejsce | Kontekst | Zmiana stanu silnika? | Czy kursor na heks zostaje nieaktualny? | Wynik |
|---|---|---|---|---|
| battle_camera.rs:355 | `#[cfg(test)]` od battle_camera.rs:286 | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| field_battle.rs:62 | `try_send`, `#[cfg(test)]` od field_battle.rs:23 | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| move_anim.rs:275 | `#[cfg(test)]` od move_anim.rs:193 (`send` test) | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| build_ghost.rs:427 | `Window::send`, `#[cfg(test)]` od build_ghost.rs:262 | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| state_event.rs:154 | `mod tests` od state_event.rs:130 | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| arrival.rs:200 | `#[cfg(test)]` od arrival.rs:173 (`send`) | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| siege_lead.rs:391, `send` (`engine.handle`; flaga `engine_touched` l. 389) | krok i koniec bitwy oblężenia, wywoływany z `tick_frame` (runtime.rs:1700) | TAK: `StepSiegeBattle`, `FinishSiegeBattle` zmieniają stan; wynik zapisywany bez `SessionChanged` | TAK (brak reloadu; w trakcie bitwy `idle` wyłącza odczyt `cursor_at`, po zamknięciu bitwy stary wpis mógł zostać) | BYŁO BŁĘDEM: naprawione (poniżej) |
| siege_lead.rs:463, `give_up` (`engine.handle`; flaga l. 457) oraz `close` (l. 482) | zakończenie bitwy po błędzie lub zmianie sesji | TAK: `AbortSiegeBattle` / `FinishSiegeBattle` | TAK | BYŁO BŁĘDEM: naprawione (poniżej) |
| siege_lead.rs:176 (`Led::replaced`) | `GetState` | NIE (odczyt) | nie | OK |
| recovery.rs:235 (`end_siege`) | awaria wątku, wywoływane z `World::end_failed_battle` | TAK (zakończenie bitwy) | TAK | NAPRAWIONE: `end_failed_battle` czyści `cursor_at` (runtime.rs:503) |
| runtime.rs:942 (`World::clear_selection`, fn l. 928) | Escape przez `map_input` | TAK | nie: `map_input` czyści `cursor_at` przed wejściem (runtime.rs, blok `if !matches!(input, MouseMove | CursorLeft)`) | OK (runda 3) |
| map_click.rs:232, 269, 290 (`run_click`) | kliknięcie mapy, wołane z `World::click` (runtime.rs:889, fn l. 868), ten z `map_input` (runtime.rs:1061) | TAK (komenda kliku) | nie: to wejście inne niż ruch, czyszczone przed wywołaniem | OK (runda 3) |
| mod.rs:653 (`create_autopilot_session`, fn l. 646) | start sesji autopilota | TAK (nowa sesja) | nie: `mod.rs:1014` wysyła `LoopCmd::SessionChanged` → reload (`World::reload`, runtime.rs:531 czyści) | OK |
| lib.rs:237 (`engine_command` UI, fn l. 215) | komendy interfejsu `main` | TAK | nie: `gpu3d::notify_state_changed` → `SessionChanged` → reload | OK |
| runtime.rs:2338, 2458, 3515, 3525 | `mod tests` od runtime.rs:2048 | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |
| window_keys.rs:637 (`mod tests` od l. 198), plate_pick.rs:199, scene.rs, recovery.rs:386/613 | `#[cfg(test)]` | tylko test | nie dotyczy produkcji | POZA PRODUKCJĄ |

Wniosek: prześledzenie wykazało dwie realne ścieżki bez reloadu i bez wejścia mapy: bitwę oblężenia w `SiegeLead` (krok, koniec, zamknięcie) oraz awarię wątku z `end_siege`. Pozostałe wywołania produkcyjne kończą się reloadem (`SessionChanged`) albo wejściem mapy innym niż ruch.

### Poprawka (runda 4)

- `src-tauri/src/gpu3d/siege_lead.rs`: pole `engine_touched`, ustawiane przed `engine.handle` w `send` (l. 389, przed `engine.handle` l. 391) i w `give_up` (l. 457, przed `engine.handle` l. 463); metoda `take_engine_touched`.
- `src-tauri/src/gpu3d/runtime.rs:1700`: w `tick_frame`, po `siege.frame`, `if siege.take_engine_touched() { world.cursor_at = None; }`.
- `src-tauri/src/gpu3d/runtime.rs:503`: `end_failed_battle` czyści `cursor_at` przed `end_siege`.
- Test `gpu3d::siege_window_tests::a_siege_command_of_the_window_drops_the_cursor_kept_for_a_hex` (siege_window_tests.rs:215): po kroku bitwy kursor zachowany dla heksu znika. Mutacja (usunięcie bloku z runtime.rs:1700-1702) → test CZERWONY (`panicked at src/gpu3d/siege_window_tests.rs:225`, `0 passed; 1 failed`), po przywróceniu kopii pliku zielony.
- Helpery testowe `test_keep_cursor` / `test_kept_cursor` (runtime.rs, `#[cfg(test)]`, ok. l. 1248-1257; `#[cfg(test)]` na l. 1248).

## Zarzut 2 (nit, bez zmiany kodu)

`input.js` `setCursor` ustawia `document.body.style.cursor`, web ustawia `canvas.style.cursor` (main.ts:14733). Wynik wizualny NIE_ZMIERZONO w prawdziwym oknie (dispatch: bez natywnego uruchamiania). Dla FC: NIE_ZMIERZONO.

## Zarzut 3 (proces)

Stan `git status` w worktree przed rundą 4: nieśledzone `17-final-control-r2.md`, `19-evaluator-r3.md`, `21-final-control-r3.md`, `22-operator-r4.md`, `23-evaluator-r4.md`. Nie są częścią commita tej rundy (nie dodano ich przez `git add`); ich wersjonowanie to decyzja FC.
