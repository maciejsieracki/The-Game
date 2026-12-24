# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224
GOAL: klik w mapę okna 3D zamyka listę armii w oknie main dokładnie wtedy, gdy zamyka ją klik mapy w web; samo odświeżenie stanu jej nie zamyka.
ZMIANY/COMMIT: oceniany stan fe6815961f9f50577a82b84cd3e3e25ea0fb3cc8, świeży worktree (usunięty po pomiarach). Bez poprawek kodu i bez commita.

## Orzeczenia per zarzut

1. NAPRAW: naprawione, potwierdzone. Merge-base z b7f6be4d7c to b7f6be4d7c. `git range-diff 7cd5238bc6..169f7cdf70 b7f6be4d7c..cb3dd73d48`: trzy commity identyczne, w commicie z kodem różni się tylko kontekst `cancel_city_pick`. `runtime.rs:588-592` obsługuje nacisk, `:593` woła `cancel_city_pick`. Moja mutacja z odwróconą kolejnością: 3 testy czerwone, w tym `a_storm_closes_the_choice_city_or_unit`.
2. NAPRAW: naprawione, potwierdzone. Test przypina `[press, open]` wzorcem i `events[2..] == [close]` przed bitwą, a po niej długość 2, potem `[press, close]`, czyli całe listy w kolejności. Jedyna usunięta asercja to `events[1..] == [close]`, zastąpiona ostrzejszą. Po usunięciu wysłania nacisku test czerwienieje (`no choice: [CityPick(Open …), CityPick(Close { id: 1 })]`).
3. NAPRAW: naprawione, potwierdzone. `only_a_press_on_the_map_is_told_around_a_battle` idzie przez `StartSiegeStorm` i pętlę okna: przed otwarciem bitwy, w czterech fazach bitwy (trzy przyciski), na obu granicach i po bitwie. Czerwienieje po dopuszczeniu nacisku pod bitwą i po usunięciu jego wysłania.

Do decyzji człowieka: nic.

## Kryteria końca (pomiar na fe6815961f)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela gestów web i port | Odczyt `tabela-lista.md`: każdy gest z dispatchu ma wiersz. `git show 07d2fbd72:…` dla `main.ts` 7154-7168, 7208, 7264, 9708, 32353, 32365, 32373, 32391, 32439, 32447, 32478, 32622, `hudPanelDismiss.ts`, `armyListHud.ts`, `cityListHud.ts:275`, `diploListHud.ts:436`, `buildModeHud.ts:418`: zgodne | spełnione |
| 2. Zamyka wtedy, gdy web, także bez zmiany stanu | `map-press.json` (23 przypadki) w Rust (`every_press_on_the_map_tells_main_to_close_its_lists`) i w prawdziwym `main.ts` (`each gesture on the map…`): zielone. Jawna RÓŻNICA: puszczenie bez nacisku na mapie, gest nieistniejący w porcie | spełnione |
| 3. Inne panele | `grep` w `main.ts` i `controller/` nie znajduje montażu listy miast, dyplomacji, budowy, imperium, cudów ani okien obcego miasta i jednostki; w tabeli BRAK ŹRÓDŁA. Okno wyboru zamyka się jak dotąd | spełnione |
| 4. `state-changed` nie zamyka; jedno odświeżenie; sygnał nie czyta silnika | `changes without a press leave the list open` i testy D2-30 zielone; fixture daje najwyżej jedno `state` na klik; test node: nacisk ma zero odczytów; `a_press_asks_no_engine…` zielony przy zajętej blokadzie silnika | spełnione |
| 5. Spóźniony sygnał i inna sesja | Kolejność opisana w tabeli. Mutacja bez warunku `asked.left`: czerwony test spóźnionego sygnału. Mutacja bez porównania generacji: czerwony test innej sesji | spełnione |
| 6. Okno wyboru i bitwa bez zmian | Przypadki `pick` i `battle` z fixture, testy D2-43 i D2-46 zielone; w bitwie zero zdarzeń | spełnione |
| 7. Testy od wejścia okna do DOM; Chromium; bramki | Mutacja bez `armies.hide()`: 4 czerwone testy node. Mutacja bez wysłania nacisku: 4 czerwone testy Rust. `pomiar-chromium.mjs`, Chromium 159, prawdziwy `armyListHud.ts` z pinu: 9 z 9 OK. Bramki niżej | spełnione |
| 8. Nowa baza, obie strony `World::click` | `git merge-base`, `git range-diff`, `runtime.rs:588-593`; mutacja kolejności czerwona. Kod poza scaleniem zmieniony tylko w `siege_tests.rs` | spełnione |
| 9. `a_storm_closes…` bez osłabienia | Przegląd diffu, test zielony, dwie mutacje czerwone. Przyczyna zgodna: po dodaniu nacisku lista zaczyna się od `Press`, a stary wzorzec wymagał `Open` na pierwszym miejscu | spełnione |
| 10. Nacisk wokół bitwy na prawdziwym szturmie | Nowy test zielony; mutacja „nacisk pod bitwą”: 3 czerwone; mutacja „bez nacisku”: 4 czerwone | spełnione |
| 11. Testy poprzednich tematów, bramki, numery linii | Porównanie nazw testów Rust baza i HEAD: nic nie ubyło, doszły 3. `main.mapState.test.mjs`: +127, -0. Bramki zielone. Numery linii portu w tabeli zgodne z kodem (`map_click.rs:85`, `runtime.rs:588-592`, `mapPress.ts:25-27`, `cameraFocusPanels.ts:418-422`) | spełnione |
| Allowlista | `git diff --stat b7f6be4d7c HEAD`: 16 plików, wszystkie na liście; `ui/**`, `gra/`, `.github/` bez zmian | spełnione |

Nie da się zmierzyć: zachowanie natywnych okien Tauri (kolejność `blur` i zdarzenia w prawdziwym systemie). Dispatch zabrania uruchamiania aplikacji: NIE_ZMIERZONO.

TESTY:
- `cargo test --features gpu3d --lib`: 224 zielone, 0 czerwonych, 5 pominiętych.
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez niej: kod 0. `cargo fmt --check`: kod 0.
- `node --test` (jawna lista): 522 zielone, 0 czerwonych, 1 pominięty. `npx tsc --noEmit` i `npm run check`: kod 0.
- `git diff --check b7f6be4d7c HEAD`: czysto.
- Mutacje: 6 z 6 wykryte.

Próbne scalenia (`git merge-tree --write-tree`):
- `origin/rust-port-wip/claude-d2-wyciek-resize-fc` (3c1869eeb5): bez konfliktu.
- `claude-wip/d2-bitwa-f-r3` (4c8fab6f73), `origin/…-d2-bitwa-f-fc` (f09c07a620), `claude-wip/d2-bitwa-panele` (eaaa7cf119): bez konfliktu.
- `claude-wip/d2-szturm-przycisk` (bdb535533e): kod bez konfliktu; konflikt add/add w `00-dispatch.md` i `tabela-lista.md` tego tematu.

## Uwagi (nie wymagają poprawki przed integracją)

1. Gałąź D2-44 niesie wcześniejszą wersję dwóch dokumentów tego tematu. Przy jej integracji należy wziąć wersję z tej gałęzi. Połączonego stanu z D2-44 nie testowałem, sprawdziłem tylko scalenie tekstowe.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push gałęzi -fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
