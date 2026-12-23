# FINAL CONTROL r2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223
GOAL: spacja, Esc i N z okna mapy 3D działają jak w web i jak ten sam klawisz w oknie main; w rundzie 2: gałąź przebazowana na aktualny wip bez utraty zmian żadnej ze stron.
ZMIANY/COMMIT: ocena b49d0899b66233a9035d75af6fcb1b160449bf34; Final Control nie zmienia kodu i nie commituje.

## Zarzuty

1. ODDAL (wada była realna, jest naprawiona). `git merge-base HEAD 17bc92f79` = 17bc92f79b5288ea518e53235c79e4d1ef26f97c. `git range-diff 6ae68425f..3010a6961 17bc92f79..bad63c2bc`: commity 1 i 3-6 identyczne, w commicie 2 różni się tylko komentarz nad `map_input` i kontekst sąsiedniego testu. Komentarz zawiera treść obu stron. Tezy odpowiedzi i jej liczby się potwierdziły.

Żaden zarzut nie wymaga dalszej poprawki ani decyzji człowieka.

## Kryteria końca

Pomiar w świeżym worktree na b49d0899b. „Test frontu” = `node --test src/controller/mapWindowKeys.test.mjs` (26 testów, wszystkie zielone w pełnym przebiegu). „Test Rust” = pełne `cargo test --features gpu3d --lib`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gałęzi web → main i map3d | Porównanie `tabela-klawisze-skoku.md` z `git show 07d2fbd72:gra/src/main.ts` (43908-44040, 43812-43892, 6733-6750, 7138-7143, 7308-7327, 37966-37975, 9144) i `cityUxFrame.ts:125-151`: gałęzie Esc, spacji, N i zmiany miasta mają stan albo wskazany brak źródła. 20 odnośników do linii portu po przebazowaniu (`sed -n`): wszystkie trafne | spełnione |
| 2. Spacja: następna armia, jeden skok, jedno źródło logiki | Test frontu „Space goes round the armies in one order, one jump each” zielony dla obu okien: `select` i jeden `focus` na naciśnięcie. Jedna kopia cyklu: `cameraFocusPanels.ts:282` i `nextArmy`; w Rust i input.js reguł cyklu nie ma. Brak armii → `clear_selection` bez skoku, jak web :7317-7320 (odczyt kodu, bez osobnego testu) | spełnione |
| 3. N kończy turę raz, tą samą drogą, main się odświeża | Test „N ends the turn once and shows the new one” zielony dla obu okien (jedna `turn`, tura 1 → 2). Mutacja bez `busy`: 1 czerwony; bez `isLoading`: 2 czerwone | spełnione |
| 4. Esc: kolejność gałęzi, kasowanie zaznaczenia | Test „Escape closes the open list first, then drops the selection” zielony dla obu okien; Rust `window_escape_clears_the_engine_selection` ok. Mutacja bez `defaultPrevented`: 5 czerwonych | spełnione |
| 5. Blokady jak w web | Autorepeat spacji: krok fixture. Bitwa i animacja: `a_battle_stops_every_key_and_a_glide_only_space`, `key_guards_follow_the_glide_and_the_battle` ok. Koniec tury: mutacja bez `isTurnEnding` 1 czerwony. Brak sesji i widok 2D: osobne testy zielone. Powtórzenie N: odrzucane w trakcie końca tury, potem kończy następną, jak w web (web nie sprawdza `repeat`). Spacja w main podczas animacji: BRAK ŹRÓDŁA (D2-30), stan sprzed tematu | spełnione |
| 6. Jedno naciśnięcie, jeden skutek | Mutacja Rust „klawisz idzie do main i do pętli”: 2 czerwone. Mutacja frontu z podwójnym `dispatchEvent`: 7 czerwonych | spełnione |
| 7. Od DOM do silnika lub komendy, wspólny fixture | `testdata/map-keys.json` czyta test Rust `map_window_keys_reach_main_as_in_the_fixture` i test frontu, który ładuje prawdziwe `input.js` i zbudowany `main.ts`; oba zielone | spełnione |
| 8. Testy czerwienieją, bramki zielone | 6 mutacji frontu (nasłuch wyłączony: 15 czerwonych; pozostałe wyżej) i 4 mutacje Rust: każda czerwona. Bramki w sekcji TESTY: zielone | spełnione |
| 9. Baza i zmiany obu stron | `git merge-base` = 17bc92f79. `git diff 17bc92f79 HEAD` jest pusty dla battle.rs, battle_camera.rs, scene.rs, plate_pick.rs, map_click.rs i gra/. Kod D2-29: `runtime.rs:674`; kod tematu: `runtime.rs:606,1053`, `mod.rs:182,395,406`. Zielone testy D2-27 (`key_pressed_once_in_a_battle_…`, `key_held_through_the_end_…`), D2-29 (`battle_camera::tests`, 12) i D2-4 (`plate_pick::tests`, 9). Konflikt opisany w 16-obrona-r2.md | spełnione |
| 10. Klawisze w otwartej bitwie | Esc, spacja, N: `a_battle_stops_every_key_…`, `open_battle_keeps_mouse_and_escape_off_the_world` ok; mutacja `route` bez `battle_open`: 1 czerwony. Kamera bitwy: `a_battle_leaves_the_camera_keys_to_the_render_thread` ok (mutacja: 1 czerwony) i 12 testów `battle_camera` (mutacja bez `camera_input`: 12 czerwonych). `git diff` względem 17bc92f79 i 3010a6961 nie usuwa żadnego testu. Jedyna zmiana istniejącej asercji: Escape z main (`mod.rs`) przeszedł z listy odrzucanych do osobnego sprawdzenia, bo temat go dopuszcza | spełnione |
| 11. Bramki na nowej bazie | wyniki w sekcji TESTY | spełnione |

Nie zmierzono: zachowania w natywnym oknie Tauri (dispatch zabrania uruchamiania), czyli faktycznego dostarczenia zdarzenia `map3d://key` między oknami. Test Rust kończy się na wywołaniu `emit`, a test frontu zaczyna od treści zdarzenia.

## TESTY

- Zakres względem 17bc92f79: 19 plików, wszystkie w allowliście. `git diff --check`: czysto.
- `cargo test --features gpu3d --lib` (bez filtra): 149 passed, 0 failed, 1 ignored.
- `cargo clippy --all-targets --features gpu3d` i `cargo clippy --all-targets`: kod 0, 0 ostrzeżeń.
- `cargo fmt --check`: 0. `npx tsc --noEmit`: 0.
- `node --test` (wszystkie `*.test.mjs` z src i tools): 309/309.
- `git merge-tree` z `claude-wip/d2-klik-lewy` (D2-34): bez konfliktu.

## UWAGI (bez poprawki przed integracją)

1. `saveLoad.busy` jest prawdą także podczas zapisu, więc N w tej krótkiej chwili zostanie pominięte z mylącym „blocked: another session”. Stan gry się nie psuje, wystarczy nacisnąć N ponownie. Bez zmian od rundy 1.
2. Tabela nie wymienia osobno blokad końca tury `playtestWalkaActive`, `galleryOn` i `aiTurnAwaitingBattle` (web od :37966). Port nie ma tych trybów, więc na działanie to nie wpływa.
3. 16-obrona-r2.md podaje 6 testów `plate_pick::tests`; jest ich 9, wszystkie zielone. Błąd dotyczy tylko liczby w raporcie.

BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
