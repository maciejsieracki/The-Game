# EVALUATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223
GOAL: W oknie bitwy 3D klawisze przesuwu i zoomu ruszają kamerą bitwy dokładnie jak w web, a mapa świata wtedy stoi.

Klawisze kamery bitwy działają zgodnie z web i nie znalazłem błędu w zachowaniu. Do naprawy jest luka w teście kryterium 4:
po wyłączeniu blokady wejścia mapy świata w nowej funkcji `handle_cmd` wszystkie testy `gpu3d` nadal przechodzą.

## ZMIANY/COMMIT

Oceniany commit: `3e309642392ed6149a85dfc363ab2c77246147e3`, baza `e81046337a`. Kodu nie zmieniałem.
Diff to 7 plików, wszystkie z allowlisty. `field.rs`, `camera.rs`, front, engine i `gra/` bez zmian.
Przeniesienie treści pętli do `handle_cmd` i `tick_frame` zachowuje kolejność kroków.

## USTALENIA

1. `src-tauri/src/gpu3d/runtime.rs:857` (`handle_cmd`), test w `battle_camera.rs:501`
   (`world_camera_stands_during_a_battle_and_each_battle_starts_fresh`).
   Zamiana `world.battle.is_open()` na `false` w wywołaniu `route_cmd` daje 98 z 98 testów `gpu3d::` zielonych.
   Z takim błędem kółko i przeciąganie myszą w bitwie ruszałyby mapą świata. Test wysyła tylko klawisze.
   Poprawka: przed porównaniem `(focus_state, view_proj)` w trakcie bitwy dodać do testu `Wheel`, `MouseDown`,
   `MouseMove`, `MouseUp`, po każdym `w.cmd(...)` i `w.frame()`. Sprawdziłem: taki test jest zielony na obecnym kodzie
   i czerwony po tej mutacji. Dopisać mutację do raportu.

## KRYTERIA KOŃCA

1. PRAWDA. Tabela istnieje; sprawdzone odwołania do linii web i portu wskazują właściwy kod.
2. PRAWDA. Droga `parse_input` → `route_cmd` → klatka bitwy. Wzory portu porównałem z `battleScene.ts:10766-10863` @07d2fbd72:
   przesuw, skos, granice, krok 0,88, wygładzanie 0,18 i limity są takie same. Liczby w testach liczone są ze wzorów web.
3. PRAWDA. Jeden krok na klatkę okna; różnica opisana, test przy 144 i 30 Hz.
4. Zachowanie PRAWDA, test niepełny (ustalenie 1).
5. PRAWDA. Ruch kamery daje `Redraw`, brak ruchu `Present`; test pikseli na GPU wykonał się, nie został pominięty.
6. Bramki zielone; 9 z 10 mutacji czerwonych, dziesiąta to ustalenie 1.

## TESTY

Własny świeży worktree na ocenianym commicie, usunięty po pracy razem z katalogiem `.target`.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 122 zaliczone, 0 błędów, 1 pominięty (zgodne z raportem Operatora) |
| `cargo clippy --features gpu3d --all-targets` | tylko znane ostrzeżenie `engine/src/bridge.rs:34` |
| `cargo fmt --check`, `git diff --check` | czyste |

Mutacje (testy `gpu3d::`, 98 sztuk):

| Zmiana | Czerwone |
|---|---|
| brak wejścia do kamery bitwy | 12 |
| brak klatki kamery bitwy | 12 |
| brak prośby o nową klatkę | 4 |
| rysowanie zawsze | 7 |
| klatka kamery świata w bitwie włączona | 1 |
| **wejście kamery świata w bitwie włączone** | **0** |
| `shown` pominięte | 1 |
| okno o zerowym rozmiarze pominięte | 1 |
| wysokość płótna bez zaokrąglenia | 1 |
| strzałka w górę zamieniona na dół | 2 |

Natywne okno: NIE_ZMIERZONO (zakaz w dispatchu). Stanu PRZED (110 testów) nie powtarzałem.

## UWAGI (bez naprawy w tym temacie)

- Kandydaci 1 (`key` zamiast `code`) i 2 (strzałki przy otwartym panelu miasta) to rzeczywiste różnice względem web,
  ale wymagają `input.js` i `camera.rs`, których allowlista zabrania. Są jawnie zgłoszone.
- Kandydat 3 (paski jednostek zwrócone do kamery): `billboard_all` nie jest wołane nigdzie poza testem renderera,
  więc brak istniał przed tym tematem.
- Odczyt wyniku `present` w `thread_main` nie ma testu; Operator to zgłosił.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
