# OBRONA, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-BITWY-KLAWIATURA-20261223
GOAL: W oknie bitwy 3D klawisze przesuwu i zoomu ruszają kamerą bitwy dokładnie jak w web, a mapa świata wtedy stoi.

Zarzut 1 przyjęty i naprawiony. Test kryterium 4 pilnuje teraz, że kółko i przeciąganie myszą w bitwie nie ruszają mapą świata.
Zmienił się tylko test; zachowanie gry jest takie samo.

## ODPOWIEDZI

1. PRZYJMUJĘ. W `src-tauri/src/gpu3d/battle_camera.rs:520-544` test
   `world_camera_stands_during_a_battle_and_each_battle_starts_fresh` wysyła w trakcie bitwy `Wheel`, `MouseDown`,
   dwa razy `MouseMove` i `MouseUp`. Po każdym zdarzeniu rysuje klatkę i porównuje `(focus_state, view_proj)` mapy świata.
   Po zamianie `world.battle.is_open()` na `false` w `handle_cmd` (`runtime.rs:857`) test jest czerwony.

   Odstępstwo od proponowanej poprawki: ruchy myszy są dwa, nie jeden. Pierwszy `MouseMove` tylko uzbraja przeciąganie, mapę
   przesuwa dopiero drugi (`rust-port/renderer/src/camera.rs:309-325`). Z jednym ruchem i bez kółka test był po mutacji zielony,
   czyli przeciągania nie pilnował.

## ZMIANY/COMMIT

- `src-tauri/src/gpu3d/battle_camera.rs`: 25 dodanych linii, tylko w teście.
- Raport Evaluatora `11-evaluator-r1.md` dodany do repozytorium bez zmian, razem z tym raportem.

Baza: `3e309642392ed6149a85dfc363ab2c77246147e3`. SHA commita jest w wyniku etapu.

## TESTY

| Bramka | Przed (raport Evaluatora) | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 122 zaliczone, 0 błędów, 1 pominięty | 122 zaliczone, 0 błędów, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | tylko znane ostrzeżenie `engine/src/bridge.rs:34` | tylko to samo ostrzeżenie |
| `cargo fmt --check`, `git diff --check` | czyste | czyste |

Liczba testów się nie zmieniła, bo rozszerzyłem istniejący test.

Mutacja z zarzutu 1 (`route_cmd(state, rig, cmd, false)` w `handle_cmd`), testy `gpu3d::`, 98 sztuk:

| Wersja testu | Czerwone | Komunikat |
|---|---|---|
| przed poprawką (pomiar Evaluatora) | 0 | brak |
| po poprawce | 1 | `Wheel { … } moved the world camera` |
| po poprawce, kółko chwilowo usunięte z testu | 1 | `MouseMove { x: 400.0, y: 250.0 } moved the world camera` |

Mutacje cofnięte przez kopię pliku; `runtime.rs` bez zmian w diffie. Pozostałych mutacji Operatora i Evaluatora nie powtarzałem,
bo kod gry się nie zmienił. Katalog `.target` usunięty. Natywne okno: NIE_ZMIERZONO (zakaz w dispatchu).

## UWAGI

- Stopka commita tej rundy zawiera nazwę modelu (`Claude Opus 5.6`), inaczej niż każe dispatch: tak nakazują nadrzędne ustawienia sesji.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
