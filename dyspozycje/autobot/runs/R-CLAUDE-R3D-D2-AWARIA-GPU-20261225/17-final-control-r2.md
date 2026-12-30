# Final Control, runda 2: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-AWARIA-GPU-20261225 (D2-18 i D2-86)
GOAL: po utracie karty graficznej okno 3D samo wraca do gry w tym samym miejscu, a gdy to niemożliwe, gracz dostaje widok 2D tylko na tę sesję, bez zmiany swojego wyboru.

## Orzeczenie per zarzut

1. **ODDAL** (nie ma czego naprawiać; polecenie rundy 2 zostało wykonane, sprawdziłem je samodzielnie).
   - `deeaa6bd93` to merge `--no-ff` z rodzicami `6b72b53580` i `c598ba6e6a`. `9a3bbc6781` to merge z rodzicami `deeaa6bd93` i `5f18d6efd7`. Kolejność zgodna z dopiskiem.
   - Powtórzony `git merge-tree` dla pierwszego scalenia daje konflikt tylko w `src-tauri/src/gpu3d/runtime.rs`. `--remerge-diff` pokazuje dwa miejsca: `Drop for LastEvents` i pętlę okna.
   - Dla drugiego scalenia drzewo z `merge-tree` jest identyczne z drzewem commita (`a06b1b0d77…`), więc bez konfliktu i bez ręcznych zmian.
   - Obie strony zachowane. `Drop`: `arrival.end`, potem `end_failed_battle` po awarii lub panice, potem `close_panels` z `BattlePanels(None)`, potem `send_to_main`. Pętla: `send_to_main`, `send_arrived`, `clock.last_tick = now`.
   - `52a9a2a1c2`, `c598ba6e6a` i `5f18d6efd7` są przodkami stanu końcowego, więc nic nie przepisano.
   - Tezy odpowiedzi potwierdzone: 381 testów, 11 ignored, bez SKIPPED; clippy z cechą i bez; 818 testów node bez błędów; bramki kod 0; KOD-EN 0 trafień.
   - Jedna uwaga do aktualności: lokalny `origin/rust-port-wip/civ3-claude-20261220` to dziś `6c6a2c26c2` (później dołożony commit rejestru). Próbne scalenie z nim nadal jest czyste.

## ZMIANY/COMMIT

- Stan końcowy: `c37b38806a83f6473cb2ef1e8589ca44f521adca` (`claude-wip/d2-awaria-gpu`). Nie zmieniałem kodu i nie commitowałem.
- `git merge-base` z bazą `69c8a0421f0d4c20c32104bc925e4982e7ad2ebe` = ta sama baza.
- Zakres własny tematu (stan końcowy względem automatycznego scalenia `5f18d6efd7` z `c598ba6e6a`):
  - `gpu3d/{mod.rs, present.rs, runtime.rs, surface.rs}`;
  - nowy `gpu3d/recovery.rs`;
  - `testdata-gen.registry.json` (dopisany do allowlisty w rundzie 2);
  - katalog runu.
- Całość mieści się w allowliście. `lib.rs`, `settings.rs`, `gra/`, `.github/` i `rust-port/` bez zmian własnych.

## Kryteria końca (pomiar na c37b38806a, świeży worktree)

