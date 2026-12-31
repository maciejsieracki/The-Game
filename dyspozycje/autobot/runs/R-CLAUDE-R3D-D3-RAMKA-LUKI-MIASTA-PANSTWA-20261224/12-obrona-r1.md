STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (D3 poz. 36 i 37)
GOAL: Każda wartość ramki, którą stan silnika już zna, pochodzi ze stanu i zgadza się z webem; listy luk opisują tylko to, czego stan naprawdę nie niesie, a test wykrywa ich zestarzenie.

## Wynik

Oba zarzuty Evaluatora są trafne. Pierwszy jest naprawiony w kodzie, drugi sprostowany niżej. Gracz ma teraz w ramce `isCityState = false`, `ringHex` w kolorze cywilizacji i koronę stolicy na plakietce miasta, tak jak w webie.

## Odpowiedzi na zarzuty

### 1. Gracz oznaczony jako miasto-państwo: PRZYJMUJĘ

**Przyczyna.** Web odpowiada „nie” dla `ownerId <= 0` (`display-names.ts:114`), a w porcie gracz ma id 1. Wygrywała więc reguła „ta sama cywilizacja co gracz”.

**Poprawka.**
- `CityStateFacts` ma nowe pole `primary_seat_id` (`city_view.rs:102`): id fotela głównego w numeracji stanu.
- `is_city_state_owner` (`city_view.rs:396`) podaje regule dla tego fotela id 0. O wyniku decyduje warunek samej reguły; `state.rs` jest bez zmian, a widz nie ma wpływu.
- `render_frame.rs:570` i `:578` ustawiają `HUMAN_OWNER_ID`, także dla sesji bez planu startu.

Pole zamiast stałej w `city_view.rs`: istniejące wektory `view_city_pin_vectors` używają numeracji weba (gracz 0). W nich id 1 to zwykły właściciel, więc stała 1 dałaby zły wynik. Ten test podaje teraz jawnie 0, a jego wartości oczekiwane są bez zmian.

**Dodatkowy skutek wady.** Plakietka stolicy gracza nie miała korony, bo `badge.isCapital` wymaga, żeby właściciel nie był miastem-państwem (`cities.ts:855-859`). To też jest naprawione i sprawdzone.

**Testy** (`ramka_luki_wartosci.rs`):
- `the_player_is_never_a_city_state`: cztery przypadki przez `build_render_frame`: miasto-państwo cywilizacji gracza; patrzy inny fotel; patrzy inny fotel tej samej cywilizacji; brak planu startu. Porównuje `isCityState`, `ringHex` i `isCapital` czterech właścicieli. Wartości oczekiwane daje kod z pinu uruchomiony przez generator (`ownerSigns` w `web.json`); `--check` jest zgodny.
- `a_new_session_shows_the_player_as_a_civilization`: prawdziwa sesja z pomiaru Evaluatora (seed 11).

**Mutacje** (cofane z kopii pliku):

| Mutacja | Wynik |
|---|---|
| poprawka cofnięta | czerwone oba nowe testy |
| warunek na widzu zamiast na fotelu głównym | czerwony `the_player_is_never_a_city_state` |
| brak fotela głównego w sesji bez planu startu | czerwony `the_player_is_never_a_city_state` |

**Pozostałe wywołania z id portu.** Tej wady w nich nie ma:
- `playable_owner_labels.rs:74`, `:117`, `:124`: lista właścicieli pomija gracza wcześniej (`:170`, `id.get() != HUMAN_OWNER`).
- `ai_turn_profile.rs:136`: w turze AI dostaje listę z `ai_owner_list` (`ai_turn_exec.rs:122-133`), która odrzuca `is_human`. Funkcja nie ma też reguły „ta sama cywilizacja”, sprawdza tylko zbiory planu startu. Warunek `oid == 0` jest w porcie martwy; stanie się wadą dopiero, gdy ktoś poda tam gracza, a jego id będzie w tych zbiorach.

### 2. „Pola robotników będą teraz widoczne w grze”: PRZYJMUJĘ

Zdanie z `10-operator-r1.md` („Wynik”, pkt 2) jest błędne. Poprawnie: **ramka niesie teraz pola robotników, ale okno 3D jeszcze ich nie rysuje.**

Dowód: renderer przelicza je na dane nakładki (`renderer/src/view/overlays.rs:1086`), ale w `src-tauri/src/gpu3d` i `client/src` nic tych danych nie używa. Jedyne `workerFields` w `src-tauri/src` to pusta lista w `render_payload.rs:572`. `worker_icon_sprites` występuje tylko w rendererze (definicja i eksport). Podłączenie rysowania należy do D1. Raportu Operatora nie zmieniałem.

## ZMIANY/COMMIT

Commit kodu: ac9f3bcff8762937e2e609fd72aa0781c6ae016d. Ten raport jest w następnym commicie.

- `rust-port/engine/src/domain/city_view.rs`, `render_frame.rs`: poprawka.
- `rust-port/engine/tests/ramka_luki_wartosci.rs`, `ramka_luki_vectors/gen_ramka_luki.mjs`, `ramka_luki_vectors/web.json`: nowe testy i wartości weba.
- `rust-port/engine/tests/view_city_pin_vectors.rs`: jawne `primary_seat_id: 0`.

Wszystkie pliki są z allowlisty. Schemat DTO, `render_payload`, `src-tauri` i wzorce `render-session-*.json` bez zmian (wzorce mają puste `owners`). Nowych plików testów nie ma, więc grupy testów się nie zmieniły.

## TESTY

PRZED = wyniki z raportu Evaluatora na 6ddf9ad7e.

| Bramka | PRZED | PO |
|---|---|---|
| ramka_luki_wartosci, ramka_luki_straz | 4 i 5 | 6 i 5 |
| engine --lib | 265 | 265 |
| p4_364_render_frame | 71 | 71 |
| p4_364_dto_bridge | 5 | 5 |
| wejscia_modeli_dto | 6 | 6 |
| r3d_podswietlenie_budowy | 35, 2 pomijane | 35, 2 pomijane |
| view_city_pin_vectors | zielone | 12 |
| r3d_sejw_stan_3d | 36 | 36 |
| suite_guard | 7 | 7 |
| bridge_contract | 59 zielonych, 1 czerwony | 59 zielonych, 1 czerwony (ten sam) |
| clippy --all-targets -D warnings, fmt --check | czyste | czyste |
| client cargo check --all-targets | zielone | zielone |
| client bunt_oblezenie_silnik (używa `CityStateFacts`) | nie podano | 33 |
| git diff --check | czyste | czyste |

Czerwony test to nadal `tauri_shell_wires_the_same_command_and_event_contract`, niezwiązany z tematem.

Czasu ramki nie mierzyłem ponownie: zmiana dodaje jedno porównanie liczb na właściciela.

**Scalenie.** `git merge-tree` commita 6ddf9ad7e z wip 934fe170b: jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`. Po scaleniu uruchomić `python3 tests/suites/generate.py` i `suite_guard`. Tego sprawdzenia nie powtarzałem po commicie z poprawką.

## Uwagi

- Plik `11-evaluator-r1.md` jest w worktree niezacommitowany; zostawiłem go orkiestratorowi.
- Poprawka obejmuje to, co opisuje D3-53 (WLASNY-FOTEL-NIE-MIASTO-PANSTWO); po ocenie można tę pozycję zamknąć razem z tym tematem.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: ponowna ocena Evaluatora.
DEPLOY/PUSH: NIE WYKONANO
