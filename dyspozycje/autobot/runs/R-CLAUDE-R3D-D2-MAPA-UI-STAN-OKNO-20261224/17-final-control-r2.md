# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: okno 3D zna stan interfejsu mapy z main: pod panelem miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.
ZMIANY/COMMIT: sprawdzony stan c5c1c3542e3d8db49d6671816f4e6dba7394d5d7. Merge-base z 931663152 to 931663152, a z 648485f03a to 648485f03a; 7b5c016821 jest przodkiem. Własne zmiany (względem 7b5c016821): 23 pliki, wszystkie na allowliście, w tym rust-port/, gra/, .github/, present.rs i locales bez własnych zmian. Runda 2 po scaleniu zmienia tylko trzy pliki testów i raport. Kodu nie poprawiałem, niczego nie commitowałem.

## Zarzuty
1. **ODDAL**: wada (kolizja gałęzi) była rzeczywista i jest usunięta w c5c1c3542e, nie zostaje nic do naprawy.
   - Scalenie: `git show --remerge-diff 7bb0e5459d` pokazuje dwa konflikty i tylko ich rozwiązanie. `parse_input` (mod.rs:572-576) przyjmuje `mapUi` tylko z main, a klawisze main według `is_main_key()`. Komentarz nad `map_input` ma treść obu stron.
   - Połączenia: panel miasta nad szturmem, okno battle-panels bez `mapUi`, nowa gra i wczytanie w trakcie bitwy mają testy i są zielone. Moje mutacje je czerwienią (niżej).
   - Bramki: tezy odpowiedzi się potwierdzają, z tymi samymi liczbami.

## Kryteria końca
| Kryterium | Pomiar | Wynik |
|---|---|---|
| R1-1 tabela | `tabela-mapa-ui.md`: 7 pól MapUiState, przełączniki i zdarzenia, każdy wiersz ma web, stan przed i po oraz ocenę. Odnośniki do web sprawdzone wyrywkowo przez `git show 07d2fbd72` (:2973-2978, :6589-6606, :15338, :15358, :15411-15416, :15451-15457, :15583, :15618-15624, :26955-26968, minimapHud :419-435): zgodne | spełnione |
| R1-2 jeden kanał, tylko main, tylko bieżąca sesja | Jeden komunikat `mapUi` w `gpu3d_input`, `deny_unknown_fields`. Testy `other_windows_and_other_shapes_are_refused` i `a_state_belongs_to_its_session` zielone; mutacja „mapUi z każdego okna wejścia” czerwona | spełnione |
| R1-3 panel miasta | `the_state_of_main_changes_the_picture` (lista rysowania i obraz offscreen), `every way out of the panel gives back the map as it was before it` (przycisk, Esc, mapa, wybór jednostki, ekran błędu), nowa gra i wczytanie w osobnym teście, strzałki w krokach fixture: zielone. Mutacja „miasta nieukryte”: 3 testy czerwone | spełnione |
| R1-4 przyciski | `zrzut-chromium.mjs` uruchomiony ponownie: 1280x800 i 1920x1080, start, szlaki i granice; 7 elementów po obu stronach, zero różnic położenia, rozmiaru, kolorów i tytułów, zero błędów strony. Klasa „on” i teksty pl/en: test `the buttons light up as in the web` zielony. Robotnicy i złoża: BRAK ŹRÓDŁA z opisem. Bez działającego okna 3D przyciski są ukryte | spełnione |
| R1-5 nowa gra, wczytanie, stan przed sceną | `a new game and a loaded one start with everything on` i `a_state_belongs_to_its_session` (stan przed sesją i bez sceny) zielone; mutacje „brak resetu sesji” (JS) i „stan starej sesji w nowej” (Rust) czerwone | spełnione |
| R1-6 bez silnika, bez pracy przy tym samym stanie | `a_change_asks_no_engine_and_keeps_the_rest` (zatruta blokada silnika) i `a_change_during_a_march_keeps_the_glide` zielone. Pomiar CPU, mapa 168x120, profil testowy bez optymalizacji, bez rysowania, maszyna obciążona: mediana granice 64,2 ms, szlaki 62,7 ms, panel 63,7 ms, ten sam stan 0,00 ms | spełnione |
| R1-7 wskazywanie zgodne z obrazem | `a_badge_hidden_by_the_city_panel_is_no_target` zielony; czerwienieje, gdy okno nie przyjmuje stanu | spełnione |
| R1-8 tryb budowy dla D1 | `MapBuildMode`/`BuildMode` (off, open, city, improvement i wonder z kluczem), odczyt `SessionScene::build_mode()`, test `the_window_keeps_the_build_mode` zielony; main wysyła `off`. Opis typu i zmian jest w kodzie; opisu w raporcie nie oceniam, bo katalogu raportów nie czytam | spełnione (kod) |
| R1-9 testy main → fixture → World | `testdata/map-ui.json` czytają `main.cityPanel.test.mjs` (prawdziwy main.ts) i `map_ui_tests.rs`. Usunięcie wysyłki w main, przyjęcia w Rust i resetu sesji: za każdym razem czerwone | spełnione |
| R2-a testy obu stron zielone na scalonym drzewie | `cargo test --features gpu3d --lib`: 293 zielone, 0 czerwonych, 9 pominiętych. `node --test` z jawną listą: 736 zielonych, 0 czerwonych, 1 pominięty | spełnione |
| R2-b żaden test nie usunięty ani nie osłabiony | Porównanie nazw testów: względem 7b5c016821 nie brakuje żadnej, względem 648485f03a tylko `a_drag_of_the_map_ends_when_a_battle_opens`, zastąpionej w D2-60 przez `a_drag_of_the_map_goes_on_under_a_battle_like_the_web`. Asercje usunięte przez scalenie to dokładnie asercje usunięte wcześniej po stronie 7b5c016821 | spełnione |
| R2-c test na każde połączenie | `the_city_panel_over_a_storm_changes_only_the_map_under_it`, `another_game_during_a_storm_starts_with_its_own_map` (nowa gra i wczytanie, stan wczesny i spóźniony), `other_windows_…` z battle-panels, dwa testy w `main.cityPanel.test.mjs`: zielone | spełnione |
| R2-d próbne scalenie z wip | `git merge-tree` z d6b30568d5, b9a8369c45 i najnowszym b433567d7e: kod 0, bez konfliktu | spełnione |
| R2-e komplet bramek | Sekcja TESTY | spełnione |

