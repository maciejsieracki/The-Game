# FINAL CONTROL, runda 3/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: okno 3D zna stan interfejsu mapy z main i pokazuje mapę jak web (panel miasta, granice, szlaki).
ZMIANY/COMMIT: oceniany stan 4edaf8e8ef9b10e4734ff6756b8199567e935faf. FC nie zmieniał kodu i nie commitował.

## Zarzuty

1. **ODDAL** (wada naprawiona, nic do zrobienia). Sprawdzone samodzielnie:
   - e5237aea74 ma rodziców ec22aeb55c i 67e559a14f; jego drzewo jest identyczne z wynikiem `git merge-tree` (c75ab2dd43), więc scalenie nie zawiera ręcznych zmian.
   - 5e4c3c5a2c zmienia 3 linie `src-tauri/frontend-v2/src/main.cityPanel.test.mjs` (:811, :878, :882), wyłącznie dopisując komentarz `// i18n-allow: <powód po angielsku>`. Teksty i asercje bez zmian.
   - `check-new-code-en.mjs --base 67e559a14f`: na e5237aea74 kod 1 i 3 trafienia, na HEAD kod 0, `0 hit(s) … allowed 3`. Zostaje 1 ostrzeżenie, które nie blokuje: identyfikator klucza `mhd-zasieg-panstwa-klik`, `cameraFocusPanels.ts:509`.

## Zakres

merge-base z wip = 67e559a14f. Diff względem wip: 25 plików, wszystkie w allowliście (rundy 1 i 2); gra/, .github/, rust-port/ i present.rs bez zmian. Własne zmiany rundy 3: jeden plik testu i raport. D2-40 (7b5c016821), D2-52A (1fadab8a92) i D2-60 (2a497e5594) są już w wip.

## Tabela kryteriów (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1-1 tabela | `tabela-mapa-ui.md`: 7 z 7 pól MapUiState i przełączniki web, stany ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA; próbka linii web sprawdzona przez `git show 07d2fbd72` (`main.ts:15411-15416`, `:15451-15457`, `:15618-15624`, `minimapHud.ts:419-435`) | spełnione |
| R1-2 jeden kanał, tylko main i bieżąca sesja | jeden `mapUi` w `gpu3d_input`; `other_windows_and_other_shapes_are_refused` i `a_state_belongs_to_its_session` zielone | spełnione |
| R1-3 panel miasta | `the_state_of_main_changes_the_picture` zielony; obejrzane klatki: pod panelem brak plakietek, szlaków i innych miast, granice widoczne, po zamknięciu wszystko wraca; `every way out of the panel…` (przycisk, Esc, mapa, wybór miasto/jednostka, ekran błędu) i `a new game and a loaded one…` zielone; krok `next` zmienia miasto | spełnione |
| R1-4 przyciski | `diff` ui/minimapHud.ts z pinem: tylko i18n i stałe z katalogu; test klasy „on” oraz tytułów pl i en zielony; zrzuty web i port: to samo miejsce i wygląd przycisków; bez okna 3D przyciski ukryte (test); robotnicy i złoża: BRAK ŹRÓDŁA opisany | spełnione |
| R1-5 nowa gra, wczytanie, wczesny stan | `a new game and a loaded one start with everything on`, `a_state_belongs_to_its_session` (stan przed sceną i bez sceny) zielone | spełnione |
| R1-6 bez silnika, bez zbędnej pracy, czas | `a_change_asks_no_engine_and_keeps_the_rest` (zatruta blokada silnika) i `a_change_during_a_march_keeps_the_glide` zielone; `cargo test --release … map_ui_cost -- --ignored`, 168x120, CPU bez obrazu: granice 7,59 ms, szlaki 7,36 ms, panel 7,55 ms (mediany; maks. 11,27 ms), stan równy 0,00 ms | spełnione |
| R1-7 wskazywanie zgodne z obrazem | `a_badge_hidden_by_the_city_panel_is_no_target` zielony (kursor trafia w heks za plakietką) | spełnione |
| R1-8 tryb budowy | `SessionScene::build_mode()`, test `the_window_keeps_the_build_mode` zielony; main wysyła `{kind:"off"}` (fixture). Opis dla D1 w raporcie: patrz niżej | spełnione w kodzie |
| R1-9 testy czerwienieją | mutacje FC na kopii: bez wysyłki w main: 14 czerwonych; bez `newSession` w main: 14; bez przyjęcia w Rust: 7; bez filtra sesji w Rust: 3; bez mutacji wszystko zielone. Diff testów względem wip: żaden test nie usunięty, asercje tylko dodane | spełnione |
| R2 konflikty i połączenia | `mod.rs` parse_input: `mapUi` tylko z main, klawisze przez `is_main_key()`; `the_city_panel_over_a_storm_changes_only_the_map_under_it`, `another_game_during_a_storm_starts_with_its_own_map`, front `a battle that ends closes the panel…` zielone; `battle-panels` odrzucone (test w R1-2) | spełnione |
| R2 próbne scalenie z wip | `git merge-tree` z aktualnym tipem 09a4dc671c (wip przesunął się po 67e559a14f): kod 0. Na tym scalonym drzewie (tymczasowy worktree) `cargo test --features gpu3d --lib`: 304 zielone, 0 czerwonych, 11 pominiętych | spełnione |
| R3 KOD-EN | `check-new-code-en.mjs --base <tip wip> --head HEAD`: kod 0 dla 67e559a14f i dla 09a4dc671c | spełnione |
| R3 front | `node --test` wszystkie pliki: 753 zielone, 0 czerwonych, 1 pominięty (pomiar na żądanie); check, harness:i18n, typecheck:harness, harness:i18n:mutate, typecheck, tsc, newgame-rust-path, mapa-duza, newgame: kod 0 | spełnione |
| R3 bramki przed pushem | `node tools/bramki-przed-push.mjs`: kod 0, 5 z 5 szybkich zielonych; długie (testy node, bridge-contract, clippy) skrypt pomija, FC uruchomił je osobno | spełnione |
| R3 / BRAMKI Rust | toolchain 1.100.1: gpu3d --lib 302 zielone, 0 czerwonych, 10 pominiętych; clippy `-D warnings` z gpu3d i bez: kod 0; `cargo fmt --check` kod 0; `git diff --check` kod 0 | spełnione |

### Kryteria niezmierzone

- R1-8, obecność opisu dla D1 w raporcie, i wypisanie prób scalenia z D2-52A i D2-60 w raporcie: katalogu raportów w tej rundzie nie czytam. Opis typu jest w `src-tauri/src/gpu3d/map_ui.rs` (BuildMode), a obie gałęzie są już w wip.
- Zachowanie w natywnym oknie Tauri: NIE_ZMIERZONO, zakaz uruchamiania z dispatchu.

TESTY: jak w tabeli; dodatkowo `node tests/bridge_contract.cjs`: PASS.
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: push na gałąź -fc i integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