Środowisko: `RUSTUP_TOOLCHAIN=1.100.1`, lavapipe, testy z `REQUIRE_GPU=1`, cargo pod wspólną blokadą.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1-1: tabela awarii (droga, web, port przed i po, stan) | Odczyt `tabela-awarie.md`: 15 wierszy z kompletem kolumn. Odnośniki web `main.ts:16010` i zegar bitwy w `battleScene.ts:9500-9515` sprawdzone przez `git show 07d2fbd72`. | spełnione |
| R1-2: nowe urządzenie, ten sam obraz, kamera, zaznaczenie, bitwa, bez komend | `cargo test --features gpu3d --lib`: `map_comes_back_on_a_new_device` i `battle_comes_back_on_a_new_device_where_it_was` zielone (prawdziwe `device.destroy()`, porównanie obrazu, stanu gry i odpowiedzi silnika). | spełnione |
| R1-3: próby ograniczone, bez blokady wątku głównego, bitwa stoi | Testy `attempts_end_also_when_the_new_device_dies_at_once`, `a_card_that_stays_away_ends_the_attempts`, `commands_wait_and_closing_the_game_ends_the_attempts` zielone. Kod: 6 przerw, razem poniżej 8 s; czeka wątek rysujący; wątek główny tylko tworzy powierzchnię (`renew_surface`); `clock.skip` pomija czas awarii. | spełnione |
| R1-4: nieudane odtworzenie daje 2D i zdarzenie, wybór gracza bez zmian, następny start próbuje 3D | `only_the_player_stores_2d`, `failures_are_not_reported_as_a_choice_of_the_player`, `a_failed_render_thread_ends_the_3d_view_of_the_session`, `a_failed_loop_is_reported_once`, `a_failure_closes_the_battle_and_tells_main` zielone. `switch_to_2d` nadal emituje `VIEW_CHANGED_EVENT` = 2d. Ukrycie okna i emisja wymagają działającej aplikacji; sprawdzone odczytem kodu. | spełnione |
| R1-5: zamknięcie okna przez gracza zapisuje 2d | `only_the_player_stores_2d` (przypadek `None`) i test źródła: `switch_to_2d(window, None)` tylko przy `CloseRequested`. | spełnione |
| R1-6: jeden zrozumiały wpis na awarię | Kod: jedna linia „3D view back after … attempt N” albo jedna „3D view off in this session” (`log` i stderr). Utracona powierzchnia: `a_lost_surface_is_told_once_when_the_picture_is_back` zielony, limit 5 linii. `render failed` i `present skipped` wyciszone przy utracie urządzenia. | spełnione |
| R1-7: testy na prawdziwym urządzeniu i zapisu, czerwienieją po cofnięciu | Mutacje (cofane przez kopię). Bez `world.drop_gpu()`: test mapy czerwony. Zapis 2d także po awarii: `only_the_player_stores_2d` czerwony. Bez `end_failed_battle`: `a_failure_closes_the_battle…` czerwony. `send_arrived` przed `send_to_main`: `the_render_loop_uses_the_recovery` czerwony. Bez `clock.skip`: test bitwy czerwony. | spełnione |
| R1-8: bramki zielone | `cargo test --features gpu3d --lib`: 381 passed, 0 failed, 11 ignored, bez SKIPPED. `cargo clippy --features gpu3d --all-targets -- -D warnings`: kod 0. Bez cechy: kod 0. `cargo fmt --check`: kod 0. `git diff --check 5f18d6efd7`: kod 0. | spełnione |
| Bramki frontu (zmiana we frontend-v2) | `node --test $(find src tools -name '*.test.mjs')`: 818 testów, 813 pass, 0 fail, 5 skipped. `bramki-przed-push --base 5f18d6efd7` (typecheck, typecheck:harness, check, harness:i18n, mutate, newgame-rust-path, ścieżki CI, testdata-gen): wszystkie zielone, kod 0. | spełnione |
| IZOLACJA: próbne scalenia z D2-35+56 i D2-24+25+87 | D2-35+56 jest już w wip. `merge-tree` z wip (`6c6a2c26c2`): kod 0. `merge-tree` z `origin/rust-port-wip/claude-d2-nastepna-armia-fc` (`f12f0f55ab`): kod 0. | spełnione |
| R2: merge `--no-ff` c598, potem wip, bez przebazowania, obie strony i kolejność zdarzeń | `git log --first-parent`, `merge-tree`, `--remerge-diff` (patrz zarzut 1); test kolejności w `the_render_loop_uses_the_recovery` (dodany w `286e1cd580`). | spełnione |
| R2: wpis `next-army.json` w rejestrze (D5-82) | `6121c0b677`, jedna linia w sekcji manual, powód po angielsku. Po scaleniu z `-fc` wpis nie dubluje się. `testdata-gen.test.mjs` zielony. | spełnione |
| R2: testy wszystkich stron, żaden nie usunięty ani nie osłabiony | Porównanie nazw testów: wszystkie z `c598ba6e6a` są w HEAD. Wobec wip i starej gałęzi brakuje jednego testu Rust (patrz uwaga 1); usunął go D2-24+25+87 razem z testowanym kodem, nie to scalenie. Asercji własnych nie usunięto. | spełnione |
| R2: `merge-tree` z wip bez konfliktu, bramki kod 0, gpu3d i clippy | Jak wyżej. | spełnione |
| R2: KOD-EN | `check-new-code-en.mjs --head HEAD` z `--base 5f18d6efd7` i z `--base 69c8a0421f`: 0 trafień, kod 0. | spełnione |
| Stopka commitów bez nazwy modelu | `git log --format=%(trailers)` dla commitów rundy 2: `Co-Authored-By: Claude`. | spełnione |

### Czego nie da się zmierzyć

- Prawdziwy reset sterownika i uśpienie komputera: brak sprzętu, NIE_ZMIERZONO (tak przewiduje dispatch).
- Cała aplikacja Tauri, Windows i macOS: zakaz natywnego uruchamiania i brak platform. Droga od wątku rysującego do okna i `main` jest sprawdzona tylko odczytem źródła.

## Uwagi (nie wymagają poprawki przed integracją)

1. Test `only_a_march_of_the_same_unit_and_turn_focuses` z `camera.rs` nie istnieje w stanie końcowym, a jest na wip. Usunął go `75fbf96e43` (D2-24+25+87) wraz z `MarchPoint` i `focus_march_start`. Orkiestrator powinien pamiętać, że to zmiana tamtego tematu.
2. Integracja: D2-24+25+87 wchodzi na wip przed tym tematem. Jego gałąź `-fc` poszła dalej niż `c598ba6e6a` (do `f12f0f55ab`), bez zmian w `src-tauri/src/gpu3d`; próbne scalenie jest czyste.

## TESTY

Jak w tabeli. `CARGO_TARGET_DIR` usunięty po bramkach, worktree kontrolny usunięty. Katalogu raportów nie czytałem, poza `tabela-awarie.md` jako wytworem z kryterium 1.

## BLOKADY

Brak.

## RUNDY

2/5.

## NASTĘPNY KROK

Push na `rust-port-wip/claude-d2-awaria-gpu-fc` i integracja orkiestratora, po D2-24+25+87.

## DEPLOY/PUSH

NIE WYKONANO.