Niezmierzone: natywne okno aplikacji (zakaz w dispatchu, NIE_ZMIERZONO); `actionlint` i `shellcheck` (brak narzędzi, pliki .github przyszły wyłącznie scaleniem); bramki tylko-CI i `tests/bridge_contract.cjs` (długa, robi CI).

TESTY (świeży worktree na c5c1c3542e):
- src-tauri: clippy `--all-targets -D warnings` z gpu3d i bez niej: 0; `cargo fmt --check`: 0; gpu3d --lib jak wyżej.
- rust-port/engine: `bridge_contract` 66 zielonych.
- frontend-v2: tsc, check, harness:i18n, typecheck:harness, harness:i18n:mutate: 0. `git diff --check`: czysto.
- `tools/bramki-przed-push.mjs`: baza 648485f03a kod 2 (tylko brak actionlint i shellcheck; 10 zielonych, 0 czerwonych), baza 7b5c016821 kod 0.
- Mutacje: 8 z 8 ważnych czerwonych (Rust 5, JS 3). Dziewiąta (`is_pan_key`) się nie kompiluje, bo tej funkcji już nie ma, więc jej nie liczę; zamiast niej usunąłem `is_main_key()` z warunku: 7 testów czerwonych.
- Dodatkowo próbne scalenie z najnowszym wip b433567d7e (już z D2-63), bez commita: gpu3d --lib 302 zielone, 0 czerwonych, 10 pominiętych; node 753 zielone, 0 czerwonych; tsc 0.

Uwaga o przebiegu: pierwszy przebieg bramek przed push biegł na drzewie z nieusuniętą mutacją mod.rs (przerwany limit czasu). Plik przywróciłem i powtórzyłem oba przebiegi; podane wyniki są z czystego drzewa.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-mapa-ui-fc i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
