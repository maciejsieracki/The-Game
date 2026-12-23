# OPERATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223
GOAL: W oknie bitwy 3D klawisze przesuwu i zoomu ruszają kamerą bitwy dokładnie jak w web, a mapa świata wtedy stoi.

W oknie bitwy 3D działają `W A S D`, strzałki oraz `+ = Add` i `- _ Subtract`, z krokiem, granicami i wygładzaniem z web.
Zostały dwie różnice w klawiszach (kandydaci 1 i 2); obie wymagają plików spoza allowlisty.
Natywnego okna nie uruchamiano: NIE_ZMIERZONO.

## ZMIANY/COMMIT

Commit kodu i tabeli: `20c0afdd210ee4eb5ff9c1629d564b9c9d0131a6`. Ten raport jest w następnym commicie.

- `src-tauri/src/gpu3d/battle_camera.rs` (nowy): klawisze i klatka kamery bitwy, 12 testów.
- `gpu3d/battle.rs`: pole `camera_control` w `ActiveBattle`, metody `camera_input` i `camera_frame`. `world_input_allowed` bez zmian.
- `gpu3d/runtime.rs`: podpięcie. Treść pętli dla jednego polecenia i jednej klatki przeniosłem do `handle_cmd` i `tick_frame`,
  żeby testy szły tą samą drogą co wątek okna. Kolejność kroków bez zmian, `route_cmd` ma tę samą sygnaturę.
- `gpu3d/mod.rs`: deklaracja modułu.
- `tabela-kamera-bitwy.md`: tabela web → port, spis pozostałych klawiszy bitwy, opis prędkości.

`field.rs` i reszta renderera bez zmian. Wzory kamery były już przeniesione w `renderer/src/battle/view.rs` (`BattleView`),
tylko okno ich nie używało. Dział D1 nie ma tu nic do odbioru.

## USTALENIA

- Start: cel (33, 77), odległość 101,2. Limity zoomu: 7,7 i 257,4.
- Rozstawienie: kamera działa tak samo. Zmiana rozmiaru okna zmienia tylko krok (`clientHeight`) i proporcje.
- Pole tekstowe w web blokuje przesuw, ale nie zoom. Okno 3D nie ma pól tekstowych.
- Nowa bitwa startuje bez wciśniętych klawiszy; trzymany klawisz działa od następnego powtórzenia. Po bitwie stan znika.
- Prędkość: jeden krok na klatkę okna, jak web na klatkę przeglądarki. Oba zależą od odświeżania monitora, więc na tym samym
  monitorze prędkość jest równa. Gdy okno nic nie pokazuje (zasłonięte, zminimalizowane), kamera czeka jak w przeglądarce.
- Kamera mapy świata jest w porcie przeliczana na 60 klatek/s (P4-11 Q2), kamera bitwy nie.

## KRYTERIA KOŃCA

1. PRAWDA: tabela zapisana.
2. PRAWDA: testy idą od danych `input.js` przez `parse_input`, `route_cmd` i klatkę bitwy; liczby ze wzorów web zapisanych w teście.
3. PRAWDA: test kroku przy 144 i 30 Hz, przy oknie zasłoniętym i zminimalizowanym; opis w tabeli.
4. PRAWDA: test `world_camera_stands_during_a_battle_and_each_battle_starts_fresh`.
5. PRAWDA: test `still_battle_draws_only_when_the_camera_moves`; `moved_camera_changes_the_battle_picture` porównuje piksele z GPU.
6. PRAWDA: 7 z 7 mutacji czerwonych, bramki zielone.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 110 zaliczonych, 0 błędów, 1 pominięty | 122 zaliczone, 0 błędów, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | nie mierzono | tylko znane ostrzeżenie `engine/bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czyste |

Testy renderera pominięte, bo renderer się nie zmienił.

Mutacje (testy `battle_camera`, 12 sztuk):

| Cofnięte | Czerwone |
|---|---|
| wejście do kamery bitwy | 12 |
| klatka kamery bitwy | 12 |
| prośba o nową klatkę | 4 |
| rysowanie tylko przy ruchu | 7 |
| blokada kamery świata | 1 |
| czekanie, gdy okno nic nie pokazuje | 1 |
| wielkość liter | 3 |

## UWAGI

- Odczyt wyniku `present` w `thread_main` (zmienna `shown`) nie ma testu, bo wymaga prawdziwej powierzchni okna. Sam warunek jest testowany.
- D2-27 zmienia `battle.rs`: możliwy drobny konflikt przy scalaniu.

## KANDYDACI

1. `input.js` wysyła `key` (znak), a web bitwy czyta `code` (położenie klawisza). Różnica przy innym układzie klawiatury, przy
   AltGr+litera (puszczenie `S` z AltGr może zostawić przesuw włączony) i przy strzałkach numerycznych bez NumLock.
   Potrzebne pole `code` w `input.js` i `WindowInput`.
2. Panel miasta otwarty pod bitwą zabiera w web `←` i `→`; w porcie przesuną kamerę bitwy. Potrzebna publiczna metoda w `camera.rs`.
3. Paski nad jednostkami w web obracają się do kamery co klatkę (`battleScene.ts:9258`, w walce `:9289`). Port ma gotowe
   `billboard_all` w rendererze, ale okno go nie woła. Brak był wcześniej, przy ruchu kamery będzie bardziej widoczny.
4. Kółko i przeciąganie myszą w bitwie: `BattleView::on_wheel` i `drag_pan` są gotowe, brak podpięcia.
5. Minimapa bitwy: przesuwanie kamery (`battleScene.ts:11835-11875`).
6. Klawisze `V H I P M R`, `Ctrl+M`, Esc, spacja (D2-8), razem z zatrzymaniem kamery przy „Pomiń”.
7. Zmiana danych startowych w trakcie bitwy tworzy w porcie nową bitwę, więc kamera wraca na start. Do sprawdzenia, gdy silnik zacznie
   przesyłać zmiany rozstawienia.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
