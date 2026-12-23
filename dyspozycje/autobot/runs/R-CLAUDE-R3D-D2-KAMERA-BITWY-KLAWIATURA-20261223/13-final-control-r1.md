# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223
GOAL: w oknie bitwy 3D klawisze przesuwu i zoomu ruszają kamerą bitwy dokładnie jak w web, a mapa świata wtedy stoi.

Wszystkie sześć kryteriów jest spełnionych na e728272bced6b6e9cad5ddbdc74df2f4f163a723. Zarzut 1 był zasadny i jest naprawiony. Uwagi niżej nie wymagają poprawki przed integracją.

## Zarzuty

1. **NAPRAW: zasadny, naprawiony w e728272bce, nic więcej do zrobienia.** Sprawdziłem na świeżym worktree, z `world.battle.is_open()` zamienionym na `false` w `handle_cmd` (`runtime.rs:857`):
   - test w obecnej postaci: 97 zaliczonych, 1 czerwony z 98 (`Wheel { x: 640.0, y: 360.0, delta_y: 100.0 } moved the world camera`);
   - bez kółka, dwa ruchy myszy: czerwony (`MouseMove { x: 400.0, y: 250.0 } moved the world camera`), więc przeciąganie jest pilnowane osobno;
   - bez kółka, jeden ruch: zielony (12 z 12 w module), więc drugi ruch jest potrzebny. Pierwszy tylko uzbraja przeciąganie (`rust-port/renderer/src/camera.rs:309-325`).
   - Bez mutacji test jest zielony. Mutacja jest opisana w `12-obrona-r1.md`.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela klawisz/warunek → web → port → wynik | Odczyt `tabela-kamera-bitwy.md`. Plik ma klawisze kamery, warunki (limity, start, resize, rozstawienie, pole tekstowe, otwarcie i zamknięcie) i spis pozostałych klawiszy. Wskazane linie `battleScene.ts` i `main.ts` sprawdzone przez `git show 07d2fbd72:…`: wzory i handlery kamery oraz handlery pozostałych klawiszy są tam, gdzie podano | spełnione |
| 2. Każdy klawisz działa na drodze WindowInput → route_cmd → klatka bitwy, wartości z wzorów web | `cargo test --features gpu3d --lib`: 122 zaliczone, 0 błędów, 1 pominięty (ignored). Testy idą przez `parse_input` → `handle_cmd` (`route_cmd` + `map_input`) → `tick_frame`. Oczekiwane liczby liczone w teście ze wzorów web, które porównałem ze źródłem: krok `dist·1,2/h·14`, skos, margines `max(2, dist·0,28)`, zoom 0,88, wygładzanie 0,18 przez 5 klatek, limity 7,7 i 257,4. Mutacja: bez `camera_input` 12 czerwonych | spełnione |
| 3. Prędkość „na klatkę”, różnica częstotliwości opisana i pokryta testem albo zgłoszona | Test `step_is_per_window_frame_and_waits_while_nothing_is_shown`: ten sam krok przy 1/144 i 1/30 s. Opis w tabeli (Fifo, `present.rs:320`; bez Fifo NIE_ZMIERZONO). Mutacja: bez warunku `shown` 1 czerwony | spełnione |
| 4. Kamera świata stoi w bitwie i po niej | Test `world_camera_stands_during_a_battle_and_each_battle_starts_fresh` porównuje `focus_state` i `view_proj` po klawiszach, kółku, przeciąganiu i zamknięciu bitwy: zielony. Mutacja blokady: 1 czerwony | spełnione |
| 5. Ruch kamery wymusza klatkę przy stojącej animacji, bez ruchu nic się nie renderuje | Test `still_battle_draws_only_when_the_camera_moves`: `Redraw` przy ruchu, `Present` bez ruchu. Mutacje: bez `camera_changed()` 4 czerwone; `frame` zawsze `true` 7 czerwonych. `moved_camera_changes_the_battle_picture` wykonał się bez pominięcia: obraz GPU się zmienia | spełnione |
| 6a. Nowe testy czerwienieją po cofnięciu poprawki | Bez `tick_battle_camera` 12 czerwonych, bez `camera_input` 12 czerwonych (wszystkie testy modułu); pozostałe mutacje jak wyżej | spełnione |
| 6b. Bramki zielone | `cargo test` jak wyżej; `cargo clippy --features gpu3d --lib --tests`: kod 0, tylko znane ostrzeżenie `rust-port/engine/src/bridge.rs:34`; `cargo fmt --check`: kod 0; `git diff --check` względem bazy: czysto. `field.rs` bez zmian, więc bramki renderera nie są wymagane | spełnione |

Kryteria, których nie da się zmierzyć: brak. Zachowanie na prawdziwym oknie i karcie: NIE_ZMIERZONO (dispatch zakazuje uruchamiania natywnej aplikacji).

## Zakres

- `git merge-base` z bazą = e81046337a7db2594f1de20942b8f86981bbd22f.
- Zmienione: `src-tauri/src/gpu3d/{battle.rs, battle_camera.rs, mod.rs, runtime.rs}` i katalog runu. Wszystko w allowliście; `rust-port/` i `gra/` bez zmian; w `mod.rs` tylko deklaracja modułu.

## Uwagi (bez poprawki w tym temacie)

- Dwie różnice wobec web są jawnie w tabeli jako kandydaci. Obie leżą poza allowlistą. Pierwsza: `input.js` wysyła `key` zamiast `code`, więc na innym układzie klawiatury przesuw działa inaczej. Druga: panel miasta otwarty pod bitwą nie zabiera strzałek.
- Odczyt wyniku `present` w wątku GPU (`shown` w `thread_main`) nie ma testu; tabela to podaje. Sam warunek jest testowany.
- Wiersz „Pauza” ma wynik „zgodne”, choć pauzy w porcie jeszcze nie ma. Do ponownego sprawdzenia w D2-8.
- Stopka commita e728272bce zawiera nazwę modelu; dispatch (ŚRODOWISKO) chce stopki bez niej. Bez wpływu na kod.

ZMIANY/COMMIT: oceniony stan e728272bced6b6e9cad5ddbdc74df2f4f163a723; Final Control nie zmieniał kodu i nie commitował.
TESTY: 122 zaliczone, 0 błędów, 1 pominięty; clippy, fmt i diff --check zielone; mutacje jak w tabeli, cofnięte przez kopię pliku. Worktree FC i `.target` usunięte.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-kamera-bitwy-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
