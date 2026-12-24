# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web (panel miasta, granice, szlaki).

ZMIANY/COMMIT: oceniony stan e10335c26132350650a716fd43a8f0b5718be0b9. Merge-base z bazą = 931663152128cc2f1c1126e15ac364811db64eb9. 19 plików, wszystkie w allowliście. `gra/`, `rust-port/`, `.github/`, `present.rs` i `lib.rs` bez zmian. Final Control niczego nie zmieniał w kodzie.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca (pomiar na e10335c261, świeży worktree)

Dispatch nie ma dopisków kolejnych rund.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela pól i przełączników | Odczyt `tabela-mapa-ui.md`: 7 pól `MapUiState`, przełączniki i zdarzenia, każde ze stanem. Odnośniki do web (`:2973-2976`, `:6589-6615`, `:15411-15457`, `:15572-15624`, `:26955-26980`, `:9792`, `:45167`, `minimapHud.ts:419-435`, `hud.ts:1950-1968`) porównane przez `git show 07d2fbd72` | spełnione |
| 2. Jeden kanał, tylko main, tylko bieżąca sesja, odrzucanie | Jeden komunikat `mapUi` w `gpu3d_input` (`map_ui.rs`, `deny_unknown_fields`). `cargo test`: `other_windows_and_other_shapes_are_refused` i `a_state_belongs_to_its_session` ok | spełnione |
| 3. Panel miasta i powrót każdą drogą | `the_state_of_main_changes_the_picture` ok (jedno miasto, bez plakietek, granice widoczne mimo wyłączenia, szlaki i robotnicy ukryci, strzałka zmienia miasto). `main.cityPanel.test.mjs`: przycisk, Esc, klik mapy, wybór „miasto czy jednostka”, ekran błędu, nowa gra i wczytanie ok. Wszystkie zamknięcia idą przez `end()` w `cityPanelMount.ts` | spełnione |
| 4. Przyciski granic i szlaków | Test „the buttons light up as in the web, in both languages” ok; `diff` tworzenia przycisków z pinem: tylko teksty przez `t()`. Zrzuty Operatora z portu i web: to samo miejsce i wygląd. W web klasę „on” odświeża tylko `markMinimapDirty` (szlaki tak, `:15414`; granice nie, `:15618-15624`), port robi tak samo. Robotnicy i złoża: BRAK ŹRÓDŁA z opisem, main nie ma rzędu zoom | spełnione |
| 5. Wartości początkowe, stan przed sceną, późniejsze otwarcie okna | `a_state_belongs_to_its_session` (stan przed sceną swojej sesji i bez żadnej sceny) i „a new game and a loaded one start with everything on” ok. Odczyt kodu: kanał `tx` powstaje w `try_setup`, więc komunikaty sprzed utworzenia powierzchni czekają w kolejce | spełnione |
| 6. Bez pytania silnika, bez pracy przy tym samym stanie, czas | `a_change_asks_no_engine_and_keeps_the_rest` ok (blokada silnika zatruta), `a_change_during_a_march_keeps_the_glide` ok. `cargo test --release … map_ui_cost -- --ignored`, mapa 168x120, CPU, bez rysowania klatki: mediana granice 8,65 ms, szlaki 8,64 ms, panel 8,31 ms, najwięcej 10,71 ms; ten sam stan 0,00 ms | spełnione |
| 7. Wskazywanie zgodne z obrazem | `a_badge_hidden_by_the_city_panel_is_no_target` ok: ukryta plakietka nie łapie kursora, celem jest heks za nią | spełnione |
| 8. Tryb budowy dla D1 | `the_window_keeps_the_build_mode` ok; odczyt przez `SessionScene::build_mode()`; main wysyła `off`; opis dla D1 jest w raporcie Operatora | spełnione |
| 9. Testy main → fixture → World → obraz, czerwone po usunięciu części, bramki | Wspólny `testdata/map-ui.json`; test obrazu wykonany, bez `SKIPPED`. Mutacje niżej, wszystkie czerwone. Bramki niżej, wszystkie zielone. W diffie nie ma usuniętych testów ani asercji | spełnione |

Mutacje (cofnięte z kopii pliku):

| Usunięte | Wynik |
|---|---|
| wysyłka w `mapUiState.ts` | 12 testów czerwonych |
| `mapUi.newSession` w `main.ts` | 13 czerwonych |
| `showCity(null)` przy zamknięciu panelu | 18 czerwonych |
| `showCity(dto.cityId)` przy otwarciu | 11 czerwonych |
| przyjęcie stanu w `World::set_map_ui` | 4 czerwone |
| sprawdzenie sesji (`is_for`) przy wczytaniu sceny | 2 czerwone |
| ukrywanie innych miast (`city_shown`) | 1 czerwony (test obrazu) |

Kryteria niemierzalne w całości: brak. Natywnego okna Tauri nie uruchamiano (zakaz w dispatchu): NIE_ZMIERZONO.

TESTY:
- `cargo test --features gpu3d --lib`: 277 ok, 0 błędów, 8 pominiętych (`ignored`).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: 0. `cargo fmt --check`: 0.
- `node --test` (src i tools): 726 testów, 725 ok, 0 błędów, 1 pominięty (pomiar na żądanie).
- `npx tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `node tools/bramki-przed-push.mjs --base 9316631521`: kod 0, szybkie bramki zielone. Długa `bridge-contract-cjs` nie była uruchomiona, robi ją CI.
- `git diff --check`: czysto.

## Uwagi (bez poprawki przed integracją)

1. Próbne scalenie: z `claude-d2-warstwa-a-fc` (1fadab8a92) bez konfliktu. Z `claude-d2-code-main-fc` (2a497e5594) jeden konflikt, w `src-tauri/src/gpu3d/mod.rs`. Według raportu Operatora jest to warunek w `parse_input`: zostaje wersja tego tematu, a w `shared` wchodzi `is_main_key()` zamiast `is_pan_key()`. Po scaleniu integrator powtarza testy gpu3d.
2. Klasa „on” granic może odświeżyć się wcześniej niż w web, bo port rysuje minimapę też po otwarciu listy armii i zmianie języka. To stan sprzed tematu, opisany w tabeli jako RÓŻNICA.
3. Silnik nie podaje dziś szlaków ani pól robotników, więc w grze przycisk szlaków nie zmienia jeszcze obrazu. Testy wstawiają te dane do ramki. Opisane w tabeli.
4. Dział D1 ma w `runtime.rs` używać `shown_batches_with_units`, a nie `object_batches_with_units`. Inaczej pod panelem wrócą inne miasta.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-mapa-ui-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
